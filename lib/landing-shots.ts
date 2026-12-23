// Dihasilkan oleh e2e/render-landing.js (npm run shots). Jangan diedit tangan.
export type ShotName = "hero" | `tpl-${string}`;

export const SHOTS: Record<ShotName, { src: string; width: number; height: number; rows?: readonly number[] }> = {
  "hero": { src: "/landing/hero.webp", width: 840, height: 928, rows: [0.264, 0.437, 0.676, 0.983] },
  "tpl-crystal": { src: "/landing/tpl-crystal.webp", width: 800, height: 1184 },
  "tpl-window": { src: "/landing/tpl-window.webp", width: 800, height: 1184 },
  "tpl-terminal": { src: "/landing/tpl-terminal.webp", width: 800, height: 1184 },
  "tpl-clock": { src: "/landing/tpl-clock.webp", width: 800, height: 1184 },
  "tpl-mascot": { src: "/landing/tpl-mascot.webp", width: 800, height: 1184 },
  "tpl-sticky": { src: "/landing/tpl-sticky.webp", width: 800, height: 1184 },
  "tpl-ticket": { src: "/landing/tpl-ticket.webp", width: 800, height: 1184 },
  "tpl-comic": { src: "/landing/tpl-comic.webp", width: 800, height: 1184 },
  "tpl-plain": { src: "/landing/tpl-plain.webp", width: 800, height: 1184 },
};
