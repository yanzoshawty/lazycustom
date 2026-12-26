import { describe, expect, it } from "vitest";
import { applyCanvasPreset, CANVAS_LIMITS, fitScale, setCanvasSize } from "@/lib/design/canvas";
import { DEFAULT_DESIGN } from "@/lib/design/templates";
import type { Design } from "@/lib/design/model";

const withMax = (n: number): Design => ({ ...DEFAULT_DESIGN, row: { ...DEFAULT_DESIGN.row, maxWidth: n } });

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
  it("kembali ke potret atau persegi dari 40 jadi 100", () => {
    expect(applyCanvasPreset(withMax(40), "portrait").row.maxWidth).toBe(100);
    expect(applyCanvasPreset(withMax(40), "square").row.maxWidth).toBe(100);
  });
});

describe("setCanvasSize", () => {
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
  it("aman untuk kontainer nol dan tidak keluar 0.05..1", () => {
    const s = { w: 1080, h: 1920 };
    expect(fitScale({ w: 0, h: 0 }, s)).toBe(1);
    expect(fitScale({ w: Number.NaN, h: 5 }, s)).toBe(1);
    expect(fitScale({ w: 540, h: 2000 }, s)).toBe(0.5);
    expect(fitScale({ w: 99999, h: 99999 }, s)).toBe(1);
    expect(fitScale({ w: 1, h: 1 }, s)).toBe(0.05);
  });
});
