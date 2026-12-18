"use client";

import Link from "next/link";
import { TEMPLATES } from "@/lib/design/templates";
import { BubbleField } from "../BubbleField";
import ScrollReveal from "../reactbits/ScrollReveal";
import { Thumb } from "../TemplatesPanel";
import { Chapter } from "./Chapter";
import { CHAPTERS, CTA_LABEL, INSTALL, PRIMARY_CTA } from "./content";
import { Footer } from "./Footer";
import { Hero } from "./Hero";
import { Intro } from "./Intro";
import { Nav } from "./Nav";
import { RolesChapter } from "./RolesChapter";
import { SmoothScroll } from "./SmoothScroll";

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
      <Link href="/editor" className={PRIMARY_CTA}>
        {CTA_LABEL}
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
        <RolesChapter />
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
