"use client";

import { type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { FINE_POINTER, MOTION_OK } from "../motion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Di bawah breakpoint lg Tailwind. */
const NARROW = "(width < 1024px)";
const WIDE = "(width >= 1024px)";

type Story = (tl: gsap.core.Timeline, q: (sel: string) => Element[]) => void;

/** Rentang scrub default: mulai saat art masuk dari bawah, selesai saat tengahnya di 45% layar. clamp() menjaga
 * ujungnya tetap bisa dicapai walau art ada di dasar halaman, jadi keadaan akhir tidak pernah tertahan. */
export const SCRUB_RANGE = ["clamp(top 92%)", "clamp(center 45%)"] as const;

/**
 * Gerak bersama untuk art landing:
 * - `story`: cerita pendek sekali jalan saat art masuk layar (atau langsung saat `scroll` false, layar pertama).
 * - `scrub`: adegan yang mengikuti posisi scroll (maju saat turun, mundur saat naik), hanya transform.
 * - bagian bertanda `data-follow="px"` condong ke arah kursor sejauh maksimal px itu.
 * Keduanya ditulis dengan from/fromTo/to sehingga DOM tanpa animasi adalah keadaan akhir yang utuh (versi gerak
 * minimal dan tanpa JS). Story, scrub, dan follow harus memakai elemen berbeda agar tidak berebut transform.
 */
export function useArtMotion(
  root: RefObject<SVGSVGElement | null>,
  story: Story | null,
  {
    gate = true,
    scroll = true,
    scrub,
    range = SCRUB_RANGE,
    narrowRange,
  }: { gate?: boolean; scroll?: boolean; scrub?: Story; range?: readonly [string, string]; narrowRange?: readonly [string, string] } = {},
) {
  useGSAP(
    () => {
      const el = root.current;
      if (!gate || !el) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(el);
        if (story) {
          const tl = gsap.timeline({
            defaults: { ease: "power3.out", duration: 0.5 },
            ...(scroll ? { scrollTrigger: { trigger: el, start: "top 85%", once: true } } : {}),
          });
          story(tl, q);
        }
      });
      // Scrub: rentang untuk layar sempit (di bawah lg, ada elemen sticky yang menutup bagian atas) didaftarkan terpisah.
      const addScrub = (media: string, r: readonly [string, string]) =>
        mm.add(media, () => {
          if (!scrub) return;
          const q = gsap.utils.selector(el);
          // Ease none: posisi gambar sebanding dengan posisi scroll; scrub 0.6 menghaluskan roda dan sentuhan.
          const tl = gsap.timeline({
            defaults: { ease: "none", duration: 1 },
            scrollTrigger: { trigger: el, start: r[0], end: r[1], scrub: 0.6 },
          });
          scrub(tl, q);
        });
      if (narrowRange) {
        addScrub(`${MOTION_OK} and ${NARROW}`, narrowRange);
        addScrub(`${MOTION_OK} and ${WIDE}`, range);
      } else addScrub(MOTION_OK, range);
      mm.add(FINE_POINTER, () => {
        const movers = gsap.utils.toArray<SVGElement>("[data-follow]", el).map((p) => ({
          a: Number(p.dataset.follow) || 6,
          x: gsap.quickTo(p, "x", { duration: 0.7, ease: "power3" }),
          y: gsap.quickTo(p, "y", { duration: 0.7, ease: "power3" }),
        }));
        const onMove = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          // Hanya saat art di layar; posisi kursor relatif ke tengah art, dibatasi -1..1.
          if (r.bottom < 0 || r.top > innerHeight) return;
          const nx = gsap.utils.clamp(-1, 1, (e.clientX - r.left - r.width / 2) / r.width);
          const ny = gsap.utils.clamp(-1, 1, (e.clientY - r.top - r.height / 2) / r.height);
          for (const m of movers) {
            m.x(nx * m.a);
            m.y(ny * m.a);
          }
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        return () => window.removeEventListener("pointermove", onMove);
      });
    },
    { dependencies: [gate], revertOnUpdate: true },
  );
}

/** Jalur bubble dengan sudut ekor tajam di kiri bawah, motif yang sama dengan .bubble-tail di situs. */
export function bubble(x: number, y: number, w: number, h: number, r = 10): string {
  return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}H${x}V${y + r}a${r} ${r} 0 0 1 ${r} ${-r}z`;
}

/** Bahasa gambar yang sama untuk semua art: garis tinta tebal seragam. */
export const INK = {
  stroke: "var(--text)",
  strokeWidth: 2.5,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
export const LABEL = {
  fontFamily: "inherit",
  fontWeight: 600,
  fontSize: 14,
} as const;
