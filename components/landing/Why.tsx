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
          // !leading-statement tidak redundan: text-statement memakai var(--tw-leading), yang diisi leading-[1.5] milik ScrollReveal.
          textClassName="max-w-[24ch] !font-title !text-statement !leading-statement !font-semibold text-ink"
        >
          Custom CSS berbayar sering di luar jangkauan streamer yang masih menabung. Lazycustom Livechat dibuat supaya siapa pun bisa punya chat overlay yang rapi tanpa keluar uang.
        </ScrollReveal>
      </div>
    </section>
  );
}
