"use client";

import { useRef } from "react";
import { Figure } from "./Figure";
import { pivot } from "./Rig";
import { bubble, INK, LABEL, useArtMotion } from "./useArtMotion";

const S = 1.12;
const G = 198;

/**
 * Relevansi: bab Per peran sebagai balai kota. Rakyat (penonton) dengan bubble polos, pedagang berlencana
 * (member) dengan bubble crystal, penjaga bertombak (moderator) yang mengusir pesan spam, raja di depan
 * singgasana (owner) dengan bubble beraksen, dan dekrit berstempel (Super Chat). Tiap peran punya bubble
 * sendiri: inti fitur bab ini. Urutan sama dengan daftar di bawahnya.
 */
export function RolesArt({ className = "" }: { className?: string }) {
  const root = useRef<SVGSVGElement>(null);
  useArtMotion(root, null, {
    // Peran naik satu per satu mengikuti scroll, lalu bubble-nya tumbuh dari ekor: pesan mengalir dari tiap
    // peran sesuai urutan daftar. Mundur lagi saat scroll naik.
    scrub: (tl, q, rig) => {
      q(".r-cast").forEach((c, i) => {
        const who = c.querySelector(".r-who");
        if (who) tl.from(who, { y: 26 }, i * 0.45);
        tl.from(c.querySelector(".r-say"), { scale: 0.4, y: 8, transformOrigin: "0% 100%" }, i * 0.45 + 0.4);
      });
      // Rakyat dan pedagang mengangkat tangan saat bubble-nya muncul (penjaga dan ratu memakai lengannya untuk reaksi kursor).
      ["commoner", "merchant"].forEach((n, i) => {
        const arm = rig(n)?.joint("upperArmR");
        if (arm) tl.from(arm, { ...pivot(arm), rotation: 22 }, i * 0.45 + 0.3);
      });
    },
    // Kursor dekat atau fokus di bab: penjaga mengangkat tombak, ratu melambai.
    react: (tl, rig) => {
      const spear = rig("guard")?.joint("upperArmR");
      const wave = rig("queen")?.joint("upperArmR");
      if (spear) tl.to(spear, { rotation: -10 }, 0);
      if (wave) tl.to(wave, { rotation: -125 }, 0).to(wave, { rotation: -105, duration: 0.22, yoyo: true, repeat: 3, ease: "sine.inOut" });
    },
  });

  return (
    <svg ref={root} viewBox="0 0 360 210" width="360" height="210" aria-hidden="true" className={`h-auto w-full ${className}`}>
      <path d={`M4 ${G + 1}H356`} fill="none" {...INK} opacity="0.35" />

      {/* Penonton: rakyat bertudung, pakaian polos seperti bubble default. */}
      <g className="r-cast">
        <g className="r-say">
          <path d={bubble(10, 24, 58, 30, 9)} fill="var(--bg)" {...INK} />
          <rect x="20" y="35" width="36" height="7" rx="3.5" fill="var(--text)" opacity="0.55" />
        </g>
        <g className="r-who">
          <Figure name="commoner" x={36} y={G} s={S} coat="var(--bg)" hat="hood" near={{ d: "M6 -71Q12 -56 9 -43", hand: [9, -43] }} />
        </g>
      </g>

      {/* Member: pedagang bertopi tinggi dengan lencana di dada. */}
      <g className="r-cast">
        <g className="r-say">
          <path d={bubble(82, 14, 60, 30, 9)} fill="var(--crystal)" {...INK} />
          <rect x="92" y="25" width="38" height="7" rx="3.5" fill="var(--on-crystal)" />
        </g>
        <g className="r-who">
          <Figure name="merchant" x={106} y={G} s={S} coat="var(--crystal)" cap="var(--bg)" hat="cap" near={{ d: "M6 -71Q14 -58 18 -48", hand: [18, -48] }}>
            <circle cx="2" cy="-62" r="5" fill="var(--accent)" {...INK} strokeWidth="2" />
          </Figure>
        </g>
      </g>

      {/* Moderator: penjaga yang mendorong pesan spam (bubble dicoret) keluar dengan ujung tombak. */}
      <g className="r-cast">
        <g className="r-say">
          <g transform="rotate(-16 186 40)">
            <path d={bubble(160, 26, 48, 26, 8)} fill="var(--surface-2)" {...INK} />
            <path d="M170 33l26 12M196 33l-26 12" fill="none" {...INK} />
          </g>
        </g>
        <g className="r-who">
          <Figure
            name="guard"
            x={176}
            y={G}
            s={S}
            coat="var(--surface)"
            cap="var(--bg)"
            hat="helm"
            near={{ d: "M6 -71Q16 -66 21 -58", hand: [21, -58] }}
            held={
              <g>
                <path d="M21 -3L28 -128" fill="none" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M28.7 -140L33 -126L28 -122L23.5 -127Z" fill="var(--bg)" {...INK} strokeWidth="2" />
              </g>
            }
          >
            <path d="M-3 -75H4L6 -31H-5Z" fill="var(--accent)" {...INK} strokeWidth="2" />
          </Figure>
        </g>
      </g>

      {/* Owner: raja bermahkota di depan sandaran singgasana, bubble paling menonjol. */}
      <g className="r-cast">
        <g className="r-say">
          <path d={bubble(226, 10, 66, 34, 10)} fill="var(--accent)" {...INK} />
          <rect x="238" y="23" width="42" height="8" rx="4" fill="var(--on-accent)" />
        </g>
        <g className="r-who">
          <Figure
            name="queen"
            x={258}
            y={G}
            s={S}
            coat="var(--accent)"
            cap="var(--crystal)"
            hat="crown"
            long
            back={<path d="M-22 -4V-108L-12 -118H14L24 -108V-4Z" fill="var(--surface)" {...INK} />}
            near={{ d: "M6 -71Q16 -60 15 -48", hand: [15, -48] }}
          />
        </g>
      </g>

      {/* Super Chat: dekrit besar dengan stempel lilin bernilai. */}
      <g className="r-cast">
        <g className="r-say">
          <path d="M303 70H347V170H303Z" fill="var(--surface)" {...INK} />
          <rect x="299" y="64" width="52" height="9" rx="4.5" fill="var(--bg)" {...INK} />
          <rect x="299" y="166" width="52" height="9" rx="4.5" fill="var(--bg)" {...INK} />
          <path d="M311 86H339M311 98H335M311 110H339M311 122H329" fill="none" {...INK} strokeWidth="2" opacity="0.6" />
          <path d="M318 150l-4 24 8-5 4 7 2-26zM332 150l4 24-8-5" fill="var(--accent)" {...INK} strokeWidth="2" />
          <circle cx="325" cy="146" r="15" fill="var(--accent)" {...INK} />
          <text x="325" y="151" textAnchor="middle" {...LABEL} fill="var(--on-accent)">
            Rp
          </text>
        </g>
        <path d={`M318 175V${G}M332 175V${G}`} fill="none" {...INK} />
      </g>
    </svg>
  );
}
