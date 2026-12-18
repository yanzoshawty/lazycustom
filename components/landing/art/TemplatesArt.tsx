"use client";

import { useRef } from "react";
import { bubble, INK, useArtMotion } from "./useArtMotion";

/**
 * Relevansi: bab Template. Kuas mencelup palet lalu menyapu bubble, dan gaya bubble berganti (kristal,
 * garis tegas, pil beraksen): satu chat, banyak gaya, seperti memilih template lalu mengubah warnanya.
 */
export function TemplatesArt({ className = "" }: { className?: string }) {
  const root = useRef<SVGSVGElement>(null);
  useArtMotion(root, (tl, q) => {
    const [a, b, c] = q(".t-look");
    const brush = q(".t-brush");
    tl.from(q(".t-palette"), { x: -20, opacity: 0, duration: 0.5 })
      .fromTo(a, { opacity: 1 }, { opacity: 1, duration: 0.01 })
      .fromTo(c, { opacity: 0 }, { opacity: 0, duration: 0.01 }, "<")
      .from(
        brush,
        {
          x: 60,
          y: -40,
          rotate: 20,
          transformOrigin: "50% 100%",
          duration: 0.6,
        },
        "<",
      )
      // Celup warna kedua, sapu bubble, gaya berganti; lalu warna ketiga.
      .to(brush, { x: -199, y: -43, duration: 0.5, ease: "power2.inOut" })
      .to(brush, { x: 0, y: 0, duration: 0.5, ease: "power2.inOut" })
      .to(brush, {
        x: -40,
        duration: 0.25,
        yoyo: true,
        repeat: 1,
        ease: "sine.inOut",
      })
      .to(a, { opacity: 0, duration: 0.25 }, "<0.15")
      .fromTo(b, { opacity: 0 }, { opacity: 1, duration: 0.25 }, "<")
      .to(brush, { x: -227, y: 1, duration: 0.5, ease: "power2.inOut" }, "+=0.25")
      .to(brush, { x: 0, y: 0, duration: 0.5, ease: "power2.inOut" })
      .to(brush, {
        x: -40,
        duration: 0.25,
        yoyo: true,
        repeat: 1,
        ease: "sine.inOut",
      })
      .to(b, { opacity: 0, duration: 0.25 }, "<0.15")
      .to(c, { opacity: 1, duration: 0.25 }, "<");
  });

  return (
    <svg ref={root} viewBox="0 0 320 190" width="320" height="190" aria-hidden="true" className={`h-auto w-full ${className}`}>
      <g className="t-palette">
        <path d="M18 120c-10-40 20-80 66-80s70 30 56 56c-8 14-30 6-34 22-4 18 14 30-8 40-40 18-72-4-80-38z" fill="var(--surface)" {...INK} />
        <circle cx="54" cy="78" r="10" fill="var(--crystal)" {...INK} />
        <circle cx="90" cy="70" r="10" fill="var(--bg)" {...INK} />
        <circle cx="62" cy="114" r="10" fill="var(--accent)" {...INK} />
      </g>
      {/* Tiga gaya bubble yang sama isinya; hanya satu tampil pada satu waktu. Akhir (dan versi diam): pil beraksen. */}
      <g data-follow="6">
        <g className="t-look" opacity="0">
          <path d={bubble(160, 56, 140, 62, 14)} fill="var(--crystal)" {...INK} />
          <rect x="176" y="72" width="50" height="9" rx="4.5" fill="var(--on-crystal)" />
          <rect x="176" y="92" width="96" height="9" rx="4.5" fill="var(--on-crystal)" opacity="0.6" />
        </g>
        <g className="t-look" opacity="0">
          <path d={bubble(160, 56, 140, 62, 2)} fill="var(--bg)" stroke="var(--text)" strokeWidth="5" strokeLinejoin="round" />
          <rect x="176" y="72" width="50" height="9" fill="var(--text)" />
          <rect x="176" y="92" width="96" height="9" fill="var(--text)" opacity="0.6" />
        </g>
        <g className="t-look">
          <path d={bubble(160, 56, 140, 62, 28)} fill="var(--accent)" {...INK} />
          <rect x="180" y="72" width="50" height="9" rx="4.5" fill="var(--on-accent)" />
          <rect x="180" y="92" width="92" height="9" rx="4.5" fill="var(--on-accent)" opacity="0.6" />
        </g>
      </g>
      <g className="t-brush">
        <path d="M252 168l20-34" fill="none" {...INK} strokeWidth="7" />
        <path d="M270 138l8-14 10 6-8 14z" fill="var(--surface)" {...INK} />
        <path d="M278 124l6-10c2-4 8-4 10 0l-4 10z" fill="var(--accent)" {...INK} />
      </g>
    </svg>
  );
}
