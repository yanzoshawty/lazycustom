"use client";

import { type RefObject, useEffect, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { FINE_POINTER, MOTION_OK } from "../motion";
import { allRigs, findRig, headProxy, idleTimeline, lookAngle, type HeadProxy, type RigHandle } from "./Rig";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Akses rig bernama di art ini; rig yang tidak ada mengembalikan null (art fallback tanpa tokoh tertentu). */
export type RigOf = (name: string) => RigHandle | null;
type Story = (tl: gsap.core.Timeline, q: (sel: string) => Element[], rig: RigOf) => void;
/** Reaksi saat kursor mendekat atau fokus masuk ke bab art: timeline yang diputar maju lalu mundur. */
type React = (tl: gsap.core.Timeline, rig: RigOf) => void;

/** Rentang scrub default: mulai saat art masuk dari bawah, selesai saat tengahnya di 45% layar. clamp() menjaga
 * ujungnya tetap bisa dicapai walau art ada di dasar halaman, jadi keadaan akhir tidak pernah tertahan. */
export const SCRUB_RANGE = ["clamp(top 92%)", "clamp(center 45%)"] as const;
/** Kursor dianggap dekat bila di dalam kotak art yang diperluas seperempat ukurannya. */
const NEAR = 0.75;

/** true setelah art pertama kali berada dalam sekitar satu layar dari viewport; sebelum itu tidak ada timeline. */
function useNear(root: RefObject<Element | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = root.current;
    if (!el || near) return;
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        io.disconnect();
        // Task terpisah per art: beberapa art yang mendekat bersamaan tidak dibangun dalam satu task panjang.
        setTimeout(() => setNear(true), 0);
      }
    }, { rootMargin: "100% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [root, near]);
  return near;
}

/**
 * Gerak bersama untuk art landing, dibangun baru setelah art mendekati layar:
 * - `story`: cerita pendek sekali jalan saat art masuk layar (atau langsung saat `scroll` false, layar pertama).
 * - `scrub`: adegan yang mengikuti posisi scroll (maju saat turun, mundur saat naik), hanya transform/opacity.
 * - idle: tiap rig bernapas, bergoyang, dan berkedip selama art terlihat; pause di luar layar atau tab tersembunyi.
 * - kursor (pointer halus saja): kepala tiap rig menoleh dalam batas, `react` diputar saat kursor dekat atau
 *   fokus keyboard masuk ke bab; bagian `data-follow="px"` condong ke kursor.
 * Semua ditulis dengan from/fromTo/to sehingga DOM tanpa animasi adalah keadaan akhir yang utuh (versi gerak
 * minimal dan tanpa JS). Satu properti di satu sendi hanya dipakai satu lapisan gerak.
 */
export function useArtMotion(
  root: RefObject<SVGSVGElement | null>,
  story: Story | null,
  {
    gate = true,
    scroll = true,
    scrub,
    range = SCRUB_RANGE,
    react,
    version,
  }: {
    gate?: boolean;
    scroll?: boolean;
    scrub?: Story;
    range?: readonly [string, string];
    react?: React;
    /** Berubah saat isi art diganti (misal gambar gagal dimuat dan tokoh SVG dipakai): gerak dibangun ulang. */
    version?: unknown;
  } = {},
) {
  const near = useNear(root);
  useGSAP(
    () => {
      const el = root.current;
      if (!gate || !near || !el) return;
      const rig: RigOf = (n) => findRig(el, n);
      const mm = gsap.matchMedia();
      // Proxy kepala dipakai bersama oleh idle (miring) dan kursor (menoleh).
      let heads: Array<{ rig: RigHandle; head: HeadProxy }> = [];
      mm.add(MOTION_OK, () => {
        // Urai transform semua target dulu (hanya baca): tanpa ini tiap tween membaca getComputedStyle sesudah
        // tween sebelumnya menulis transform, dan halaman dihitung ulang gayanya puluhan kali dalam satu task.
        gsap.utils.toArray<Element>("[data-joint], [class], [data-follow]", el).forEach((t) => gsap.getProperty(t, "x"));
        const q = gsap.utils.selector(el);
        if (story) {
          const tl = gsap.timeline({
            defaults: { ease: "power3.out", duration: 0.5 },
            ...(scroll ? { scrollTrigger: { trigger: el, start: "top 85%", once: true } } : {}),
          });
          story(tl, q, rig);
        }
        heads = [];
        const idles = allRigs(el).map((r, i) => {
          const head = headProxy(r);
          if (head) heads.push({ rig: r, head });
          return idleTimeline(r, i * 1.1, head);
        });
        if (!idles.length) return;
        let inView = false;
        const sync = () => idles.forEach((t) => (inView && !document.hidden ? t.play() : t.pause()));
        // IntersectionObserver, bukan ScrollTrigger: tanpa baca layout saat dibuat dan saat refresh.
        const seen = new IntersectionObserver((es) => {
          inView = es.some((e) => e.isIntersecting);
          sync();
        });
        seen.observe(el);
        document.addEventListener("visibilitychange", sync);
        return () => {
          seen.disconnect();
          document.removeEventListener("visibilitychange", sync);
          // Tolehan kepala ditulis lewat gsap.set di luar konteks (onUpdate quickTo), jadi revert tidak mengembalikannya.
          for (const { head } of heads) {
            gsap.killTweensOf(head.p);
            head.p.look = head.p.tilt = 0;
            head.apply();
          }
          heads = [];
        };
      });
      mm.add(MOTION_OK, () => {
        if (!scrub) return;
        const q = gsap.utils.selector(el);
        // Ease none: posisi gambar sebanding dengan posisi scroll; scrub 0.6 menghaluskan roda dan sentuhan.
        const tl = gsap.timeline({
          defaults: { ease: "none", duration: 1 },
          scrollTrigger: { trigger: el, start: range[0], end: range[1], scrub: 0.6 },
        });
        scrub(tl, q, rig);
      });
      mm.add(FINE_POINTER, () => {
        const movers = gsap.utils.toArray<SVGElement>("[data-follow]", el).map((p) => ({
          a: Number(p.dataset.follow) || 6,
          x: gsap.quickTo(p, "x", { duration: 0.7, ease: "power3" }),
          y: gsap.quickTo(p, "y", { duration: 0.7, ease: "power3" }),
        }));
        const lookers = heads.map(({ rig: r, head }) => ({ r, to: gsap.quickTo(head.p, "look", { duration: 0.6, ease: "power3", onUpdate: head.apply }) }));
        let reaction: gsap.core.Timeline | null = null;
        if (react) {
          reaction = gsap.timeline({ paused: true, defaults: { duration: 0.45, ease: "power2.out" } });
          react(reaction, rig);
        }
        let hot = false, focused = false;
        const setHot = (v: boolean) => {
          if (!reaction || v === hot) return;
          hot = v;
          if (v) reaction.play();
          else reaction.reverse();
        };
        const onMove = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          // Hanya saat art di layar; posisi kursor relatif ke tengah art.
          if (r.bottom < 0 || r.top > innerHeight) return;
          const rx = (e.clientX - r.left - r.width / 2) / r.width;
          const ry = (e.clientY - r.top - r.height / 2) / r.height;
          const nx = gsap.utils.clamp(-1, 1, rx);
          const ny = gsap.utils.clamp(-1, 1, ry);
          for (const m of movers) {
            m.x(nx * m.a);
            m.y(ny * m.a);
          }
          for (const l of lookers) l.to(lookAngle(l.r.facing, nx, ny));
          setHot(focused || (Math.abs(rx) < NEAR && Math.abs(ry) < NEAR));
        };
        // Fokus keyboard di bab yang memuat art memicu reaksi yang sama, tanpa bergantung pada hover.
        const area = el.closest("section") ?? el.parentElement;
        const onFocus = () => { focused = true; setHot(true); };
        const onBlur = (e: FocusEvent) => {
          if (area && e.relatedTarget instanceof Node && area.contains(e.relatedTarget)) return;
          focused = false;
          setHot(false);
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        area?.addEventListener("focusin", onFocus);
        area?.addEventListener("focusout", onBlur);
        return () => {
          window.removeEventListener("pointermove", onMove);
          area?.removeEventListener("focusin", onFocus);
          area?.removeEventListener("focusout", onBlur);
        };
      });
    },
    { dependencies: [gate, near, version], revertOnUpdate: true },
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
