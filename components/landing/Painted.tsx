"use client";

import Image from "next/image";
import { createContext, useContext, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { CHAR_SIZE, GROUNDED, PAINTED_SIZE, SCRIM_FLAT, paintedPath, scrimLayers, type PaintedChar, type PaintedKey, type PaintedSlot } from "@/lib/painted";
import { MOTION_OK } from "./motion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const Slots = createContext<ReadonlySet<PaintedKey>>(new Set());
/** Diisi page.tsx dari existsSync saat build, jadi halaman tetap utuh sebelum lukisannya ada. */
export const PaintedProvider = ({ slots, children }: { slots: readonly PaintedKey[]; children: React.ReactNode }) => (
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
  // Lukisan menempel (sticky) setinggi layar di dalam bab, jadi bab setinggi apa pun tidak memperbesar lukisannya.
  return (
    <div ref={plate} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-clip">
      <div className="sticky top-0 h-[100svh] max-h-full overflow-hidden">
        <div ref={img} className="absolute inset-x-0 -inset-y-[5%]">
          <Image
            src={paintedPath(slot)}
            alt=""
            {...PAINTED_SIZE}
            sizes="100vw"
            priority={priority}
            loading={priority ? undefined : "lazy"}
            className="h-full w-full object-cover"
          />
        </div>
        {/* Layar sempit: satu kolom penuh teks, scrim rata. lg ke atas: gradien, pekat hanya di bawah kolom teks. */}
        <div className="absolute inset-0 lg:hidden" style={{ backgroundColor: `color-mix(in srgb, var(--bg) ${SCRIM_FLAT[slot]}%, transparent)` }} />
        {(["light", "dark"] as const).map((theme) => (
          <div key={theme} className={`absolute inset-0 max-lg:hidden ${theme === "light" ? "dark:hidden" : "hidden dark:block"}`}>
            {scrimLayers(slot, theme).map((l, i) => (
              <div key={i} className="absolute inset-0" style={{ backgroundImage: l.image, ...(l.mask ? { maskImage: l.mask, WebkitMaskImage: l.mask } : {}) }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Tokoh lukisan: dekoratif, berdiri di atas bayangan kontak lembut (gradien radial, tanpa JS). Masuk sekali
 * (naik 24 px + fade) lalu melayang pelan (6 px, 6 detik) selama terlihat; semuanya mati saat gerak dikurangi.
 * `className` menempatkannya (absolute) dan menentukan tingginya (lebar mengikuti rasio berkas); induknya wajib `relative`.
 */
export function PaintedCharacter({ who, className = "", priority = false }: { who: PaintedChar; className?: string; priority?: boolean }) {
  const has = useContext(Slots).has(who);
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLImageElement>(null);
  useGSAP(
    () => {
      if (!has) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from(root.current, { y: 24, opacity: 0, duration: 0.9, ease: "power3.out", clearProps: "opacity,transform", scrollTrigger: { trigger: root.current, start: "top 90%", once: true } });
        const idle = gsap.to(body.current, { y: -6, duration: 6, ease: "sine.inOut", yoyo: true, repeat: -1, paused: true });
        ScrollTrigger.create({ trigger: root.current, onToggle: (self) => (self.isActive ? idle.play() : idle.pause()) });
      });
    },
    { scope: root, dependencies: [has] },
  );
  if (!has) return null;
  return (
    <div ref={root} aria-hidden="true" style={{ aspectRatio: `${CHAR_SIZE[who].width} / ${CHAR_SIZE[who].height}` }}
      className={`pointer-events-none absolute z-0 ${className}`}
    >
      {GROUNDED[who] ? (
        <div
          className="absolute inset-x-[2%] -bottom-[0.6%] h-[4%] rounded-[50%]"
          style={{ background: "radial-gradient(closest-side, rgb(20 20 13 / 0.38), transparent)" }}
        />
      ) : null}
      <Image
        ref={body}
        src={paintedPath(who)}
        alt=""
        {...CHAR_SIZE[who]}
        sizes="(min-width: 1024px) 320px, 160px"
        priority={priority}
        loading={priority ? undefined : "lazy"}
        className={`relative h-full w-full object-contain ${who === "moderator" ? "dark:[filter:drop-shadow(0_0_1px_rgb(247_247_238/0.7))_drop-shadow(0_0_14px_rgb(247_247_238/0.22))]" : ""}`}
      />
    </div>
  );
}
