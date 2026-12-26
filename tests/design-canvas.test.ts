import { describe, expect, it } from "vitest";
import { applyCanvasPreset, CANVAS_LIMITS, fitScale, messageScale, setCanvasSize } from "@/lib/design/canvas";
import { DEFAULT_DESIGN } from "@/lib/design/templates";
import type { Design } from "@/lib/design/model";

const withRow = (row: Partial<Design["row"]>, d = DEFAULT_DESIGN): Design => ({ ...d, row: { ...d.row, ...row } });
const withMax = (n: number) => withRow({ maxWidth: n });
const pair = (d: Design) => [d.row.maxWidth, d.row.refWidth];

describe("applyCanvasPreset", () => {
  it("lanskap dari maxWidth 100 jadi 1920x1080 dan 40", () => {
    const d = applyCanvasPreset(withMax(100), "landscape");
    expect([d.canvas.width, d.canvas.height, d.canvas.preset, d.row.maxWidth]).toEqual([1920, 1080, "landscape", 40]);
  });
  it("maxWidth buatan user tidak disentuh", () => {
    expect(applyCanvasPreset(withMax(70), "landscape").row.maxWidth).toBe(70);
    expect(applyCanvasPreset(withMax(70), "portrait").row.maxWidth).toBe(70);
  });
  it("baris yang tidak berubah tetap objek yang sama, supaya pemanggil tahu hanya ukurannya yang berganti", () => {
    const d = withMax(100);
    expect(applyCanvasPreset(d, "square").row).toBe(d.row);
    expect(applyCanvasPreset(d, "landscape").row).not.toBe(d.row);
  });
  it("lanskap memakai lebar acuan 1000, potret dan persegi mengembalikan 100 dan 400", () => {
    const wide = applyCanvasPreset(DEFAULT_DESIGN, "landscape");
    expect(pair(wide)).toEqual([40, 1000]);
    expect(pair(applyCanvasPreset(wide, "portrait"))).toEqual([100, 400]);
    expect(pair(applyCanvasPreset(wide, "square"))).toEqual([100, 400]);
    expect(pair(applyCanvasPreset(DEFAULT_DESIGN, "square"))).toEqual([100, 400]);
  });
  it("lebar acuan buatan user tidak disentuh, tiap nilai dinilai sendiri", () => {
    expect(pair(applyCanvasPreset(withRow({ refWidth: 600 }), "landscape"))).toEqual([40, 600]);
    expect(pair(applyCanvasPreset(withRow({ refWidth: 600 }, applyCanvasPreset(DEFAULT_DESIGN, "landscape")), "portrait"))).toEqual([100, 600]);
  });
  it("memasang ulang Lanskap tidak menimpa nilai yang diubah user, walau sama dengan bawaan potret", () => {
    const d = withRow({ maxWidth: 100, refWidth: 400 }, applyCanvasPreset(DEFAULT_DESIGN, "landscape"));
    expect(applyCanvasPreset(d, "landscape").row).toBe(d.row);
    expect(applyCanvasPreset({ ...d, canvas: { ...d.canvas, preset: "custom" } }, "landscape").row).toBe(d.row);
  });
});

describe("setCanvasSize", () => {
  it("mengetik 1920x1080 sama dengan memilih Lanskap, satu kolom demi satu kolom", () => {
    const typed = setCanvasSize(setCanvasSize(DEFAULT_DESIGN, 1920, 1920), 1920, 1080);
    expect(typed).toEqual(applyCanvasPreset(DEFAULT_DESIGN, "landscape"));
    expect(pair(setCanvasSize(setCanvasSize(typed, 1080, 1000), 1080, 1920))).toEqual([100, 400]);
    expect(setCanvasSize(withMax(70), 1920, 1080).row.maxWidth).toBe(70);
  });
  it("ukuran yang bukan preset tidak mengubah baris", () => {
    expect(setCanvasSize(DEFAULT_DESIGN, 1600, 900).row).toBe(DEFAULT_DESIGN.row);
  });
  it("cocok persis jadi nama preset, selain itu custom", () => {
    expect(setCanvasSize(DEFAULT_DESIGN, 1080, 1920).canvas.preset).toBe("portrait");
    expect(setCanvasSize(DEFAULT_DESIGN, 900, 900).canvas.preset).toBe("custom");
  });
  it("NaN dan negatif tetap valid dalam batas", () => {
    const c = setCanvasSize(DEFAULT_DESIGN, Number.NaN, -5).canvas;
    expect(c.width).toBe(DEFAULT_DESIGN.canvas.width);
    expect(c.height).toBe(CANVAS_LIMITS.minH);
    expect(setCanvasSize(DEFAULT_DESIGN, 99999, 1e9).canvas).toMatchObject({ width: 3840, height: 3840 });
    expect(Number.isInteger(setCanvasSize(DEFAULT_DESIGN, 300.6, 400.2).canvas.width)).toBe(true);
  });
});

describe("setCanvasSize nilai ekstrem", () => {
  it.each([
    [0, Number.NaN, 200, 1920],
    [Infinity, -Infinity, 3840, 100],
    [-Infinity, Infinity, 200, 3840],
    ["abc" as unknown as number, undefined as unknown as number, 1080, 1920],
  ])("%s x %s jadi %i x %i", (w, h, width, height) => {
    expect(setCanvasSize(DEFAULT_DESIGN, w, h).canvas).toMatchObject({ width, height });
  });
});

describe("fitScale", () => {
  it("ukuran kanvas tidak valid mengembalikan 1", () => {
    expect(fitScale({ w: 500, h: 500 }, { w: 0, h: 100 })).toBe(1);
    expect(fitScale({ w: 500, h: 500 }, { w: Number.NaN, h: 100 })).toBe(1);
    expect(fitScale({ w: 500, h: 500 }, { w: 100, h: Infinity })).toBe(1);
  });
  it("aman untuk kontainer nol dan tidak keluar 0.02..1", () => {
    const s = { w: 1080, h: 1920 };
    expect(fitScale({ w: 0, h: 0 }, s)).toBe(1);
    expect(fitScale({ w: Number.NaN, h: 5 }, s)).toBe(1);
    expect(fitScale({ w: 540, h: 2000 }, s)).toBe(0.5);
    expect(fitScale({ w: 99999, h: 99999 }, s)).toBe(1);
    expect(fitScale({ w: 1, h: 1 }, s)).toBe(0.02);
  });
  it("canvas tertinggi tetap muat di layar HP pendek", () => {
    expect(fitScale({ w: 300, h: 148 }, { w: 200, h: 3840 }) * 3840).toBeLessThanOrEqual(148);
  });
});

describe("messageScale", () => {
  const potret = { w: 1080, h: 1920 };
  const lanskap = { w: 1920, h: 1080 };
  it("potret di HP: selebar layar, huruf pesan minimal 12 px", () => {
    const s = messageScale({ w: 349, h: 217 }, potret, 54);
    expect(s).toBeCloseTo(349 / 1080);
    expect(s * 54).toBeGreaterThanOrEqual(12);
  });
  it("lanskap di HP: lebih lebar dari layar supaya huruf tetap 12 px", () => {
    expect(messageScale({ w: 292, h: 170 }, lanskap, 38.4) * 38.4).toBeCloseTo(12);
  });
  it("tablet: huruf tidak dibesarkan lewat 18 px", () => {
    expect(messageScale({ w: 726, h: 274 }, potret, 54) * 54).toBeCloseTo(18);
  });
  it("tidak pernah lebih kecil dari seluruh canvas, lebih dari 1, atau NaN", () => {
    expect(messageScale({ w: 700, h: 700 }, { w: 1080, h: 1080 }, 200)).toBe(fitScale({ w: 700, h: 700 }, { w: 1080, h: 1080 }));
    expect(messageScale({ w: 300, h: 200 }, { w: 200, h: 3840 }, 5)).toBe(1);
    expect(messageScale({ w: 0, h: 0 }, potret, 54)).toBe(1);
  });
});
