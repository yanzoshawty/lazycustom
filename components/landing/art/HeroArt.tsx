"use client";

import { useRef } from "react";
import { useIntroDone } from "../motion";
import { Figure } from "./Figure";
import { bubble, INK, useArtMotion } from "./useArtMotion";

/**
 * Relevansi: siaran = pengumuman di alun-alun. Pembawa pengumuman meniup terompet dan bunyinya keluar
 * sebagai bubble chat; perkamen di tangannya adalah desain yang dibacakan ke semua orang. Lambang di panji
 * terompet adalah sudut ekor bubble, motif situs.
 */
export function HeroArt({ className = "" }: { className?: string }) {
  const root = useRef<SVGSVGElement>(null);
  const introDone = useIntroDone();
  useArtMotion(
    root,
    (tl, q) => {
      // Perkamen membuka dari gulungan atas, panji berayun turun, lalu bunyi terompet keluar sebagai pesan.
      tl.from(q(".h-roll"), { scaleY: 0.12, transformOrigin: "50% 0%", duration: 0.7, ease: "power2.out" })
        .from(q(".h-flag"), { rotate: -14, transformOrigin: "0% 0%", duration: 0.8, ease: "elastic.out(1, 0.5)" }, "<")
        .from(q(".h-bub"), { scale: 0, transformOrigin: "0% 100%", duration: 0.45, stagger: 0.3, ease: "back.out(1.6)" }, "-=0.4");
    },
    {
      gate: introDone,
      scroll: false,
      // Hero sudah di layar saat halaman dibuka: scrub berangkat dari keadaan utuh (to), bukan menuju ke sana.
      // Saat hero digulir pergi, pesan naik bertingkat (yang terakhir paling cepat) dan pembawa pengumuman turun.
      scrub: (tl, q, rig) => {
        tl.to(q(".h-up"), { y: (i: number) => -16 - i * 16 }, 0).to(q(".h-herald"), { y: 10, rotate: -3, transformOrigin: "30% 100%" }, 0);
        // Fase scroll: dekrit selesai dibacakan, lengan pemegang perkamen turun ke samping badan.
        const arm = rig("herald")?.joint("upperArmL");
        if (arm) tl.to(arm, { rotation: 14 }, 0);
      },
      range: ["clamp(top 70%)", "clamp(bottom top)"],
      // Kursor dekat atau fokus di hero: terompet diangkat lebih tinggi, turun lagi saat kursor menjauh.
      react: (tl, rig) => {
        const arm = rig("herald")?.joint("upperArmR");
        if (arm) tl.to(arm, { rotation: -14 }, 0);
      },
    },
  );

  return (
    <svg ref={root} viewBox="0 0 320 222" width="320" height="222" aria-hidden="true" className={`h-auto w-full ${className}`}>
      <path d="M6 211H314" fill="none" {...INK} opacity="0.35" />
      <g className="h-herald">
        <Figure
          name="herald"
          x={74}
          y={210}
          s={1.5}
          coat="var(--crystal)"
          cap="var(--accent)"
          hat="beret"
          far={{ d: "M-6 -71Q-15 -69 -24 -62", hand: [-24, -62] }}
          near={{ d: "M6 -71Q15 -60 25 -79", hand: [25, -79] }}
          farHeld={
            <>
              <g className="h-roll">
                <path d="M-36 -60H-13V-18H-36Z" fill="var(--surface)" {...INK} />
                <path d="M-31 -50H-18M-31 -42H-20M-31 -34H-18M-31 -26H-23" fill="none" {...INK} strokeWidth="2" opacity="0.6" />
                <rect x="-39" y="-22" width="29" height="7" rx="3.5" fill="var(--bg)" {...INK} />
              </g>
              {/* Gulungan atas tetap di tempat (dipegang tangan), perkamen membuka ke bawah darinya. */}
              <rect x="-39" y="-65" width="29" height="7" rx="3.5" fill="var(--bg)" {...INK} />
            </>
          }
          held={
            <g>
              <g className="h-flag">
                <path d="M28 -93L54 -107V-80L41 -84L28 -70Z" fill="var(--accent)" {...INK} />
                <path d={bubble(33, -94, 16, 12, 4)} fill="var(--bg)" {...INK} strokeWidth="2" />
              </g>
              <path d="M12 -84L63 -112" fill="none" stroke="var(--text)" strokeWidth="6" strokeLinecap="round" />
              <path d="M12 -84L63 -112" fill="none" stroke="var(--bg)" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M62 -110L77 -109L69 -126L60 -114Z" fill="var(--bg)" {...INK} />
            </g>
          }
        />
      </g>
      {/* Bunyi terompet keluar sebagai tiga pesan; yang terakhir lebih besar, seperti dekrit yang dibacakan. */}
      <g data-follow="6">
        <g className="h-up">
          <g className="h-bub">
            <path d={bubble(196, 12, 108, 30)} fill="var(--accent)" {...INK} />
            <rect x="208" y="23" width="62" height="8" rx="4" fill="var(--on-accent)" />
          </g>
        </g>
        <g className="h-up">
          <g className="h-bub">
            <path d={bubble(206, 54, 100, 30)} fill="var(--bg)" {...INK} />
            <rect x="218" y="65" width="72" height="8" rx="4" fill="var(--text)" opacity="0.55" />
          </g>
        </g>
        <g className="h-up">
          <g className="h-bub">
            <path d={bubble(196, 96, 116, 44)} fill="var(--crystal)" {...INK} />
            <rect x="208" y="107" width="44" height="8" rx="4" fill="var(--on-crystal)" />
            <rect x="208" y="122" width="84" height="8" rx="4" fill="var(--on-crystal)" opacity="0.6" />
          </g>
        </g>
      </g>
    </svg>
  );
}
