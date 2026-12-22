"use client";

import { useRef } from "react";
import { bubble, INK, LABEL, useArtMotion } from "./useArtMotion";

// Enam pesan; yang terlihat empat. Posisi akhir di DOM = keadaan akhir (versi diam), jarak antarpesan 34.
const STEP = 34;
const MSGS = [
  { w: 84, fill: "var(--bg)" },
  { w: 100, fill: "var(--crystal)" },
  { w: 70, fill: "var(--bg)" },
  { w: 96, fill: "var(--accent)" },
  { w: 80, fill: "var(--bg)" },
  { w: 104, fill: "var(--crystal)" },
];

/**
 * Relevansi: penutup "selesai di OBS". Layar siaran yang sedang live dengan kolom chat yang terus terisi:
 * hasil akhir yang didapat pengunjung setelah menempel CSS. Chat mengalir dua langkah lalu berhenti.
 */
export function ClosingArt({ className = "" }: { className?: string }) {
  const root = useRef<SVGSVGElement>(null);
  useArtMotion(root, (tl, q) => {
    const [, , , , m4, m5] = q(".c-msg");
    tl.from(q(".c-screen"), { y: 16, opacity: 0, duration: 0.6 })
      // Mulai dua pesan lebih rendah (fromTo langsung dirender), lalu naik satu langkah per pesan baru.
      .fromTo(q(".c-flow"), { y: STEP * 2 }, { y: STEP * 2, duration: 0.01 }, "<")
      // Tiap pesan baru masuk dari bawah dan mendorong yang lama naik, seperti chat sungguhan.
      .to(q(".c-flow"), { y: STEP, duration: 0.45 }, "+=0.5")
      .from(
        m4,
        {
          scale: 0,
          transformOrigin: "0% 100%",
          duration: 0.4,
          ease: "back.out(1.7)",
        },
        "<0.1",
      )
      .to(q(".c-flow"), { y: 0, duration: 0.45 }, "+=0.6")
      .from(
        m5,
        {
          scale: 0,
          transformOrigin: "0% 100%",
          duration: 0.4,
          ease: "back.out(1.7)",
        },
        "<0.1",
      );
  });

  return (
    <svg ref={root} viewBox="0 0 300 230" width="300" height="230" aria-hidden="true" className={`h-auto w-full ${className}`}>
      <defs>
        <clipPath id="closing-chat">
          <rect x="166" y="28" width="118" height="150" />
        </clipPath>
      </defs>
      <g className="c-screen">
        <rect x="6" y="6" width="288" height="184" rx="12" fill="var(--surface)" {...INK} />
        <path d="M130 190l-8 30h56l-8-30M106 220h88" fill="none" {...INK} />
        <path d="M160 6v184" fill="none" {...INK} opacity="0.35" />
        {/* Kamera streamer di pojok: tanda bahwa ini siaran, bukan halaman editor. */}
        <rect x="20" y="104" width="70" height="72" rx="6" fill="var(--bg)" {...INK} />
        <circle cx="55" cy="134" r="12" fill="var(--crystal)" {...INK} />
        <path d="M33 176c4-18 40-18 44 0" fill="var(--crystal)" {...INK} />
        <path d={bubble(20, 22, 64, 26, 6)} fill="var(--accent)" {...INK} />
        <text x="52" y="40" textAnchor="middle" {...LABEL} fill="var(--on-accent)">
          LIVE
        </text>
      </g>
      <g clipPath="url(#closing-chat)">
        {/* Condong kursor di pembungkus terpisah: y milik .c-flow dipakai cerita aliran chat. */}
        <g data-follow="4">
          <g className="c-flow">
            {MSGS.map((m, i) => (
              <path key={i} className="c-msg" d={bubble(172, 32 - STEP * 2 + i * STEP, m.w, 26, 8)} fill={m.fill} {...INK} />
            ))}
          </g>
        </g>
      </g>
    </svg>
  );
}
