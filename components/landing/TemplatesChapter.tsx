"use client";

import Link from "next/link";
import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { TEMPLATES } from "@/lib/design/templates";
import { Chapter } from "./Chapter";
import { CHAPTERS, TEMPLATE_FAMILIES } from "./content";
import { FINE_POINTER } from "./motion";
import { ProductShot } from "./ProductShot";
import { TemplatesArt } from "./art/TemplatesArt";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type FamilyId = (typeof TEMPLATE_FAMILIES)[number]["id"];

// Media tempat bab di-pin. Di bawah 760px tinggi, kartu yang muat satu layar terlalu kecil, jadi daftar tetap
// scroll native. Kelas `pinnable:` di bawah memakai syarat ukuran yang sama.
const PIN_MEDIA = "(min-width: 1024px) and (min-height: 760px) and (prefers-reduced-motion: no-preference)";

// Ukuran kartu per keluarga (R-14). --h adalah tinggi gambar terbesar; lebar kartu ditulis eksplisit
// (box-content) supaya teks membungkus selebar gambar.
const LOOK: Record<FamilyId, { frame: string; w: string; card: string; name: string; list: string }> = {
  // Blok nama: bedanya ada di kepala tiap bubble, jadi gambar dipotong cukup tinggi untuk tiga sampai empat pesan.
  block: { frame: "h-[calc(var(--h)*0.8)]", w: "w-[calc(var(--h)*0.54)]", card: "border border-line bg-surface p-3", name: "text-xl", list: "flex gap-5" },
  // Kolom dan baris: kekuatannya di kolom yang lurus, jadi kartu melebar dan paling besar.
  rows: { frame: "h-[var(--h)]", w: "w-[calc(var(--h)*0.8)]", card: "border border-line bg-surface p-4", name: "text-2xl", list: "flex gap-6" },
  // Bentuk bubble: siluetnya terbaca dari jauh, kartu sedang dan rapat.
  shape: { frame: "h-[calc(var(--h)*0.72)]", w: "w-[calc(var(--h)*0.5)]", card: "border border-line bg-surface p-3", name: "text-xl", list: "flex gap-4" },
  // Polos: template tanpa bubble, jadi kartunya juga tanpa kotak.
  plain: { frame: "h-[calc(var(--h)*0.64)]", w: "w-[calc(var(--h)*0.43)]", card: "", name: "text-lg", list: "flex gap-3" },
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
      mm.add(PIN_MEDIA, () => {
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
          // Dari rect, bukan offsetLeft: posisi kartu saat ini ditambah geseran track menjadi jarak yang dibutuhkan.
          const r = card.getBoundingClientRect();
          const v = sc.getBoundingClientRect();
          const now = -Number(gsap.getProperty(tr, "x"));
          const x = gsap.utils.clamp(0, d, now + r.left + r.width / 2 - (v.left + sc.clientWidth / 2));
          st.scroll(st.start + (d ? x / d : 0) * (st.end - st.start));
        };
        sc.addEventListener("focusin", onFocus);
        return () => sc.removeEventListener("focusin", onFocus);
      });
      // Kartu condong sedikit ke arah kursor (maks 4 derajat): tanda bahwa kartu ini bisa dipilih. Hanya mouse.
      mm.add(FINE_POINTER, () => {
        const offs = gsap.utils.toArray<HTMLElement>("li", track.current).map((li) => {
          gsap.set(li, { transformPerspective: 900 });
          const rx = gsap.quickTo(li, "rotationX", { duration: 0.5, ease: "power3" });
          const ry = gsap.quickTo(li, "rotationY", { duration: 0.5, ease: "power3" });
          const move = (e: PointerEvent) => {
            const r = li.getBoundingClientRect();
            ry(((e.clientX - r.left) / r.width - 0.5) * 8);
            rx(-((e.clientY - r.top) / r.height - 0.5) * 8);
          };
          const leave = () => {
            rx(0);
            ry(0);
          };
          li.addEventListener("pointermove", move);
          li.addEventListener("pointerleave", leave);
          return () => {
            li.removeEventListener("pointermove", move);
            li.removeEventListener("pointerleave", leave);
          };
        });
        return () => offs.forEach((off) => off());
      });
      // Tanpa pin (scroll native dengan snap): browser menggulir fokus seperlunya lalu snap bisa menarik kartu
      // kembali setengah keluar layar. Kartu yang belum terlihat utuh dibawa ke titik snap-nya sendiri.
      const sc = scroller.current!;
      const onFocusNative = (e: FocusEvent) => {
        if (window.matchMedia(PIN_MEDIA).matches) return;
        const card = (e.target as HTMLElement).closest("li");
        if (!card) return;
        const r = card.getBoundingClientRect();
        const v = sc.getBoundingClientRect();
        if (r.left < Math.max(v.left, 0) || r.right > Math.min(v.right, window.innerWidth)) card.scrollIntoView({ inline: "start", block: "nearest" });
      };
      sc.addEventListener("focusin", onFocusNative);
      // Lebar kartu ikut berubah setelah font web selesai dimuat; jarak pin dihitung ulang sekali.
      let live = true;
      document.fonts?.ready.then(() => live && ScrollTrigger.refresh());
      return () => {
        live = false;
        sc.removeEventListener("focusin", onFocusNative);
      };
    },
    { scope: pin },
  );

  return (
    <Chapter {...CHAPTERS[1]}>
      <div className="mx-auto mt-6 flex max-w-7xl flex-wrap items-end justify-between gap-8 px-4 sm:px-6 md:mt-8">
        <p className="max-w-[52ch] text-lg text-ink-2 md:text-xl">
          {TEMPLATES.length} template, dikelompokkan per gaya. Pilih satu, lalu ubah warna, font, dan bentuk bubble-nya di editor.
        </p>
        <TemplatesArt className="max-w-art" />
      </div>
      <div ref={pin} className="flex flex-col justify-center py-10 md:py-14 pinnable:h-[calc(100svh-64px)] pinnable:py-6">
        <div
          ref={scroller}
          data-testid="template-scroller"
          className="snap-x snap-mandatory overflow-x-auto overscroll-x-contain pb-4 [--h:400px] pinnable:[--h:clamp(300px,calc(100svh-400px),460px)]"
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
                  <ul className={`items-start ${look.list}`}>
                    {f.templateIds.map((id) => {
                      const t = byId.get(id)!;
                      return (
                        <li key={id} className={`box-content grid shrink-0 snap-start content-start gap-2 ${look.w} ${look.card}`}>
                          <div className={`bubble-tail overflow-hidden ${look.frame}`}>
                            <ProductShot name={`tpl-${id}`} alt={`Contoh chat template ${t.name}`} sizes="(min-width:1024px) 260px, 220px" className="h-full w-full object-cover object-top" />
                          </div>
                          <h4 className={`mt-1 font-head font-semibold tracking-tight text-ink ${look.name}`}>{t.name}</h4>
                          <p className="text-sm leading-snug text-ink-2">{t.tagline}</p>
                          <Link
                            href={`/editor?template=${id}`}
                            aria-label={`Pakai template ini: ${t.name}`}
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
