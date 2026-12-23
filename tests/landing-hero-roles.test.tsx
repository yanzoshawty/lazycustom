import { act, render, screen, within } from "@testing-library/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/landing/Intro", () => ({ Intro: () => null }));
vi.mock("@/components/landing/SmoothScroll", () => ({ SmoothScroll: () => null }));
vi.mock("@/components/landing/LivePreview", () => ({ LivePreview: ({ title }: { title: string }) => <div data-testid="live-preview">{title}</div> }));

import { Hero } from "@/components/landing/Hero";
import { RolesChapter } from "@/components/landing/RolesChapter";
import { STEPS } from "@/components/landing/content";

// jsdom tidak punya IntersectionObserver dan matchMedia lengkap; ScrollTrigger dan gsap.matchMedia memakainya.
class IO {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}
vi.stubGlobal("IntersectionObserver", IO);
vi.stubGlobal("matchMedia", (q: string) => ({ matches: false, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false }));

describe("hero", () => {
  it("h1 memuat 'chat live YouTube' dan satu CTA ke /editor", () => {
    const { container } = render(<Hero />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toMatch(/chat live YouTube/i);
    expect(container.querySelectorAll('a[href="/editor"]')).toHaveLength(1);
    expect(container.querySelector('a[href="#pasang"]')).not.toBeNull();
    expect(container.textContent).toContain("Gratis, tanpa akun");
  });

  it("gambar produk punya alt dan width/height", () => {
    render(<Hero />);
    const img = screen.getByRole("img");
    expect(img.getAttribute("alt")).toMatch(/viewer/);
    expect(img).toHaveAttribute("width");
    expect(img).toHaveAttribute("height");
  });

  it("pembawa pengumuman berdiri di latar halaman: tidak ada .obs-grid (papan catur) di atasnya, chat tetap di sana", () => {
    const { container } = render(<Hero />);
    const herald = container.querySelector('img[src*="herald-poster"]')?.parentElement;
    expect(herald).toBeTruthy();
    expect(herald?.closest(".obs-grid")).toBeNull();
    expect(herald?.querySelector(".obs-grid")).toBeNull();
    expect(screen.getByRole("img").closest(".obs-grid")).not.toBeNull();
  });
});

describe("hero: gerak minimal", () => {
  const stubMotion = (reduce: boolean) =>
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: q.includes("no-preference") ? !reduce : q.includes("reduce") ? reduce : false,
      media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
    }));

  it("tanpa preferensi gerak: timeline masuk dibuat", () => {
    stubMotion(false);
    const timeline = vi.spyOn(gsap, "timeline");
    render(<Hero />);
    expect(timeline).toHaveBeenCalled();
    timeline.mockRestore();
  });

  it("gerak minimal: tidak ada timeline, judul tanpa transform, CTA tidak disembunyikan", () => {
    stubMotion(true);
    const timeline = vi.spyOn(gsap, "timeline");
    const { container } = render(<Hero />);
    expect(timeline).not.toHaveBeenCalled();
    for (const el of container.querySelectorAll<HTMLElement>(".hero-word, .hero-frame")) expect(el.style.transform).toBe("");
    const cta = screen.getByRole("link", { name: "Buka editor" });
    expect(cta.style.opacity).not.toBe("0");
    expect(cta.style.visibility).not.toBe("hidden");
    timeline.mockRestore();
  });
});

describe("bab per peran", () => {
  it("enam langkah, aria-current berpindah saat state berubah", () => {
    const create = vi.spyOn(ScrollTrigger, "create").mockImplementation(() => ({}) as ScrollTrigger);
    const { container } = render(<RolesChapter />);
    const section = container.querySelector("section#peran") as HTMLElement;
    expect(within(section).getByRole("heading", { level: 2, name: /Per peran/ })).toBeInTheDocument();
    const items = section.querySelectorAll("ol > li");
    expect(items).toHaveLength(STEPS.length);
    STEPS.forEach((s, i) => expect(items[i].textContent).toContain(s.title));

    const toggles = create.mock.calls.map(([v]) => (v as ScrollTrigger.Vars).onToggle as (self: { isActive: boolean }) => void);
    expect(toggles).toHaveLength(STEPS.length);
    expect(items[0]).toHaveAttribute("aria-current", "step");
    act(() => toggles[3]({ isActive: true }));
    expect(items[3]).toHaveAttribute("aria-current", "step");
    expect(items[0]).not.toHaveAttribute("aria-current");
    expect(screen.getByTestId("live-preview").textContent).toContain(STEPS[3].title);
    create.mockRestore();
  });
});
