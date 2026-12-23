/** Lima slot lukisan latar landing. Berkasnya public/landing/painted/<slot>.webp; slot tanpa berkas tidak dirender. */
export const PAINTED_SLOTS = ["hero", "templates", "roles", "obs", "closing"] as const;
export type PaintedSlot = (typeof PAINTED_SLOTS)[number];
/** Tiga tokoh bertransparansi: public/landing/painted/chars/<nama>.webp. Tanpa berkas, tokoh tidak dirender. */
export const PAINTED_CHARS = ["yeet", "moderator", "owner"] as const;
export type PaintedChar = (typeof PAINTED_CHARS)[number];
export type PaintedKey = PaintedSlot | PaintedChar;
export const paintedPath = (key: PaintedKey) => (key in CHAR_SET ? `/landing/painted/chars/${key}.webp` : `/landing/painted/${key}.webp`);
const CHAR_SET: Record<string, true> = Object.fromEntries(PAINTED_CHARS.map((c) => [c, true]));
/** Lukisan latar 16:9 dan sumbernya 1344 lebar (scripts/painted.mjs tidak memperbesar), jadi ukuran tetap dan layout tidak bergeser. */
export const PAINTED_SIZE = { width: 1344, height: 756 } as const;
/** Tokoh 2:3 (560x840). */
export const CHAR_SIZE = { width: 560, height: 840 } as const;
/**
 * Kepekatan scrim: persen warna latar halaman di atas lukisan. Dites WCAG AA terhadap piksel nyata tiap lukisan
 * dan terhadap lukisan terburuk. Hero paling pekat karena sisi kirinya ramai (rumah kayu) dan memuat judul.
 */
export const SCRIM_PERCENT: Record<PaintedSlot, number> = { hero: 92, templates: 86, roles: 86, obs: 86, closing: 86 };
