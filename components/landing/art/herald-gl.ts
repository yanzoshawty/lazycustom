// Renderer Three.js untuk pembawa pengumuman 3D di hero. Hanya dimuat lewat import() dinamis dari HeraldDriver,
// jadi tidak pernah masuk first load "/". Impor bernama saja supaya tree-shaking membuang sisa three.
import {
  AmbientLight,
  AnimationMixer,
  Color,
  DataTexture,
  DirectionalLight,
  LoopRepeat,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  PerspectiveCamera,
  Quaternion,
  RedFormat,
  Scene,
  Vector3,
  WebGLRenderer,
  type AnimationAction,
  type Material,
  type Mesh,
  type Object3D,
} from "three";
import manifest from "@/public/landing/3d/herald.manifest.json";
import { CLIP, damp, heraldWeights, lookDeg, stepHot, stepTrumpet, type TrumpetState } from "./herald-state";

export type HeraldGL = {
  /** Kursor dekat atau fokus keyboard di hero. */
  setHot: (hot: boolean) => void;
  /** Posisi kursor relatif art, -1..1. */
  setLook: (nx: number, ny: number) => void;
  /** Kemajuan scroll hero 0..1 (dari scrollProgress di herald-state). */
  setScroll: (p: number) => void;
  dispose: () => void;
};

type Opts = { signal: AbortSignal; onFirstFrame: () => void; onLost: () => void };

const INK = 0x292919;
const DEG = Math.PI / 180;
// Lampu: ambient sejuk + matahari sedikit hangat, jumlahnya 1 per kanal (dalam satuan PI) supaya sisi terang = warna
// token persis dan bayangan condong biru. Toon: tiga anak tangga 0.25 / 0.6 / 1 (0.59, 0.78, 1.0 dari warna token).
const AMBIENT = 0.45;
const SUN = 0.55;
const AMBIENT_COLOR = [0.86, 0.93, 1];
const SUN_COLOR = [1, 0.949, 0.897];
// 1.115 = 1 / 0.897: kanal biru matahari dinaikkan ke 1, lalu tiap kanal ambient*0.45 + matahari*1.115*0.55 = 1.0
// (R 0.387 + 0.613, G 0.419 + 0.582, B 0.45 + 0.55). Dites di landing-herald.test.tsx.
export const SUN_GAIN = 1 / SUN_COLOR[2];
export const LIGHT_SUM = AMBIENT_COLOR.map((a, i) => a * AMBIENT + SUN_COLOR[i] * SUN_GAIN * SUN);
const RAMP = [64, 153, 255];
// Batas frame: idle yang pelan tidak perlu 144 fps di monitor cepat. Batas 60 (bukan 45) supaya layar 60 Hz tidak
// turun ke 30 fps; di 120/144 Hz hasilnya sekitar 48 sampai 60 fps.
export const MIN_FRAME_MS = 1000 / 60;

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

/**
 * Warna garis: tinta di tema terang; di tema gelap --line-strong, karena sepatu dan tinta sama dengan --bg gelap.
 * Menggantikan drop-shadow CSS di atas kanvas, yang diukur memakan ~0.2 s CPU proses GPU per 5 s animasi.
 */
export function outlineColor(): string | number {
  const root = document.documentElement;
  if (!root.classList.contains("dark")) return INK;
  return getComputedStyle(root).getPropertyValue("--line-strong").trim() || "#7d7d6b";
}

/** Material pengganti untuk satu material GLB (dites dengan fixture). */
export function bodyOrOutline(old: Material, gradientMap: DataTexture): Material {
  return old.name === "M_herald_outline"
    ? new MeshBasicMaterial({ color: outlineColor() })
    : new MeshToonMaterial({ vertexColors: true, gradientMap, side: old.side });
}

function freeModel(root: Object3D) {
  root.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    m.geometry.dispose();
    (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
  });
}

/**
 * Bangun adegan di kanvas. Init dibagi per frame (renderer, muat + dekode GLB, material, kompilasi shader, frame
 * pertama) supaya tidak ada long task panjang. Melempar error bila WebGL2 atau GLB gagal: pemanggil memakai poster.
 */
export async function startHerald(canvas: HTMLCanvasElement, { signal, onFirstFrame, onLost }: Opts): Promise<HeraldGL> {
  // StrictMode memasang efek dua kali: pemasangan yang sudah dibatalkan tidak pernah membuat konteks GL.
  if (signal.aborted) throw new Error("aborted");
  let disposed = false;
  const cleanups: Array<() => void> = [];
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // WebGLRenderer r188 hanya WebGL2 dan melempar error bila konteks tidak ada.
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: dpr < 2, powerPreference: "low-power" });
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const cam = manifest.camera;
  const camera = new PerspectiveCamera(cam.fovVertical, manifest.posters.size[0] / manifest.posters.size[1], 0.1, 50);
  camera.position.fromArray(cam.position);
  camera.lookAt(new Vector3().fromArray(cam.target));
  const sun = new DirectionalLight(new Color().fromArray(SUN_COLOR), SUN * SUN_GAIN * Math.PI);
  sun.position.set(cam.position[0] + 1.5, cam.position[1] + 3, cam.position[2] + 1);
  scene.add(new AmbientLight(new Color().fromArray(AMBIENT_COLOR), AMBIENT * Math.PI), sun);

  const gradient = new DataTexture(new Uint8Array(RAMP), RAMP.length, 1, RedFormat);
  gradient.minFilter = gradient.magFilter = NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;

  const materials: Material[] = [];
  let mixer: AnimationMixer | null = null;
  let model: Object3D | null = null;
  let loop = false;

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    renderer.setAnimationLoop(null);
    cleanups.forEach((c) => c());
    if (mixer && model) {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
    }
    if (model) freeModel(model);
    materials.forEach((m) => m.dispose());
    gradient.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };

  const onLostEvent = (e: Event) => {
    e.preventDefault();
    onLost();
  };
  canvas.addEventListener("webglcontextlost", onLostEvent);
  signal.addEventListener("abort", dispose);
  cleanups.push(() => {
    canvas.removeEventListener("webglcontextlost", onLostEvent);
    signal.removeEventListener("abort", dispose);
  });

  try {
    await frame();
    // Loader + dekoder meshopt di chunk sendiri: evaluasinya jadi task terpisah dari evaluasi inti three.
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import("three/addons/loaders/GLTFLoader.js"),
      import("three/addons/libs/meshopt_decoder.module.js"),
    ]);
    if (disposed) throw new Error("disposed");
    await frame();
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(manifest.model);
    if (disposed) {
      freeModel(gltf.scene);
      throw new Error("disposed");
    }
    await frame();

    model = gltf.scene;
    model.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      const old = m.material as Material;
      // Badan: warna verteks (token situs) dengan ramp toon, dua sisi seperti di GLB (panji, bulu, gulungan tipis);
      // garis: hull terbalik tinta tanpa cahaya.
      const next = bodyOrOutline(old, gradient);
      materials.push(next);
      old.dispose();
      m.material = next;
      // Pose klip bisa keluar dari bola batas pose ikat; kanvasnya kecil, culling tidak perlu.
      m.frustumCulled = false;
    });
    scene.add(model);

    mixer = new AnimationMixer(model);
    const action = (name: string): AnimationAction => {
      const clip = gltf.animations.find((a) => a.name === name);
      if (!clip) throw new Error(`herald.glb tanpa klip ${name}`);
      const a = mixer!.clipAction(clip);
      a.setLoop(LoopRepeat, Infinity);
      a.play();
      a.setEffectiveWeight(0);
      return a;
    };
    const acts = {
      idle: action(CLIP.idle),
      scroll: action(CLIP.scroll),
      present: action(CLIP.present),
      raise: action(CLIP.raise),
      hold: action(CLIP.hold),
    };
    // raise diputar manual lewat waktu (stepTrumpet), bukan oleh mixer.
    acts.raise.paused = true;
    const raiseDur = acts.raise.getClip().duration;
    const head = model.getObjectByName(manifest.lookBones[0]);
    const neck = model.getObjectByName(manifest.lookBones[1]);

    await frame();
    // Kompilasi paralel bila driver mendukung; tanpa ekstensi itu compileAsync hanya menambah peringatan konsol.
    if (renderer.extensions.has("KHR_parallel_shader_compile")) await renderer.compileAsync(scene, camera);
    else renderer.compile(scene, camera);
    if (disposed) throw new Error("disposed");

    // Keadaan input dan nilai teredam.
    let hot = false, h = 0, pTarget = 0, p = 0, lx = 0, ly = 0, yaw = 0, pitch = 0;
    let trumpet: TrumpetState = { phase: "off", t: 0 };
    let visible = true, last = performance.now(), first = true;
    const up = new Vector3(0, 1, 0);
    // lookAt mengubah quaternion sesudah matrixWorld terakhir dihitung: perbarui dulu, kalau tidak "kanan" = sumbu X dunia.
    camera.updateMatrixWorld();
    const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
    const q = new Quaternion(), pq = new Quaternion(), axis = new Vector3();
    // Putar tulang di ruang dunia (sumbu dunia diubah ke ruang induk), supaya arah tidak bergantung sumbu tulang.
    const turn = (bone: Object3D | undefined, worldAxis: Vector3, angle: number) => {
      if (!bone?.parent || angle === 0) return;
      bone.parent.getWorldQuaternion(pq);
      axis.copy(worldAxis).applyQuaternion(pq.invert());
      bone.quaternion.premultiply(q.setFromAxisAngle(axis, angle));
    };

    const size = () => {
      const w = canvas.clientWidth, hgt = canvas.clientHeight;
      if (w && hgt) renderer.setSize(w, hgt, false);
    };
    size();

    const tick = () => {
      const now = performance.now();
      if (!first && now - last < MIN_FRAME_MS - 1) return;
      // Batas 0.1 s: sesudah tab tersembunyi atau frame macet tidak ada lompatan besar.
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      h = stepHot(h, hot, dt);
      trumpet = stepTrumpet(trumpet, h, dt, raiseDur);
      p = damp(p, pTarget, 10, dt);
      yaw = damp(yaw, lookDeg(lx) * DEG, 6, dt);
      pitch = damp(pitch, lookDeg(ly) * DEG * 0.6, 6, dt);
      const w = heraldWeights(p, h);
      acts.idle.setEffectiveWeight(w.idle);
      acts.scroll.setEffectiveWeight(w.scroll);
      acts.present.setEffectiveWeight(w.present);
      const raising = trumpet.phase === "raise";
      acts.raise.setEffectiveWeight(raising ? w.trumpet : 0);
      acts.hold.setEffectiveWeight(raising ? 0 : w.trumpet);
      if (raising) acts.raise.time = trumpet.t;
      // hold mulai dari frame 0 tepat saat raise selesai (raise berakhir di pose itu).
      if (trumpet.phase !== "hold") acts.hold.time = 0;
      mixer!.update(dt);
      model!.updateMatrixWorld();
      // Tolehan sesudah mixer (klip menimpa nilai sebelumnya): leher 40%, kepala 60%.
      turn(neck, up, yaw * 0.4);
      turn(head, up, yaw * 0.6);
      turn(neck, right, pitch * 0.4);
      turn(head, right, pitch * 0.6);
      renderer.render(scene, camera);
      if (first) {
        first = false;
        onFirstFrame();
      }
    };

    // Render hanya saat kanvas terlihat dan tab aktif.
    const sync = () => {
      const run = visible && !document.hidden && !disposed;
      if (run === loop) return;
      loop = run;
      last = performance.now();
      renderer.setAnimationLoop(run ? tick : null);
    };
    const io = new IntersectionObserver((es) => {
      visible = es.some((e) => e.isIntersecting);
      sync();
    });
    io.observe(canvas);
    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    // Tema berganti: warna garis ikut (lihat outlineColor).
    const theme = new MutationObserver(() => {
      const c = outlineColor();
      materials.forEach((m) => { if (m instanceof MeshBasicMaterial) m.color.set(c); });
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    cleanups.push(() => {
      theme.disconnect();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
    });
    await frame();
    if (disposed) throw new Error("disposed");
    tick();
    sync();

    return {
      setHot: (v) => { hot = v; },
      setLook: (nx, ny) => { lx = nx; ly = ny; },
      setScroll: (v) => { pTarget = v; },
      dispose,
    };
  } catch (err) {
    dispose();
    throw err;
  }
}
