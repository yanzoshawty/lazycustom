import type { ReactNode } from "react";

/**
 * Bingkai jendela bergaya OBS: bar judul dengan label sumber, lalu bidang papan catur transparan seperti kanvas siaran.
 * Chat diletakkan di atas latar itu supaya pengunjung melihatnya seperti overlay di siaran, bukan kotak lepas.
 * Bidangnya potret 9:16 seperti layar HP (sumber chat di OBS tinggi dan sempit); lebar bingkai ditentukan induknya.
 */
export function ObsFrame({ children, label }: { children: ReactNode; label: string }) {
  return (
    // bubble-tail: bingkai produk adalah salah satu tempat motif sudut ekor balon, sama dengan tombol utama.
    <div className="bubble-tail overflow-hidden border border-line bg-surface">
      <div className="flex h-9 items-center gap-3 border-b border-line px-4">
        {/* Titik netral, bukan merah-kuning-hijau: cukup menandai "ini jendela aplikasi" tanpa kostum macOS. */}
        <span aria-hidden="true" className="flex gap-1.5">
          <span className="size-2 rounded-full bg-line-strong/60" />
          <span className="size-2 rounded-full bg-line-strong/60" />
          <span className="size-2 rounded-full bg-line-strong/60" />
        </span>
        <span className="truncate text-xs font-medium text-ink-2">{label}</span>
      </div>
      {/* Papan catur transparan, bukan foto atau gradasi: menunjukkan bahwa latar chat di OBS memang transparan. */}
      <div className="obs-grid relative aspect-[9/16]">{children}</div>
    </div>
  );
}
