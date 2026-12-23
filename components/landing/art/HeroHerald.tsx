"use client";

import Image from "next/image";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useIntroDone } from "../motion";
import { HeroArt } from "./HeroArt";

// Logika (jalur, masukan, kanvas) dimuat terpisah sesudah halaman terbuka, jadi first load "/" hanya memuat cangkang.
// HeraldDriver sengaja tidak mengimpor modul yang juga dipakai first load (gsap, next/image, ../motion): modul
// bersama membuat bundler memecah chunk landing dan first load justru membesar (diukur, lihat laporan Task 16).
const HeraldDriver = lazy(() => import("./HeraldDriver"));

/** Poster pertama dan rasio kotaknya; dites sama dengan herald.manifest.json (posters.default, posters.size). */
export const POSTER_SRC = "/landing/3d/herald-poster.webp";
export const POSTER_ASPECT = "aspect-[3/4]";
// Lebar kotak dan sizes poster ditulis berdampingan supaya tetap sama.
const WIDTH = "w-40 sm:w-48 lg:w-64";
const SIZES = "(min-width: 1024px) 256px, (min-width: 640px) 192px, 160px";

/** "on" tampil; "off" disembunyikan untuk poster lain; "under" disembunyikan sesudah kanvas selesai memudar masuk. */
export type PosterState = "on" | "off" | "under";

/**
 * Pembawa pengumuman 3D di hero. Poster WebP (render dari kamera yang sama dengan kanvas) tampil sejak HTML
 * pertama. Sesudah halaman terbuka HeraldDriver dimuat; saat kotak berada dalam sekitar satu layar dari viewport ia memilih jalur:
 * kanvas Three.js, set poster, atau poster diam. Poster gagal dimuat: tokoh SVG lama.
 */
export function HeroHerald({ className = "" }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  // HeraldDriver dipasang sesudah load, sesudah intro membuka halaman, lalu 1.5 detik (animasi masuk hero selesai)
  // dan satu periode idle. Diukur: dipasang lebih awal memundurkan LCP mobile (teks yang terbuka saat intro selesai)
  // ~100 ms dan menambah ~30 ms TBT, karena kerjanya jatuh tepat di frame pembukaan.
  const introDone = useIntroDone();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!introDone) return;
    let idle = 0;
    let timer = 0;
    const go = () => {
      timer = window.setTimeout(() => {
        if (typeof requestIdleCallback === "function") idle = requestIdleCallback(() => setReady(true), { timeout: 3000 });
        else setReady(true);
      }, 1500);
    };
    if (document.readyState === "complete") go();
    else addEventListener("load", go, { once: true });
    return () => {
      removeEventListener("load", go);
      clearTimeout(timer);
      if (idle) cancelIdleCallback(idle);
    };
  }, [introDone]);
  const [poster, setPoster] = useState<PosterState>("on");
  const [svg, setSvg] = useState(false);

  return (
    <div ref={box} className={`relative ${POSTER_ASPECT} ${WIDTH} ${className}`}>
      {svg ? (
        <HeroArt className="absolute inset-x-0 bottom-0" />
      ) : (
        <>
          {/* Poster tetap di bawah kanvas sampai kanvas selesai memudar masuk, jadi tidak ada kilat kosong. */}
          <Image
            src={POSTER_SRC}
            fill
            // Di kolom teks poster ini elemen LCP di ponsel: eager + prioritas tinggi. Dengan lazy, LCP mobile mundur
            // ~1.3 detik (gambar baru diminta sesudah tata letak; diukur, laporan Task 16).
            loading="eager"
            fetchPriority="high"
            alt=""
            sizes={SIZES}
            onError={() => setSvg(true)}
            // Kembali ke "on" (konteks hilang, pose idle lagi) tanpa transisi: kotak tidak pernah kosong. Memudar keluar tetap halus.
            className={`object-contain ${poster === "on" ? "opacity-100" : "opacity-0 transition-opacity duration-300"} ${poster === "under" ? "delay-500" : ""}`}
          />
          {ready && (
            <Suspense fallback={null}>
              <HeraldDriver box={box} setPoster={setPoster} Img={Image} sizes={SIZES} />
            </Suspense>
          )}
        </>
      )}
    </div>
  );
}
