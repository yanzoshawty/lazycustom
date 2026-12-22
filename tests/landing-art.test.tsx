import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { act, render as rtlRender } from "@testing-library/react";
import type { ReactElement } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClosingArt } from "@/components/landing/art/ClosingArt";
import { HeroArt } from "@/components/landing/art/HeroArt";
import { InstallCableArt } from "@/components/landing/art/InstallCableArt";
import { RolesArt } from "@/components/landing/art/RolesArt";
import { TemplatesArt } from "@/components/landing/art/TemplatesArt";

/** Render lalu jalankan setTimeout yang tertunda: art menandai diri "dekat layar" di task terpisah. */
function render(ui: ReactElement) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    const r = rtlRender(ui);
    act(() => { vi.runOnlyPendingTimers(); });
    return r;
  } finally {
    vi.useRealTimers();
  }
}


/** Art dianggap sudah dekat layar begitu diamati: gerak dibangun seperti di browser saat art mendekat. */
class IO {
  cb: IntersectionObserverCallback;
  constructor(cb: IntersectionObserverCallback) { this.cb = cb; }
  observe(el: Element) { this.cb([{ isIntersecting: true, target: el } as IntersectionObserverEntry], this as unknown as IntersectionObserver); }
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}

/** Gerak penuh (no-preference) atau gerak minimal (reduce); pointer halus ikut gerak penuh. */
function setMotion(full: boolean) {
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: full ? !q.includes("reduce)") || q.includes("no-preference") : q.includes("reduce)") && !q.includes("no-preference"),
    media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
  }));
}

beforeEach(() => vi.stubGlobal("IntersectionObserver", IO));
afterEach(() => vi.unstubAllGlobals());

const ARTS = { HeroArt, RolesArt, TemplatesArt, InstallCableArt, ClosingArt };
// ScrollTrigger sendiri menaruh beberapa delayedCall di timeline global; yang dihitung adalah selisihnya.
const tweens = () => gsap.globalTimeline.getChildren(false, true, true).length;

describe.each(Object.entries(ARTS))("%s", (_, Art) => {
  it("svg dekoratif: aria-hidden, viewBox tetap, tanpa teks di bawah 12px", () => {
    const { container } = render(<Art />);
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg.getAttribute("viewBox")).toMatch(/^0 0 \d+ \d+$/);
    container.querySelectorAll("text").forEach((t) => expect(Number(t.getAttribute("font-size"))).toBeGreaterThanOrEqual(13));
  });

  it("gerak minimal: tidak membuat timeline atau trigger, art tampil utuh", () => {
    setMotion(false);
    const base = tweens();
    const { container } = render(<Art />);
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(tweens()).toBe(base);
    // Tidak ada bagian tersangkut transparan dari state awal animasi.
    container.querySelectorAll("[style]").forEach((el) => expect((el as HTMLElement).style.opacity).not.toBe("0"));
  });

  it("gerak penuh: membuat trigger sekali jalan dan membersihkannya saat unmount", () => {
    setMotion(true);
    const base = tweens();
    const { unmount } = render(<Art />);
    expect(ScrollTrigger.getAll().length + tweens() - base).toBeGreaterThan(0);
    unmount();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(tweens()).toBe(base);
  });
});


describe("berkas art", () => {
  const dir = join(process.cwd(), "components/landing/art");
  const files = readdirSync(dir);

  it("tiap berkas art di bawah 25 KB dan tidak merujuk aset Shopify", () => {
    for (const f of files) {
      const src = readFileSync(join(dir, f), "utf8");
      expect(Buffer.byteLength(src), f).toBeLessThan(25 * 1024);
      expect(src.toLowerCase(), f).not.toMatch(/shopify|cdn\.|https?:\/\//);
    }
  });

  it("tokoh abad pertengahan ada di kelima art, masing-masing sebagai rig bersendi kepala dan torso", () => {
    for (const Art of Object.values(ARTS)) {
      const { container, unmount } = render(<Art />);
      const rigs = container.querySelectorAll("[data-rig]");
      expect(rigs.length).toBeGreaterThan(0);
      rigs.forEach((r) => {
        expect(r.querySelector('[data-joint="head"]')).not.toBeNull();
        expect(r.querySelector('[data-joint="torso"]')).not.toBeNull();
      });
      unmount();
    }
  });
});

describe.each(Object.entries(ARTS))("%s scrub", (name, Art) => {
  // Adegan mengikuti scroll: satu trigger scrub per art; hanya transform, tanpa opacity.
  const scrubOf = () => ScrollTrigger.getAll().find((st) => st.vars.scrub);

  it("membuat satu trigger scrub dengan trigger berupa elemen art", () => {
    setMotion(true);
    const { container, unmount } = render(<Art />);
    const st = scrubOf();
    expect(st).toBeDefined();
    expect(st!.vars.trigger).toBe(container.querySelector("svg"));
    expect(st!.vars.scrub).toBe(0.6);
    unmount();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });

  it("progress 0 tidak menyembunyikan apa pun dan progress 1 sama dengan DOM tanpa animasi", () => {
    setMotion(true);
    const { container, unmount } = render(<Art />);
    const tl = scrubOf()!.animation!;
    tl.progress(0);
    // Hanya target scrub: cerita sekali jalan hero (setelah intro) punya keadaan awalnya sendiri.
    const moved = [...new Set((tl as gsap.core.Timeline).getChildren(true, true, false).flatMap((t) => (t as gsap.core.Tween).targets<SVGElement>()))];
    expect(moved.length).toBeGreaterThan(0);
    moved.forEach((el) => expect(container.contains(el)).toBe(true));
    for (const el of moved) {
      expect(el.style.opacity).not.toBe("0");
      // Garis progres boleh mulai hampir kosong: jalan dasar di bawahnya tetap terlihat utuh.
      if (!el.hasAttribute("data-progress-line")) expect(Number(gsap.getProperty(el, "scaleX"))).toBeGreaterThanOrEqual(0.3);
      expect(Number(gsap.getProperty(el, "scaleY"))).toBeGreaterThanOrEqual(0.3);
    }
    // Hero memakai to (berangkat dari DOM): identitas di progress 0. Empat art lain memakai from (tiba di DOM): identitas di progress 1.
    const ident = (p: number) => {
      tl.progress(p);
      return moved.every((el) => ["x", "y", "rotation"].every((k) => Math.abs(Number(gsap.getProperty(el, k))) < 0.01) && Math.abs(Number(gsap.getProperty(el, "scaleX")) - 1) < 0.01);
    };
    if (name === "HeroArt") expect(ident(0)).toBe(true);
    else expect(ident(1)).toBe(true);
    unmount();
  });
});
