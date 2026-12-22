import type { ArtId, Design, Surface } from "./model";

/**
 * Art bawaan untuk dekorasi "art": maskot yang menempel di tepi atas bubble, digambar sendiri sebagai SVG.
 * Empat keluarga (kucing, merpati pos, kepiting pertapa, tokek), masing-masing empat peran. Peran dibedakan
 * lewat aksesori yang sama di semua keluarga: member cincin zaitun, moderator topi zaitun, owner mahkota oker.
 *
 * Kotak 64x64: tepi bubble ada di y=56 (template memasang art dengan offsetY -56 pada ukuran 64), jadi yang
 * masuk ke bubble hanya cakar, kaki, atau ekor yang mencengkeram tepi. Semua maskot menghadap kiri bawah,
 * ke arah teks pesan.
 *
 * SVG sengaja tanpa tanda kurung dan tanpa satuan px: url() di CSS keluaran dilewati oleh scaleLengths
 * hanya sampai tanda kurung tutup pertama.
 */

// Palet template Maskot: tinta cokelat, krem, zaitun, oker.
const INK = "#3A2A20";
const CREAM = "#FFF4E4";
const OLIVE = "#6E8B3D";
const OCHRE = "#B08A36";
/** Satu-satunya warna di luar nada tubuh keluarga yang boleh dipakai art. */
export const ART_PALETTE: readonly string[] = [INK, CREAM, OLIVE, OCHRE];

export const ART_FAMILIES = ["cat", "pigeon", "crab", "gecko"] as const;
export type ArtFamily = (typeof ART_FAMILIES)[number];
const ROLES = ["viewer", "member", "moderator", "owner"] as const;
type Role = (typeof ROLES)[number];

export const ART_FAMILY_LABEL: Record<ArtFamily, string> = { cat: "Kucing", pigeon: "Merpati pos", crab: "Kepiting pertapa", gecko: "Tokek" };

/** Nada tubuh tiap keluarga (dasar, bayangan, sorot): satu warna alami yang diredam. Selain ini hanya palet template. */
export const ART_BODY_TONES: Record<ArtFamily, readonly [string, string, string]> = {
  cat: ["#B98A5E", "#8C6440", "#DDBB94"],
  pigeon: ["#8D959C", "#656C74", "#C3C8CC"],
  crab: ["#B0674C", "#7E4836", "#D49C80"],
  gecko: ["#7E9096", "#56656B", "#AEBDC1"],
};

const fill = (d: string, f: string, extra = "") => `<path d="${d}" fill="${f}"${extra}/>`;
const flat = (d: string, f: string) => fill(d, f, ` stroke="none"`);
const line = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
/** Garis tebal berwarna dengan tepi tinta (ekor, kaki, tangkai mata). */
const limb = (d: string, c: string, w: number) => line(d, INK, w + 2) + line(d, c, w);
/** Titik bulat: ruas nol dengan ujung bulat, jauh lebih pendek dari circle. */
const dots = (pts: string, c: string, size: number) => line(pts.replace(/(-?[\d.]+) (-?[\d.]+)/g, "M$1 $2h0"), c, size);

const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;

/** Topi pet zaitun dengan pelindung ke kiri (ke arah teks); x,y = sudut kiri bawah kubah. */
const cap = (x: number, y: number) => fill(`M${x} ${y}c1-7 14-8 17-1zm1 0-8 2c0 1.5 5 1.5 9 0`, OLIVE, ` stroke-width="1.5"`);
/** Mahkota oker kecil; x,y = sudut kiri bawah. */
const crown = (x: number, y: number) => fill(`M${x} ${y}l-1-8 4 4 3-6 3 6 4-3v7z`, OCHRE, ` stroke-width="1.5"`);

/** Kucing warung: bersandar di tepi seperti di bingkai jendela, kepala tiga perempat, kelopak setengah turun, telinga bertakik. */
function cat(role: Role): string {
  const [fur, shade, light] = ART_BODY_TONES.cat;
  return svg(
    limb("M48 50c9-1 13 5 10 10-1.5 2.5-4.5 2-4-1", fur, 4) +
      fill("M14 56c0-16 8-26 22-26 12 0 18 10 18 26z", fur) +
      flat("M53 55c0-9-2-15-6-18 1 7-1 14-7 18z", shade) +
      line("M38 33l-1 5M45 35l-2 5M50 41l-4 3", shade, 2) +
      line("M27 33c4-1.5 8-2 12-1.5", light, 2) +
      fill("M23 53c.5-3 3.5-4 6-3.5s4.5 2.5 4 5l-.5 2.5c-.5 2.5-2.5 3.5-5 3s-5-2.5-4.5-5z", fur) +
      fill("M6 52c1-3 5-4 8-3.5 3 .5 5 3 4.5 6l-1 5c-.5 3-3 4-6 3.5s-5-2.5-4.5-5.5z", fur) +
      line("M9 60.5l-.3 2M12.5 61l-.2 2M26 58.5v1.8M29.5 58.8v1.8", INK, 1.2) +
      fill("M7 31 5 16l11 6z", fur) +
      flat("M8.5 27 8 20l5 3.5z", shade) +
      fill("M22 23l5-10 2.5 3.5 3-3 2 15z", fur) +
      fill("M5 37c-1-8 5-15 15-15 8 0 14 5 14 12 0 8-6 13-15 13-7 0-13-3-14-10z", fur) +
      flat("M8 42c3 4 7 5 11 5 7 0 12-3 14-7-6 3-19 4-25 2z", shade) +
      line("M17 24.5l1 4M21 23.5v5M25 24.5l-1 4", shade, 1.6) +
      flat("M8 40c0-2.5 2.5-3.5 5-3.5s5 1 5 3.5-2.5 3.5-5 3.5-5-1-5-3.5z", light) +
      fill("M8.5 33h6c-1 3.8-5 3.8-6 0zm9.5-.4 9 .5c-1.4 4.2-7.6 4.2-9-.5z", OLIVE, ` stroke-width="1.2"`) +
      line("M9.6 34.2v1.4M19.6 34v1.8", INK, 2) +
      line("M8 33.4l7-.6M17.4 32.4l10 .8", INK, 2.2) +
      fill("M10.5 38.2h3.4l-1.7 1.8z", INK, ` stroke-width="1"`) +
      line("M12.2 40q1 1.8 3 1.2M9 40.2 1 39M9 41.6l-7 2.5M17 40l9-1M17 41.6l8 2", INK, 0.9) +
      (role === "member" ? line("M8 46.5q11 4 22-1", OLIVE, 3) + dots("19 49.5", INK, 5.4) + dots("19 49.5", OLIVE, 3.6) : "") +
      (role === "moderator" ? cap(10, 24) : "") +
      (role === "owner" ? crown(11, 23) : ""),
  );
}

/** Merpati pos tua: berdiri menyamping di tepi, dada membusung, surat terlipat di paruh, jari mencengkeram tepi. */
function pigeon(role: Role): string {
  const [body, shade, light] = ART_BODY_TONES.pigeon;
  return svg(
    // Ekor mengembang tiga bulu, ujung bergaris gelap.
    fill("M41 42 50 24q3-1 4 2 3-1 4 3 3 0 3 4L47 46z", shade) +
      line("M44 41l10-15M45.5 44l12.5-15", INK, 1.2) +
      line("M50 24q3-1 4 2 3-1 4 3 3 0 3 4", INK, 3) +
      limb("M24 50l-1 6.5M31 51l.5 5.5", OCHRE, 2) +
      limb("M23 56.5l-3 4m3-4 .5 5m-.5-5 3 4M31.5 56.5l-2 4m2-4 .5 5m-.5-5 3 4", OCHRE, 1.6) +
      fill("M13 35c0-9 8-12 16-10 11 2 21 7 20 17-1 8-11 12-21 11-9-1-15-9-15-18z", body) +
      flat("M15 43c4 8 12 11 21 11-8-4-15-7-21-11z", shade) +
      // Sayap berlapis: bulu primer gelap di belakang, penutup sayap bersisik, dua garis sayap.
      fill("M35 46c7 1 14-2 18-8l1 4c-3 6-11 9-19 8z", shade) +
      fill("M26 34c9-4 21-2 27 4-4 7-12 10-23 9-3-4-5-9-4-13z", light) +
      line("M28 38.5c2 2 4 2 6 0 2 2 4 2 6 0 2 2 4 2 6-.5", INK, 1.2) +
      line("M33 42.5l8-1.5M36 45.5l8-1.8M42 49l9-4", INK, 2) +
      fill("M10 34c-2-6-2-10-1-13 1-6 6-8 10-7 5 1 6 6 4 12-1 4 0 6 4 8z", body) +
      // Kerah leher bersisik dengan kilau (pengganti warna leher merpati yang berkilau).
      fill("M9.5 28.5c4 3 11 3 15.5 0l1.5 4.5-2.6 1.8-2.6-1.5-2.6 2-2.6-1.5-2.6 2-2.4-1.6-2 1.2z", shade, ` stroke-width="1.2"`) +
      line("M11 30.6c3.5 1.3 8.5 1.3 12.5-.4", light, 1.4) +
      fill("M1 25l9-1.6 1 6.6-9 1.6z", CREAM, ` stroke-width="1.2"`) +
      line("M1.2 25.3l5.1 3.2 3.9-5", INK, 1) +
      fill("M10 20l-6.5 4h7z", INK, ` stroke-width="1"`) +
      dots("10.6 20", CREAM, 3) +
      `<circle cx="15" cy="19.6" r="2.6" fill="${OCHRE}" stroke-width="1.2"/>` +
      dots("13.9 20.6", INK, 2.6) +
      (role === "member" ? fill("M20 50h7v5h-7z", OLIVE, ` stroke-width="1.4"`) : "") +
      (role === "moderator" ? cap(10, 16) : "") +
      (role === "owner" ? crown(11, 15) : ""),
  );
}

/** Kepiting pertapa: menghuni balon chat sebagai cangkang, mata bertangkai mengintip, capit besar mencengkeram tepi. */
function crab(role: Role): string {
  const [body, shade, light] = ART_BODY_TONES.crab;
  return svg(
    limb("M32 50l4 3 .5 5M34 46l6 3 1.5 7", body, 2.6) +
      fill("M37 18h16c4 0 7 3 7 7v14c0 4-3 7-7 7l4 8-10-8H37c-4 0-7-3-7-7V25c0-4 3-7 7-7z", CREAM) +
      fill("M31.5 41c1 3 3 4 5.5 4h16c3 0 5-1.5 6-4z", INK, ` stroke="none" opacity="0.14"`) +
      (role === "member" ? flat("M31 38h28v1c0 4-3 6-6 6H37c-4 0-6-3-6-6z", OLIVE) : "") +
      dots("39 31 45 31 51 31", INK, 4) +
      fill("M10 53c0-10 7-15 15-14 6 1 8 6 7 14z", body) +
      flat("M11 49c5 3.5 14 4 20.5 1l.5 3H10z", shade) +
      limb("M17 41l-3-9M24 40l-1-10", body, 2.4) +
      `<path d="M10.1 30.5a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0-6.8 0M19.2 28.4a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0-6.8 0" fill="${CREAM}" stroke-width="1.5"/>` +
      dots("12.2 31.8 21.3 29.7", INK, 3.4) +
      fill("M19 52c2-2.5 6-2 6.5 1l-1 6c-2 1.5-5 .5-5.5-2z", body) +
      fill("M2 51c0-6 7-8 12-5l3 5c0 5-2 9-7 11-5 1-8-3-8-7z", body) +
      line("M2.2 56 10.5 55.4", INK, 1.5) +
      line("M5 48c2-1 5-1 7 .5", light, 1.8) +
      (role === "moderator" ? cap(10, 28) : "") +
      (role === "owner" ? crown(39, 18) : ""),
  );
}

/** Tokek: rebah di tepi bubble, kepala menoleh ke teks, jari berbantal bulat mencengkeram, ekor di sepanjang tepi. */
function gecko(role: Role): string {
  const [body, shade, light] = ART_BODY_TONES.gecko;
  const pads = "1.5 60.5 3.5 63.2 7.5 63.6 10.5 62 36 60.5 38.5 63 42 63 44.5 60.5";
  return svg(
    fill("M34 49c10-3 19 1 24-4 3.5-4 1-9-3-7.5-2.5 1-2 5 1 5-2.5 4.5-11 10.5-22 12.5z", body) +
      limb("M15 54 8 55 6 59M31 53l7-2 2 7", body, 3) +
      limb("M6 59 1.5 60.5M6 59l-2.5 4.2M6 59l1.5 4.6M6 59l4.5 3M40 58l-4 2.5m4-2.5-1.5 5m1.5-5 2 5m-2-5 4.5 2.5", body, 1.2) +
      dots(pads, INK, 3.8) +
      dots(pads, light, 2) +
      fill("M10 45c4-4 15-4 22-1 6 2.5 8 8 4 12H14c-4-1-6-7-4-11z", body) +
      flat("M10 52c4 3 18 3.5 27.5 1-.5 1.6-1 2.4-1.5 3H14c-2-.4-3.2-2-4-4z", shade) +
      dots("20 46 27 45.5 33 48 44 49 51 47", OCHRE, 3) +
      dots("24 50 29.5 51", light, 2.6) +
      fill("M1 46c1-6 6-10 13-9.5 4 .5 7 3.5 6 7.5-1 4-8 6-14 5.5-3-.3-5-1.5-5-3.5z", body) +
      dots("9 39", OCHRE, 3) +
      line("M2 46.5c5 1 10 .8 15-1.5", INK, 1.2) +
      `<circle cx="12.6" cy="40.4" r="3.6" fill="${OCHRE}" stroke-width="1.4"/>` +
      line("M11.6 39.6v3", INK, 1.8) +
      line("M22 43.6c3.5-1 7-1 10 .2", light, 1.6) +
      (role === "member" ? limb("M46 46.6 48.6 53", OLIVE, 3.6) : "") +
      (role === "moderator" ? cap(5, 38) : "") +
      (role === "owner" ? crown(5, 37.5) : ""),
  );
}

const DRAW: Record<ArtFamily, (r: Role) => string> = { cat, pigeon, crab, gecko };

/** Empat id kucing lama tetap dipakai (desain tersimpan dan link Share hanya menyimpan id); gambarnya ikut gaya baru. */
const LEGACY_CAT: Record<string, Role> = { "cat-ginger": "viewer", "cat-calico": "member", "cat-gray": "moderator", "cat-crown": "owner" };

export function artFamily(id: ArtId): ArtFamily {
  return id.split("-")[0] as ArtFamily;
}

function artRole(id: ArtId): Role {
  return LEGACY_CAT[id] ?? (id.split("-")[1] as Role);
}

/** Id art satu keluarga untuk peran viewer, member, moderator, owner. */
export function familyArts(f: ArtFamily): Record<Role, ArtId> {
  if (f === "cat") return { viewer: "cat-ginger", member: "cat-calico", moderator: "cat-gray", owner: "cat-crown" };
  return Object.fromEntries(ROLES.map((r) => [r, `${f}-${r}`])) as Record<Role, ArtId>;
}

// Verified tidak punya maskot sendiri: memakai aksesori member.
const BUBBLE_ROLE: Record<keyof Design["roleBubbles"], Role> = { member: "member", verified: "member", moderator: "moderator", owner: "owner" };

/** Ganti semua art di bubble utama dan bubble peran ke satu keluarga, peran tetap sesuai bubble-nya. */
export function withArtFamily(d: Design, f: ArtFamily): Design {
  const arts = familyArts(f);
  const swap = <S extends Surface>(s: S, r: Role): S => ({ ...s, decorations: s.decorations.map((x) => (x.kind === "art" ? { ...x, art: arts[r] } : x)) });
  const roleBubbles = { ...d.roleBubbles };
  for (const k of Object.keys(BUBBLE_ROLE) as Array<keyof typeof BUBBLE_ROLE>) {
    const o = roleBubbles[k];
    if (o) roleBubbles[k] = { ...o, surface: swap(o.surface, BUBBLE_ROLE[k]) };
  }
  return { ...d, bubble: swap(d.bubble, "viewer"), roleBubbles };
}

const SVG_CACHE = new Map<ArtId, string>();
export function artSvg(id: ArtId): string {
  let s = SVG_CACHE.get(id);
  if (!s) SVG_CACHE.set(id, (s = DRAW[artFamily(id)](artRole(id))));
  return s;
}

/** Semua warna hex di SVG art, untuk tes palet. */
export function artColors(id: ArtId): string[] {
  return [...new Set(artSvg(id).match(/#[0-9A-F]{6}/gi) ?? [])].map((c) => c.toUpperCase());
}

/** data URI SVG siap dipakai di url("..."). Tanda kurung ikut di-encode supaya url() tidak terputus. */
export function artUrl(id: ArtId): string {
  return "data:image/svg+xml," + encodeURIComponent(artSvg(id)).replace(/\(/g, "%28").replace(/\)/g, "%29");
}

const ROLE_LABEL: Record<Role, string> = { viewer: "penonton", member: "member, cincin", moderator: "moderator, topi", owner: "owner, mahkota" };

export const ART_LABEL = Object.fromEntries(
  ART_FAMILIES.flatMap((f) => Object.entries(familyArts(f)).map(([r, id]) => [id, `${ART_FAMILY_LABEL[f]} ${ROLE_LABEL[r as Role]}`])),
) as Record<ArtId, string>;
