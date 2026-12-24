import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import sharp from "sharp";
import { Painted, PaintedCharacter, PaintedProvider } from "@/components/landing/Painted";
import { contrastRatio, hexToRgb } from "@/lib/color";
import { CHAR_SIZE, PAINTED_CHARS, PAINTED_SIZE, PAINTED_SLOTS, SCRIM_FLAT, scrimAlpha, scrimCss } from "@/lib/painted";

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
  // Lukisan terburuk yang mungkin: hitam, putih, dan biru crystal. Teks harus tetap AA di atas semuanya (scrim rata, layar sempit).
  const WORST = ["#000000", "#ffffff", "#57c1f0"];
  const THEMES = [
    ["terang", ":root"],
    ["gelap", "\\.dark"],
  ] as const;
  it.each(THEMES)("tema %s: scrim rata (layar sempit) menjaga teks isi >= 4.5 dan aksen >= 3 di atas lukisan terburuk, tiap slot", (_, sel) => {
    const t = tokens(sel);
    for (const slot of PAINTED_SLOTS) {
      for (const under of WORST) {
        const plate = blend(t.bg, under, SCRIM_FLAT[slot]);
        for (const k of ["text", "text-2", "text-3"]) expect(contrastRatio(t[k], plate), `${slot} ${k} di atas ${under}`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(t.accent, plate), `${slot} accent di atas ${under}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("hero memakai scrim rata paling pekat", () => {
    for (const s of PAINTED_SLOTS) if (s !== "hero") expect(SCRIM_FLAT.hero).toBeGreaterThan(SCRIM_FLAT[s]);
  });

  it("gradien: CSS dan model alfa sepakat, dan sisi tanpa teks jauh lebih ringan dari kolom teks", () => {
    for (const slot of PAINTED_SLOTS) {
      expect(scrimCss(slot)).toContain("linear-gradient(to right");
      expect(scrimCss(slot).includes("to bottom")).toBe(slot === "hero");
    }
    expect(scrimAlpha("closing", 0.2, 0.5)).toBeCloseTo(0.86);
    expect(scrimAlpha("closing", 0.9, 0.5)).toBeCloseTo(0.5);
    expect(scrimAlpha("hero", 0.9, 0.9)).toBeCloseTo(0.45);
    expect(scrimAlpha("hero", 0.9, 0.1)).toBeCloseTo(0.8);
    expect(scrimAlpha("hero", 0.9, 0.9, "dark")).toBeCloseTo(0.25);
    expect(scrimAlpha("hero", 0.1, 0.9)).toBeCloseTo(0.9);
  });

  // Zona teks (pecahan layar x0,y0,x1,y1) per slot di lg ke atas. Piksel nyata lukisan (blok rata-rata ~16 px) setelah gradien
  // harus lolos AA di bawah teks: text-3 >= 4.5 dan aksen >= 3. Zona "gambar" (ilustrasi bergaris) memakai token text.
  // Di 1024-1279 px teks mulai ~24 px dari tepi (2.3%) dan berakhir di ~97.7%, jadi zona teks 2% sampai 98%.
  const ZONES: Record<string, { box: [number, number, number, number]; tokens: string[]; aa?: number }[]> = {
    hero: [
      { box: [0.02, 0.04, 0.82, 0.33], tokens: ["text", "accent"], aa: 3 }, // judul besar: teks besar, 3:1
      { box: [0.02, 0.44, 0.4, 1], tokens: ["text-3", "accent"] },
    ],
    templates: [{ box: [0.02, 0, 0.98, 1], tokens: ["text-3", "accent"] }],
    roles: [{ box: [0.02, 0, 0.98, 1], tokens: ["text-3", "accent"] }],
    obs: [
      { box: [0.02, 0, 0.56, 1], tokens: ["text-3", "accent"] },
      { box: [0.56, 0, 0.98, 1], tokens: ["text"], aa: 3 }, // ilustrasi bergaris: objek grafis, 3:1
    ],
    closing: [{ box: [0.02, 0.1, 0.5, 0.9], tokens: ["text-3", "accent"] }],
  };
  const VIEWPORTS = [
    [1024, 768],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ];
  it.each(THEMES)("tema %s: di bawah teks, piksel lukisan nyata + gradien lolos AA (lg: 1024, 1280, 1440, 1920)", async (_, sel) => {
    const t = tokens(sel);
    const lines: string[] = [];
    for (const slot of PAINTED_SLOTS) {
      const file = path.resolve(__dirname, `../public/landing/painted/${slot}.webp`);
      if (!existsSync(file)) continue;
      const W = 96;
      const H = 54;
      const { data } = await sharp(file).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const min: Record<string, number> = {};
      for (const [vw, vh] of VIEWPORTS) {
        // object-cover: skala mengikuti sisi yang lebih menuntut, sisanya terpotong di tengah.
        const sc = Math.max(vw / W, vh / H);
        const ox = (W * sc - vw) / 2;
        const oy = (H * sc - vh) / 2;
        for (const z of ZONES[slot]) {
          for (let ny = z.box[1]; ny <= z.box[3]; ny += 0.02) {
            for (let nx = z.box[0]; nx <= z.box[2]; nx += 0.02) {
              const px = Math.min(W - 1, Math.floor((nx * vw + ox) / sc));
              const py = Math.min(H - 1, Math.floor((ny * vh + oy) / sc));
              const i = (py * W + px) * 3;
              const hex = "#" + [0, 1, 2].map((k) => data[i + k].toString(16).padStart(2, "0")).join("");
              const plate = blend(t.bg, hex, scrimAlpha(slot, nx, ny, sel === ":root" ? "light" : "dark") * 100);
              for (const k of z.tokens) min[`${k}${z.aa ? "(besar/grafis)" : ""}`] = Math.min(min[`${k}${z.aa ? "(besar/grafis)" : ""}`] ?? 99, contrastRatio(t[k], plate));
            }
          }
        }
      }
      lines.push(`${slot} ${Object.entries(min).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(" ")}`);
      for (const [k, v] of Object.entries(min)) expect(v, `${slot} ${k}`).toBeGreaterThanOrEqual(k === "accent" || k.endsWith("(besar/grafis)") ? 3 : 4.5);
    }
    if (process.env.SCRIM_REPORT) console.log(sel, lines.join(" | "));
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
      expect(img.getAttribute("width")).toBe(String(CHAR_SIZE[img === a ? "yeet" : "moderator"].width));
      expect(img.closest("[aria-hidden='true']")).not.toBeNull();
    }
    expect(a.getAttribute("loading")).toBe("lazy");
    expect(b.getAttribute("loading")).not.toBe("lazy");
    expect(a.getAttribute("src")).toContain("chars%2Fyeet.webp");
  });

  it("CHAR_SIZE sama dengan berkas hasil pangkas, dan tiap berkas <= 110 KB", async () => {
    for (const who of PAINTED_CHARS) {
      const file = path.resolve(__dirname, `../public/landing/painted/chars/${who}.webp`);
      if (!existsSync(file)) continue;
      const m = await sharp(file).metadata();
      expect([m.width, m.height], who).toEqual([CHAR_SIZE[who].width, CHAR_SIZE[who].height]);
      expect(statSync(file).size, who).toBeLessThanOrEqual(110 * 1024);
    }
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
