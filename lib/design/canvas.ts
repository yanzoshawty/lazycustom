import type { Design } from "./model";

export const CANVAS_PRESETS = {
  portrait: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
  landscape: { width: 1920, height: 1080 },
} as const;

export type CanvasPreset = "portrait" | "square" | "landscape" | "custom";

export const CANVAS_LIMITS = { minW: 200, maxW: 3840, minH: 100, maxH: 3840 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Size = { width: number; height: number };

/** Lebar baris dan lebar acuan bawaan. Di canvas lebar kolom chat menyempit, dan huruf memakai acuan yang lebih besar supaya tidak ikut raksasa. */
const ROW_DEFAULTS = {
  tall: { maxWidth: 100, refWidth: 400 },
  wide: { maxWidth: 40, refWidth: 1000 },
} as const;

const presetOf = ({ width, height }: Size) =>
  (Object.keys(CANVAS_PRESETS) as Array<keyof typeof CANVAS_PRESETS>).find((k) => CANVAS_PRESETS[k].width === width && CANVAS_PRESETS[k].height === height);

/** Undefined untuk ukuran kustom: tidak punya nilai bawaan sendiri. */
function shapeOf(size: Size): keyof typeof ROW_DEFAULTS | undefined {
  const preset = presetOf(size);
  return preset && (preset === "landscape" ? "wide" : "tall");
}

/** Pasang canvas. Bila bentuknya berganti, nilai baris yang masih bawaan bentuk lain ikut berganti; nilai buatan user dibiarkan. */
function withCanvas(d: Design, canvas: Design["canvas"]): Design {
  const shape = shapeOf(canvas);
  if (!shape || shape === shapeOf(d.canvas)) return { ...d, canvas };
  const from = ROW_DEFAULTS[shape === "wide" ? "tall" : "wide"];
  const to = ROW_DEFAULTS[shape];
  const maxWidth = d.row.maxWidth === from.maxWidth ? to.maxWidth : d.row.maxWidth;
  const refWidth = d.row.refWidth === from.refWidth ? to.refWidth : d.row.refWidth;
  // Objek baris yang sama memberi tahu pemanggil bahwa hanya ukurannya yang berganti.
  const same = maxWidth === d.row.maxWidth && refWidth === d.row.refWidth;
  return { ...d, canvas, row: same ? d.row : { ...d.row, maxWidth, refWidth } };
}

export function applyCanvasPreset(d: Design, preset: Exclude<CanvasPreset, "custom">): Design {
  return withCanvas(d, { ...d.canvas, preset, ...CANVAS_PRESETS[preset] });
}

/** Gaya template di canvas milik `prev`. Lebar baris dan lebar acuan yang diubah user dari bawaan canvas itu ikut dibawa. */
export function keepCanvas(styled: Design, prev: Design): Design {
  const next = withCanvas(styled, prev.canvas);
  const shape = shapeOf(prev.canvas);
  const keep = (k: "maxWidth" | "refWidth") => (shape && prev.row[k] === ROW_DEFAULTS[shape][k] ? next.row[k] : prev.row[k]);
  return { ...next, row: { ...next.row, maxWidth: keep("maxWidth"), refWidth: keep("refWidth") } };
}

const size = (v: number, lo: number, hi: number, prev: number) => (typeof v !== "number" || Number.isNaN(v) ? prev : clamp(Math.round(v), lo, hi));

export function setCanvasSize(d: Design, width: number, height: number): Design {
  const w = size(width, CANVAS_LIMITS.minW, CANVAS_LIMITS.maxW, d.canvas.width);
  const h = size(height, CANVAS_LIMITS.minH, CANVAS_LIMITS.maxH, d.canvas.height);
  return withCanvas(d, { ...d.canvas, preset: presetOf({ width: w, height: h }) ?? "custom", width: w, height: h });
}

export function fitScale(avail: { w: number; h: number }, size: { w: number; h: number }): number {
  const ok = (n: number) => n > 0 && Number.isFinite(n);
  if (!ok(avail.w) || !ok(avail.h) || !ok(size.w) || !ok(size.h)) return 1;
  return clamp(Math.min(avail.w / size.w, avail.h / size.h), 0.02, 1);
}

/** Ukuran huruf pesan di layar (px) saat preview di-zoom ke pesan. */
const READABLE = { min: 12, max: 18 } as const;

/** Skala untuk layar sempit: selebar layar selama huruf pesan terbaca, tidak pernah lebih kecil dari seluruh canvas. */
export function messageScale(avail: { w: number; h: number }, size: { w: number; h: number }, textPx: number): number {
  const readable = clamp(avail.w / size.w, READABLE.min / textPx, READABLE.max / textPx);
  return clamp(readable, fitScale(avail, size), 1);
}
