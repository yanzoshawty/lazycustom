/**
 * Mesin keadaan pembawa pengumuman 3D, tanpa GL: dipakai renderer Three.js (bobot klip) dan cadangan poster DOM
 * (poster dengan bobot terbesar). Semua fungsi murni supaya bisa dites tanpa WebGL.
 */

/** Jalur tampilan: "gl" kanvas 3D, "poster" set poster yang berganti, "static" poster diam (gerak minimal). */
export type HeraldMode = "gl" | "poster" | "static";

export type HeraldEnv = {
  reducedMotion: boolean;
  /** Mouse atau trackpad (hover + pointer halus). */
  finePointer: boolean;
  saveData: boolean;
  webgl2: boolean;
  cores?: number;
  memory?: number;
};

/**
 * Gerak minimal selalu poster diam; hemat data, perangkat lemah, tanpa WebGL2, atau layar sentuh tanpa mouse memakai
 * set poster. Layar sentuh: tokoh hanya ~120 px dan tanpa reaksi kursor, sedangkan kanvas berarti ~490 KB unduhan
 * (chunk three + GLB) dan ~0.5 detik CPU di ponsel menengah (diukur, laporan Task 16); set poster memberi pose yang sama.
 */
export function heraldMode(env: HeraldEnv): HeraldMode {
  if (env.reducedMotion) return "static";
  const lowEnd = (env.cores !== undefined && env.cores <= 2) || (env.memory !== undefined && env.memory <= 2);
  if (env.saveData || lowEnd || !env.webgl2 || !env.finePointer) return "poster";
  return "gl";
}

/** Keadaan browser saat ini untuk heraldMode (dibaca sekali saat hero mendekat). */
export function readHeraldEnv(): HeraldEnv {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  return {
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
    finePointer: matchMedia("(pointer: fine) and (hover: hover)").matches,
    saveData: nav.connection?.saveData === true,
    webgl2: typeof WebGL2RenderingContext !== "undefined",
    cores: nav.hardwareConcurrency || undefined,
    memory: nav.deviceMemory,
  };
}

/** Sama dengan FINE_POINTER di ../motion (dites); disalin supaya modul ini tidak berbagi impor dengan first load. */
export const FINE_POINTER_QUERY = "(prefers-reduced-motion: no-preference) and (pointer: fine) and (hover: hover)";

/**
 * Kemajuan scroll hero 0..1, setara ScrollTrigger start "clamp(top 70%)" end "top 8%" pada kotak: mulai saat
 * atas kotak di 70% layar (atau di scroll 0 bila sudah lewat), selesai saat atas kotak di 8% layar (di bawah nav
 * yang menempel), jadi ketiga pose (idle, membaca, menyodorkan) terlihat utuh sebelum kepala keluar layar.
 * top = getBoundingClientRect().top, vh = tinggi layar, y = scrollY.
 */
export function scrollProgress(top: number, vh: number, y: number): number {
  const docTop = top + y;
  const start = Math.max(0, docTop - 0.7 * vh);
  const end = Math.max(start + 1, docTop - 0.08 * vh);
  return clamp01((y - start) / (end - start));
}

/** Selesai sesudah event load dan satu periode idle (paling lama 3 detik); ditolak bila dibatalkan. */
export function idleAfterLoad(signal: AbortSignal): Promise<void> {
  return new Promise((res, rej) => {
    let idle = 0, timer = 0;
    const done = () => (signal.aborted ? rej(new Error("aborted")) : res());
    const go = () => {
      if (typeof requestIdleCallback === "function") idle = requestIdleCallback(done, { timeout: 3000 });
      else timer = window.setTimeout(done, 200);
    };
    // Dibatalkan: lepas listener dan callback yang tertunda, lalu tolak sekali.
    signal.addEventListener("abort", () => {
      removeEventListener("load", go);
      if (idle) cancelIdleCallback(idle);
      clearTimeout(timer);
      rej(new Error("aborted"));
    }, { once: true });
    if (signal.aborted) return rej(new Error("aborted"));
    if (document.readyState === "complete") go();
    else addEventListener("load", go, { once: true });
  });
}

/** Nama klip di herald.glb yang dipakai mesin keadaan (dites ada di GLB dan manifest). */
export const CLIP = {
  idle: "idle",
  raise: "trumpet_raise",
  hold: "trumpet_hold",
  scroll: "scroll_hold",
  present: "present_hold",
} as const;

export type Weights = { idle: number; scroll: number; present: number; trumpet: number };

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);

/**
 * Bobot klip dari kemajuan scroll hero p (0..1) dan bobot terompet h (0..1). Paruh pertama scroll memudar idle
 * ke membaca perkamen, paruh kedua membaca ke menyodorkan; terompet (kursor dekat) menimpa semuanya sebesar h.
 * Jumlah bobot selalu 1.
 */
export function heraldWeights(p: number, h: number): Weights {
  const s = clamp01(p);
  const t = clamp01(h);
  const [a, b, c] = s < 0.5 ? [1 - 2 * s, 2 * s, 0] : [0, 2 - 2 * s, 2 * s - 1];
  return { idle: a * (1 - t), scroll: b * (1 - t), present: c * (1 - t), trumpet: t };
}

/** Poster untuk cadangan DOM: klip dengan bobot terbesar (seri dimenangkan urutan idle, scroll, present, trumpet). */
export function posterFor(w: Weights): keyof Weights {
  let best: keyof Weights = "idle";
  for (const k of ["scroll", "present", "trumpet"] as const) if (w[k] > w[best]) best = k;
  return best;
}

/** Durasi memudar ke terompet dan kembali (detik), dari brief. */
export const FADE_S = 0.3;
/** Batas tolehan kepala/leher ke kursor (derajat). */
export const LOOK_MAX_DEG = 8;

/** Bobot terompet satu langkah menuju target, linear dalam FADE_S detik. */
export function stepHot(h: number, hot: boolean, dt: number): number {
  const d = Math.max(0, dt) / FADE_S;
  return hot ? Math.min(1, h + d) : Math.max(0, h - d);
}

/** Sudut tolehan (derajat) dari posisi kursor relatif art (-1..1), selalu dalam +-LOOK_MAX_DEG. */
export function lookDeg(v: number): number {
  const n = Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0;
  return n * LOOK_MAX_DEG;
}

/** Peredaman eksponensial yang tidak bergantung laju frame (lambda besar = lebih cepat). */
export function damp(from: number, to: number, lambda: number, dt: number): number {
  return to + (from - to) * Math.exp(-lambda * Math.max(0, dt));
}

/**
 * Langkah terompet: saat mulai panas (h naik dari 0) trumpet_raise diputar dari awal, sesudah selesai diganti
 * trumpet_hold (raise berakhir tepat di frame 0 hold). Saat h kembali 0, keadaan direset untuk lain kali.
 */
export type TrumpetState = { phase: "off" | "raise" | "hold"; t: number };
export function stepTrumpet(s: TrumpetState, h: number, dt: number, raiseDur: number): TrumpetState {
  if (h <= 0) return { phase: "off", t: 0 };
  if (s.phase === "off") return { phase: "raise", t: 0 };
  if (s.phase === "raise") {
    const t = s.t + Math.max(0, dt);
    return t >= raiseDur ? { phase: "hold", t: t - raiseDur } : { phase: "raise", t };
  }
  return { phase: "hold", t: s.t + Math.max(0, dt) };
}
