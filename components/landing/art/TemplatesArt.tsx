"use client";

import { useRef } from "react";
import { Figure } from "./Figure";
import { pivot } from "./Rig";
import { bubble, INK, useArtMotion } from "./useArtMotion";

const G = 182;
// Tiga gaya bubble di rak, isi sama, bentuk beda: membulat crystal, kotak bergaris tebal, pil beraksen.
const STYLES = [
  { x: 186, fill: "var(--crystal)", line: "var(--on-crystal)", r: 7, w: 2.5 },
  { x: 230, fill: "var(--bg)", line: "var(--text)", r: 1, w: 4.5 },
  { x: 274, fill: "var(--accent)", line: "var(--on-accent)", r: 11, w: 2.5 },
] as const;

/**
 * Relevansi: bab Template. Juru tulis di depan rak perkamen; tiap perkamen memuat satu gaya bubble, dan di
 * mejanya ia menulis ulang pesan yang sama dengan gaya yang dipilih: satu chat, banyak gaya, lalu warna
 * dan tinta (tiga botol di rak bawah) yang diganti di editor.
 */
export function TemplatesArt({ className = "" }: { className?: string }) {
  const root = useRef<SVGSVGElement>(null);
  useArtMotion(root, null, {
    // Parallax tipis: tiap perkamen turun ke rak dengan laju berbeda, juru tulis bergeser masuk lebih pelan,
    // dan pesan di meja tertulis dari kiri seiring scroll. Pin horizontal kartu di bawahnya tidak disentuh.
    scrub: (tl, q, rig) => {
      tl.from(q(".t-sheet"), { y: (i: number) => -14 - i * 8 }, 0)
        .from(q(".t-scribe"), { x: -12 }, 0)
        .from(q(".t-ink"), { scaleX: 0.3, transformOrigin: "0% 50%" }, 0.3);
      // Juru tulis menggoreskan pena: lengan pena naik turun kecil selama pesan tertulis, berhenti di pose diam.
      const pen = rig("scribe")?.joint("upperArmR");
      if (pen) tl.fromTo(pen, { ...pivot(pen), rotation: 0 }, { rotation: -6, duration: 0.12, yoyo: true, repeat: 5, ease: "sine.inOut" }, 0.3);
    },
  });

  return (
    <svg ref={root} viewBox="0 0 320 190" width="320" height="190" aria-hidden="true" className={`h-auto w-full ${className}`}>
      <path d={`M4 ${G + 1}H316`} fill="none" {...INK} opacity="0.35" />
      {/* Rak: palang perkamen di atas, papan botol tinta di bawah. */}
      <path d={`M178 34H312M180 34V${G}M310 34V${G}M180 150H310`} fill="none" {...INK} />
      {STYLES.map((s, i) => (
        <g key={i}>
          <g className="t-sheet">
            <path d={`M${s.x} 40H${s.x + 38}V112H${s.x}Z`} fill="var(--surface)" {...INK} />
            <rect x={s.x - 3} y="35" width="44" height="8" rx="4" fill="var(--bg)" {...INK} />
            <path d={bubble(s.x + 5, 60, 28, 22, s.r)} fill={s.fill} stroke="var(--text)" strokeWidth={s.w} strokeLinejoin="round" />
            <rect x={s.x + 11} y="68" width="14" height="5" rx={s.r > 2 ? 2.5 : 0} fill={s.line} />
            <path d={`M${s.x + 8} 96H${s.x + 30}M${s.x + 8} 104H${s.x + 24}`} fill="none" {...INK} strokeWidth="2" opacity="0.5" />
          </g>
          {/* Botol tinta di papan bawah tetap diam: hanya perkamen yang bergerak. */}
          <path d={`M${s.x + 10} 150v-14h18v14`} fill={s.fill} {...INK} />
          <rect x={s.x + 14} y="130" width="10" height="6" fill="var(--text)" />
        </g>
      ))}
      {/* Meja tulis miring dengan lembar yang sedang ditulis: gaya pil beraksen yang dipilih. */}
      <path d={`M124 104V${G - 2}M108 ${G - 1}H140`} fill="none" {...INK} strokeWidth="4" />
      <path d="M94 104L154 90L156 98L96 112Z" fill="var(--surface-2)" {...INK} />
      <path d="M102 102L148 91.5L144 74L98 84.5Z" fill="var(--surface)" {...INK} />
      <g transform="rotate(-12.8 102 102)">
        <path className="t-ink" d={bubble(108, 82, 36, 16, 8)} fill="var(--accent)" {...INK} strokeWidth="2" />
      </g>
      <g className="t-scribe">
        <Figure
          name="scribe"
          x={64}
          y={G}
          s={1.15}
          coat="var(--bg)"
          hat="coif"
          long
          near={{ d: "M6 -71Q22 -60 33 -68", hand: [33, -68] }}
          held={<path d="M33 -70L36 -80C40 -92 48 -94 46 -86C44 -80 40 -76 35 -68Z" fill="var(--bg)" {...INK} strokeWidth="2" />}
        />
      </g>
    </svg>
  );
}
