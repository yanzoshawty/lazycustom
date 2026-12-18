import type { ReactNode } from "react";

export function Chapter({ id, no, title, children }: { id: string; no: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-[72px] border-t border-line">
      <div className="mx-auto flex max-w-7xl items-baseline gap-4 px-4 pt-16 sm:px-6 md:pt-24">
        <span aria-hidden="true" className="font-head text-6xl font-bold leading-none text-accent md:text-8xl">
          {no}
        </span>
        <h2 id={`${id}-title`} className="font-head text-2xl font-semibold tracking-tight text-ink md:text-3xl">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}
