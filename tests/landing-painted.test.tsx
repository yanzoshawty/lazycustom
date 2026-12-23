import { readFileSync } from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Painted, PaintedProvider } from "@/components/landing/Painted";
import { contrastRatio, hexToRgb } from "@/lib/color";
import { PAINTED_SIZE, PAINTED_SLOTS, SCRIM_PERCENT } from "@/lib/painted";

vi.stubGlobal("matchMedia", (q: string) => ({ matches: false, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false }));

/** Warna depan (pct persen) di atas warna belakang, per kanal, dibulatkan seperti browser. */
const blend = (fg: string, bg: string, pct: number) =>
  "#" + hexToRgb(fg).map((v, i) => Math.round((v * pct + hexToRgb(bg)[i] * (100 - pct)) / 100).toString(16).padStart(2, "0")).join("");

const css = readFileSync(path.resolve(__dirname, "../app/globals.css"), "utf8");
const tokens = (sel: string) => {
  const body = css.match(new RegExp(`${sel}\\s*\\{([^}]*)\\}`))![1];
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
};

describe("scrim lukisan latar", () => {
  // Lukisan terburuk yang mungkin: hitam, putih, dan biru crystal. Teks harus tetap AA di atas semuanya.
  const WORST = ["#000000", "#ffffff", "#57c1f0"];
  it.each([
    ["terang", ":root"],
    ["gelap", "\\.dark"],
  ])("tema %s: teks isi minimal 4.5, aksen minimal 3 (teks besar) di atas lukisan terburuk", (_, sel) => {
    const t = tokens(sel);
    for (const under of WORST) {
      const plate = blend(t.bg, under, SCRIM_PERCENT);
      for (const k of ["text", "text-2", "text-3"]) expect(contrastRatio(t[k], plate), `${k} di atas ${under}`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.accent, plate), `accent di atas ${under}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("Painted", () => {
  it("slot tanpa berkas tidak dirender sama sekali", () => {
    const { container } = render(<PaintedProvider slots={["hero"]}><Painted slot="closing" /></PaintedProvider>);
    expect(container.firstChild).toBeNull();
  });

  it("slot yang ada: gambar dekoratif dengan ukuran eksplisit, hero prioritas, lainnya lazy", () => {
    const { container } = render(
      <PaintedProvider slots={PAINTED_SLOTS}>
        <Painted slot="hero" priority />
        <Painted slot="roles" />
      </PaintedProvider>,
    );
    const [hero, roles] = [...container.querySelectorAll("img")];
    for (const img of [hero, roles]) {
      expect(img.getAttribute("alt")).toBe("");
      expect(img.getAttribute("width")).toBe(String(PAINTED_SIZE.width));
      expect(img.getAttribute("height")).toBe(String(PAINTED_SIZE.height));
      expect(img.closest("[aria-hidden='true']")).not.toBeNull();
    }
    expect(hero.getAttribute("loading")).not.toBe("lazy");
    expect(roles.getAttribute("loading")).toBe("lazy");
    expect(roles.getAttribute("src")).toContain("roles.webp");
  });
});
