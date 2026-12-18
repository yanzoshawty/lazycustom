import { render, screen, within } from "@testing-library/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TemplatesChapter } from "@/components/landing/TemplatesChapter";
import { TEMPLATE_FAMILIES } from "@/components/landing/content";
import { TEMPLATES } from "@/lib/design/templates";

// jsdom tidak punya IntersectionObserver; ScrollTrigger memakainya.
class IO {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}
vi.stubGlobal("IntersectionObserver", IO);

const stubMotion = (reduce: boolean) =>
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: q.includes("no-preference") ? !reduce : q.includes("reduce") ? reduce : true,
    media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
  }));

afterEach(() => vi.restoreAllMocks());

describe("keluarga template", () => {
  it("TEMPLATE_FAMILIES memuat ke-16 id tepat sekali", () => {
    const ids = TEMPLATE_FAMILIES.flatMap((f) => f.templateIds);
    expect(ids).toHaveLength(TEMPLATES.length);
    expect(new Set(ids)).toEqual(new Set(TEMPLATES.map((t) => t.id)));
    for (const f of TEMPLATE_FAMILIES) expect(f.line.length).toBeGreaterThan(20);
  });
});

describe("bab template", () => {
  it("satu kartu per template dengan tautan /editor?template=<id>", () => {
    stubMotion(true);
    const { container } = render(<TemplatesChapter />);
    const section = container.querySelector("section#template") as HTMLElement;
    expect(within(section).getByRole("heading", { level: 2, name: /Template/ })).toBeInTheDocument();
    for (const t of TEMPLATES) {
      const links = container.querySelectorAll(`a[href="/editor?template=${t.id}"]`);
      expect(links, t.id).toHaveLength(1);
      expect(links[0].textContent).toBe("Pakai template ini");
    }
    expect(container.querySelectorAll('a[href^="/editor?template="]')).toHaveLength(TEMPLATES.length);
  });

  it("kartu berisi gambar, nama, tagline", () => {
    stubMotion(true);
    render(<TemplatesChapter />);
    for (const t of TEMPLATES) {
      const card = document.querySelector(`a[href="/editor?template=${t.id}"]`)!.closest("li")!;
      const img = within(card).getByRole("img");
      expect(img.getAttribute("alt")).toBe(`Contoh chat template ${t.name}: ${t.tagline}`);
      expect(img).toHaveAttribute("width");
      expect(img).toHaveAttribute("height");
      expect(card.textContent).toContain(t.name);
      expect(card.textContent).toContain(t.tagline);
    }
  });

  it("keluarga tampil berurutan dengan label dan satu baris deskripsi", () => {
    stubMotion(true);
    render(<TemplatesChapter />);
    const labels = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    for (const f of TEMPLATE_FAMILIES) {
      expect(labels).toContain(f.label);
      expect(screen.getByText(f.line)).toBeInTheDocument();
    }
  });

  it("tanpa gerak minimal tidak ada pin: kontainer tetap overflow-x-auto", () => {
    stubMotion(true);
    const create = vi.spyOn(ScrollTrigger, "create");
    const to = vi.spyOn(gsap, "to");
    render(<TemplatesChapter />);
    const pinned = [...create.mock.calls.map(([v]) => v), ...to.mock.calls.map(([, v]) => (v as gsap.TweenVars).scrollTrigger)]
      .filter((v) => v && typeof v === "object" && (v as ScrollTrigger.Vars).pin);
    expect(pinned).toHaveLength(0);
    const scroller = screen.getByTestId("template-scroller");
    expect(scroller.className).toMatch(/overflow-x-auto/);
    expect(scroller.className).toMatch(/snap-x/);
  });

  it("pin horizontal hanya di media >=1024 tanpa gerak minimal", () => {
    const added: Array<[string, () => void]> = [];
    vi.spyOn(gsap, "matchMedia").mockImplementation(() => ({ add: (q: string, cb: () => void) => added.push([q, cb]), revert() {}, kill() {} }) as unknown as gsap.MatchMedia);
    const to = vi.spyOn(gsap, "to").mockImplementation(() => ({}) as gsap.core.Tween);
    render(<TemplatesChapter />);
    expect(added).toHaveLength(1);
    const [query, cb] = added[0];
    expect(query).toContain("(min-width: 1024px)");
    expect(query).toContain("(prefers-reduced-motion: no-preference)");
    expect(to).not.toHaveBeenCalled();
    cb();
    const st = to.mock.calls.map(([, v]) => (v as gsap.TweenVars).scrollTrigger as ScrollTrigger.Vars).find((v) => v?.pin);
    expect(st).toBeDefined();
    expect(st!.scrub).toBe(0.6);
    expect(st!.invalidateOnRefresh).toBe(true);
    expect(typeof st!.end).toBe("function");
  });
});
