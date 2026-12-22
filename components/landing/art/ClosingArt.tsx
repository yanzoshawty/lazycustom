"use client";

import { useRef } from "react";
import { Figure, type Hat } from "./Figure";
import { pivot } from "./Rig";
import { bubble, INK, LABEL, useArtMotion } from "./useArtMotion";

// Enam pesan; yang terlihat empat. Posisi akhir di DOM = keadaan akhir (versi diam), jarak antarpesan 34.
const STEP = 34;
const MSGS = [
  { w: 84, fill: "var(--bg)", line: "var(--text)" },
  { w: 112, fill: "var(--crystal)", line: "var(--on-crystal)" },
  { w: 70, fill: "var(--bg)", line: "var(--text)" },
  { w: 100, fill: "var(--accent)", line: "var(--on-accent)" },
  { w: 80, fill: "var(--bg)", line: "var(--text)" },
  { w: 118, fill: "var(--crystal)", line: "var(--on-crystal)" },
];
// Kerumunan di alun-alun, hanya bahu ke atas: tutup kepala beragam, pakaian dari palet yang sama.
// Sebagian mengangkat tangan (mengirim chat), sebagian hanya menonton.
const UP = { d: "M6 -71Q12 -84 16 -100", hand: [16, -100] } as const;
const CROWD: ReadonlyArray<{ x: number; hat: Hat; coat: string; cap?: string; up?: boolean }> = [
  { x: 22, hat: "hood", coat: "var(--bg)" },
  { x: 58, hat: "cap", coat: "var(--crystal)", cap: "var(--bg)", up: true },
  { x: 94, hat: "hood", coat: "var(--surface-2)" },
  { x: 130, hat: "beret", coat: "var(--bg)", cap: "var(--accent)", up: true },
  { x: 166, hat: "coif", coat: "var(--crystal)" },
];

/**
 * Relevansi: penutup "selesai di OBS". Pemilik kanal di balkon menara bertanda LIVE, kerumunan di bawah,
 * dan chat mereka naik seperti spanduk ke arah balkon: hasil akhir yang didapat setelah menempel CSS.
 */
export function ClosingArt({ className = "" }: { className?: string }) {
  const root = useRef<SVGSVGElement>(null);
  useArtMotion(root, null, {
    // Seiring scroll ke bawah: menara naik sedikit, kerumunan naik ke depan, dan chat naik seperti spanduk dua
    // langkah (pesan baru tumbuh dari bawah, mendorong yang lama). clamp() menjamin akhir tercapai di dasar halaman.
    scrub: (tl, q, rig) => {
      const [, , , , m4, m5] = q(".c-msg");
      // Panji LIVE dikerek naik, lalu kerumunan bersorak: tangan yang terangkat naik dari bawah.
      tl.from(q(".c-flag"), { y: 12, duration: 0.8 }, 0);
      CROWD.forEach((c, i) => {
        const arm = c.up ? rig(`crowd${i}`)?.joint("upperArmR") : null;
        if (arm) tl.from(arm, { ...pivot(arm), rotation: 70, duration: 0.5 }, 0.6 + i * 0.1);
      });
      const flow = q(".c-flow");
      tl.from(q(".c-screen"), { y: 16 }, 0)
        .from(q(".c-crowd"), { y: 30 }, 0)
        .fromTo(flow, { y: STEP * 2 }, { y: STEP }, 0.3)
        .from(m4, { scale: 0.4, transformOrigin: "0% 100%", duration: 0.6 }, 0.5)
        .to(flow, { y: 0 }, ">0.2")
        .from(m5, { scale: 0.4, transformOrigin: "0% 100%", duration: 0.6 }, "<0.2");
    },
    range: ["clamp(top 95%)", "clamp(bottom 85%)"],
    // Kursor dekat: pemilik kanal di balkon melambai.
    react: (tl, rig) => {
      const arm = rig("owner")?.joint("upperArmR");
      if (arm) tl.to(arm, { rotation: -14, duration: 0.25, yoyo: true, repeat: 3, ease: "sine.inOut" });
    },
  });

  return (
    <svg ref={root} viewBox="0 0 300 230" width="300" height="230" aria-hidden="true" className={`h-auto w-full ${className}`}>
      <defs>
        <clipPath id="closing-chat">
          <rect x="12" y="18" width="170" height="140" />
        </clipPath>
      </defs>
      <g className="c-screen">
        {/* Menara dengan benteng bergerigi, panji LIVE, pintu balkon, dan pemilik kanal yang melambai. */}
        {/* Panji LIVE digambar di belakang benteng: saat dikerek naik, bagian bawahnya muncul dari balik gerigi. */}
        <path d="M284 28V4" fill="none" {...INK} />
        <g className="c-flag">
          <path d="M284 5H246L254 15L246 25H284Z" fill="var(--accent)" {...INK} strokeWidth="2" />
          <text x="267" y="20" textAnchor="middle" {...LABEL} fontSize={13} fill="var(--on-accent)">
            LIVE
          </text>
        </g>
        <path d="M206 230V40H214V28H228V40H242V28H256V40H270V28H284V40H292V230" fill="var(--surface)" {...INK} />
        <path d="M228 120V84A14 14 0 0 1 256 84V120" fill="var(--surface-2)" {...INK} />
        <Figure
          name="owner"
          x={242}
          y={128}
          s={0.72}
          flip
          coat="var(--accent)"
          cap="var(--crystal)"
          hat="crown"
          long
          near={{ d: "M6 -71Q16 -80 18 -98", hand: [18, -98] }}
        />
        <path d="M196 128H262V140H196Z" fill="var(--bg)" {...INK} />
        <path d="M206 140V156M218 140V156M230 140V156M242 140V156M254 140V156M196 156H262" fill="none" {...INK} strokeWidth="2" />
      </g>
      <g clipPath="url(#closing-chat)">
        {/* Condong kursor di pembungkus terpisah: y milik .c-flow dipakai cerita aliran chat. */}
        <g data-follow="4">
          <g className="c-flow">
            {MSGS.map((m, i) => (
              <g key={i} className="c-msg">
                <path d={bubble(20, 24 - STEP * 2 + i * STEP, m.w, 26, 8)} fill={m.fill} {...INK} />
                <rect x="31" y={33 - STEP * 2 + i * STEP} width={m.w * 0.55} height="7" rx="3.5" fill={m.line} opacity={m.line === "var(--text)" ? 0.55 : 1} />
              </g>
            ))}
          </g>
        </g>
      </g>
      <g className="c-crowd">
        {CROWD.map((c, i) => (
          <Figure key={c.x} name={`crowd${i}`} x={c.x} y={262} s={0.86} coat={c.coat} cap={c.cap} hat={c.hat} near={c.up ? UP : undefined} />
        ))}
      </g>
    </svg>
  );
}
