"use client";

import { useRef } from "react";
import { useIntroDone } from "../motion";
import { bubble, INK, LABEL, useArtMotion } from "./useArtMotion";

/**
 * Relevansi: alur produk dalam satu gambar. Kiri panggung siaran tempat bubble chat tersusun (yang kamu
 * desain), kanan panel editor dengan tombol "Salin CSS" yang ditekan kursor (yang kamu bawa ke OBS).
 */
export function HeroArt({ className = "" }: { className?: string }) {
  const root = useRef<SVGSVGElement>(null);
  const introDone = useIntroDone();
  useArtMotion(
    root,
    (tl, q) => {
      tl.from(q(".h-stage"), { opacity: 0, y: 10, duration: 0.6 })
        // Bubble tumbuh dari sudut ekornya, berurutan seperti pesan yang masuk.
        .from(
          q(".h-bub"),
          {
            scale: 0,
            transformOrigin: "0% 100%",
            duration: 0.45,
            stagger: 0.28,
            ease: "back.out(1.6)",
          },
          "-=0.2",
        )
        .from(
          q(".h-swatch"),
          {
            scale: 0,
            transformOrigin: "50% 50%",
            stagger: 0.08,
            duration: 0.3,
          },
          "<",
        )
        .from(q(".h-cursor"), { x: 70, y: 60, opacity: 0, duration: 0.8, ease: "power2.inOut" }, "+=0.1")
        .to(q(".h-cursor"), {
          scale: 0.86,
          transformOrigin: "10% 10%",
          duration: 0.12,
          yoyo: true,
          repeat: 1,
          ease: "power1.inOut",
        })
        .fromTo(q(".h-copy"), { opacity: 1 }, { opacity: 0, duration: 0.2 }, "<0.1")
        .fromTo(q(".h-done"), { opacity: 0 }, { opacity: 1, duration: 0.2 }, "<0.1");
    },
    { gate: introDone, scroll: false },
  );

  return (
    <svg ref={root} viewBox="0 0 320 222" width="320" height="222" aria-hidden="true" className={`h-auto w-full ${className}`}>
      <g className="h-stage">
        <rect x="4" y="4" width="312" height="200" rx="10" fill="var(--surface)" {...INK} />
        <path d="M4 30h312M204 30v174" fill="none" {...INK} />
        <circle cx="20" cy="17" r="4" fill="var(--text)" />
        <circle cx="34" cy="17" r="4" fill="var(--text)" opacity="0.4" />
      </g>
      {/* Bubble condong sedikit ke kursor: menandai bahwa yang bisa diatur adalah bubble-nya. */}
      <g data-follow="8">
        <g className="h-bub">
          <path d={bubble(22, 54, 96, 30)} fill="var(--accent)" {...INK} />
          <rect x="34" y="65" width="58" height="8" rx="4" fill="var(--on-accent)" />
        </g>
        <g className="h-bub">
          <path d={bubble(22, 98, 150, 30)} fill="var(--bg)" {...INK} />
          <rect x="34" y="109" width="104" height="8" rx="4" fill="var(--text)" opacity="0.55" />
        </g>
        <g className="h-bub">
          <path d={bubble(22, 142, 124, 44)} fill="var(--crystal)" {...INK} />
          <rect x="34" y="153" width="44" height="8" rx="4" fill="var(--on-crystal)" />
          <rect x="34" y="168" width="84" height="8" rx="4" fill="var(--on-crystal)" opacity="0.6" />
        </g>
      </g>
      {/* Panel editor: tiga warna yang dipakai bubble di kiri, lalu tombol salin. */}
      <circle className="h-swatch" cx="226" cy="58" r="9" fill="var(--accent)" {...INK} />
      <circle className="h-swatch" cx="254" cy="58" r="9" fill="var(--bg)" {...INK} />
      <circle className="h-swatch" cx="282" cy="58" r="9" fill="var(--crystal)" {...INK} />
      <path d="M218 96h82M218 120h60" fill="none" {...INK} opacity="0.45" />
      <circle cx="262" cy="96" r="6" fill="var(--bg)" {...INK} />
      <path d={bubble(216, 150, 88, 34, 9)} fill="var(--accent)" {...INK} />
      <text className="h-copy" x="260" y="172" textAnchor="middle" {...LABEL} fill="var(--on-accent)" opacity="0">
        Salin CSS
      </text>
      <text className="h-done" x="260" y="172" textAnchor="middle" {...LABEL} fill="var(--on-accent)">
        Tersalin
      </text>
      <path className="h-cursor" d="M290 174l0 30 8-7 6 13 6-3-6-12h11z" fill="var(--bg)" {...INK} />
    </svg>
  );
}
