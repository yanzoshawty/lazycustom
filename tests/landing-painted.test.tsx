import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import sharp from "sharp";
import { Painted, PaintedCharacter, PaintedProvider } from "@/components/landing/Painted";
import { contrastRatio, hexToRgb } from "@/lib/color";
import { CHAR_SIZE, PAINTED_CHARS, PAINTED_SIZE, PAINTED_SLOTS, SCRIM_PERCENT } from "@/lib/painted";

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
  const THEMES = [
    ["terang", ":root"],
    ["gelap", "\\.dark"],
  ] as const;
  it.each(THEMES)("tema %s: teks isi minimal 4.5, aksen minimal 3 (teks besar) di atas lukisan terburuk, tiap slot", (_, sel) => {
    const t = tokens(sel);
    for (const slot of PAINTED_SLOTS) {
      for (const under of WORST) {
        const plate = blend(t.bg, under, SCRIM_PERCENT[slot]);
        for (const k of ["text", "text-2", "text-3"]) expect(contrastRatio(t[k], plate), `${slot} ${k} di atas ${under}`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(t.accent, plate), `${slot} accent di atas ${under}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("hero memakai scrim paling pekat", () => {
    for (const s of PAINTED_SLOTS) if (s !== "hero") expect(SCRIM_PERCENT.hero).toBeGreaterThan(SCRIM_PERCENT[s]);
  });

  // Piksel nyata tiap lukisan (diperkecil), bukan hanya konstanta: tiap piksel setelah scrim harus lolos AA untuk text-3 dan aksen.
  it.each(THEMES)("tema %s: setiap piksel lukisan nyata lolos AA setelah scrim", async (_, sel) => {
    const t = tokens(sel);
    for (const slot of PAINTED_SLOTS) {
      const file = path.resolve(__dirname, `../public/landing/painted/${slot}.webp`);
      if (!existsSync(file)) continue;
      const { data } = await sharp(file).resize(84, 48).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      let min3 = 99;
      let minA = 99;
      for (let i = 0; i < data.length; i += 3) {
        const px = "#" + [0, 1, 2].map((k) => data[i + k].toString(16).padStart(2, "0")).join("");
        const plate = blend(t.bg, px, SCRIM_PERCENT[slot]);
        min3 = Math.min(min3, contrastRatio(t["text-3"], plate));
        minA = Math.min(minA, contrastRatio(t.accent, plate));
      }
      expect(min3, `${slot} text-3`).toBeGreaterThanOrEqual(4.5);
      expect(minA, `${slot} accent`).toBeGreaterThanOrEqual(3);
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

describe("PaintedCharacter", () => {
  it("tanpa berkas tidak dirender; dengan berkas: dekoratif, ukuran eksplisit, lazy kecuali prioritas", () => {
    const none = render(<PaintedProvider slots={["hero"]}><PaintedCharacter who="owner" /></PaintedProvider>);
    expect(none.container.firstChild).toBeNull();
    const { container } = render(
      <PaintedProvider slots={PAINTED_CHARS}>
        <PaintedCharacter who="yeet" />
        <PaintedCharacter who="moderator" priority />
      </PaintedProvider>,
    );
    const [a, b] = [...container.querySelectorAll("img")];
    for (const img of [a, b]) {
      expect(img.getAttribute("alt")).toBe("");
      expect(img.getAttribute("width")).toBe(String(CHAR_SIZE.width));
      expect(img.getAttribute("height")).toBe(String(CHAR_SIZE.height));
      expect(img.closest("[aria-hidden='true']")).not.toBeNull();
    }
    expect(a.getAttribute("loading")).toBe("lazy");
    expect(b.getAttribute("loading")).not.toBe("lazy");
    expect(a.getAttribute("src")).toContain("chars%2Fyeet.webp");
  });

  it("hanya moderator mendapat rim krem di tema gelap", () => {
    const { container } = render(
      <PaintedProvider slots={PAINTED_CHARS}>
        <PaintedCharacter who="moderator" />
        <PaintedCharacter who="owner" />
      </PaintedProvider>,
    );
    const [m, o] = [...container.querySelectorAll("img")];
    expect(m.className).toContain("dark:[filter:drop-shadow");
    expect(o.className).not.toContain("drop-shadow");
  });
});
