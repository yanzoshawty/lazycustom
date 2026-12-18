"use client";

import ScrollReveal from "../reactbits/ScrollReveal";

export function Why() {
  return (
    <section aria-label="Kenapa dibuat" className="border-t border-line">
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 md:py-36">
        <ScrollReveal
          // 0.5 menjaga kontras 3:1 (teks besar) bahkan sebelum kata-katanya terungkap.
          baseOpacity={0.5}
          enableBlur={false}
          baseRotation={0}
          containerClassName="my-0"
          // max-w di span (bukan h2): satuan ch mengikuti ukuran huruf besar ini.
          textClassName="max-w-[24ch] !font-head !text-[clamp(2rem,5.2vw,4.5rem)] !leading-[1.04] !font-semibold tracking-[-0.035em] text-ink"
        >
          Custom CSS berbayar sering di luar jangkauan streamer yang masih menabung. Lazycustom Livechat dibuat supaya siapa pun bisa punya chat overlay yang rapi tanpa keluar uang.
        </ScrollReveal>
      </div>
    </section>
  );
}
