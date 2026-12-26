/**
 * Logo Lazycustom Livechat: balon chat hanya bergaris, tanpa isi warna, dengan "CSS" di baris pertama dan
 * "LAZY" di baris kedua. Sama dengan app/icon.svg. Garis memakai currentColor (putih di tema gelap, tinta di
 * tema terang) supaya tetap terbaca di kedua tema; huruf digambar sebagai garis, bukan font, agar tajam sampai
 * ukuran favicon.
 */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" className="text-ink" aria-hidden="true" focusable="false">
      <path strokeWidth="2" d="M8 3H24A6 6 0 0 1 30 9V18A6 6 0 0 1 24 24H15C12.6 24 10 26.4 5.5 29C7.6 27.4 8 25.6 8 24A6 6 0 0 1 2 18V9A6 6 0 0 1 8 3Z" />
      <path strokeWidth="1.5" d="M12.2 6.9H9.2Q8.2 6.9 8.2 7.9V11.4Q8.2 12.4 9.2 12.4H12.2M18 6.9H15Q14 6.9 14 7.9V8.65Q14 9.65 15 9.65H17Q18 9.65 18 10.65V11.4Q18 12.4 17 12.4H14M23.8 6.9H20.8Q19.8 6.9 19.8 7.9V8.65Q19.8 9.65 20.8 9.65H22.8Q23.8 9.65 23.8 10.65V11.4Q23.8 12.4 22.8 12.4H19.8M5.3 14.4V19.9H9.3M11.1 19.9L13.1 14.4L15.1 19.9M12 17.81H14.2M16.9 14.4H20.9L16.9 19.9H20.9M22.7 14.4L24.7 17.15L26.7 14.4M24.7 17.15V19.9" />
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
