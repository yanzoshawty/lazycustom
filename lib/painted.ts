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
/** Ukuran berkas tokoh setelah margin transparan dipangkas (scripts/painted.mjs); dijaga tests/landing-painted.test.tsx. */
export const CHAR_SIZE: Record<PaintedChar, { width: number; height: number }> = {
  yeet: { width: 472, height: 1174 },
  moderator: { width: 507, height: 1185 },
  owner: { width: 586, height: 1145 },
};

/** Titik gradien scrim: [posisi dalam persen, kepekatan persen warna latar halaman]. */
export type Stop = readonly [number, number];
/**
 * Scrim di layar kecil: rata, kepekatan ini (semua teks satu kolom penuh). Di lg ke atas dipakai profil di bawah.
 * Hero paling pekat karena sisi kirinya ramai (rumah kayu) dan memuat judul.
 */
export const SCRIM_FLAT: Record<PaintedSlot, number> = { hero: 90, templates: 86, roles: 86, obs: 86, closing: 86 };
/**
 * Profil scrim di lg ke atas, sumbu x layar (lukisan menempel setinggi layar, lihat Painted). Pekat (86-90) di bawah kolom
 * teks, jauh lebih ringan di sisi yang tidak berteks (bingkai produk, tokoh, ilustrasi) supaya lukisan terlihat.
 */
export const SCRIM_X: Record<PaintedSlot, readonly Stop[]> = {
  hero: [[0, 90], [40, 90], [70, 45], [100, 45]],
  templates: [[0, 60], [6, 86], [94, 86], [100, 60]],
  roles: [[0, 60], [6, 86], [94, 86], [100, 60]],
  obs: [[0, 60], [6, 86], [54, 86], [80, 45], [100, 45]],
  closing: [[0, 60], [6, 86], [48, 86], [82, 50], [100, 50]],
};
/** Hero saja: pita atas pekat di bawah judul yang melebar sampai 80% layar, lalu memudar ke bawah. */
export const SCRIM_Y_HERO: readonly Stop[] = [[0, 90], [34, 90], [48, 0]];

/** Kepekatan (0..1) di titik (x, y) layar, 0..1, gabungan lapisan seperti dirender CSS (alfa bertumpuk, warna sama). */
export function scrimAlpha(slot: PaintedSlot, x: number, y: number): number {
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
  const layers = [at(SCRIM_X[slot], x), ...(slot === "hero" ? [at(SCRIM_Y_HERO, y)] : [])];
  return 1 - layers.reduce((k, a) => k * (1 - a / 100), 1);
}

const stopCss = (s: readonly Stop[]) => s.map(([p, a]) => `color-mix(in srgb, var(--bg) ${a}%, transparent) ${p}%`).join(", ");
/** Nilai `background-image` scrim gradien untuk lg ke atas (tanpa tanda kurung luar). */
export const scrimCss = (slot: PaintedSlot) =>
  [`linear-gradient(to right, ${stopCss(SCRIM_X[slot])})`, ...(slot === "hero" ? [`linear-gradient(to bottom, ${stopCss(SCRIM_Y_HERO)})`] : [])].join(", ");
