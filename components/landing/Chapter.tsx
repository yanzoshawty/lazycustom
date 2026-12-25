import type { ReactNode } from "react";
import type { PaintedSlot } from "@/lib/painted";
import { Painted } from "./Painted";

export function Chapter({ id, no, title, plate, children }: { id: string; no: string; title: string; plate?: PaintedSlot; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="relative isolate scroll-mt-[72px] border-t border-line">
      {plate ? <Painted slot={plate} /> : null}
      <div className="mx-auto flex max-w-7xl items-baseline gap-4 px-4 pt-16 sm:px-6 md:pt-24">
        <span aria-hidden="true" className="font-title text-6xl font-semibold leading-none text-accent md:text-8xl">
          {no}
        </span>
        <h2 id={`${id}-title`} className="font-title text-2xl font-semibold tracking-tight text-ink md:text-3xl">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}
