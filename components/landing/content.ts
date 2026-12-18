import type { SendKind } from "@/lib/design/preview-doc";

export const REPO = "https://github.com/yanzoshawty/lazycustom";

/** Satu label untuk satu niat: semua ajakan membuka editor memakai teks yang sama. */
export const CTA_LABEL = "Buka editor";
/** Tombol utama "Buka editor" (hero dan penutup): isian aksen penuh, bersudut ekor balon (motif identitas). */
export const PRIMARY_CTA =
  "bubble-tail inline-flex h-12 items-center justify-center whitespace-nowrap bg-accent px-6 text-base font-semibold text-on-accent transition hover:brightness-110 active:translate-y-px";

export const CHAPTERS: ReadonlyArray<{ id: "peran" | "template" | "pasang"; no: "01" | "02" | "03"; title: string }> = [
  { id: "peran", no: "01", title: "Per peran" },
  { id: "template", no: "02", title: "Template" },
  { id: "pasang", no: "03", title: "Cara pasang" },
];

export const STEPS: Array<{ kind: SendKind; title: string; body: string }> = [
  { kind: "viewer", title: "Satu desain untuk semua pesan", body: "Atur font, warna, bentuk bubble, dan animasi sekali. Semua pesan ikut desain Default ini." },
  { kind: "member", title: "Member", body: "Beri member bubble sendiri, misalnya hijau mint dengan bayangan pink, supaya dukungan mereka kelihatan." },
  { kind: "verified", title: "Verified", body: "Channel bercentang bisa punya warna nama dan bubble sendiri. Atributnya belum terkonfirmasi di chat YouTube, jadi cek sekali di OBS." },
  { kind: "moderator", title: "Moderator", body: "Pengingat dari moderator langsung terbaca karena bentuknya beda dari chat biasa." },
  { kind: "owner", title: "Owner", body: "Pesanmu sendiri tampil paling menonjol, dengan bubble, label, dan gambar pilihanmu." },
  { kind: "superchat", title: "Super Chat, Membership, Sticker", body: "Kartu berbayar punya pengaturan sendiri: ikut warna tier YouTube atau warna pilihanmu." },
];

export const INSTALL: Array<{ title: string; body: string }> = [
  { title: "Desain di editor", body: "Mulai dari template atau dari nol. Klik bubble di preview untuk mengedit peran itu." },
  { title: "Salin CSS", body: "Satu tombol menyalin CSS lengkap, termasuk gambar yang kamu unggah." },
  { title: "Tambah Browser Source", body: "Di OBS, tambah Browser lalu tempel link chat popout dari live YouTube-mu." },
  { title: "Tempel di Custom CSS", body: "Hapus isi kolom Custom CSS di Browser Source, tempel, lalu klik OK." },
];

/** Keluarga gaya dari README, urut seperti di bab Template. Tiap id template muncul tepat sekali (dites). */
export const TEMPLATE_FAMILIES: ReadonlyArray<{ id: "glass" | "vtuber" | "editorial" | "esports" | "plain"; label: string; line: string; templateIds: readonly string[] }> = [
  { id: "glass", label: "Kaca", line: "Bubble bergradasi dingin dengan ring tipis dua warna di tepinya.", templateIds: ["crystal", "frost"] },
  { id: "vtuber", label: "VTuber dan pastel", line: "Bubble pastel bersudut bulat yang serasi dengan model VTuber berwarna lembut.", templateIds: ["aurora", "pulse", "sticker-pop"] },
  { id: "editorial", label: "Editorial dan retro", line: "Huruf serif dan kertas: chat terbaca seperti kolom surat pembaca.", templateIds: ["holo", "lite-glass"] },
  { id: "esports", label: "Esports dan game", line: "Latar bubble pekat di balik teks, jadi chat tetap terbaca walau gameplay di belakangnya ramai.", templateIds: ["arena", "phantom", "cyber", "grid", "hud", "terminal", "quest", "brutal"] },
  { id: "plain", label: "Polos", line: "Teks saja tanpa bubble, untuk layar stream yang sudah penuh.", templateIds: ["plain"] },
];
