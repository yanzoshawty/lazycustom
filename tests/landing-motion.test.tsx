import { render } from "@testing-library/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Closing } from "@/components/landing/Closing";
import { DrawOnView } from "@/components/landing/DrawOnView";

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
    // jsdom: elemen di y=0 sudah melewati titik mulai, jadi trigger "once" langsung selesai; yang diperiksa adalah tween-nya.
    const fromTo = vi.spyOn(gsap, "fromTo");
    const b = render(<Closing />);
    expect(fromTo).toHaveBeenCalledWith(".closing-line", expect.anything(), expect.objectContaining({ scrollTrigger: expect.objectContaining({ once: true }) }));
    fromTo.mockRestore();
    b.unmount();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
  });
});
