"use client";

import { useRef } from "react";
import { Figure } from "./Figure";
import { pivot } from "./Rig";
import { bubble, INK, LABEL, useArtMotion } from "./useArtMotion";

const G = 168;
// Batu jarak di tepi jalan, satu per langkah pasang; nomornya sama dengan daftar di bawah art.
const STONES = [40, 104, 168, 232] as const;

/**
 * Relevansi: bab Cara pasang. Dari meja juru tulis (desain dan salin CSS) pembawa pesan berjalan melewati
 * empat batu jarak, langkah 1 sampai 4, ke papan pengumuman bertuliskan Browser: Browser Source di OBS.
 * Dekrit yang ditempel di papan memuat bubble chat, jadi tempel CSS = pesan tampil di siaran.
 */
// Label 15 di viewBox 340: tetap >= 12 px efektif sampai lebar art 272 px (layar 360 memberi ~328 px).
export function InstallCableArt({ className = "" }: { className?: string }) {
  const root = useRef<SVGSVGElement>(null);
  useArtMotion(root, null, {
    // Pembawa pesan berjalan dari meja melewati batu 1 sampai 4 seiring scroll, jalur beraksen tergambar di
    // belakangnya (skala, bukan dash), langkahnya mengayun, lalu dekrit di papan membesar saat ia tiba.
    scrub: (tl, q, rig) => {
      tl.from(q(".i-path"), { scaleX: 0, transformOrigin: "0% 50%", duration: 4 }, 0)
        .from(q(".i-walker"), { x: -184, duration: 4 }, 0)
        .fromTo(q(".i-step"), { y: 0 }, { y: -3, duration: 0.25, yoyo: true, repeat: 15, ease: "sine.inOut" }, 0)
        .from(q(".i-decree"), { scale: 0.5, transformOrigin: "50% 0%", duration: 0.6 }, 3.4);
      // Langkah: kedua kaki mengayun berlawanan seirama dengan naik turun badan, kembali lurus saat tiba.
      const walker = rig("courier");
      const legs = [walker?.joint("legL"), walker?.joint("legR")].filter((l): l is Element => !!l);
      legs.forEach((leg, i) => tl.fromTo(leg, { ...pivot(leg), rotation: 0 }, { rotation: i ? -14 : 14, duration: 0.25, yoyo: true, repeat: 15, ease: "sine.inOut" }, 0));
    },
    range: ["clamp(top 92%)", "clamp(top 20%)"],
  });

  return (
    <svg ref={root} viewBox="0 0 340 200" width="340" height="200" aria-hidden="true" className={`h-auto w-full ${className}`}>
      <path d={`M4 ${G + 1}H336`} fill="none" {...INK} opacity="0.35" />
      <path className="i-path" data-progress-line d={`M40 ${G + 1}H240`} fill="none" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
      {STONES.map((x, i) => (
        <g key={x}>
          <circle cx={x} cy={G + 16} r="9.5" fill="var(--bg)" {...INK} strokeWidth="2" />
          <text x={x} y={G + 21} textAnchor="middle" {...LABEL} fill="var(--text)">
            {i + 1}
          </text>
        </g>
      ))}
      {/* Meja juru tulis: lembar desain dan pena, titik berangkat. */}
      <path d={`M36 110V${G - 1}M22 ${G - 1}H50`} fill="none" {...INK} strokeWidth="4" />
      <path d="M8 112L62 98L64 106L10 120Z" fill="var(--surface-2)" {...INK} />
      <path d="M16 110L56 99.5L52 80L12 90.5Z" fill="var(--surface)" {...INK} />
      <g transform="rotate(-14 16 110)">
        <path d={bubble(22, 88, 26, 12, 6)} fill="var(--crystal)" {...INK} strokeWidth="2" />
      </g>
      {/* Papan pengumuman di dua tiang, bertuliskan Browser; dekrit yang ditempel memuat chat. */}
      <path d={`M262 112V${G}M318 112V${G}`} fill="none" {...INK} strokeWidth="4" />
      <rect x="246" y="22" width="88" height="94" rx="3" fill="var(--surface-2)" {...INK} />
      <rect x="258" y="124" width="64" height="24" rx="3" fill="var(--surface)" {...INK} strokeWidth="2" />
      <text x="290" y="141" textAnchor="middle" {...LABEL} fontSize={15} fill="var(--text)">
        Browser
      </text>
      <g className="i-decree">
        <path d="M258 32H322V104H258Z" fill="var(--surface)" {...INK} />
        <circle cx="290" cy="32" r="3.5" fill="var(--accent)" {...INK} strokeWidth="2" />
        <g data-follow="5">
          <path d={bubble(266, 46, 44, 18, 6)} fill="var(--bg)" {...INK} strokeWidth="2" />
          <path d={bubble(266, 72, 50, 22, 6)} fill="var(--crystal)" {...INK} strokeWidth="2" />
        </g>
      </g>
      <g className="i-walker">
        <g className="i-step">
          <Figure
            name="courier"
            x={222}
            y={G}
            s={0.95}
            coat="var(--crystal)"
            cap="var(--accent)"
            hat="cap"
            near={{ d: "M6 -71Q18 -78 26 -92", hand: [26, -92] }}
            far={{ d: "M-6 -71Q-12 -60 -10 -48", hand: [-10, -48] }}
          >
            {/* Tas berisi gulungan salinan dekrit. */}
            <path d="M-20 -50H-2V-34H-20Z" fill="var(--surface-2)" {...INK} strokeWidth="2" />
            <circle cx="-15" cy="-53" r="4" fill="var(--bg)" {...INK} strokeWidth="2" />
            <circle cx="-7" cy="-54" r="4" fill="var(--bg)" {...INK} strokeWidth="2" />
          </Figure>
        </g>
      </g>
    </svg>
  );
}
