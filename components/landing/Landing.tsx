"use client";

import Link from "next/link";
import ScrollReveal from "../reactbits/ScrollReveal";
import { Chapter } from "./Chapter";
import { CHAPTERS, CTA_LABEL, INSTALL, PRIMARY_CTA } from "./content";
import { Footer } from "./Footer";
import { Hero } from "./Hero";
import { Intro } from "./Intro";
import { Nav } from "./Nav";
import { RolesChapter } from "./RolesChapter";
import { SmoothScroll } from "./SmoothScroll";
import { TemplatesChapter } from "./TemplatesChapter";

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
      <Nav />
      <main className="w-full max-w-full overflow-x-clip">
        <Hero />
        <RolesChapter />
        <Why />
        <TemplatesChapter />
        <Chapter {...CHAPTERS[2]}>
          <Install />
        </Chapter>
        <Closing />
      </main>
      <Footer />
    </>
  );
}
