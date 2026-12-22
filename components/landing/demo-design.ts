import type { Design } from "@/lib/design/model";
import { designFromTemplate } from "@/lib/design/templates";

/**
 * Desain contoh untuk halaman utama: template Tab Nama, yang membedakan peran lewat warna tab di atas bubble.
 * Verified diberi langkah biru sendiri (di antara moderator dan viewer) supaya kelima peran di bab Per peran
 * terlihat beda tanpa hue baru. Semua yang tampil dibuat lewat model dan generator CSS yang sama dengan editor,
 * jadi yang dilihat pengunjung bisa dibuat sendiri.
 */
export function demoDesign(): Design {
  const d = designFromTemplate("crystal", "Contoh peran");
  d.nameStyle.colors.verified = "#78B9EB";
  return d;
}
