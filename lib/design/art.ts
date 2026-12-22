import type { ArtId } from "./model";

/**
 * Art bawaan untuk dekorasi "art": kucing yang mengintip dari tepi atas bubble, digambar sendiri sebagai SVG.
 * Kepala di atas, dua kaki depan di bawah yang menempel di tepi bubble. Tiap varian dipakai untuk satu peran
 * (warna bulu dan aksesori beda), jadi peran terbaca dari bentuk, bukan hanya warna nama.
 *
 * SVG sengaja tanpa tanda kurung dan tanpa satuan px: url() di CSS keluaran dilewati oleh scaleLengths
 * hanya sampai tanda kurung tutup pertama.
 */

interface CatLook {
  fur: string;
  dark: string;
  inner: string;
  /** Tambahan di atas kepala atau leher. */
  extra: string;
  /** Warna mata, mulut, dan jari. Bawaannya tinta gelap; kucing hitam memakai warna terang. */
  face?: string;
}

const INK = "#2A1F1A";
// Aksesori memakai palet template Kucing (zaitun merek, oker redup dekat tinta cokelat), bukan warna baru.
const OLIVE = "#6E8B3D";
const OCHRE = "#B08A36";

function cat({ fur, dark, inner, extra, face = INK }: CatLook): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
    // telinga
    `<path d="M14 30 L17 9 L29 22 Z" fill="${fur}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` +
    `<path d="M50 30 L47 9 L35 22 Z" fill="${fur}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` +
    `<path d="M18 24 L19 15 L25 21 Z" fill="${inner}"/>` +
    `<path d="M46 24 L45 15 L39 21 Z" fill="${inner}"/>` +
    // kepala
    `<ellipse cx="32" cy="34" rx="20" ry="16" fill="${fur}" stroke="${INK}" stroke-width="2.4"/>` +
    // corak di dahi
    `<path d="M27 20 L29 27 M32 19 L32 27 M37 20 L35 27" stroke="${dark}" stroke-width="2.6" stroke-linecap="round"/>` +
    // mata tertutup senang, hidung, mulut
    `<path d="M21 34 Q24.5 30.5 28 34" fill="none" stroke="${face}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<path d="M36 34 Q39.5 30.5 43 34" fill="none" stroke="${face}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<path d="M30 38 L34 38 L32 40.5 Z" fill="${inner}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>` +
    `<path d="M32 40.5 Q29.5 43.5 27.5 41.5 M32 40.5 Q34.5 43.5 36.5 41.5" fill="none" stroke="${face}" stroke-width="1.6" stroke-linecap="round"/>` +
    // pipi
    `<ellipse cx="20.5" cy="39.5" rx="3" ry="1.8" fill="${inner}" opacity="0.8"/>` +
    `<ellipse cx="43.5" cy="39.5" rx="3" ry="1.8" fill="${inner}" opacity="0.8"/>` +
    extra +
    // kaki depan yang menempel di tepi bubble
    `<ellipse cx="21" cy="54" rx="7.5" ry="6" fill="${fur}" stroke="${INK}" stroke-width="2.4"/>` +
    `<ellipse cx="43" cy="54" rx="7.5" ry="6" fill="${fur}" stroke="${INK}" stroke-width="2.4"/>` +
    `<path d="M18 57 L18 54 M21.5 58 L21.5 54.5 M40 57 L40 54 M43.5 58 L43.5 54.5" stroke="${face}" stroke-width="1.5" stroke-linecap="round"/>` +
    `</svg>`
  );
}

const SVG: Record<ArtId, string> = {
  // Viewer: kucing oranye.
  "cat-ginger": cat({ fur: "#F2A65A", dark: "#C4672A", inner: "#F7B9C4", extra: "" }),
  // Member: kucing belang tiga dengan hati zaitun di pipi.
  "cat-calico": cat({
    fur: "#FFF4E6",
    dark: "#8A5A3C",
    inner: "#F49AB0",
    extra:
      `<path d="M45 25 Q52 26 51 35 Q46 33 45 25 Z" fill="#E0833C"/>` +
      `<path d="M50 44 C50 41.5 53.5 41.5 53.5 44 C53.5 41.5 57 41.5 57 44 C57 46.5 53.5 48.5 53.5 49.5 C53.5 48.5 50 46.5 50 44 Z" fill="${OLIVE}" stroke="${INK}" stroke-width="1.2"/>`,
  }),
  // Moderator: kucing abu dengan kalung zaitun dan lencana oker.
  "cat-gray": cat({
    fur: "#B9C0CB",
    dark: "#6B7380",
    inner: "#F2B3C0",
    extra: `<path d="M17 46 Q32 52 47 46" fill="none" stroke="${OLIVE}" stroke-width="3.4" stroke-linecap="round"/><circle cx="32" cy="50" r="3.2" fill="${OCHRE}" stroke="${INK}" stroke-width="1.2"/>`,
  }),
  // Owner: kucing hitam dengan mahkota oker.
  "cat-crown": cat({
    fur: "#3A3340",
    dark: "#1E1A22",
    inner: "#F28AA6",
    face: "#FFF4E4",
    extra: `<path d="M23 14 L25 5 L29.5 10 L32 3 L34.5 10 L39 5 L41 14 Z" fill="${OCHRE}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`,
  }),
};

/** Warna bulu, kulit telinga, hidung, dan garis: warna ilustrasi yang boleh di luar palet template. Aksesori tidak termasuk. */
export const ART_FUR_COLORS: readonly string[] = ["#2A1F1A", "#F2A65A", "#C4672A", "#F7B9C4", "#FFF4E6", "#8A5A3C", "#F49AB0", "#E0833C", "#B9C0CB", "#6B7380", "#F2B3C0", "#3A3340", "#1E1A22", "#F28AA6", "#FFF4E4"];

/** Semua warna hex di SVG art, untuk tes palet. */
export function artColors(id: ArtId): string[] {
  return [...new Set(SVG[id].match(/#[0-9A-F]{6}/gi) ?? [])].map((c) => c.toUpperCase());
}

/** data URI SVG siap dipakai di url("..."). Tanda kurung ikut di-encode supaya url() tidak terputus. */
export function artUrl(id: ArtId): string {
  return "data:image/svg+xml," + encodeURIComponent(SVG[id]).replace(/\(/g, "%28").replace(/\)/g, "%29");
}

export const ART_LABEL: Record<ArtId, string> = {
  "cat-ginger": "Kucing oranye",
  "cat-calico": "Kucing belang tiga",
  "cat-gray": "Kucing abu berkalung",
  "cat-crown": "Kucing bermahkota",
};
