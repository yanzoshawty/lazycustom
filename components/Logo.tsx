/**
 * Logo Lazycustom Livechat: balon chat yang sudut ekornya berupa kotak papan catur kecil, penanda latar
 * transparan di OBS. Sama dengan app/icon.svg; warna tetap (kristal, tinta, kertas) di atas ubin kertas,
 * jadi terbaca sama di tema terang dan gelap, juga di ukuran favicon.
 */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="7" fill="#f7f7ee" />
      <path d="M5 22V10a5 5 0 0 1 5-5h12a5 5 0 0 1 5 5v7a5 5 0 0 1-5 5Z" fill="#57c1f0" stroke="#292919" strokeWidth="2" strokeLinejoin="round" />
      <rect x="11" y="10" width="11" height="2.4" rx="1.2" fill="#292919" />
      <rect x="11" y="14.5" width="7" height="2.4" rx="1.2" fill="#292919" />
      <path d="M3 21h9v9H3Z" fill="#f7f7ee" />
      <path d="M3 21h4.5v4.5H3ZM7.5 25.5H12V30H7.5Z" fill="#292919" />
      <path d="M3.75 21.75h7.5v7.5h-7.5Z" fill="none" stroke="#292919" strokeWidth="1.5" strokeLinejoin="round" />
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
