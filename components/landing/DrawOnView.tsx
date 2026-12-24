"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { MOTION_OK } from "./motion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Ilustrasi di dalamnya digambar garis demi garis saat masuk layar (sekali), lalu isiannya muncul:
 * mata mengikuti urutan kerja di layar OBS. Gerak minimal: ilustrasi langsung utuh.
 */
export function DrawOnView({ children, className }: { children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const el = root.current!;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const lines = gsap.utils.toArray<SVGGeometryElement>("path[stroke], rect[stroke], line[stroke]", el).filter((s) => s.getAttribute("fill") === "none" || !s.getAttribute("fill"));
        const fills = gsap.utils.toArray<SVGElement>("svg > *", el).filter((s) => !lines.includes(s as SVGGeometryElement));
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 85%", once: true } });
        lines.forEach((s, i) => {
          const len = typeof s.getTotalLength === "function" ? s.getTotalLength() : 0;
          if (!len) return;
          tl.fromTo(s, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.7, ease: "power2.inOut", clearProps: "strokeDasharray,strokeDashoffset" }, i * 0.08);
        });
        tl.from(fills, { opacity: 0, duration: 0.4, stagger: 0.04, clearProps: "opacity" }, ">-0.3");
      });
    },
    { scope: root },
  );
  return (
    <div ref={root} className={className}>
      {children}
    </div>
  );
}
