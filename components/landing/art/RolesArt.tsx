"use client";

import { useRef } from "react";
import { bubble, INK, LABEL, useArtMotion } from "./useArtMotion";

// Empat peran yang bisa diberi bubble sendiri di editor, urut seperti di daftar bab: isian badan menandai peran.
const CAST = [
  {
    x: 12,
    body: "var(--bg)",
    eye: "var(--text)",
    say: "var(--bg)",
    line: "var(--text)",
  },
  {
    x: 100,
    body: "var(--crystal)",
    eye: "var(--on-crystal)",
    say: "var(--crystal)",
    line: "var(--on-crystal)",
  },
  {
    x: 188,
    body: "var(--bg)",
    eye: "var(--text)",
    say: "var(--bg)",
    line: "var(--text)",
    mod: true,
  },
  {
    x: 276,
    body: "var(--accent)",
    eye: "var(--on-accent)",
    say: "var(--accent)",
    line: "var(--on-accent)",
    rp: true,
  },
] as const;

/**
 * Relevansi: bab Per peran. Penonton, member, moderator, dan super chat bergiliran bicara, masing-masing
 * dengan bubble yang berbeda: inti fitur "bubble khusus per peran". Matanya mengikuti kursor.
 */
export function RolesArt({ className = "" }: { className?: string }) {
  const root = useRef<SVGSVGElement>(null);
  useArtMotion(root, (tl, q) => {
    tl.from(q(".r-body"), { y: 24, opacity: 0, stagger: 0.1, duration: 0.5 });
    q(".r-cast").forEach((c, i) => {
      const at = 0.6 + i * 0.55;
      // Lompatan kecil lalu bubble muncul dari sudut ekornya: giliran bicara peran itu.
      tl.to(c.querySelector(".r-body"), { y: -8, duration: 0.18, yoyo: true, repeat: 1, ease: "power2.out" }, at).from(
        c.querySelector(".r-say"),
        {
          scale: 0,
          transformOrigin: "0% 100%",
          duration: 0.4,
          ease: "back.out(1.7)",
        },
        at + 0.1,
      );
    });
  });

  return (
    <svg ref={root} viewBox="0 0 360 160" width="360" height="160" aria-hidden="true" className={`h-auto w-full ${className}`}>
      {CAST.map((c, i) => (
        <g key={i} className="r-cast">
          <g className="r-say">
            <path d={bubble(c.x + 6, 10, 66, 40, 9)} fill={c.say} {...INK} />
            {"rp" in c ? (
              <text x={c.x + 39} y="36" textAnchor="middle" {...LABEL} fill={c.line}>
                Rp
              </text>
            ) : (
              <>
                <rect x={c.x + 16} y="21" width="40" height="6" rx="3" fill={c.line} />
                <rect x={c.x + 16} y="33" width="26" height="6" rx="3" fill={c.line} opacity="0.6" />
              </>
            )}
          </g>
          <g className="r-body">
            <path d={bubble(c.x + 6, 70, 68, 66, 16)} fill={c.body} {...INK} />
            {"mod" in c ? <path d={`M${c.x + 56} 64h16v14l-8 6-8-6z`} fill="var(--accent)" {...INK} /> : null}
            {/* Mata mengikuti kursor, maksimal 5 px: tanda kecil bahwa karakter ini "membaca" chat. */}
            <g data-follow="5">
              <circle cx={c.x + 30} cy="100" r="5" fill={c.eye} />
              <circle cx={c.x + 50} cy="100" r="5" fill={c.eye} />
            </g>
            <path d={`M${c.x + 32} 118q8 6 16 0`} fill="none" {...INK} stroke={c.eye} />
          </g>
          <path d={`M${c.x + 6} 150h68`} fill="none" {...INK} opacity="0.3" />
        </g>
      ))}
    </svg>
  );
}
