// Dihasilkan oleh e2e/render-landing.js (npm run shots). Jangan diedit tangan.
export type ShotName = "hero" | `tpl-${string}`;

export const SHOTS: Record<ShotName, { src: string; width: number; height: number; rows?: readonly number[] }> = {
  "hero": { src: "/landing/hero.webp", width: 670, height: 730, rows: [0.268, 0.44, 0.675, 0.978] },
  "tpl-crystal": { src: "/landing/tpl-crystal.webp", width: 800, height: 1196 },
  "tpl-balon-krem": { src: "/landing/tpl-balon-krem.webp", width: 800, height: 1196 },
  "tpl-balon-arang": { src: "/landing/tpl-balon-arang.webp", width: 800, height: 1196 },
  "tpl-balon-hutan": { src: "/landing/tpl-balon-hutan.webp", width: 800, height: 1196 },
  "tpl-balon-senja": { src: "/landing/tpl-balon-senja.webp", width: 800, height: 1196 },
  "tpl-manga": { src: "/landing/tpl-manga.webp", width: 800, height: 1196 },
  "tpl-balon-salju": { src: "/landing/tpl-balon-salju.webp", width: 800, height: 1196 },
};
