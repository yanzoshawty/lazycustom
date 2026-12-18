"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Smooth scroll Lenis untuk halaman utama saja. Editor sengaja tidak memakainya karena panel-panelnya
 * punya scroll sendiri dan drag gambar di canvas. Satu jam (ticker GSAP) menggerakkan Lenis dan
 * ScrollTrigger supaya tidak ada dua loop animasi yang berebut frame. Mati total untuk gerak minimal.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Jarak di bawah nav diambil Lenis dari scroll-margin-top bab (scroll-mt-[72px]); offset di sini akan menggandakannya.
    const lenis = new Lenis({ anchors: true, autoRaf: false });
    lenis.on("scroll", ScrollTrigger.update);
    // Selama intro berjalan (html.intro-pending) halaman tidak boleh bergulir di bawah lapisan.
    const root = document.documentElement;
    const sync = () => (root.classList.contains("intro-pending") ? lenis.stop() : lenis.start());
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      mo.disconnect();
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
    };
  }, []);
  return null;
}
