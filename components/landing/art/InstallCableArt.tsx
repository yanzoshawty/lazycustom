"use client";

import { useRef } from "react";
import { bubble, INK, LABEL, useArtMotion } from "./useArtMotion";

/**
 * Relevansi: bab Cara pasang. Kabel menyambung URL chat ke sumber Browser di OBS, lalu bubble chat muncul
 * di layar siaran: urutan pasang yang dijelaskan langkah 3 dan 4, dalam satu gambar.
 */
// Label 16 di viewBox 340: tetap >= 12 px efektif sampai lebar art 255 px (layar 360 memberi ~328 px).
export function InstallCableArt({ className = "" }: { className?: string }) {
  const root = useRef<SVGSVGElement>(null);
  useArtMotion(root, (tl, q) => {
    const cable = q(".i-cable")[0] as SVGPathElement;
    const len = typeof cable.getTotalLength === "function" ? cable.getTotalLength() : 200;
    tl.from(q(".i-win"), { y: 16, opacity: 0, stagger: 0.15, duration: 0.5 })
      // Kabel tergambar dari URL ke Browser (seperti garis yang dimuat), baru kemudian sumbernya menyala.
      .fromTo(
        cable,
        { strokeDasharray: len, strokeDashoffset: len },
        {
          strokeDashoffset: 0,
          duration: 0.9,
          ease: "power2.inOut",
          clearProps: "strokeDasharray,strokeDashoffset",
        },
      )
      .from(q(".i-plug"), { scale: 0, transformOrigin: "50% 50%", duration: 0.25, stagger: 0.6 }, "<")
      .from(q(".i-on"), { opacity: 0, duration: 0.3 })
      .from(q(".i-bub"), {
        scale: 0,
        transformOrigin: "0% 100%",
        duration: 0.4,
        stagger: 0.2,
        ease: "back.out(1.7)",
      });
  });

  return (
    <svg ref={root} viewBox="0 0 340 190" width="340" height="190" aria-hidden="true" className={`h-auto w-full ${className}`}>
      <g className="i-win">
        <text x="10" y="86" {...LABEL} fontSize={16} fill="var(--text)">
          URL
        </text>
        <path d={bubble(8, 96, 120, 34, 8)} fill="var(--surface)" {...INK} />
        <path d="M22 113h70" fill="none" {...INK} opacity="0.5" />
      </g>
      <g className="i-win">
        <rect x="178" y="8" width="154" height="174" rx="10" fill="var(--surface)" {...INK} />
        <path d="M178 106h154" fill="none" {...INK} />
        {/* Layar siaran kecil di jendela OBS; bubble muncul di sini setelah tersambung. */}
        <rect x="190" y="20" width="130" height="74" rx="4" fill="var(--text)" opacity="0.12" />
        <rect className="i-on" x="186" y="138" width="138" height="30" rx="6" fill="var(--crystal)" />
        <text x="196" y="130" {...LABEL} fontSize={16} fill="var(--text)" opacity="0.6">
          Game
        </text>
        <text x="196" y="159" {...LABEL} fontSize={16} fill="var(--text)">
          Browser
        </text>
      </g>
      <g data-follow="6">
        <path className="i-bub" d={bubble(202, 52, 70, 16, 6)} fill="var(--bg)" {...INK} strokeWidth="2" />
        <path className="i-bub" d={bubble(202, 72, 96, 16, 6)} fill="var(--crystal)" {...INK} strokeWidth="2" />
      </g>
      <path className="i-cable" d="M128 113c40 0 26 40 58 40" fill="none" {...INK} stroke="var(--accent)" strokeWidth="4" />
      <circle className="i-plug" cx="128" cy="113" r="6" fill="var(--accent)" />
      <circle className="i-plug" cx="186" cy="153" r="6" fill="var(--accent)" />
    </svg>
  );
}
