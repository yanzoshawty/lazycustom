"use client";

import Link from "next/link";
import { useRef, useSyncExternalStore } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { CTA_LABEL, PRIMARY_CTA } from "./content";
import { ObsFrame } from "./ObsFrame";
import { ProductShot } from "./ProductShot";

gsap.registerPlugin(useGSAP);

/** Intro masih menutupi halaman selama <html> bertanda intro-pending (dipasang dan dilepas oleh Intro). */
function subscribeIntro(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
const introDoneSnapshot = () => !document.documentElement.classList.contains("intro-pending");
const introDoneServer = () => true;

const W = "hero-word inline-block";

export function Hero() {
  const root = useRef<HTMLElement>(null);
  // Animasi masuk menunggu intro selesai, supaya pengunjung baru benar-benar melihatnya.
  const introDone = useSyncExternalStore(subscribeIntro, introDoneSnapshot, introDoneServer);

  // Hanya geser posisi, tanpa opacity: semua isi hero terlihat dan tombol bisa diklik sejak frame pertama,
  // gerakannya sekadar membawa mata dari judul turun ke gambar produk.
  useGSAP(
    () => {
      if (!introDone) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .from(".hero-word", { yPercent: 22, duration: 0.8, stagger: 0.05 }, 0)
          .from(".hero-frame", { y: 56, duration: 1.1 }, 0.15);
      });
    },
    { scope: root, dependencies: [introDone] },
  );

  return (
    <section ref={root} aria-labelledby="hero-title" className="mx-auto max-w-7xl px-4 pb-20 pt-12 sm:px-6 md:pb-28 md:pt-20">
      {/* Judul tipografi penuh sebagai fokus layar. text-balance membagi baris sama panjang (dua baris di desktop),
          jadi tidak ada satu kata yatim di baris terakhir. */}
      <h1
        id="hero-title"
        className="relative z-10 font-head text-[clamp(2.6rem,7vw,6.75rem)] font-semibold text-balance leading-[0.95] tracking-[-0.04em] text-ink"
      >
        <span className={W}>Chat</span> <span className={W}>live</span> <span className={W}>YouTube</span>{" "}
        <span className={W}>yang</span> <span className={W}>terasa</span>{" "}
        {/* Satu kata dalam serif miring beraksen: suara manusia di judul, satu-satunya kata yang diberi warna. */}
        <span className={`${W} font-serif-accent font-normal italic tracking-[-0.01em] text-accent`}>punyamu</span>{" "}
        <span className={W}>sendiri</span>
      </h1>

      <div className="mt-10 grid gap-12 lg:mt-14 lg:grid-cols-12 lg:gap-8">
        <div className="grid content-start gap-7 lg:col-span-4 lg:pt-12">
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
        <figure className="hero-frame grid gap-3 lg:col-span-8 lg:-mr-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]">
          <ObsFrame label="Browser Source: chat YouTube">
            <div className="aspect-[4/5] sm:aspect-[16/10]">
              <ProductShot
                name="hero"
                priority
                alt="Simulasi chat live YouTube: bubble putih untuk viewer, bubble hijau mint untuk member, bubble biru muda untuk moderator, dan kartu Super Chat berwarna merah muda"
                className="absolute bottom-[6%] right-[5%] h-auto w-[66%] sm:w-[34%]"
              />
            </div>
          </ObsFrame>
          <figcaption className="text-sm text-ink-3">Template Sticker dengan bubble khusus per peran, ditangkap dari simulator chat yang sama dengan editor.</figcaption>
        </figure>
      </div>
    </section>
  );
}
