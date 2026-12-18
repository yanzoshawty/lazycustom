import { act, render, screen } from "@testing-library/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/landing/Intro", () => ({ Intro: () => null }));
vi.mock("@/components/landing/SmoothScroll", () => ({ SmoothScroll: () => null }));
vi.mock("@/components/landing/LivePreview", () => ({ LivePreview: () => null }));
vi.mock("@/components/BubbleField", () => ({ BubbleField: () => null }));

import { Landing } from "@/components/landing/Landing";

// jsdom tidak punya IntersectionObserver; ScrollTrigger dan LivePreview memakainya.
class IO {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}
vi.stubGlobal("IntersectionObserver", IO);

describe("struktur landing", () => {
  it("nav punya tiga tautan bab bernomor", () => {
    render(<Landing />);
    const nav = screen.getByRole("navigation", { name: "Navigasi utama" });
    for (const id of ["peran", "template", "pasang"]) {
      expect(nav.querySelector(`a[href="#${id}"]`)).not.toBeNull();
    }
  });

  it("tiap bab punya h2 dan nomor", () => {
    render(<Landing />);
    for (const [no, title] of [["01", "Per peran"], ["02", "Template"], ["03", "Cara pasang"]]) {
      const h2 = screen.getByRole("heading", { level: 2, name: new RegExp(title) });
      expect(h2.closest("section")?.textContent).toContain(no);
    }
  });

  it("satu h1", () => {
    render(<Landing />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("nav menandai bab aktif lewat ScrollTrigger dengan elemen bab", () => {
    const create = vi.spyOn(ScrollTrigger, "create").mockImplementation(() => ({}) as ScrollTrigger);
    const { container } = render(<Landing />);
    const calls = create.mock.calls.map(([v]) => v as ScrollTrigger.Vars);
    const toggles: Record<string, (self: { isActive: boolean }) => void> = {};
    for (const id of ["peran", "template", "pasang"]) {
      const el = container.querySelector(`section#${id}`);
      const call = calls.find((v) => v.trigger === el);
      expect(el).not.toBeNull();
      expect(call, id).toBeDefined();
      toggles[id] = call!.onToggle as (self: { isActive: boolean }) => void;
    }
    const link = (id: string) => container.querySelector(`nav a[href="#${id}"]`)!;
    act(() => toggles.template({ isActive: true }));
    expect(link("template")).toHaveAttribute("aria-current", "true");
    expect(link("peran")).not.toHaveAttribute("aria-current");
    act(() => toggles.pasang({ isActive: true }));
    expect(link("pasang")).toHaveAttribute("aria-current", "true");
    expect(link("template")).not.toHaveAttribute("aria-current");
    create.mockRestore();
  });
});
