"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight } from "@phosphor-icons/react";
import { TEMPLATES } from "@/lib/design/templates";
import { BubbleField } from "../BubbleField";
import ScrollReveal from "../reactbits/ScrollReveal";
import SplitText from "../reactbits/SplitText";
import { Thumb } from "../TemplatesPanel";
import { Chapter } from "./Chapter";
import { CHAPTERS, CTA_LABEL, INSTALL, STEPS } from "./content";
import { demoDesign } from "./demo-design";
import { Footer } from "./Footer";
import { Intro } from "./Intro";
import { LivePreview } from "./LivePreview";
import { Nav } from "./Nav";
import { SmoothScroll } from "./SmoothScroll";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const primaryCta =
  "bubble-tail inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap bg-accent px-6 text-base font-semibold text-on-accent transition hover:brightness-110 active:translate-y-px";
const secondaryCta =
  "inline-flex h-12 items-center justify-center whitespace-nowrap rounded-field border border-line-strong bg-surface px-6 text-base font-semibold text-ink transition hover:border-accent hover:text-accent active:translate-y-px";

/** Intro masih menutupi halaman selama <html> bertanda intro-pending (dipasang dan dilepas oleh Intro). */
function subscribeIntro(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
const introDoneSnapshot = () => !document.documentElement.classList.contains("intro-pending");
const introDoneServer = () => true;

const HEADLINE = "Chat live YouTube yang terasa punyamu sendiri";
// min-h tiga baris: dengan Outfit judul ini tiga baris di HP maupun desktop. Tinggi dipesan sejak awal supaya
// pergantian dari font cadangan ke Outfit (beda lebar, beda jumlah baris) tidak mendorong isi hero ke bawah.
const HEADLINE_CLASS = "block min-h-[3.12em] font-display text-[clamp(2.4rem,5.2vw,4.4rem)] font-bold leading-[1.04] tracking-tight text-ink";

function Hero() {
  const root = useRef<HTMLElement>(null);
  const design = useMemo(() => demoDesign(), []);
  // Animasi judul dan masuknya hero menunggu intro selesai, supaya pengunjung baru benar-benar melihatnya.
  const introDone = useSyncExternalStore(subscribeIntro, introDoneSnapshot, introDoneServer);

  // Urutan masuk: judul (SplitText), lalu produk dan penjelasannya. Tombol aksi sengaja tidak dianimasikan
  // supaya selalu terlihat dan bisa diklik sejak frame pertama.
  useGSAP(
    () => {
      if (!introDone) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { duration: 0.7, ease: "power3.out" } });
        tl.from(".hero-preview", { y: 32, autoAlpha: 0, scale: 0.97, duration: 0.9 }, 0.15)
          .from(".hero-sub", { y: 16, autoAlpha: 0 }, 0.45);
      });
    },
    { scope: root, dependencies: [introDone] },
  );

  return (
    <section ref={root} className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 md:pt-16 lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-14 lg:pb-20">
      <div className="grid gap-6">
        {/* SplitText merender <h1> sendiri: aria-label yang dipasang GSAP SplitText sah di heading, tidak di <span>. */}
        {introDone ? (
          <SplitText text={HEADLINE} tag="h1" splitType="words" effect="rise" delay={60} duration={0.9} textAlign="left" trigger="load" className={HEADLINE_CLASS} />
        ) : (
          <h1 className={HEADLINE_CLASS}>{HEADLINE}</h1>
        )}
        <p className="hero-sub max-w-[46ch] text-lg leading-relaxed text-ink-2">
          Desain bubble untuk viewer, member, moderator, sampai owner. Salin CSS-nya, tempel di OBS. Gratis dan tanpa akun.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/editor" className={primaryCta}>
            {CTA_LABEL}
            <ArrowRight size={18} weight="bold" aria-hidden="true" />
          </Link>
          <a href="#pasang" className={secondaryCta}>
            Lihat cara pasang
          </a>
        </div>
      </div>
      <figure className="hero-preview grid gap-3">
        <LivePreview design={design} title="Simulasi chat dengan desain contoh" className="bubble-tail lift h-[380px] border border-line sm:h-[460px] lg:h-[560px]" />
        <figcaption className="text-sm text-ink-3">Simulasi chat: template Sticker dengan bubble khusus per peran. Semuanya bisa kamu atur di editor.</figcaption>
      </figure>
    </section>
  );
}

function Roles() {
  const root = useRef<HTMLDivElement>(null);
  const design = useMemo(() => demoDesign(), []);
  const [active, setActive] = useState(0);

  // Setiap langkah yang melewati garis tengah layar memilih jenis pesan yang tampil di preview: cerita peran
  // dibaca sambil melihat bubble-nya berubah. Ini perpindahan state, bukan animasi, jadi tetap jalan
  // saat gerak minimal.
  useGSAP(
    () => {
      gsap.utils.toArray<HTMLElement>(".role-step").forEach((el, i) => {
        ScrollTrigger.create({ trigger: el, start: "top center", end: "bottom center", onToggle: (self) => self.isActive && setActive(i) });
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 md:py-28 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        {/* Di layar sempit kolom ini dibuka (contents) supaya preview bisa menempel sepanjang daftar peran. */}
        <div className="max-lg:contents lg:sticky lg:top-24 lg:self-start">
          <h3 className="font-display text-4xl font-bold leading-tight tracking-tight text-ink md:text-5xl">
            Satu desain global, bubble khusus per peran
          </h3>
          <div className="sticky top-16 z-10 -mx-4 bg-surface px-4 pb-3 pt-2 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:mt-6 lg:p-0">
            <LivePreview
              design={design}
              lazy
              focus={STEPS[active].kind}
              title={`Simulasi chat: ${STEPS[active].title}`}
              className="bubble-tail h-[220px] border border-line sm:h-[300px] lg:h-[420px]"
            />
          </div>
        </div>
        <ol className="grid gap-4 lg:pt-[30vh] lg:pb-[30vh]">
          {STEPS.map((s, i) => (
            <li key={s.kind} className="role-step grid gap-2 py-6 md:py-10" aria-current={i === active ? "step" : undefined}>
              <h3 className={`font-display text-2xl font-semibold tracking-tight transition-colors duration-300 md:text-3xl ${i === active ? "text-accent" : "text-ink"}`}>{s.title}</h3>
              <p className={`max-w-[52ch] text-lg leading-relaxed transition-colors duration-300 ${i === active ? "text-ink" : "text-ink-3"}`}>{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Why() {
  return (
    <section aria-label="Kenapa dibuat" className="mx-auto max-w-5xl px-4 py-20 sm:px-6 md:py-28">
      <ScrollReveal
        // 0.5 menjaga kontras 3:1 (teks besar) bahkan sebelum kata-katanya terungkap.
        baseOpacity={0.5}
        enableBlur={false}
        baseRotation={0}
        containerClassName="my-0"
        textClassName="!text-[clamp(1.6rem,3.6vw,2.75rem)] !leading-[1.3] !font-semibold tracking-tight text-ink font-display"
      >
        Custom CSS berbayar sering di luar jangkauan streamer yang masih menabung. Lazycustom Livechat dibuat supaya siapa pun bisa punya chat overlay yang rapi tanpa keluar uang.
      </ScrollReveal>
    </section>
  );
}

function Templates() {
  return (
    <div className="py-20 md:py-28">
      <div className="mx-auto grid max-w-7xl gap-3 px-4 sm:px-6">
        <h3 className="font-display text-4xl font-bold tracking-tight text-ink md:text-5xl">
          {TEMPLATES.length} template untuk mulai
        </h3>
        <p className="max-w-[56ch] text-lg text-ink-2">Pilih satu, lalu ubah sesukamu. Setiap kartu membuka editor dengan desain baru dari template itu.</p>
      </div>
      {/* Padding mengikuti tepi kontainer max-w-7xl supaya kartu pertama sejajar dengan judul. */}
      <ul className="mt-10 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto pb-4" style={{ paddingInline: "max(1rem, calc((100% - 80rem) / 2 + 1.5rem))" }}>
        {TEMPLATES.map((t) => (
          <li key={t.id} className="w-[260px] shrink-0 snap-start sm:w-[300px]">
            <Link
              href={`/editor?template=${t.id}`}
              className="bubble-tail group grid h-full content-start gap-3 border border-line bg-surface p-3 transition hover:border-accent"
            >
              <Thumb design={t.design} className="h-[132px] rounded-[14px]" />
              <span className="grid gap-0.5 px-1">
                <span className="font-display text-lg font-semibold text-ink group-hover:text-accent">{t.name}</span>
                <span className="line-clamp-2 text-sm text-ink-2">{t.tagline}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Install() {
  return (
    <div className="bg-surface">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 md:py-28 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="grid content-start gap-4">
          <h3 className="font-display text-4xl font-bold tracking-tight text-ink md:text-5xl">
            Cara pasang di OBS
          </h3>
          <p className="max-w-[44ch] text-lg text-ink-2">Sekali saja. Setelah itu cukup salin ulang CSS setiap kali desainnya kamu ubah.</p>
        </div>
        <ol className="grid gap-x-8 gap-y-10 sm:grid-cols-2">
          {INSTALL.map((s, i) => (
            <li key={s.title} className="grid content-start gap-3">
              <span aria-hidden="true" className="bubble-tail-sm grid size-11 place-items-center bg-accent-soft font-display text-lg font-bold text-accent">
                {i + 1}
              </span>
              <h3 className="font-display text-xl font-semibold text-ink">{s.title}</h3>
              <p className="text-ink-2">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Closing() {
  return (
    <section aria-labelledby="closing-title" className="mx-auto grid max-w-7xl justify-items-start gap-8 px-4 py-24 sm:px-6 md:py-32">
      <h2 id="closing-title" className="max-w-[16ch] font-display text-[clamp(2.4rem,6vw,5rem)] font-bold leading-[1.02] tracking-tight text-ink">
        Mulai dari template, selesai di OBS.
      </h2>
      <Link href="/editor" className={primaryCta}>
        {CTA_LABEL}
        <ArrowRight size={18} weight="bold" aria-hidden="true" />
      </Link>
    </section>
  );
}

export function Landing() {
  return (
    <>
      <Intro />
      <SmoothScroll />
      <BubbleField />
      <Nav />
      <main className="w-full max-w-full overflow-x-clip">
        <Hero />
        <Chapter {...CHAPTERS[0]}>
          <Roles />
        </Chapter>
        <Why />
        <Chapter {...CHAPTERS[1]}>
          <Templates />
        </Chapter>
        <Chapter {...CHAPTERS[2]}>
          <Install />
        </Chapter>
        <Closing />
      </main>
      <Footer />
    </>
  );
}
