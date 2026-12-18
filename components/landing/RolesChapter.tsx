"use client";

import { useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Chapter } from "./Chapter";
import { CHAPTERS, STEPS } from "./content";
import { demoDesign } from "./demo-design";
import { LivePreview } from "./LivePreview";
import { MOTION_OK } from "./motion";
import { ObsFrame } from "./ObsFrame";
import { RolesArt } from "./art/RolesArt";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function RolesChapter() {
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const design = useMemo(() => demoDesign(), []);
  const [active, setActive] = useState(0);

  // Setiap langkah yang melewati garis tengah layar memilih jenis pesan yang tampil di preview: cerita peran
  // dibaca sambil melihat bubble-nya berubah. Ini perpindahan state, bukan animasi, jadi tetap jalan
  // saat gerak minimal.
  useGSAP(
    () => {
      gsap.utils.toArray<HTMLElement>(".role-step").forEach((el, i) => {
        ScrollTrigger.create({ trigger: el, start: "top center", end: "bottom center", onToggle: (self) => self.isActive && setActive(i) });
      });
      // Bingkai siaran masuk sekali (fade + skala 0.98 ke 1) saat bab mulai terlihat: menandai "ini produknya".
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from(frame.current, { opacity: 0, scale: 0.98, duration: 0.9, ease: "power3.out", clearProps: "opacity,transform", scrollTrigger: { trigger: frame.current, start: "top 85%", once: true } });
      });
    },
    { scope: root },
  );

  return (
    <Chapter {...CHAPTERS[0]}>
      {/* Dua kolom dengan preview menempel: irama sengaja beda dari hero yang tipografi penuh. */}
      <div ref={root} className="mx-auto grid max-w-7xl gap-10 px-4 pb-20 pt-10 sm:px-6 md:pb-28 md:pt-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-20">
        {/* Di layar sempit kolom ini dibuka (contents) supaya preview bisa menempel sepanjang daftar peran. */}
        <div className="max-lg:contents lg:sticky lg:top-24 lg:self-start">
          <h3 className="max-w-[18ch] font-head text-4xl font-semibold leading-[1.02] tracking-[-0.03em] text-ink md:text-6xl">
            Satu desain untuk semua, bubble khusus per peran
          </h3>
          <div className="sticky top-16 z-10 -mx-4 bg-bg px-4 pb-3 pt-2 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:mt-8 lg:p-0">
            <div ref={frame}>
              <ObsFrame label="Browser Source: chat YouTube">
                {/* Latar ungu bawaan preview dilepas: bubble tampil langsung di atas kanvas siaran. */}
                <LivePreview
                  design={design}
                  lazy
                  focus={STEPS[active].kind}
                  title={`Simulasi chat: ${STEPS[active].title}`}
                  className="h-[220px] !bg-transparent sm:h-[300px] lg:h-[440px]"
                />
              </ObsFrame>
            </div>
          </div>
        </div>
        <div className="grid content-start gap-10 lg:pt-[12vh]">
          <RolesArt className="max-w-[360px]" />
          <ol className="grid gap-2 lg:pb-[30vh] lg:pt-[12vh]">
            {STEPS.map((s, i) => (
              <li key={s.kind} className="role-step grid gap-3 border-t border-line py-8 md:py-12" aria-current={i === active ? "step" : undefined}>
                <h3 className={`font-head text-2xl font-semibold tracking-[-0.02em] transition-colors duration-300 md:text-4xl ${i === active ? "text-accent" : "text-ink"}`}>
                  {s.title}
                </h3>
                <p className={`max-w-[48ch] text-lg leading-relaxed transition-colors duration-300 ${i === active ? "text-ink" : "text-ink-3"}`}>{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Chapter>
  );
}
