import type { Decoration, Design } from "@/lib/design/model";
import { designFromTemplate } from "@/lib/design/templates";

/**
 * Desain uji yang tidak bergantung pada tampilan template tertentu: bubble pekat dengan gradient border dan glow,
 * font Google, tanpa animasi elemen dan tanpa bubble peran. Tes generator CSS memakai ini supaya tidak ikut rusak
 * saat template didesain ulang.
 */
export const RING: Decoration = { id: "ring-aaaa", kind: "gradient-border", width: 1, color: "#8FE9FF", color2: "#FF9AD5", angle: 120, opacity: 90 };
export const GLOW: Decoration = { id: "glow-aaaa", kind: "glow", color: "#FF8FC8", blur: 18, spread: 0, opacity: 22 };

export function ringedDesign(): Design {
  const d = designFromTemplate("plain");
  d.font = "dm-sans";
  d.bubble = {
    ...d.bubble,
    show: true,
    fill: { mode: "gradient", color: "#1E2440", color2: "#2A1B3D", angle: 135, opacity: 86 },
    radius: 18,
    padding: 12,
    decorations: [{ ...RING }, { ...GLOW }],
  };
  for (const k of ["superChat", "membership", "sticker"] as const) d[k].surface = { ...d[k].surface, decorations: [{ ...RING }] };
  return d;
}
