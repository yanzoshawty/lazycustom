import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { StrictMode } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import manifest from "@/public/landing/3d/herald.manifest.json";
import {
  CLIP,
  damp,
  FINE_POINTER_QUERY,
  heraldMode,
  heraldWeights,
  lookDeg,
  LOOK_MAX_DEG,
  posterFor,
  scrollProgress,
  stepHot,
  stepTrumpet,
} from "@/components/landing/art/herald-state";
import { FINE_POINTER } from "@/components/landing/motion";

const ROOT = resolve(__dirname, "..");

describe("herald-state: jalur", () => {
  const ok = { reducedMotion: false, finePointer: true, saveData: false, webgl2: true, cores: 8, memory: 8 };
  it("WebGL2 di perangkat biasa memakai kanvas", () => expect(heraldMode(ok)).toBe("gl"));
  it("gerak minimal selalu poster diam, walau ada WebGL2", () => expect(heraldMode({ ...ok, reducedMotion: true })).toBe("static"));
  it("hemat data, perangkat lemah, tanpa WebGL2, dan layar sentuh tanpa mouse memakai set poster", () => {
    expect(heraldMode({ ...ok, saveData: true })).toBe("poster");
    expect(heraldMode({ ...ok, cores: 2 })).toBe("poster");
    expect(heraldMode({ ...ok, memory: 2 })).toBe("poster");
    expect(heraldMode({ ...ok, webgl2: false })).toBe("poster");
    expect(heraldMode({ ...ok, finePointer: false })).toBe("poster");
    // Browser yang tidak melaporkan inti/memori tidak dianggap lemah.
    expect(heraldMode({ ...ok, cores: undefined, memory: undefined })).toBe("gl");
  });
});

describe("herald-state: bobot klip", () => {
  const sum = (w: Record<string, number>) => Object.values(w).reduce((a, b) => a + b, 0);
  it("jumlah bobot selalu 1 untuk setiap scroll dan terompet, juga di luar rentang dan NaN", () => {
    for (const p of [-1, 0, 0.1, 0.25, 0.5, 0.6, 0.99, 1, 2, NaN]) for (const h of [0, 0.3, 1, NaN]) expect(sum(heraldWeights(p, h))).toBeCloseTo(1, 9);
  });
  it("scroll memudar idle ke membaca ke menyodorkan", () => {
    expect(heraldWeights(0, 0)).toEqual({ idle: 1, scroll: 0, present: 0, trumpet: 0 });
    expect(heraldWeights(0.5, 0)).toEqual({ idle: 0, scroll: 1, present: 0, trumpet: 0 });
    expect(heraldWeights(1, 0)).toEqual({ idle: 0, scroll: 0, present: 1, trumpet: 0 });
    expect(heraldWeights(0.25, 0).idle).toBeCloseTo(0.5);
  });
  it("terompet menimpa sebesar h dan poster mengikuti bobot terbesar", () => {
    expect(heraldWeights(0.5, 1)).toEqual({ idle: 0, scroll: 0, present: 0, trumpet: 1 });
    expect(posterFor(heraldWeights(0, 0))).toBe("idle");
    expect(posterFor(heraldWeights(0.4, 0))).toBe("scroll");
    expect(posterFor(heraldWeights(0.9, 0))).toBe("present");
    expect(posterFor(heraldWeights(0.9, 1))).toBe("trumpet");
  });
});

describe("herald-state: waktu", () => {
  it("terompet memudar masuk dan keluar dalam 0.3 detik", () => {
    expect(stepHot(0, true, 0.15)).toBeCloseTo(0.5);
    expect(stepHot(0, true, 0.3)).toBe(1);
    expect(stepHot(1, false, 0.3)).toBe(0);
    expect(stepHot(0.5, true, -1)).toBe(0.5);
  });
  it("raise diputar dari awal, lalu hold tepat sesudah durasi raise, lalu reset saat h kembali 0", () => {
    let s = stepTrumpet({ phase: "off", t: 0 }, 0.1, 0.016, 1.2);
    expect(s).toEqual({ phase: "raise", t: 0 });
    s = stepTrumpet(s, 0.5, 1.0, 1.2);
    expect(s.phase).toBe("raise");
    s = stepTrumpet(s, 1, 0.3, 1.2);
    expect(s.phase).toBe("hold");
    expect(s.t).toBeCloseTo(0.1);
    expect(stepTrumpet(s, 0, 0.016, 1.2)).toEqual({ phase: "off", t: 0 });
  });
  it("tolehan selalu dalam +-8 derajat, NaN jadi 0", () => {
    expect(LOOK_MAX_DEG).toBe(8);
    expect(lookDeg(5)).toBe(8);
    expect(lookDeg(-5)).toBe(-8);
    expect(lookDeg(0.5)).toBe(4);
    expect(lookDeg(NaN)).toBe(0);
  });
  it("peredaman menuju target tanpa melewatinya", () => {
    const v = damp(0, 1, 6, 0.1);
    expect(v).toBeGreaterThan(0);
    expect(v).toBeLessThan(1);
    expect(damp(0, 1, 6, 10)).toBeCloseTo(1, 5);
  });
  it("kemajuan scroll: 0 saat dimuat, 1 saat atas kotak sampai 8% layar (di bawah nav)", () => {
    // Kotak di 300 px dari atas, layar 900: sudah lewat 70% layar, jadi mulai dari scroll 0.
    expect(scrollProgress(300, 900, 0)).toBe(0);
    expect(scrollProgress(300 - 114, 900, 114)).toBeCloseTo(0.5);
    expect(scrollProgress(-10, 900, 310)).toBe(1);
    // Kotak jauh di bawah: mulai saat atasnya di 70% layar.
    expect(scrollProgress(2000, 1000, 0)).toBe(0);
    expect(scrollProgress(2000 - 1610, 1000, 1610)).toBeCloseTo(0.5);
  });
  it("kueri pointer halus sama dengan ../motion", () => expect(FINE_POINTER_QUERY).toBe(FINE_POINTER));
});

describe("herald.glb, manifest, dan kode memakai nama yang sama", () => {
  const glb = readFileSync(join(ROOT, "public/landing/3d/herald.glb"));
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString("utf8")) as {
    animations: Array<{ name: string }>;
    nodes: Array<{ name?: string }>;
    materials: Array<{ name: string }>;
    extensionsRequired?: string[];
  };
  const anims = json.animations.map((a) => a.name);
  it("setiap klip manifest dan setiap klip mesin keadaan ada di GLB", () => {
    for (const c of manifest.clips) expect(anims).toContain(c.name);
    for (const c of Object.values(CLIP)) expect(anims).toContain(c);
  });
  it("tulang tolehan dan material yang diganti renderer ada di GLB", () => {
    const nodes = json.nodes.map((n) => n.name);
    for (const b of manifest.lookBones) expect(nodes).toContain(b);
    expect(json.materials.map((m) => m.name).sort()).toEqual(["M_herald_body", "M_herald_outline"]);
  });
  it("GLB dikompres meshopt dan hanya itu (renderer memasang MeshoptDecoder, tanpa Draco)", () => {
    expect(json.extensionsRequired).toEqual(["EXT_meshopt_compression"]);
  });
  it("poster dan rasio kotak di cangkang sama dengan manifest", async () => {
    const { POSTER_SRC, POSTER_ASPECT } = await import("@/components/landing/art/HeroHerald");
    expect(POSTER_SRC).toBe(manifest.posters.default);
    const [w, h] = manifest.posters.size;
    expect(POSTER_ASPECT).toBe(`aspect-[${w / 400}/${h / 400}]`);
  });
});

describe("three hanya lewat import() dinamis", () => {
  const dir = join(ROOT, "components/landing");
  const files = (readdirSync(dir, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => f.replace(/\\/g, "/"));
  const src = (f: string) => readFileSync(join(dir, f), "utf8").replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "");
  it("hanya herald-gl.ts yang mengimpor three", () => {
    expect(files.filter((f) => /from\s+["']three(\/|["'])/.test(src(f)))).toEqual(["art/herald-gl.ts"]);
  });
  it("herald-gl dan HeraldDriver tidak pernah diimpor statis (selain tipe)", () => {
    for (const f of files) {
      const s = src(f);
      expect(s, f).not.toMatch(/import\s+(?!type\b)[^;]*from\s+["']\.\/herald-gl["']/);
      expect(s, f).not.toMatch(/import\s+(?!type\b)[^;]*from\s+["']\.\/HeraldDriver["']/);
    }
    expect(src("art/HeraldDriver.tsx")).toContain('import("./herald-gl")');
    expect(src("art/HeroHerald.tsx")).toContain('import("./HeraldDriver")');
  });
});

// --- Komponen di jsdom -------------------------------------------------------------------------------------

const start = vi.fn();
vi.mock("@/components/landing/art/herald-gl", () => ({ startHerald: (...a: unknown[]) => start(...a) }));

// herald-gl asli (lewat importActual) memakai renderer palsu dan loader palsu; sisa three asli.
const gl = vi.hoisted(() => ({ renderers: [] as Array<Record<string, ReturnType<typeof vi.fn>>>, load: null as null | (() => Promise<unknown>) }));
vi.mock("three", async (orig) => {
  const three = await orig<typeof import("three")>();
  class FakeRenderer {
    extensions = { has: () => false };
    setPixelRatio = vi.fn(); setClearColor = vi.fn(); setSize = vi.fn(); render = vi.fn(); compile = vi.fn();
    compileAsync = vi.fn(); setAnimationLoop = vi.fn(); dispose = vi.fn(); forceContextLoss = vi.fn();
    constructor({ canvas }: { canvas: HTMLCanvasElement }) {
      // Sama dengan r188: tanpa konteks WebGL2 konstruktor melempar.
      if (!canvas.getContext("webgl2")) throw new Error("no webgl2");
      gl.renderers.push(this as unknown as Record<string, ReturnType<typeof vi.fn>>);
    }
  }
  return { ...three, WebGLRenderer: FakeRenderer };
});
vi.mock("three/addons/loaders/GLTFLoader.js", () => ({
  GLTFLoader: class { setMeshoptDecoder() { return this; } loadAsync() { return gl.load!(); } },
}));
vi.mock("three/addons/libs/meshopt_decoder.module.js", () => ({ MeshoptDecoder: {} }));

class IO {
  cb: IntersectionObserverCallback;
  constructor(cb: IntersectionObserverCallback) { this.cb = cb; }
  observe(el: Element) { this.cb([{ isIntersecting: true, target: el } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver); }
  disconnect() {}
  unobserve() {}
}
// "reduce)" dan bukan "reduce": FINE_POINTER_QUERY memuat "prefers-reduced-motion: no-preference".
const media = (reduce: boolean, fine = true) => (q: string) => ({
  matches: (q.includes("reduce)") ? reduce : true) && (q.includes("no-preference") ? !reduce : true) && (q.includes("pointer") ? fine : true),
  media: q,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  addListener: () => undefined,
  removeListener: () => undefined,
});

async function mount(strict = false, intent: string | null = "scroll") {
  const { HeroHerald } = await import("@/components/landing/art/HeroHerald");
  const ui = <section><HeroHerald className="absolute" /></section>;
  const r = render(strict ? <StrictMode>{ui}</StrictMode> : ui);
  // HeraldDriver dipasang 1.5 detik sesudah intro selesai (jsdom: tanpa intro dan tanpa requestIdleCallback).
  await act(() => new Promise((r) => setTimeout(r, 1600)));
  // Lazy HeraldDriver dan import() dinamis selesai dalam beberapa microtask.
  for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); });
  // Tunggu idle (jsdom tanpa requestIdleCallback: setTimeout 200 ms) sampai tiga kali: sebelum HeraldDriver dipasang,
  // sebelum renderer, lalu sebelum poster lain.
  for (let k = 0; k < 3; k++) {
    await act(() => new Promise((r) => setTimeout(r, 260)));
    for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); });
  }
  // Poster lain dipasang pada niat pertama (scroll, gerak pointer, sentuhan, tombol).
  if (intent) await act(async () => { window.dispatchEvent(new Event(intent)); });
  return r;
}

describe("HeroHerald", () => {
  beforeEach(() => {
    start.mockReset();
    vi.stubGlobal("IntersectionObserver", IO);
    vi.stubGlobal("matchMedia", media(false));
    vi.stubGlobal("WebGL2RenderingContext", function WebGL2RenderingContext() {});
    Object.defineProperty(navigator, "hardwareConcurrency", { value: 8, configurable: true });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("poster pertama ada di HTML awal (eager, prioritas tinggi: elemen LCP di ponsel) tanpa teks alt (dekoratif)", async () => {
    const { container } = await mount();
    const img = container.querySelector("img");
    expect(img?.getAttribute("src")).toContain(encodeURIComponent(manifest.posters.default));
    expect(img?.getAttribute("alt")).toBe("");
    expect(img?.getAttribute("loading")).toBe("eager");
    expect(img?.getAttribute("fetchpriority")).toBe("high");
  });

  it("gerak minimal: hanya poster, tanpa kanvas dan tanpa memuat renderer", async () => {
    vi.stubGlobal("matchMedia", media(true));
    const { container } = await mount();
    expect(container.querySelector("canvas")).toBeNull();
    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(start).not.toHaveBeenCalled();
  });

  it("tanpa WebGL2: set poster yang berganti, renderer tidak dimuat", async () => {
    vi.stubGlobal("WebGL2RenderingContext", undefined);
    const { container } = await mount();
    expect(container.querySelector("canvas")).toBeNull();
    expect(container.querySelectorAll("img")).toHaveLength(4);
    expect(start).not.toHaveBeenCalled();
  });

  it("set poster: poster lain menunggu niat pertama, gerak pointer cukup, halaman yang sudah di-scroll langsung", async () => {
    vi.stubGlobal("WebGL2RenderingContext", undefined);
    expect((await mount(false, null)).container.querySelectorAll("img")).toHaveLength(1);
    cleanup();
    expect((await mount(false, "pointermove")).container.querySelectorAll("img")).toHaveLength(4);
    cleanup();
    vi.stubGlobal("scrollY", 300);
    expect((await mount(false, null)).container.querySelectorAll("img")).toHaveLength(4);
  }, 15_000);

  it("layar sentuh tanpa mouse: set poster, renderer tidak dimuat", async () => {
    vi.stubGlobal("matchMedia", media(false, false));
    const { container } = await mount();
    expect(container.querySelector("canvas")).toBeNull();
    expect(container.querySelectorAll("img")).toHaveLength(4);
    expect(start).not.toHaveBeenCalled();
  });

  it("perangkat lemah (2 inti): set poster", async () => {
    Object.defineProperty(navigator, "hardwareConcurrency", { value: 2, configurable: true });
    const { container } = await mount();
    expect(container.querySelector("canvas")).toBeNull();
    expect(start).not.toHaveBeenCalled();
  });

  it("renderer gagal (konteks GL null, GLB gagal): kembali ke set poster, poster pertama tetap tampil", async () => {
    start.mockRejectedValue(new Error("Error creating WebGL context."));
    const { container } = await mount();
    expect(start).toHaveBeenCalledTimes(1);
    expect(container.querySelector("canvas")).toBeNull();
    expect(container.querySelectorAll("img")).toHaveLength(4);
    expect(container.querySelector("img")?.className).toContain("opacity-100");
  });

  it("frame GL pertama memudarkan kanvas masuk dan poster keluar; unmount membuang renderer", async () => {
    const dispose = vi.fn();
    start.mockImplementation(async (_c: HTMLCanvasElement, o: { onFirstFrame: () => void }) => {
      o.onFirstFrame();
      return { setHot: vi.fn(), setLook: vi.fn(), setScroll: vi.fn(), dispose };
    });
    const { container, unmount } = await mount();
    const canvas = container.querySelector("canvas");
    expect(canvas?.hasAttribute("data-live")).toBe(true);
    expect(canvas?.className).toContain("opacity-100");
    expect(container.querySelector("img")?.className).toContain("opacity-0");
    unmount();
    expect(dispose).toHaveBeenCalledTimes(1);
  });

  it("konteks hilang: kanvas diganti set poster", async () => {
    let lost = () => {};
    start.mockImplementation(async (_c: HTMLCanvasElement, o: { onFirstFrame: () => void; onLost: () => void }) => {
      lost = o.onLost;
      o.onFirstFrame();
      return { setHot: vi.fn(), setLook: vi.fn(), setScroll: vi.fn(), dispose: vi.fn() };
    });
    const { container } = await mount();
    expect(container.querySelector("canvas")).not.toBeNull();
    await act(async () => lost());
    await act(async () => { window.dispatchEvent(new Event("scroll")); });
    expect(container.querySelector("canvas")).toBeNull();
    expect(container.querySelectorAll("img")).toHaveLength(4);
    // Poster idle kembali seketika (tanpa transisi), jadi tidak ada kotak kosong selama memudar.
    expect(container.querySelector("img")?.className).toContain("opacity-100");
    expect(container.querySelector("img")?.className).not.toContain("transition");
  });

  it("StrictMode: pemasangan pertama dibatalkan sebelum renderer dibuat, hanya satu renderer hidup", async () => {
    const signals: AbortSignal[] = [];
    const dispose = vi.fn();
    start.mockImplementation(async (_c: HTMLCanvasElement, o: { signal: AbortSignal }) => {
      signals.push(o.signal);
      if (o.signal.aborted) throw new Error("aborted");
      return { setHot: vi.fn(), setLook: vi.fn(), setScroll: vi.fn(), dispose };
    });
    const { unmount } = await mount(true);
    expect(signals.filter((s) => !s.aborted)).toHaveLength(1);
    unmount();
    expect(signals.every((s) => s.aborted)).toBe(true);
  });

  it("startHerald asli dengan sinyal yang sudah dibatalkan (StrictMode) menolak sebelum membuat renderer", async () => {
    const real = await vi.importActual<typeof import("@/components/landing/art/herald-gl")>("@/components/landing/art/herald-gl");
    const ac = new AbortController();
    ac.abort();
    const n = gl.renderers.length;
    await expect(real.startHerald(document.createElement("canvas"), { signal: ac.signal, onFirstFrame: vi.fn(), onLost: vi.fn() })).rejects.toThrow("aborted");
    expect(gl.renderers.length).toBe(n);
  });

  it("startHerald asli menolak saat getContext mengembalikan null (pemanggil lalu memakai poster)", async () => {
    const real = await vi.importActual<typeof import("@/components/landing/art/herald-gl")>("@/components/landing/art/herald-gl");
    const canvas = document.createElement("canvas");
    vi.spyOn(canvas, "getContext").mockReturnValue(null);
    const opts = { signal: new AbortController().signal, onFirstFrame: vi.fn(), onLost: vi.fn() };
    await expect(real.startHerald(canvas, opts)).rejects.toThrow();
    expect(opts.onFirstFrame).not.toHaveBeenCalled();
  });

  const box100 = () => vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
    { left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100, x: 0, y: 0, toJSON() {} } as DOMRect,
  );
  const shownSrc = (c: HTMLElement) => [...c.querySelectorAll("img")].find((i) => i.className.includes("opacity-100"))?.getAttribute("src") ?? "";
  const move = (x: number, y: number) => act(async () => { window.dispatchEvent(new MouseEvent("pointermove", { clientX: x, clientY: y })); });
  const leave = () => act(async () => { document.dispatchEvent(new MouseEvent("pointerout", { relatedTarget: null })); });

  it("mouse (set poster): kursor dekat menaikkan terompet, keluar jendela menurunkannya lagi", async () => {
    vi.stubGlobal("WebGL2RenderingContext", undefined);
    const rect = box100();
    const { container } = await mount();
    await move(50, 50);
    expect(shownSrc(container)).toContain(encodeURIComponent(manifest.posters.trumpet));
    await leave();
    expect(shownSrc(container)).toContain(encodeURIComponent(manifest.posters.default));
    rect.mockRestore();
  });

  it("mouse (kanvas): arah kursor dan dekat dikirim ke renderer, keluar jendela mengembalikannya", async () => {
    const h = { setHot: vi.fn(), setLook: vi.fn(), setScroll: vi.fn(), dispose: vi.fn() };
    start.mockImplementation(async (_c: HTMLCanvasElement, o: { onFirstFrame: () => void }) => { o.onFirstFrame(); return h; });
    const rect = box100();
    await mount();
    await move(100, 0);
    expect(h.setLook).toHaveBeenLastCalledWith(0.5, -0.5);
    expect(h.setHot).toHaveBeenLastCalledWith(true);
    await leave();
    expect(h.setLook).toHaveBeenLastCalledWith(0, 0);
    expect(h.setHot).toHaveBeenLastCalledWith(false);
    rect.mockRestore();
  });

  it("poster lain gagal dimuat: kembali ke poster idle, kotak tidak pernah kosong", async () => {
    vi.stubGlobal("WebGL2RenderingContext", undefined);
    const rect = box100();
    const { container } = await mount();
    await move(50, 50);
    const trumpet = [...container.querySelectorAll("img")].find((i) => i.getAttribute("src")?.includes(encodeURIComponent(manifest.posters.trumpet)))!;
    await act(async () => { trumpet.dispatchEvent(new Event("error")); });
    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(container.querySelector("img")?.className).toContain("opacity-100");
    rect.mockRestore();
  });

  it("poster gagal dimuat: tokoh SVG lama", async () => {
    vi.stubGlobal("matchMedia", media(true));
    const { container } = await mount();
    await act(async () => { container.querySelector("img")?.dispatchEvent(new Event("error")); });
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg [data-rig='herald']")).not.toBeNull();
  });
});

describe("herald-gl asli: material, lampu, dan pembersihan", () => {
  type Real = typeof import("@/components/landing/art/herald-gl");
  const real = () => vi.importActual<Real>("@/components/landing/art/herald-gl");

  it("badan tetap dua sisi seperti di GLB (panji dan bulu tipis tidak hilang); garis tetap MeshBasic", async () => {
    const T = await import("three");
    const { bodyOrOutline } = await real();
    const tex = new T.DataTexture(new Uint8Array([255]), 1, 1, T.RedFormat);
    const body = bodyOrOutline(new T.MeshStandardMaterial({ name: "M_herald_body", side: T.DoubleSide }), tex);
    expect(body).toBeInstanceOf(T.MeshToonMaterial);
    expect(body.side).toBe(T.DoubleSide);
    expect(bodyOrOutline(new T.MeshStandardMaterial({ name: "M_herald_body" }), tex).side).toBe(T.FrontSide);
    expect(bodyOrOutline(new T.MeshStandardMaterial({ name: "M_herald_outline" }), tex)).toBeInstanceOf(T.MeshBasicMaterial);
  });

  it("garis: tinta di tema terang, --line-strong di tema gelap (pengganti drop-shadow CSS di atas kanvas)", async () => {
    const T = await import("three");
    const { bodyOrOutline } = await real();
    const tex = new T.DataTexture(new Uint8Array([255]), 1, 1, T.RedFormat);
    const outline = () => (bodyOrOutline(new T.MeshStandardMaterial({ name: "M_herald_outline" }), tex) as InstanceType<typeof T.MeshBasicMaterial>).color.getHex();
    expect(outline()).toBe(0x292919);
    document.documentElement.classList.add("dark");
    document.documentElement.style.setProperty("--line-strong", "#7d7d6b");
    expect(outline()).toBe(0x7d7d6b);
    document.documentElement.classList.remove("dark");
    document.documentElement.style.removeProperty("--line-strong");
  });

  it("ambient + matahari = 1.0 di tiap kanal (sisi terang = warna token)", async () => {
    const { LIGHT_SUM } = await real();
    for (const c of LIGHT_SUM) expect(c).toBeCloseTo(1, 2);
  });

  /** Adegan GLB tiruan: dua mesh (badan, garis), tulang tolehan, dan setiap klip yang dipakai. */
  async function fixture() {
    const T = await import("three");
    const scene = new T.Group();
    const neck = new T.Bone(); neck.name = manifest.lookBones[1];
    const head = new T.Bone(); head.name = manifest.lookBones[0];
    scene.add(neck); neck.add(head);
    const geos = [new T.BoxGeometry(), new T.BoxGeometry()];
    scene.add(new T.Mesh(geos[0], new T.MeshStandardMaterial({ name: "M_herald_body", side: T.DoubleSide })));
    scene.add(new T.Mesh(geos[1], new T.MeshStandardMaterial({ name: "M_herald_outline" })));
    const animations = Object.values(CLIP).map((n) => new T.AnimationClip(n, 1, []));
    geos.forEach((g) => vi.spyOn(g, "dispose"));
    return { gltf: { scene, animations }, geos };
  }

  beforeEach(() => {
    vi.stubGlobal("IntersectionObserver", IO);
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => setTimeout(() => cb(performance.now()), 0));
  });
  afterEach(() => vi.unstubAllGlobals());

  const canvas = () => {
    const c = document.createElement("canvas");
    vi.spyOn(c, "getContext").mockReturnValue({} as RenderingContext);
    return c;
  };

  it("dispose asli: loop berhenti, listener dilepas, geometri, material, tekstur dibuang, konteks dilepas", async () => {
    const T = await import("three");
    const { startHerald } = await real();
    const { gltf, geos } = await fixture();
    gl.load = async () => gltf;
    const c = canvas();
    const offCanvas = vi.spyOn(c, "removeEventListener");
    const offDoc = vi.spyOn(document, "removeEventListener");
    const toon = vi.spyOn(T.MeshToonMaterial.prototype, "dispose");
    const basic = vi.spyOn(T.MeshBasicMaterial.prototype, "dispose");
    const tex = vi.spyOn(T.DataTexture.prototype, "dispose");
    const onFirstFrame = vi.fn();
    const h = await startHerald(c, { signal: new AbortController().signal, onFirstFrame, onLost: vi.fn() });
    const r = gl.renderers.at(-1)!;
    expect(onFirstFrame).toHaveBeenCalledTimes(1);
    expect(r.setAnimationLoop).toHaveBeenLastCalledWith(expect.any(Function));
    h.dispose();
    expect(r.setAnimationLoop).toHaveBeenLastCalledWith(null);
    expect(offCanvas).toHaveBeenCalledWith("webglcontextlost", expect.any(Function));
    expect(offDoc).toHaveBeenCalledWith("visibilitychange", expect.any(Function));
    for (const g of geos) expect(g.dispose).toHaveBeenCalled();
    expect(toon).toHaveBeenCalled();
    expect(basic).toHaveBeenCalled();
    expect(tex).toHaveBeenCalled();
    expect(r.dispose).toHaveBeenCalledTimes(1);
    expect(r.forceContextLoss).toHaveBeenCalledTimes(1);
    h.dispose();
    expect(r.forceContextLoss).toHaveBeenCalledTimes(1);
    [toon, basic, tex, offDoc].forEach((s) => s.mockRestore());
  });

  it("GLB selesai dimuat sesudah unmount (abort): model langsung dibuang, renderer dilepas, tidak ada frame", async () => {
    const { startHerald } = await real();
    const { gltf, geos } = await fixture();
    let finish: (v: unknown) => void = () => {};
    let called = false;
    gl.load = () => { called = true; return new Promise((res) => { finish = res; }); };
    const ac = new AbortController();
    const onFirstFrame = vi.fn();
    const run = startHerald(canvas(), { signal: ac.signal, onFirstFrame, onLost: vi.fn() });
    const r = gl.renderers.at(-1)!;
    await vi.waitFor(() => expect(called).toBe(true));
    ac.abort();
    expect(r.forceContextLoss).toHaveBeenCalledTimes(1);
    finish(gltf);
    await expect(run).rejects.toThrow("disposed");
    for (const g of geos) expect(g.dispose).toHaveBeenCalled();
    expect(onFirstFrame).not.toHaveBeenCalled();
    expect(r.render).not.toHaveBeenCalled();
    expect(r.forceContextLoss).toHaveBeenCalledTimes(1);
  });
});
