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
      {/* Judul tipografi penuh sebagai fokus layar. Patahan baris dipaksa hanya di desktop supaya baris terakhir
          pendek dan bingkai produk bisa naik ke ruang kosong di sebelahnya. */}
      <h1
        id="hero-title"
        className="relative z-10 font-head text-[clamp(2.75rem,7.6vw,7.25rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-ink"
      >
        <span className={W}>Chat</span> <span className={W}>live</span> <span className={W}>YouTube</span>
        <br className="hidden lg:inline" /> <span className={W}>yang</span> <span className={W}>terasa</span>{" "}
        {/* Satu kata dalam serif miring beraksen: suara manusia di judul, satu-satunya kata yang diberi warna. */}
        <span className={`${W} pr-[0.06em] font-serif-accent font-normal italic tracking-[-0.01em] text-accent`}>punyamu</span>
        <br className="hidden lg:inline" /> <span className={W}>sendiri</span>
      </h1>

      <div className="mt-10 grid gap-12 lg:mt-0 lg:grid-cols-12 lg:gap-8">
        <div className="grid content-start gap-7 lg:col-span-4 lg:pt-14">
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

        {/* Asimetris: bingkai naik ke baris terakhir judul dan melebar sampai tepi layar kanan, jadi produk
            memotong grid dan terbaca sebagai lanjutan judul, bukan kolom kembar di sebelahnya. */}
        <figure className="hero-frame grid gap-3 lg:col-span-8 lg:-mr-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] lg:-mt-[min(5.2vw,5rem)]">
          <ObsFrame label="Browser Source: chat YouTube">
            <div className="aspect-[4/5] sm:aspect-[16/10]">
              <ProductShot
                name="hero"
                priority
                alt="Simulasi chat live YouTube: bubble putih untuk viewer, bubble hijau mint untuk member, dan kartu Super Chat Rp20.000 berwarna merah muda"
                className="absolute right-[5%] top-1/2 h-auto w-[66%] -translate-y-1/2 rounded-md sm:w-[36%]"
              />
            </div>
          </ObsFrame>
          <figcaption className="text-sm text-ink-3">Template Sticker dengan bubble khusus member, dirender langsung dari editor.</figcaption>
        </figure>
      </div>
    </section>
  );
}
