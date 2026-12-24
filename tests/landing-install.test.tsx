import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/landing/Intro", () => ({ Intro: () => null }));
vi.mock("@/components/landing/SmoothScroll", () => ({ SmoothScroll: () => null }));
vi.mock("@/components/landing/LivePreview", () => ({ LivePreview: () => null }));

import { Closing } from "@/components/landing/Closing";
import { InstallChapter } from "@/components/landing/InstallChapter";
import { Landing } from "@/components/landing/Landing";
import { Why } from "@/components/landing/Why";
import { CTA_LABEL, INSTALL } from "@/components/landing/content";

// jsdom tidak punya IntersectionObserver; ScrollTrigger memakainya.
class IO {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}
beforeEach(() => vi.stubGlobal("IntersectionObserver", IO));
afterEach(() => vi.unstubAllGlobals());

describe("bab pasang", () => {
  it("empat langkah pasang berurutan dengan judul dari INSTALL", () => {
    const { container } = render(<InstallChapter />);
    const section = container.querySelector("section#pasang") as HTMLElement;
    expect(within(section).getByRole("heading", { level: 2, name: /Cara pasang/ })).toBeInTheDocument();
    const items = within(section).getAllByRole("listitem");
    expect(items).toHaveLength(4);
    items.forEach((li, i) => {
      expect(within(li).getByRole("heading", { level: 3 })).toHaveTextContent(INSTALL[i].title);
      expect(li).toHaveTextContent(INSTALL[i].body);
      expect(li).toHaveTextContent(String(i + 1));
    });
  });

  it("ilustrasi aria-hidden", () => {
    const { container } = render(<InstallChapter />);
    const svgs = container.querySelectorAll("li svg");
    expect(svgs).toHaveLength(4);
    svgs.forEach((svg) => expect(svg).toHaveAttribute("aria-hidden", "true"));
  });
});

describe("penutup", () => {
  it("penutup punya satu CTA ke /editor", () => {
    const { container } = render(<Closing />);
    const links = container.querySelectorAll("a");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/editor");
    expect(links[0]).toHaveTextContent(CTA_LABEL);
    expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();
  });
});

describe("teks bab akhir", () => {
  it("bebas em-dash dan en-dash di teks yang tampil", () => {
    for (const el of [<InstallChapter key="i" />, <Why key="w" />, <Closing key="c" />]) {
      const { container, unmount } = render(el);
      expect(container.textContent).not.toMatch(/[\u2013\u2014]/);
      unmount();
    }
  });

  it("Why tetap memakai teks pernyataan yang sama", () => {
    render(<Why />);
    expect(screen.getByRole("heading", { level: 2, name: /Custom CSS berbayar sering di luar jangkauan streamer yang masih menabung\. Lazycustom Livechat dibuat supaya siapa pun bisa punya chat overlay yang rapi tanpa keluar uang\./ })).toBeInTheDocument();
  });

  it("urutan judul: h1, bab 01, pernyataan, bab 02, bab 03 dengan empat langkah, penutup", () => {
    const { container } = render(<Landing />);
    const heads = [...container.querySelectorAll("h1, h2, h3")]
      .filter((h) => h.tagName !== "H3" || h.closest("section#pasang"))
      .map((h) => `${h.tagName}:${(h.getAttribute("aria-label") ?? h.textContent ?? "").slice(0, 16)}`);
    expect(heads).toEqual([
      "H1:Chat live YouTub",
      "H2:Per peran",
      "H2:Custom CSS berba",
      "H2:Template",
      "H2:Cara pasang",
      ...INSTALL.map((s) => `H3:${s.title.slice(0, 16)}`),
      expect.stringMatching(/^H2:/),
    ]);
  });
});
