"use client";

import Image from "next/image";
import { createContext, useContext, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { PAINTED_SIZE, SCRIM_PERCENT, type PaintedSlot } from "@/lib/painted";
import { MOTION_OK } from "./motion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const Slots = createContext<ReadonlySet<PaintedSlot>>(new Set());
/** Diisi page.tsx dari existsSync saat build, jadi halaman tetap utuh sebelum lukisannya ada. */
export const PaintedProvider = ({ slots, children }: { slots: readonly PaintedSlot[]; children: React.ReactNode }) => (
  <Slots.Provider value={new Set(slots)}>{children}</Slots.Provider>
);

/**
 * Lukisan di belakang isi bab, lalu scrim warna latar halaman yang menjaga teks tetap terbaca di tema terang dan gelap.
 * Induknya wajib `relative isolate`. Paralaks lembut hanya saat gerak tidak dikurangi.
 */
export function Painted({ slot, priority = false }: { slot: PaintedSlot; priority?: boolean }) {
  const has = useContext(Slots).has(slot);
  const plate = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (!has) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(img.current, { yPercent: -4 }, { yPercent: 4, ease: "none", scrollTrigger: { trigger: plate.current!.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
      });
    },
    { scope: plate, dependencies: [has] },
  );
  if (!has) return null;
  return (
    <div ref={plate} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div ref={img} className="absolute inset-x-0 -inset-y-[5%]">
        <Image
          src={`/landing/painted/${slot}.webp`}
          alt=""
          {...PAINTED_SIZE}
          sizes="100vw"
          priority={priority}
          loading={priority ? undefined : "lazy"}
          className="h-full w-full object-cover"
        />
      </div>
      <div className="absolute inset-0" style={{ backgroundColor: `color-mix(in srgb, var(--bg) ${SCRIM_PERCENT}%, transparent)` }} />
    </div>
  );
}
