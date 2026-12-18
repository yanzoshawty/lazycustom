import { render, screen } from "@testing-library/react";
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
});
