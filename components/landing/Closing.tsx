import Link from "next/link";
import { CTA_LABEL, PRIMARY_CTA } from "./content";

export function Closing() {
  return (
    <section aria-labelledby="closing-title" className="border-t border-line">
      <div className="mx-auto grid max-w-7xl justify-items-start gap-10 px-4 py-24 sm:px-6 md:py-36">
        <h2
          id="closing-title"
          className="max-w-[14ch] font-head text-[clamp(2.6rem,8vw,7rem)] font-semibold text-balance leading-[0.95] tracking-[-0.04em] text-ink"
        >
          Mulai dari template,{" "}
          <span className="font-serif-accent font-normal italic tracking-[-0.01em] text-accent">selesai</span> di OBS.
        </h2>
        <Link href="/editor" className={PRIMARY_CTA}>
          {CTA_LABEL}
        </Link>
      </div>
    </section>
  );
}
