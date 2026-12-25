"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "@phosphor-icons/react";

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

/**
 * Pergantian tema seperti pergantian waktu: tema baru melebar dari tombol sebagai lingkaran, dengan pita senja
 * (terang ke gelap) atau fajar (gelap ke terang) di tepinya. Tanpa View Transitions atau saat gerak dikurangi,
 * tema berganti seketika.
 */
function sweep(apply: () => void, toDark: boolean, x: number, y: number): void {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
  if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const band = document.createElement("div");
  const [a, b] = toDark ? ["#8a63d2", "#1f2f6b"] : ["#f7b267", "#e9788f"];
  const d = reach * 2 / 0.9;
  Object.assign(band.style, {
    position: "fixed", zIndex: "2147483647", pointerEvents: "none", left: `${x - d / 2}px`, top: `${y - d / 2}px`,
    width: `${d}px`, height: `${d}px`, borderRadius: "50%", transform: "scale(0)", willChange: "transform",
    background: `radial-gradient(circle closest-side, transparent 66%, ${a} 80%, ${b} 90%, transparent 91%)`,
  });
  document.body.append(band);
  const opts = { duration: 750, easing: "cubic-bezier(0.4, 0, 0.2, 1)" };
  const t = doc.startViewTransition(apply);
  t.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
      { ...opts, pseudoElement: "::view-transition-new(root)" },
    );
    band.animate({ transform: ["scale(0)", "scale(1)"] }, { ...opts, fill: "forwards" }).finished.then(() => band.remove(), () => band.remove());
  }, () => band.remove());
}

const getSnapshot = () => document.documentElement.classList.contains("dark");
const getServerSnapshot = () => false;

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const next = !dark;
    const apply = () => document.documentElement.classList.toggle("dark", next);
    const r = e.currentTarget.getBoundingClientRect();
    sweep(apply, next, r.left + r.width / 2, r.top + r.height / 2);
    try {
      localStorage.setItem("lc-theme", next ? "dark" : "light");
    } catch {
      // Tema tetap berganti untuk sesi ini walau tidak bisa disimpan.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label="Mode gelap"
      className="inline-flex size-11 items-center justify-center rounded-field border border-line-strong bg-surface text-ink-2 transition hover:border-accent hover:text-accent active:scale-95"
    >
      {dark ? <Sun size={20} weight="bold" /> : <Moon size={20} weight="bold" />}
    </button>
  );
}
