import type { ReactNode } from "react";

/**
 * Bingkai jendela bergaya OBS: bar judul dengan label sumber, lalu layar gelap seperti kanvas siaran.
 * Chat diletakkan di atas latar itu supaya pengunjung melihatnya seperti overlay di siaran, bukan kotak lepas.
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
      {/* Gradasi gelap tetap di kedua tema, tanpa foto: bubble terang dan gelap sama-sama terbaca, seperti kanvas OBS. */}
      <div className="relative bg-[linear-gradient(160deg,#14140d,#1f2a30)]">{children}</div>
    </div>
  );
}
