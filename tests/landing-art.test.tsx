import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClosingArt } from "@/components/landing/art/ClosingArt";
import { HeroArt } from "@/components/landing/art/HeroArt";
import { InstallCableArt } from "@/components/landing/art/InstallCableArt";
import { RolesArt } from "@/components/landing/art/RolesArt";
import { TemplatesArt } from "@/components/landing/art/TemplatesArt";

class IO {
  observe() {}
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

  it("tokoh abad pertengahan ada di kelima art (kepala Figure: lingkaran wajah + titik mata)", () => {
    for (const Art of Object.values(ARTS)) {
      const { container, unmount } = render(<Art />);
      expect(container.querySelectorAll('g[transform^="translate"] > circle[r="1.5"]').length).toBeGreaterThan(0);
      unmount();
    }
  });
});
