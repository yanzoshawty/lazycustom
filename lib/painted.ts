/** Lima slot lukisan latar landing. Berkasnya public/landing/painted/<slot>.webp; slot tanpa berkas tidak dirender. */
export const PAINTED_SLOTS = ["hero", "templates", "roles", "obs", "closing"] as const;
export type PaintedSlot = (typeof PAINTED_SLOTS)[number];
/** Semua lukisan dipasang 16:9 (scripts/painted.mjs), jadi ukuran tetap dan layout tidak bergeser saat dimuat. */
export const PAINTED_SIZE = { width: 1920, height: 1080 } as const;
/** Kepekatan scrim: persen warna latar halaman di atas lukisan. Dites WCAG AA terhadap lukisan terburuk. */
export const SCRIM_PERCENT = 90;
