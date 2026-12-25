import { render, screen, within } from "@testing-library/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
beforeEach(() => vi.stubGlobal("IntersectionObserver", IO));

const stubMotion = (reduce: boolean) =>
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: q.includes("no-preference") ? !reduce : q.includes("reduce") ? reduce : true,
    media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
  }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("keluarga template", () => {
  it("TEMPLATE_FAMILIES memuat semua id template tepat sekali", () => {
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
      // Teks terlihat tetap sama; nama aksesibel memuatnya lalu menambah nama template (label-in-name).
      expect(links[0]).toHaveTextContent(/^Pakai template ini$/);
      expect(screen.getByRole("link", { name: `Pakai template ini: ${t.name}` })).toBe(links[0]);
    }
    const all = [...container.querySelectorAll('a[href^="/editor?template="]')];
    expect(all).toHaveLength(TEMPLATES.length);
    expect(new Set(all.map((a) => a.getAttribute("aria-label"))).size).toBe(TEMPLATES.length);
  });

  it("kartu berisi gambar, nama, tagline", () => {
    stubMotion(true);
    render(<TemplatesChapter />);
    for (const t of TEMPLATES) {
      const card = document.querySelector(`a[href="/editor?template=${t.id}"]`)!.closest("li")!;
      const img = within(card).getByRole("img");
      expect(img.getAttribute("alt")).toBe(`Contoh chat template ${t.name}`);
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
    const added: Array<[string, () => void | (() => void)]> = [];
    vi.spyOn(gsap, "matchMedia").mockImplementation(() => ({ add: (q: string, cb: () => void) => added.push([q, cb]), revert() {}, kill() {} }) as unknown as gsap.MatchMedia);
    const scroll = vi.fn();
    const to = vi.spyOn(gsap, "to").mockImplementation(() => ({ scrollTrigger: { start: 1000, end: 3000, scroll } }) as unknown as gsap.core.Tween);
    render(<TemplatesChapter />);
    // Pin, lalu tilt kartu yang hanya untuk pointer halus (art bab juga mendaftar media sendiri).
    const pins = added.filter(([q]) => q.includes("min-width"));
    expect(pins).toHaveLength(1);
    expect(added.some(([q]) => q.includes("(pointer: fine)"))).toBe(true);
    const [query, cb] = pins[0];
    expect(query).toContain("(min-width: 1024px)");
    expect(query).toContain("(prefers-reduced-motion: no-preference)");
    expect(to).not.toHaveBeenCalled();
    const cleanup = cb();
    const st = to.mock.calls.map(([, v]) => (v as gsap.TweenVars).scrollTrigger as ScrollTrigger.Vars).find((v) => v?.pin);
    expect(st).toBeDefined();
    expect(st!.scrub).toBe(0.6);
    expect(st!.invalidateOnRefresh).toBe(true);
    expect(typeof st!.end).toBe("function");

    // Fokus ke kartu jauh: rect kartu (ditambah geseran track) dipetakan ke progres pin lalu ke posisi scroll halaman.
    // Jarak geser 3000 - 1000 = 2000; kartu 200px di x=1200 ditengahkan -> x 800 -> progres 0.4 -> 1000 + 0.4 * 2000.
    // Media pin aktif: penangan scroll native tidak ikut jalan.
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} }));
    const scroller = screen.getByTestId("template-scroller");
    Object.defineProperty(scroller, "clientWidth", { value: 1000 });
    Object.defineProperty(scroller.firstElementChild!, "scrollWidth", { value: 3000 });
    const at = (el: Element, left: number, width: number) => (el.getBoundingClientRect = () => ({ left, right: left + width, width, top: 0, bottom: 0, height: 0, x: left, y: 0 }) as DOMRect);
    at(scroller, 0, 1000);
    const link = screen.getByRole("link", { name: "Pakai template ini: Balon Salju" });
    const card = link.closest("li")!;
    at(card, 1200, 200);
    link.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll).toHaveBeenCalledWith(1800);

    // Kartu di awal dijepit ke 0: posisi scroll tetap di awal pin.
    const first = screen.getByRole("link", { name: "Pakai template ini: Balon Kristal" });
    at(first.closest("li")!, 100, 200);
    first.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(scroll).toHaveBeenLastCalledWith(1000);

    // Revert media melepas listener.
    expect(typeof cleanup).toBe("function");
    (cleanup as () => void)();
    link.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(scroll).toHaveBeenCalledTimes(2);
  });

  it("tanpa pin: kartu yang terpotong tepi layar dibawa ke titik snap-nya saat fokus, kartu yang utuh tidak", () => {
    stubMotion(true);
    render(<TemplatesChapter />);
    const scroller = screen.getByTestId("template-scroller");
    const at = (el: Element, left: number, width: number) => (el.getBoundingClientRect = () => ({ left, right: left + width, width, top: 0, bottom: 0, height: 0, x: left, y: 0 }) as DOMRect);
    at(scroller, 0, 390);
    vi.stubGlobal("innerWidth", 390);
    const link = screen.getByRole("link", { name: "Pakai template ini: Balon Salju" });
    const card = link.closest("li")!;
    const into = vi.fn();
    card.scrollIntoView = into;
    at(card, 200, 240);
    link.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(into).toHaveBeenCalledWith({ inline: "start", block: "nearest" });
    at(card, 16, 240);
    link.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(into).toHaveBeenCalledTimes(1);
  });
});
