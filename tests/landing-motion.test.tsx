import { act, render as rtlRender } from "@testing-library/react";
import type { ReactElement } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClosingArt } from "@/components/landing/art/ClosingArt";
import { Closing } from "@/components/landing/Closing";
import { DrawOnView } from "@/components/landing/DrawOnView";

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

describe("DrawOnView", () => {
  it("gerak minimal: garis tidak disembunyikan; gerak penuh: trigger dibersihkan saat unmount", () => {
    setMotion(false);
    const svg = <svg aria-hidden="true"><path d="M0 0h10" stroke="currentColor" /></svg>;
    const a = render(<DrawOnView>{svg}</DrawOnView>);
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    a.unmount();
    setMotion(true);
    const b = render(<DrawOnView>{svg}</DrawOnView>);
    expect(ScrollTrigger.getAll().length).toBeGreaterThan(0);
    b.unmount();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });
});

describe("Closing", () => {
  it("judul dan CTA reveal per baris hanya pada gerak penuh, dibersihkan saat unmount", () => {
    setMotion(false);
    const still = vi.spyOn(gsap, "fromTo");
    const a = render(<Closing />);
    expect(still).not.toHaveBeenCalled();
    still.mockRestore();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(a.container.querySelectorAll(".closing-line")).toHaveLength(3);
    a.unmount();
    setMotion(true);
    const b = render(<Closing />);
    // Perilaku nyata: tween sungguhan diputar ke awal dan ke akhir.
    const lines = [...b.container.querySelectorAll<HTMLElement>(".closing-line")];
    const tw = gsap.getTweensOf(lines)[0];
    expect(tw.vars.scrollTrigger).toMatchObject({ once: true });
    tw.progress(0);
    lines.forEach((l) => expect(l.style.clipPath).toMatch(/inset\(0(px)? 0(px)? 101%/));
    tw.progress(1);
    lines.forEach((l) => expect(l.style.clipPath).toBe(""));
    b.unmount();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });
});

describe("ClosingArt aliran chat", () => {
  it("chat mulai dua langkah di bawah lalu hanya naik (34 px per pesan) sampai keadaan akhir 0", () => {
    setMotion(true);
    const { container, unmount } = render(<ClosingArt />);
    const flow = container.querySelector(".c-flow")!;
    // Reaksi kursor tidak boleh menyentuh y yang dipakai cerita.
    expect(flow.hasAttribute("data-follow")).toBe(false);
    const tl = gsap.getTweensOf(flow)[0].parent!;
    tl.pause();
    const ys: number[] = [];
    for (let i = 0; i <= 100; i++) {
      tl.progress(i / 100);
      ys.push(Number(gsap.getProperty(flow, "y")));
    }
    expect(ys[0]).toBe(68);
    expect(ys.at(-1)).toBe(0);
    ys.slice(1).forEach((y, i) => expect(y).toBeLessThanOrEqual(ys[i] + 0.001));
    expect(ys.some((y) => Math.abs(y - 34) < 0.5)).toBe(true);
    unmount();
  });
});
