"use client";

import Link from "next/link";
import { useRef } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { CTA_LABEL, PRIMARY_CTA } from "./content";
import { MOTION_OK, useIntroDone } from "./motion";
import { ObsFrame } from "./ObsFrame";
import { Painted, PaintedCharacter } from "./Painted";
import { ProductShot } from "./ProductShot";
import { SHOTS } from "@/lib/landing-shots";

gsap.registerPlugin(useGSAP);

// Batas bawah tiap pesan pada hero.webp (pecahan tinggi gambar), ditulis e2e/render-landing.js saat merender.
const HERO_ROWS = SHOTS.hero.rows ?? [1];

const W = "hero-word inline-block";

export function Hero() {
  const root = useRef<HTMLElement>(null);
  // Animasi masuk menunggu intro selesai, supaya pengunjung baru benar-benar melihatnya.
  const introDone = useIntroDone();

  // Judul dan bingkai hanya bergeser (tanpa opacity): tombol bisa diklik sejak frame pertama. Lalu bubble di
  // gambar terbuka satu per satu dari atas (clip per baris), seperti pesan chat yang masuk bergantian.
  useGSAP(
    () => {
      if (!introDone) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const tl = gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .from(".hero-word", { yPercent: 22, duration: 0.8, stagger: 0.05 }, 0)
          .from(".hero-frame", { y: 56, duration: 1.1 }, 0.15);
        const shot = ".hero-shot";
        tl.set(shot, { clipPath: "inset(0 0 100% 0)" }, 0);
        HERO_ROWS.forEach((b, i) => tl.to(shot, { clipPath: `inset(0 0 ${((1 - b) * 100).toFixed(1)}% 0)`, duration: 0.4, ease: "power2.out" }, 0.7 + i * 0.38));
        tl.set(shot, { clearProps: "clipPath" });
      });
    },
    { scope: root, dependencies: [introDone] },
  );

  return (
    <section ref={root} aria-labelledby="hero-title" className="relative isolate">
      <Painted slot="hero" priority />
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-12 sm:px-6 md:pb-28 md:pt-20">
      {/* Judul tipografi penuh sebagai fokus layar. text-balance membagi baris sama panjang (dua baris di desktop),
          jadi tidak ada satu kata yatim di baris terakhir. */}
      <h1
        id="hero-title"
        className="relative z-10 font-head text-display font-semibold text-balance text-ink"
      >
        <span className={W}>Chat</span> <span className={W}>live</span> <span className={W}>YouTube</span>{" "}
        <span className={W}>yang</span> <span className={W}>terasa</span>{" "}
        {/* Satu kata dalam serif miring beraksen: suara manusia di judul, satu-satunya kata yang diberi warna. */}
        <span className={`${W} font-serif-accent font-normal italic tracking-accent text-accent`}>punyamu</span>{" "}
        <span className={W}>sendiri</span>
      </h1>

      <div className="mt-10 grid gap-12 lg:mt-14 lg:grid-cols-12 lg:gap-8">
        <div className="relative grid content-start gap-7 lg:col-span-4 lg:pt-12">
          {/* 640 sampai 1023 px: berdiri di sisi kanan blok teks (kolom tunggal). */}
          <PaintedCharacter who="yeet" className="max-sm:hidden lg:hidden bottom-0 right-0 h-[260px]" />
          <p className="max-w-[38ch] text-lg leading-relaxed text-ink-2">
            Atur bubble chat untuk viewer, member, moderator, dan owner di editor. Salin <span className="whitespace-nowrap">CSS-nya</span>, lalu tempel di Browser Source OBS.
          </p>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
            <Link href="/editor" className={PRIMARY_CTA}>
              {CTA_LABEL}
            </Link>
            {/* Aksi kedua sengaja berupa tautan teks: satu tombol saja yang berbobot di layar ini. */}
            <a
              href="#pasang"
              className="inline-flex h-12 items-center rounded-field text-base font-semibold text-ink underline decoration-line-strong decoration-1 underline-offset-[6px] transition hover:text-accent hover:decoration-accent"
            >
              Lihat cara pasang
            </a>
          </div>
          <p className="text-sm text-ink-3">Gratis, tanpa akun.</p>
        </div>

        {/* Asimetris: kolom teks sempit (4 dari 12), bingkai lebar yang menembus tepi kanan kontainer sampai tepi layar,
            jadi produk memotong grid dan bukan kolom kembar di sebelah teks. */}
        <figure className="hero-frame relative grid gap-3 lg:col-span-8 lg:self-start lg:-mr-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]">
          <ObsFrame label="Browser Source: chat YouTube">
            <div className="aspect-[4/5] sm:aspect-[16/10]">
              <ProductShot
                name="hero"
                priority
                // Lebar nyata: 90% bingkai di ponsel, 52% bingkai (sekitar 36vw di lg) di layar lebar.
                sizes="(min-width: 1024px) 36vw, (min-width: 640px) 52vw, 90vw"
                alt="Simulasi chat live YouTube dengan template Tab Nama: nama tiap pengirim tampil sebagai tab biru di atas bubble biru gelap. Tab viewer biru muda, tab member lebih pucat, tab moderator biru lebih tua, lalu kartu Super Chat Rp50.000 berheader biru muda"
                className="hero-shot absolute bottom-[3%] right-[5%] h-auto w-[90%] sm:w-[52%]"
              />
            </div>
          </ObsFrame>
          {/* lg ke atas: berdiri di tepi atas jendela OBS, di kanan judul, jadi terlihat utuh di layar pertama dan tidak di atas kotak-kotak. */}
          <PaintedCharacter who="yeet" className="max-lg:hidden bottom-[calc(100%-4px)] right-[5%] h-[min(32vh,330px)]" />
          <figcaption className="text-sm text-ink-3">Template Tab Nama: warna tab berganti per peran. Ditangkap dari simulator chat yang sama dengan editor.</figcaption>
        </figure>
      </div>
      </div>
    </section>
  );
}
