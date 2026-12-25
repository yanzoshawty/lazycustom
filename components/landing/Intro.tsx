"use client";

import { useCallback, useEffect, useRef } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { INTRO_KEY } from "./intro-boot";

gsap.registerPlugin(useGSAP);

const LOAD_CAP_MS = 4000;

const LINES = [
  { text: "Halo! Baru mulai streaming?", side: "left" },
  { text: "Chat-nya mau dibikin beda per peran", side: "right" },
  { text: "Tinggal desain, salin, tempel di OBS", side: "left" },
] as const;

/**
 * Intro singkat: tiga balon chat bergantian, nama produk, lalu tirai naik. Garis di bawah nama maju pelan
 * sampai 85% dan baru penuh setelah font dan halaman benar-benar selesai dimuat (tanpa angka palsu).
 * Satu timeline berlabel; berhenti di label "hold" sampai pemuatan nyata selesai. Bisa dilewati (tombol atau Escape).
 */
export function Intro() {
  const root = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);

  const finish = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      // Tanpa sessionStorage intro bisa tampil lagi di kunjungan berikutnya. Tidak apa-apa.
    }
    document.documentElement.classList.remove("intro-pending");
  }, []);

  const skip = useCallback(() => {
    if (tl.current && tl.current.progress() < 1) tl.current.seek("done").play();
    else finish();
  }, [finish]);

  useGSAP(
    () => {
      if (!document.documentElement.classList.contains("intro-pending")) return;
      let loaded = false;
      let cancelled = false;
      const resume = () => {
        // Hanya melanjutkan bila timeline sudah sampai label "hold"; kalau belum, jeda di "hold" akan lewat sendiri.
        if (loaded && !cancelled && t.paused() && t.time() >= t.labels.hold) t.play();
      };
      const t = gsap.timeline({ defaults: { ease: "power3.out", duration: 0.4 }, onComplete: finish });
      t.from(".intro-bubble", { y: 14, autoAlpha: 0, stagger: 0.22 }, "bubbles")
        .from(".intro-brand", { y: 12, autoAlpha: 0 }, "bubbles+=0.6")
        .fromTo(".intro-line", { scaleX: 0 }, { scaleX: 0.85, duration: 1.1, ease: "power2.out" }, "bubbles")
        .addLabel("hold", ">")
        .addPause("hold", resume)
        .addLabel("done")
        .to(".intro-line", { scaleX: 1, duration: 0.2, ease: "power1.out" }, "done")
        .to(".intro-stage", { y: -16, autoAlpha: 0, duration: 0.25, ease: "power2.in" }, "done+=0.25")
        .to(root.current, { yPercent: -100, duration: 0.5, ease: "power3.inOut" }, "done+=0.3");
      tl.current = t;

      const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
      let onLoad: (() => void) | undefined;
      const pageLoaded = new Promise<void>((r) => {
        if (document.readyState === "complete") r();
        else {
          onLoad = () => r();
          window.addEventListener("load", onLoad, { once: true });
        }
      });
      const open = () => {
        loaded = true;
        resume();
      };
      Promise.all([fontsReady, pageLoaded]).then(() => !cancelled && open());
      // Tunggu dibatasi supaya scroll (dikunci oleh intro-pending) tidak terkunci bila load macet.
      const cap = window.setTimeout(() => !cancelled && open(), LOAD_CAP_MS);
      return () => {
        cancelled = true;
        window.clearTimeout(cap);
        if (onLoad) window.removeEventListener("load", onLoad);
      };
    },
    { scope: root },
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && document.documentElement.classList.contains("intro-pending")) skip();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [skip]);

  return (
    <div ref={root} className="intro-overlay fixed inset-0 z-50 hidden flex-col items-center justify-center bg-bg px-4" role="presentation">
      <div className="intro-stage grid w-full max-w-sm gap-3" aria-hidden="true">
        <ul className="grid gap-2.5">
          {LINES.map((l) => (
            <li
              key={l.text}
              className={`intro-bubble w-fit max-w-[85%] px-4 py-2.5 text-base font-semibold ${
                l.side === "left" ? "bubble-tail border border-line bg-surface text-ink" : "ml-auto rounded-[20px_20px_6px_20px] bg-crystal text-on-crystal"
              }`}
            >
              {l.text}
            </li>
          ))}
        </ul>
        <p className="intro-brand mt-8 font-title text-3xl font-semibold tracking-tight text-ink">
          Lazycustom <span className="font-serif-accent font-normal italic">Livechat</span>
        </p>
        <div className="h-0.5 bg-line">
          <div className="intro-line h-full origin-left bg-crystal" />
        </div>
      </div>
      <button
        type="button"
        onClick={skip}
        className="absolute bottom-6 right-4 inline-flex h-11 items-center rounded-field border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition hover:border-accent hover:text-accent sm:right-6"
      >
        Lewati intro
      </button>
    </div>
  );
}
