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
import { PaintedCharacter } from "./Painted";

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
    <Chapter {...CHAPTERS[0]} plate="roles">
      {/* Dua kolom dengan preview menempel: irama sengaja beda dari hero yang tipografi penuh. */}
      <div ref={root} className="relative mx-auto grid [--h:min(56vh,560px)] max-w-7xl gap-10 px-4 pb-20 pt-10 sm:px-6 md:pb-28 md:pt-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-20">
        {/* Di layar sempit kedua kolom dibuka (contents) dan diurutkan ulang: judul, lalu preview yang menempel
            sepanjang daftar peran. */}
        <div className="max-lg:contents lg:sticky lg:top-24 lg:self-start">
          <h3 className="max-lg:order-1 max-w-[18ch] font-title text-4xl font-semibold leading-title tracking-title text-ink md:text-6xl">
            Satu desain untuk semua, bubble khusus per peran
          </h3>
          <div className="max-lg:order-2 sticky top-16 z-10 -mx-4 bg-bg px-4 pb-3 pt-2 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:mt-8 lg:bg-transparent lg:p-0">
            <div ref={frame} className="mx-auto w-[min(100%,calc(var(--frame-h)*9/16))] [--frame-h:36dvh] lg:mx-0 lg:[--frame-h:min(60dvh,600px)]">
              <ObsFrame label="Browser Source: chat YouTube">
                {/* Latar ungu bawaan preview dilepas: bubble tampil langsung di atas kanvas siaran. */}
                <LivePreview
                  design={design}
                  lazy
                  focus={STEPS[active].kind}
                  title={`Simulasi chat: ${STEPS[active].title}`}
                  className="absolute inset-0 !bg-transparent"
                />
              </ObsFrame>
            </div>
          </div>
        </div>
        <PaintedCharacter who="moderator" className="max-lg:hidden bottom-0 right-6 h-[calc(var(--h)*0.82)]" />
        <div className="max-lg:contents lg:grid lg:content-start lg:gap-10">
          <ol className="max-lg:order-3 grid gap-2 lg:pb-[calc(var(--h)+2rem)] lg:pt-[12vh]">
            {STEPS.map((s, i) => (
              <li key={s.kind} className="role-step grid gap-3 border-t border-line py-8 md:py-12" aria-current={i === active ? "step" : undefined}>
                <h3 className={`font-title text-2xl font-semibold tracking-head transition-colors duration-300 md:text-4xl ${i === active ? "text-accent" : "text-ink"}`}>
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
