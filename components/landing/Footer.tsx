// Entri yang sama dengan ThemeToggle: entri /dist/ssr menambah salinan kedua IconBase ke first load.
import { GithubLogo } from "@phosphor-icons/react";
import { Logo } from "../Logo";
import { REPO } from "./content";

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-8 text-sm text-ink-2 sm:px-6">
        <Logo />
        <span className="mr-auto">Gratis, tanpa akun, desain tersimpan di browsermu sendiri.</span>
        <a href={REPO} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-1.5 font-semibold text-ink transition hover:text-accent">
          <GithubLogo size={18} weight="bold" aria-hidden="true" />
          Kode sumber
        </a>
        <a href={`${REPO}/blob/main/LICENSE`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center font-semibold text-ink transition hover:text-accent">
          Lisensi MIT
        </a>
      </div>
    </footer>
  );
}
