"use client";

import type Image from "next/image";
import { type RefObject, useEffect, useRef, useState } from "react";
import manifest from "@/public/landing/3d/herald.manifest.json";
import {
  FINE_POINTER_QUERY,
  heraldMode,
  heraldWeights,
  idleAfterLoad,
  posterFor,
  readHeraldEnv,
  scrollProgress,
  type HeraldMode,
  type Weights,
} from "./herald-state";
import type { HeraldGL } from "./herald-gl";
import type { PosterState } from "./HeroHerald";

const P = manifest.posters;
const ALT = { trumpet: P.trumpet, scroll: P.scroll, present: P.present } as const;
/** Kursor dianggap dekat bila di dalam kotak art yang diperluas seperempat ukurannya (sama dengan art lain). */
const NEAR = 0.75;
const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));

type Props = {
  box: RefObject<HTMLDivElement | null>;
  setPoster: (s: PosterState) => void;
  /** next/image dari cangkang (lihat komentar di HeroHerald). */
  Img: typeof Image;
  sizes: string;
};

/**
 * Jalur pembawa pengumuman (herald-state): "gl" memuat herald-gl lewat import() dan memudarkan kanvas masuk
 * sesudah frame GL pertama; "poster" (hemat data, perangkat lemah, tanpa WebGL2, konteks hilang, GLB gagal)
 * berganti poster mengikuti keadaan yang sama; "static" (gerak minimal) tidak memasang apa pun.
 */
export default function HeraldDriver({ box, setPoster, Img, sizes }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const gl = useRef<HeraldGL | null>(null);
  const [mode, setMode] = useState<HeraldMode | null>(null);
  const [live, setLive] = useState(false);
  const [pose, setPose] = useState<keyof Weights>("idle");
  // Sebelum poster lain dipasang, pose yang tampil tetap idle (lihat efek di bawah).
  const [extra, setExtra] = useState(false);
  const shown = extra ? pose : "idle";
  // Kirim keadaan masukan terakhir ke kanvas atau poster; diisi efek masukan di bawah.
  const apply = useRef(() => {});

  // Jalur dipilih sekali, saat kotak berada dalam sekitar satu layar dari viewport; sebelum itu tidak ada apa pun.
  useEffect(() => {
    const el = box.current;
    if (!el || mode) return;
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      setMode(heraldMode(readHeraldEnv()));
    }, { rootMargin: "100% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [box, mode]);

  useEffect(() => {
    setPoster(live ? "under" : shown === "idle" ? "on" : "off");
  }, [live, shown, setPoster]);

  // Poster lain baru dipasang pada scroll, gerak pointer, sentuhan, atau tombol pertama: sebelum itu tidak ada pose
  // lain yang dibutuhkan, dan muat halaman tidak menanggungnya. Halaman yang sudah di-scroll langsung memasangnya.
  useEffect(() => {
    if (mode !== "poster") return;
    const on = () => setExtra(true);
    if (scrollY > 0) on();
    const evs = ["scroll", "pointermove", "pointerdown", "keydown"] as const;
    evs.forEach((e) => addEventListener(e, on, { once: true, passive: true }));
    return () => evs.forEach((e) => removeEventListener(e, on));
  }, [mode]);

  useEffect(() => {
    const el = canvas.current;
    if (mode !== "gl" || !el) return;
    const ac = new AbortController();
    const fallback = () => {
      gl.current?.dispose();
      gl.current = null;
      setLive(false);
      setMode("poster");
    };
    // Mulai sesudah halaman selesai dimuat dan main thread menganggur: evaluasi three (~0.1 s) tidak berebut
    // dengan hidrasi dan animasi masuk. Poster tetap tampil selama itu.
    idleAfterLoad(ac.signal)
      .then(() => import("./herald-gl"))
      .then((m) => m.startHerald(el, { signal: ac.signal, onFirstFrame: () => setLive(true), onLost: fallback }))
      .then((c) => {
        gl.current = c;
        apply.current();
      })
      .catch(() => { if (!ac.signal.aborted) fallback(); });
    return () => {
      ac.abort();
      gl.current?.dispose();
      gl.current = null;
    };
  }, [mode]);

  // Masukan yang sama untuk kanvas dan set poster: scroll hero, kursor dekat atau fokus keyboard, arah kursor.
  useEffect(() => {
    const el = box.current;
    if (!el || !mode || mode === "static") return;
    const s = { p: 0, hot: false, focused: false };
    apply.current = () => {
      if (gl.current) {
        gl.current.setScroll(s.p);
        gl.current.setHot(s.hot);
      } else setPose(posterFor(heraldWeights(s.p, s.hot ? 1 : 0)));
    };
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        s.p = scrollProgress(el.getBoundingClientRect().top, innerHeight, scrollY);
        apply.current();
      });
    };
    const fine = matchMedia(FINE_POINTER_QUERY).matches;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const rx = (e.clientX - r.left - r.width / 2) / r.width;
      const ry = (e.clientY - r.top - r.height / 2) / r.height;
      gl.current?.setLook(clamp1(rx), clamp1(ry));
      const hot = s.focused || (Math.abs(rx) < NEAR && Math.abs(ry) < NEAR);
      if (hot !== s.hot) {
        s.hot = hot;
        apply.current();
      }
    };
    // Pointer keluar jendela, jendela kehilangan fokus, atau tab disembunyikan: terompet turun, kepala lurus lagi.
    const onLeave = (e: Event) => {
      if (e.type === "pointerout" && (e as PointerEvent).relatedTarget) return;
      gl.current?.setLook(0, 0);
      if (!s.hot || s.focused) return;
      s.hot = false;
      apply.current();
    };
    // Fokus keyboard di hero memicu reaksi yang sama, tanpa bergantung pada hover (juga di layar sentuh).
    const area = el.closest("section") ?? el.parentElement;
    const onFocus = () => {
      s.focused = s.hot = true;
      apply.current();
    };
    const onBlur = (e: FocusEvent) => {
      if (area && e.relatedTarget instanceof Node && area.contains(e.relatedTarget)) return;
      s.focused = s.hot = false;
      apply.current();
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll, { passive: true });
    if (fine) {
      addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerout", onLeave);
      addEventListener("blur", onLeave);
      document.addEventListener("visibilitychange", onLeave);
    }
    area?.addEventListener("focusin", onFocus);
    area?.addEventListener("focusout", onBlur);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onLeave);
      removeEventListener("blur", onLeave);
      document.removeEventListener("visibilitychange", onLeave);
      area?.removeEventListener("focusin", onFocus);
      area?.removeEventListener("focusout", onBlur);
      apply.current = () => {};
    };
  }, [box, mode]);

  const fade = "object-contain transition-opacity duration-300";
  return (
    <>
      {mode === "poster" && extra &&
        (Object.keys(ALT) as Array<keyof typeof ALT>).map((k) => (
          // Satu poster lain gagal dimuat: kembali ke poster idle saja, jangan pernah kotak kosong.
          <Img key={k} src={ALT[k]} fill alt="" sizes={sizes} onError={() => setExtra(false)} className={`${fade} ${shown === k ? "opacity-100" : "opacity-0"}`} />
        ))}
      {mode === "gl" && (
        <canvas
          ref={canvas}
          aria-hidden="true"
          data-herald-canvas=""
          data-live={live ? "" : undefined}
          className={`absolute inset-0 size-full transition-opacity duration-500 ${live ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </>
  );
}
