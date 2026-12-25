/**
 * Logo Lazycustom Livechat: balon chat kosong berisi petak papan catur, penanda latar transparan di OBS,
 * dengan satu petak terisi biru. Maknanya: chat bermula dari ruang kosong yang transparan, lalu satu petaknya
 * menjadi milikmu. Sama dengan app/icon.svg; warna tetap di atas ubin kertas, jadi terbaca sama di tema terang
 * dan gelap, juga di ukuran favicon.
 */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="7" fill="#f7f7ee" />
      <path d="M5 22V10a5 5 0 0 1 5-5h12a5 5 0 0 1 5 5v7a5 5 0 0 1-5 5Z" fill="#fff" stroke="#292919" strokeWidth="2" strokeLinejoin="round" />
      <path d="M10 8h4v4h-4ZM18 8h4v4h-4ZM10 16h4v4h-4ZM18 16h4v4h-4Z" fill="#c9c9bb" />
      <rect x="14" y="12" width="4" height="4" fill="#0a6ea8" />
    </svg>
  );
}

/**
 * Wordmark: "Livechat" dicetak lebih ringan supaya nama utama tetap terbaca pertama.
 * compact: di bawah sm hanya simbol (header editor yang padat). short: di bawah sm hanya "Lazycustom".
 * Disembunyikan dengan display none, bukan sr-only: link pembungkusnya sudah punya aria-label, dan teks
 * sr-only yang absolut ikut bergeser saat font dimuat (tercatat sebagai layout shift).
 */
export function Logo({ compact = false, short = false }: { compact?: boolean; short?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className={`font-display text-lg leading-none tracking-tight text-ink sm:text-xl ${compact ? "max-sm:hidden" : "max-[359px]:hidden"}`}>
        <span className="font-bold">Lazycustom</span> <span className={`font-medium text-ink-2 ${short ? "max-sm:hidden" : ""}`}>Livechat</span>
      </span>
    </span>
  );
}
