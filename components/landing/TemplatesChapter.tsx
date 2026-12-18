"use client";

import Link from "next/link";
import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { TEMPLATES } from "@/lib/design/templates";
import { Chapter } from "./Chapter";
import { CHAPTERS, TEMPLATE_FAMILIES } from "./content";
import { ProductShot } from "./ProductShot";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type FamilyId = (typeof TEMPLATE_FAMILIES)[number]["id"];

// Ukuran kartu per keluarga (R-14). --h adalah tinggi gambar terbesar, lebar kartu ditulis eksplisit (box-content)
// supaya teks membungkus selebar gambar; di layar lebar mengikuti tinggi layar
// supaya bab yang di-pin selalu muat satu layar.
const LOOK: Record<FamilyId, { frame: string; w: string; card: string; name: string; gap: string }> = {
  // Kaca: ukuran sedang, gradasi dan ring butuh ruang supaya terlihat.
  glass: { frame: "h-[calc(var(--h)*0.86)]", w: "w-[calc(var(--h)*0.58)]", card: "border border-line bg-surface p-3", name: "text-xl", gap: "gap-5" },
  // VTuber: sama dengan kaca; tiga kartu berjajar sudah cukup membedakan keluarganya.
  vtuber: { frame: "h-[calc(var(--h)*0.86)]", w: "w-[calc(var(--h)*0.58)]", card: "border border-line bg-surface p-3", name: "text-xl", gap: "gap-5" },
  // Editorial: paling besar, karena kekuatannya ada di huruf serif yang harus terbaca dari gambar.
  editorial: { frame: "h-[var(--h)]", w: "w-[calc(var(--h)*0.8)]", card: "border border-line bg-surface p-4", name: "text-2xl", gap: "gap-6" },
  // Esports: delapan template, jadi barisnya rapat dan kecil; pengunjung membandingkan, bukan membaca.
  esports: { frame: "h-[calc(var(--h)*0.64)]", w: "w-[calc(var(--h)*0.48)]", card: "border border-line bg-surface p-2.5", name: "text-lg", gap: "gap-3" },
  // Polos: template tanpa bubble, jadi kartunya juga tanpa kotak.
  plain: { frame: "h-[calc(var(--h)*0.64)]", w: "w-[calc(var(--h)*0.43)]", card: "", name: "text-lg", gap: "gap-3" },
};

const byId = new Map(TEMPLATES.map((t) => [t.id as string, t]));

export function TemplatesChapter() {
  const pin = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  // Layar lebar dengan gerak penuh: bab menempel dan daftar bergeser ke samping mengikuti scroll, jadi semua
  // keluarga terlihat tanpa scroll horizontal manual. Selain itu daftar tetap scroll native dengan snap.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const sc = scroller.current!;
        const tr = track.current!;
        const distance = () => Math.max(0, tr.scrollWidth - sc.clientWidth);
        // clip, bukan hidden: fokus keyboard tidak boleh menggulir kontainer diam-diam di bawah transform.
        gsap.set(sc, { overflowX: "clip", scrollSnapType: "none" });
        const tween = gsap.to(tr, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            // Elemen ref, bukan selector: selector di scope useGSAP hanya dicari di dalam scope.
            trigger: pin.current,
            start: "top 64px",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.6,
            invalidateOnRefresh: true,
            // Dihitung lebih dulu, supaya pemicu nav untuk bab di bawahnya ikut memperhitungkan jarak pin.
            refreshPriority: 1,
          },
        });
        // Tab ke kartu yang belum terlihat: halaman digulir ke titik di mana kartu itu ada di tengah.
        const onFocus = (e: FocusEvent) => {
          const card = (e.target as HTMLElement).closest("li");
          const st = tween.scrollTrigger;
          if (!card || !st) return;
          const d = distance();
          const x = gsap.utils.clamp(0, d, card.offsetLeft - (sc.clientWidth - card.offsetWidth) / 2);
          st.scroll(st.start + (d ? x / d : 0) * (st.end - st.start));
        };
        sc.addEventListener("focusin", onFocus);
        return () => sc.removeEventListener("focusin", onFocus);
      });
    },
    { scope: pin },
  );

  return (
    <Chapter {...CHAPTERS[1]}>
      <p className="mx-auto mt-6 max-w-7xl px-4 text-lg text-ink-2 sm:px-6 md:mt-8 md:text-xl">
        <span className="block max-w-[52ch]">
          {TEMPLATES.length} template, dikelompokkan per gaya. Pilih satu, lalu ubah warna, font, dan bentuk bubble-nya di editor.
        </span>
      </p>
      <div ref={pin} className="flex flex-col justify-center py-10 md:py-14 lg:py-8 lg:min-h-[calc(100svh-64px)]">
        <div
          ref={scroller}
          data-testid="template-scroller"
          className="snap-x snap-mandatory overflow-x-auto overscroll-x-contain pb-4 [--h:400px] lg:[--h:clamp(240px,calc(100svh-480px),500px)]"
          style={{ scrollPaddingInline: "max(1rem, calc((100% - 80rem) / 2 + 1.5rem))" }}
        >
          {/* Padding mengikuti tepi kontainer max-w-7xl supaya keluarga pertama sejajar dengan judul bab. */}
          <div ref={track} className="relative flex w-max items-start gap-14 lg:gap-20" style={{ paddingInline: "max(1rem, calc((100% - 80rem) / 2 + 1.5rem))" }}>
            {TEMPLATE_FAMILIES.map((f) => {
              const look = LOOK[f.id];
              return (
                <div key={f.id} role="group" aria-labelledby={`fam-${f.id}`} className="grid content-start gap-6 border-t border-line pt-4">
                  <div className="grid max-w-[min(38ch,calc(100vw-2rem))] gap-1">
                    <h3 id={`fam-${f.id}`} className="font-head text-2xl font-semibold tracking-tight text-ink">
                      {f.label}
                    </h3>
                    <p className="text-ink-2">{f.line}</p>
                  </div>
                  <ul className={`flex items-start ${look.gap}`}>
                    {f.templateIds.map((id) => {
                      const t = byId.get(id)!;
                      return (
                        <li key={id} className={`box-content grid shrink-0 snap-start content-start gap-2 ${look.w} ${look.card}`}>
                          <div className={`bubble-tail overflow-hidden ${look.frame}`}>
                            <ProductShot name={`tpl-${id}`} alt={`Contoh chat template ${t.name}: ${t.tagline}`} className="h-full w-full object-cover object-top" />
                          </div>
                          <h4 className={`mt-1 font-head font-semibold tracking-tight text-ink ${look.name}`}>{t.name}</h4>
                          <p className="text-sm leading-snug text-ink-2">{t.tagline}</p>
                          <Link
                            href={`/editor?template=${id}`}
                            className="inline-flex min-h-11 items-center justify-self-start text-sm font-semibold text-ink underline decoration-line decoration-2 underline-offset-4 transition hover:text-accent hover:decoration-accent focus-visible:text-accent"
                          >
                            Pakai template ini
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Chapter>
  );
}
