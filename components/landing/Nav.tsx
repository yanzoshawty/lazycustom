"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Logo } from "../Logo";
import { ThemeToggle } from "../ThemeToggle";
import { CHAPTERS, CTA_LABEL } from "./content";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function Nav() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState<string | null>(null);

  // Bab yang melewati garis tengah layar jadi aktif; keluar dari semua bab menghapus penanda.
  useGSAP(
    () => {
      CHAPTERS.forEach(({ id }) => {
        // Elemen asli, bukan selector: di dalam scope useGSAP selector hanya dicari di dalam nav.
        const trigger = document.getElementById(id);
        if (!trigger) return;
        ScrollTrigger.create({
          trigger,
          start: "top center",
          end: "bottom center",
          onToggle: (self) => setActive((cur) => (self.isActive ? id : cur === id ? null : cur)),
        });
      });
    },
    { scope: root },
  );

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg">
      <nav ref={root} aria-label="Navigasi utama" className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6">
        <Link href="/" aria-label="Lazycustom Livechat, halaman utama" className="mr-auto inline-flex h-11 items-center rounded-field">
          <Logo short />
        </Link>
        {CHAPTERS.map((c) => (
          <a
            key={c.id}
            href={`#${c.id}`}
            aria-current={active === c.id ? "true" : undefined}
            className="hidden h-11 items-center rounded-field px-3 text-sm font-semibold text-ink-2 transition hover:text-accent aria-[current=true]:text-accent md:inline-flex"
          >
            {c.title}
          </a>
        ))}
        <ThemeToggle />
        <Link href="/editor" className="bubble-tail-sm inline-flex h-11 items-center bg-accent px-4 text-sm font-semibold text-on-accent transition hover:brightness-110 active:translate-y-px">
          {CTA_LABEL}
        </Link>
      </nav>
    </header>
  );
}
