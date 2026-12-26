/** Lima slot lukisan latar landing. Berkasnya public/landing/painted/<slot>.webp; slot tanpa berkas tidak dirender. */
export const PAINTED_SLOTS = ["hero", "templates", "roles", "obs", "closing"] as const;
export type PaintedSlot = (typeof PAINTED_SLOTS)[number];
/** Tiga tokoh bertransparansi: public/landing/painted/chars/<nama>.webp. Tanpa berkas, tokoh tidak dirender. */
export const PAINTED_CHARS = ["yeet", "moderator", "owner"] as const;
export type PaintedChar = (typeof PAINTED_CHARS)[number];
/** Hanya tokoh badan penuh yang berdiri di tanah dan diberi bayangan kontak; potongan setengah badan dan bust memudar di bawah. */
export const GROUNDED: Record<PaintedChar, boolean> = { yeet: true, moderator: false, owner: false };
export type PaintedKey = PaintedSlot | PaintedChar;
export const paintedPath = (key: PaintedKey) => (key in CHAR_SET ? `/landing/painted/chars/${key}.webp` : `/landing/painted/${key}.webp`);
const CHAR_SET: Record<string, true> = Object.fromEntries(PAINTED_CHARS.map((c) => [c, true]));
/** Lukisan latar 16:9 dan sumbernya 1344 lebar (scripts/painted.mjs tidak memperbesar), jadi ukuran tetap dan layout tidak bergeser. */
export const PAINTED_SIZE = { width: 1344, height: 756 } as const;
/** Ukuran berkas tokoh setelah margin dipangkas dan dipotong (scripts/painted.mjs: Yeet penuh, moderator setengah badan, owner bust); dijaga tests/landing-painted.test.tsx. */
export const CHAR_SIZE: Record<PaintedChar, { width: number; height: number }> = {
  yeet: { width: 472, height: 1174 },
  moderator: { width: 507, height: 735 },
  owner: { width: 586, height: 458 },
};

/** Titik gradien scrim: [posisi dalam persen, kepekatan persen warna latar halaman]. */
export type Stop = readonly [number, number];
/**
 * Scrim di layar kecil: rata, kepekatan ini (semua teks satu kolom penuh). Di lg ke atas dipakai profil di bawah.
 * Hero paling pekat karena sisi kirinya ramai (rumah kayu) dan memuat judul.
 */
export const SCRIM_FLAT: Record<PaintedSlot, number> = { hero: 90, templates: 86, roles: 86, obs: 86, closing: 86 };
/**
 * Profil scrim di lg ke atas, sumbu x layar (lukisan menempel setinggi layar, lihat Painted). Tepi luar tidak memudar karena
 * di 1024-1279 px teks mulai ~24 px dari tepi. Pekat (86-90) di bawah kolom teks, jauh lebih ringan di sisi yang tidak berteks (bingkai produk, tokoh, ilustrasi) supaya lukisan terlihat.
 */
export const SCRIM_X: Record<PaintedSlot, readonly Stop[]> = {
  hero: [[0, 90], [40, 90], [70, 45], [100, 45]],
  templates: [[0, 86], [100, 86]],
  roles: [[0, 86], [100, 86]],
  obs: [[0, 86], [54, 86], [80, 45], [100, 45]],
  closing: [[0, 86], [48, 86], [82, 50], [100, 50]],
};
export type ScrimTheme = "light" | "dark";
/** Hero di tema gelap: sisi tanpa teks lebih ringan supaya lukisan terlihat (scrim gelap pada lukisan gelap hampir menghapusnya). */
export const SCRIM_X_DARK: Partial<Record<PaintedSlot, readonly Stop[]>> = {
  hero: [[0, 90], [40, 90], [70, 25], [100, 25]],
};
/**
 * Hero saja. Judul besar (teks besar, cukup 3:1) mendapat pita atas yang lebih ringan dari kolom paragraf; pita memudar
 * ke bawah. Profil x hero hanya berlaku di bawah judul (topeng HERO_MASK).
 */
export const SCRIM_Y_HERO: Record<ScrimTheme, readonly Stop[]> = {
  light: [[0, 80], [36, 80], [46, 0]],
  dark: [[0, 70], [36, 70], [46, 0]],
};
/** Topeng vertikal profil x hero: [posisi y %, persen terlihat]. */
export const HERO_MASK: readonly Stop[] = [[34, 0], [42, 100]];

const at = (stops: readonly Stop[], p: number) => {
  const v = p * 100;
  if (v <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    if (v <= stops[i][0]) {
      const [p0, a0] = stops[i - 1];
      const [p1, a1] = stops[i];
      return a0 + ((a1 - a0) * (v - p0)) / (p1 - p0);
    }
  }
  return stops[stops.length - 1][1];
};
const xStops = (slot: PaintedSlot, theme: ScrimTheme) => (theme === "dark" && SCRIM_X_DARK[slot]) || SCRIM_X[slot];

/** Kepekatan (0..1) di titik (x, y) layar, 0..1, gabungan lapisan seperti dirender CSS (alfa bertumpuk, warna sama). */
export function scrimAlpha(slot: PaintedSlot, x: number, y: number, theme: ScrimTheme = "light"): number {
  const ax = at(xStops(slot, theme), x) * (slot === "hero" ? at(HERO_MASK, y) / 100 : 1);
  const layers = [ax, ...(slot === "hero" ? [at(SCRIM_Y_HERO[theme], y)] : [])];
  return 1 - layers.reduce((k, a) => k * (1 - a / 100), 1);
}

const stopCss = (s: readonly Stop[]) => s.map(([p, a]) => `color-mix(in srgb, var(--bg) ${a}%, transparent) ${p}%`).join(", ");
/** Lapisan scrim gradien untuk lg ke atas: tiap lapisan satu elemen (gambar latar, topeng opsional). */
export const scrimLayers = (slot: PaintedSlot, theme: ScrimTheme): { image: string; mask?: string }[] => [
  { image: `linear-gradient(to right, ${stopCss(xStops(slot, theme))})`, ...(slot === "hero" ? { mask: `linear-gradient(to bottom, ${HERO_MASK.map(([p, a]) => `rgb(0 0 0 / ${a}%) ${p}%`).join(", ")})` } : {}) },
  ...(slot === "hero" ? [{ image: `linear-gradient(to bottom, ${stopCss(SCRIM_Y_HERO[theme])})` }] : []),
];
/** Semua lapisan satu tema sebagai teks (untuk tes). */
export const scrimCss = (slot: PaintedSlot, theme: ScrimTheme = "light") => scrimLayers(slot, theme).map((l) => l.image).join(", ");
