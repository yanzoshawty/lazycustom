import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { demoDesign } from "@/components/landing/demo-design";
import { ART_BODY_TONES, ART_FAMILIES, ART_PALETTE, artColors, artFamily } from "@/lib/design/art";
import { contrastRatio, hexToRgb } from "@/lib/color";
import { ART_IDS, type Design, type Fill, type Surface } from "@/lib/design/model";
import { TEMPLATES } from "@/lib/design/templates";

const stops = (f: Fill) => (f.mode === "gradient" ? [f.color, f.color2] : [f.color]);
const blend = (fg: string, bg: string, pct: number) => {
  const [a, b] = [hexToRgb(fg), hexToRgb(bg)];
  return "#" + a.map((v, i) => Math.round(v * (pct / 100) + b[i] * (1 - pct / 100)).toString(16).padStart(2, "0")).join("").toUpperCase();
};

/** Menjaga kontras WCAG AA agar tidak mundur saat warna template diubah. */
describe("kontras template chat", () => {
  // Bubble yang cukup pekat. Bubble tembus pandang bergantung pada latar di belakangnya.
  const solid = TEMPLATES.filter(({ design: d }) => d.bubble.show && d.bubble.fill.mode !== "none" && d.bubble.fill.opacity >= 80);

  it("ada template dengan bubble pekat yang diuji", () => {
    expect(solid.length).toBeGreaterThanOrEqual(8);
  });

  it.each(solid)("$id: teks pesan minimal 4.5 terhadap seluruh warna bubble", ({ design: d }) => {
    for (const c of stops(d.bubble.fill)) expect(contrastRatio(d.text.color, c), c).toBeGreaterThanOrEqual(4.5);
  });

  // Nama biasa ditulis di atas bubble; nama berbentuk blok (tab, title bar, selotip) ditulis di atas warna perannya.
  const inline = solid.filter(({ design: d }) => d.nameStyle.tab.mode === "none");
  const blocks = TEMPLATES.filter(({ design: d }) => d.nameStyle.tab.mode !== "none");

  // Nama tiap peran diuji terhadap bubble perannya sendiri (bubble utama bila peran tidak punya bubble khusus).
  it.each(inline)("$id: nama pengirim (tebal) minimal 3 terhadap bubble perannya", ({ design: d }) => {
    for (const [role, color] of Object.entries(d.nameStyle.colors)) {
      const fill = d.roleBubbles[role as keyof typeof d.roleBubbles]?.surface.fill ?? d.bubble.fill;
      for (const c of stops(fill)) expect(contrastRatio(color, c), `${role} di ${c}`).toBeGreaterThanOrEqual(3);
    }
  });

  // Timestamp ditulis dengan warna teks yang ditipiskan: dihitung warna hasil campurannya di atas bubble.
  it.each(solid.filter(({ design: d }) => d.timestamp.show))("$id: timestamp minimal 4.5 terhadap bubble", ({ design: d }) => {
    for (const c of stops(d.bubble.fill)) expect(contrastRatio(blend(d.text.color, c, d.timestamp.opacity), c)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(blocks)("$id: huruf di blok nama minimal 4.5 terhadap warna tiap peran", ({ design: d }) => {
    for (const [role, color] of Object.entries(d.nameStyle.colors)) expect(contrastRatio(d.nameStyle.tab.text, color), role).toBeGreaterThanOrEqual(4.5);
  });

  it.each(solid)("$id: teks pesan di bubble tiap peran minimal 4.5", ({ design: d }) => {
    for (const [role, o] of Object.entries(d.roleBubbles)) {
      if (!o || o.surface.fill.mode === "none") continue;
      for (const c of stops(o.surface.fill)) expect(contrastRatio(o.textColor ?? d.text.color, c), `${role} di ${c}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  const custom = TEMPLATES.flatMap(({ id, design: d }) =>
    (["superChat", "membership", "sticker"] as const)
      .filter((k) => d[k].colorMode === "custom" || k === "membership")
      .map((k) => ({ id, kind: k, card: d[k] })),
  );

  // Yang ditulis di header: nama dan nominal (Super Chat), atau teks Membership. Badan kartu memakai warna teks.
  it.each(custom)("$id $kind: teks kartu terbaca di header dan badan", ({ kind, card }) => {
    for (const c of stops(card.headerFill)) {
      if (kind === "membership") expect(contrastRatio(card.textColor, c), "teks member di header").toBeGreaterThanOrEqual(4.5);
      if (kind === "superChat") {
        expect(contrastRatio(card.nameColor, c), "nama di header").toBeGreaterThanOrEqual(4.5);
        // Nominal tebal dan minimal 115%: teks besar, batas 3.
        expect(contrastRatio(card.amountColor, c), "nominal di header").toBeGreaterThanOrEqual(3);
      }
    }
    if (kind !== "membership" && card.surface.fill.mode !== "none" && card.surface.fill.opacity >= 80) {
      for (const c of stops(card.surface.fill)) expect(contrastRatio(card.textColor, c), "teks di badan").toBeGreaterThanOrEqual(4.5);
    }
    if (kind === "sticker") {
      for (const c of stops(card.headerFill)) expect(contrastRatio(card.amountColor, c), "nominal di chip").toBeGreaterThanOrEqual(3);
      expect(contrastRatio(card.nameColor, card.surface.fill.color), "nama di badan sticker").toBeGreaterThanOrEqual(4.5);
    }
  });
});

/** Hue (derajat) dan apakah warna cukup berwarna untuk dihitung sebagai hue. Abu, hampir hitam, dan hampir putih netral. */
function hue(hex: string): number | null {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (sat < 0.2 || l < 0.1 || l > 0.93) return null;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}
const gapDeg = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

/** Semua warna yang ditulis template. Art bawaan diperiksa terpisah (bulunya boleh di luar palet, aksesorinya tidak). */
function designColors(d: Design): string[] {
  const surf = (s: Surface) => [
    ...stops(s.fill),
    ...(s.borderWidth > 0 ? [s.borderColor] : []),
    ...(s.shadow !== "none" ? [s.shadowColor] : []),
    ...s.decorations.flatMap((x) => {
      if (x.kind === "accent-bar" || x.kind === "gradient-border") return [x.color, x.color2];
      if (x.kind === "bevel") return [x.light, x.dark];
      if ("color" in x) return [x.color];
      return [];
    }),
  ];
  const roles = Object.values(d.roleBubbles).flatMap((o) => (o ? [...surf(o.surface), ...(o.textColor ? [o.textColor] : [])] : []));
  const cards = (["superChat", "membership", "sticker"] as const).flatMap((k) => [...surf(d[k].surface), ...stops(d[k].headerFill), d[k].nameColor, d[k].amountColor, d[k].textColor]);
  return [...(d.bubble.show ? surf(d.bubble) : []), d.text.color, ...Object.values(d.nameStyle.colors).filter((c): c is string => !!c), ...(d.nameStyle.tab.mode !== "none" ? [d.nameStyle.tab.text] : []), ...roles, ...cards,
    ...(d.avatar.ringWidth > 0 ? [d.avatar.ringColor] : []),
    ...(d.panel.opacity > 0 ? [d.panel.color] : []),
    ...d.labels.flatMap((l) => [l.color, ...(l.bgOpacity > 0 ? [l.bgColor] : [])]),
  ];
}

/** Id art yang dipakai di bubble utama dan bubble peran. */
function designArts(d: Design) {
  return [d.bubble, ...Object.values(d.roleBubbles).map((o) => o?.surface)].flatMap((s) => (s ? s.decorations.flatMap((x) => (x.kind === "art" ? [x.art] : [])) : []));
}

describe("palet template", () => {
  const anchorsOf = (p: (typeof TEMPLATES)[number]["palette"]) =>
    [p.bg, p.text, p.brand, p.accent].flatMap((c) => (c ? [hue(c)] : [])).filter((h): h is number => h !== null);
  const offPalette = (colors: string[], anchors: number[]) =>
    colors.filter((c) => {
      const h = hue(c);
      return h !== null && !anchors.some((a) => gapDeg(a, h) <= 20);
    });

  // Netral hangat atau dingin (kertas krem, tinta cokelat) boleh membawa hue latar dan teks palet; selain itu hanya merek dan aksen.
  it.each(TEMPLATES)("$id: setiap warna berhue berasal dari palet tertulis (selisih hue paling banyak 20 derajat)", ({ palette, design }) => {
    expect(offPalette(designColors(design), anchorsOf(palette))).toEqual([]);
  });

  it.each(TEMPLATES)("$id: aksesori art memakai palet template, hanya nada tubuh keluarga maskot yang boleh di luar", ({ palette, design }) => {
    const extra = designArts(design).flatMap((id) => artColors(id).filter((c) => !ART_BODY_TONES[artFamily(id)].includes(c)));
    expect(offPalette(extra, anchorsOf(palette))).toEqual([]);
  });

  // Semua 16 art, termasuk yang tidak dipasang template: daftar persis, bukan jendela hue, jadi abu atau nada keluarga lain ikut gagal.
  const mascot = TEMPLATES.find((t) => t.id === "mascot")!;
  it("palet art sama dengan palet template Maskot", () => {
    expect(ART_PALETTE).toEqual(expect.arrayContaining([mascot.palette.bg, mascot.palette.text, mascot.palette.brand]));
  });
  it.each(ART_IDS)("art %s: setiap warna adalah nada tubuh keluarganya sendiri atau palet art, paling banyak 3 kelompok hue", (id) => {
    const colors = artColors(id);
    const allowed = [...ART_BODY_TONES[artFamily(id)], ...ART_PALETTE];
    expect(colors.filter((c) => !allowed.includes(c))).toEqual([]);
    const groups: number[] = [];
    for (const h of colors.map(hue)) if (h !== null && !groups.some((g) => gapDeg(g, h) <= 20)) groups.push(h);
    expect(groups.length).toBeLessThanOrEqual(3);
  });

  // Nada tubuh: satu warna alami per keluarga (dasar, bayangan, sorot), diredam supaya tidak jadi palet permen.
  it.each(ART_FAMILIES)("maskot %s: paling banyak 3 nada tubuh, semuanya redup, satu hue", (f) => {
    const tones = ART_BODY_TONES[f];
    expect(tones.length).toBeLessThanOrEqual(3);
    for (const c of tones) {
      const rgb = hexToRgb(c);
      expect((Math.max(...rgb) - Math.min(...rgb)) / 255, c).toBeLessThanOrEqual(0.4);
    }
    const hues = tones.map(hue).filter((h): h is number => h !== null);
    for (const h of hues) expect(gapDeg(h, hues[0])).toBeLessThanOrEqual(15);
  });

  it("art kucing benar-benar diuji (template Kucing memakai keempat kucing)", () => {
    expect(new Set(designArts(TEMPLATES.find((t) => t.id === "mascot")!.design)).size).toBe(4);
  });

  // Palet ditulis tangan di samping desain: tes ini mencegah keduanya bergeser.
  it.each(TEMPLATES)("$id: palet tertulis sama dengan warna desain sebenarnya", ({ palette, design: d }) => {
    expect(d.text.color).toBe(palette.text);
    if (d.bubble.show && d.bubble.fill.mode !== "none") expect(d.bubble.fill.color).toBe(palette.bg);
    if (palette.brand) expect(designColors(d)).toContain(palette.brand);
    if (palette.accent) expect(designColors(d)).toContain(palette.accent);
  });

  it("desain contoh di landing tetap di palet Tab Nama", () => {
    const crystal = TEMPLATES.find((t) => t.id === "crystal")!;
    expect(offPalette(designColors(demoDesign()), anchorsOf(crystal.palette))).toEqual([]);
  });

  it("warna merek tiap template berbeda: hue terpisah minimal 15 derajat", () => {
    const brands = TEMPLATES.flatMap((t) => (t.palette.brand ? [{ id: t.id, h: hue(t.palette.brand)! }] : []));
    for (let i = 0; i < brands.length; i++) {
      for (let j = i + 1; j < brands.length; j++) expect(gapDeg(brands[i].h, brands[j].h), `${brands[i].id} dan ${brands[j].id}`).toBeGreaterThanOrEqual(15);
    }
  });

  it.each(TEMPLATES)("$id: teks palet terbaca di latar palet", ({ palette }) => {
    expect(contrastRatio(palette.text, palette.bg)).toBeGreaterThanOrEqual(7);
  });
});

describe("kontras token antarmuka", () => {
  const css = readFileSync(path.resolve(__dirname, "../app/globals.css"), "utf8");
  const block = (selector: string) => {
    const m = css.match(new RegExp(`${selector.replace(".", "\\.")}\\s*\\{([^}]*)\\}`))!;
    return Object.fromEntries([...m[1].matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((x) => [x[1], x[2]]));
  };

  it.each([
    [":root", "terang"],
    [".dark", "gelap"],
  ])("mode %s (%s) lolos AA", (selector) => {
    const t = block(selector);
    const min = (fg: string, bg: string, ratio: number, label: string) =>
      expect(contrastRatio(t[fg], t[bg]), label).toBeGreaterThanOrEqual(ratio);
    min("text", "bg", 4.5, "teks / bg");
    min("text", "surface", 4.5, "teks / surface");
    min("text-2", "surface", 4.5, "teks-2 / surface");
    min("text-2", "surface-2", 4.5, "teks-2 / surface-2");
    min("text-3", "surface", 4.5, "teks-3 / surface");
    min("text-3", "surface-2", 4.5, "teks-3 / surface-2");
    min("text-3", "bg", 4.5, "teks-3 / bg");
    min("on-accent", "accent", 4.5, "teks tombol / aksen");
    min("on-crystal", "crystal", 4.5, "teks di isian crystal");
    min("accent", "bg", 4.5, "aksen sebagai teks / bg");
    min("accent", "surface", 4.5, "aksen sebagai teks / surface");
    min("accent", "surface-2", 4.5, "aksen sebagai teks / surface-2");
    min("accent", "accent-soft", 4.5, "aksen / accent-soft");
    min("text", "accent-soft", 4.5, "teks / accent-soft");
    min("danger", "danger-soft", 4.5, "danger");
    min("warn", "warn-soft", 4.5, "warn");
    min("text", "warn-soft", 4.5, "teks / warn-soft");
    // Batas kolom isian dan toggle: komponen UI butuh kontras 3:1 (WCAG 1.4.11).
    min("line-strong", "surface", 3, "batas isian / surface");
    min("line-strong", "bg", 3, "batas isian / bg");
  });
});

describe("peran terbedakan", () => {
  // Yang terlihat di pesan: warna nama, bubble peran (isi, tepi, dekorasi, bentuk), dan warna teks peran.
  const look = (d: Design, r: "viewer" | "member" | "moderator" | "owner") => {
    const o = r === "viewer" ? null : d.roleBubbles[r];
    return JSON.stringify([d.nameStyle.colors[r === "viewer" ? "viewer" : r] ?? d.nameStyle.colors.viewer, o?.surface ?? null, o?.textColor ?? null]);
  };
  // Hanya lencana YouTube (ikon kunci inggris, centang) yang membedakan member dari penonton di template ini.
  const BADGE_ONLY_MEMBER = ["window", "sticky", "comic"];

  it.each(TEMPLATES)("$id: owner dan moderator berbeda dari penonton, dan moderator berbeda dari member", ({ design: d }) => {
    expect(look(d, "owner")).not.toBe(look(d, "viewer"));
    expect(look(d, "moderator")).not.toBe(look(d, "viewer"));
    expect(look(d, "moderator")).not.toBe(look(d, "member"));
  });

  it.each(TEMPLATES)("$id: member berbeda dari penonton, kecuali template yang mengandalkan lencana YouTube", ({ id, design: d }) => {
    if (BADGE_ONLY_MEMBER.includes(id)) expect(look(d, "member")).toBe(look(d, "viewer"));
    else expect(look(d, "member")).not.toBe(look(d, "viewer"));
  });

  it("Polos: nama tiap peran minimal 7:1 di atas latar palet", () => {
    const t = TEMPLATES.find((x) => x.id === "plain")!;
    for (const [role, c] of Object.entries(t.design.nameStyle.colors)) expect(contrastRatio(c!, t.palette.bg), role).toBeGreaterThanOrEqual(7);
  });
});
