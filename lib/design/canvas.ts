import type { Design } from "./model";

export const CANVAS_PRESETS = {
  portrait: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
  landscape: { width: 1920, height: 1080 },
} as const;

export type CanvasPreset = "portrait" | "square" | "landscape" | "custom";

export const CANVAS_LIMITS = { minW: 200, maxW: 3840, minH: 100, maxH: 3840 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function applyCanvasPreset(d: Design, preset: Exclude<CanvasPreset, "custom">): Design {
  const { width, height } = CANVAS_PRESETS[preset];
  // Hanya pasangan bawaan (100 <-> 40) yang diganti; nilai buatan user dibiarkan.
  let maxWidth = d.row.maxWidth;
  if (preset === "landscape" && maxWidth === 100) maxWidth = 40;
  else if (preset !== "landscape" && maxWidth === 40) maxWidth = 100;
  return { ...d, canvas: { ...d.canvas, preset, width, height }, row: maxWidth === d.row.maxWidth ? d.row : { ...d.row, maxWidth } };
}

const size = (v: number, lo: number, hi: number, prev: number) => (typeof v !== "number" || Number.isNaN(v) ? prev : clamp(Math.round(v), lo, hi));

export function setCanvasSize(d: Design, width: number, height: number): Design {
  const w = size(width, CANVAS_LIMITS.minW, CANVAS_LIMITS.maxW, d.canvas.width);
  const h = size(height, CANVAS_LIMITS.minH, CANVAS_LIMITS.maxH, d.canvas.height);
  const match = (Object.keys(CANVAS_PRESETS) as Array<keyof typeof CANVAS_PRESETS>).find(
    (k) => CANVAS_PRESETS[k].width === w && CANVAS_PRESETS[k].height === h,
  );
  return { ...d, canvas: { ...d.canvas, preset: match ?? "custom", width: w, height: h } };
}

export function fitScale(avail: { w: number; h: number }, size: { w: number; h: number }): number {
  const ok = (n: number) => n > 0 && Number.isFinite(n);
  if (!ok(avail.w) || !ok(avail.h) || !ok(size.w) || !ok(size.h)) return 1;
  return clamp(Math.min(avail.w / size.w, avail.h / size.h), 0.05, 1);
}
