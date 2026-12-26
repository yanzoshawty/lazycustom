"use client";

import Link from "next/link";
import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { CTA_LABEL, PRIMARY_CTA } from "./content";
import { MOTION_OK } from "./motion";
import { Painted, PaintedCharacter } from "./Painted";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function Closing() {
  const root = useRef<HTMLElement>(null);
  // Baris judul lalu tombol terbuka dari bawah satu per satu (clip, bukan opacity): kalimat terakhir dibaca
  // berurutan dan berakhir tepat di tombol. Sekali saja.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          ".closing-line",
          { clipPath: "inset(0 0 101% 0)", y: 28 },
          { clipPath: "inset(0 0 0% 0)", y: 0, duration: 0.8, stagger: 0.14, ease: "power3.out", clearProps: "clipPath,transform", scrollTrigger: { trigger: root.current, start: "top 75%", once: true } },
        );
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="closing-title" className="relative isolate border-t border-line">
      <Painted slot="closing" />
      <PaintedCharacter who="owner" className="bottom-0 right-4 h-[44vw] sm:right-[8%] sm:h-[250px] lg:h-[min(46vh,420px)]" />
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 md:py-36">
        <div className="grid justify-items-start gap-10">
          <h2
            id="closing-title"
            className="relative z-10 max-w-[14ch] font-title text-display font-semibold text-balance text-ink"
          >
            <span className="closing-line block pb-[0.08em]">Mulai dari template,</span>{" "}
            <span className="closing-line block pb-[0.08em]">
              <span className="font-serif-accent font-normal italic tracking-accent text-accent">selesai</span> di OBS.
            </span>
          </h2>
          <div className="closing-line">
            <Link href="/editor" className={PRIMARY_CTA}>
              {CTA_LABEL}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
