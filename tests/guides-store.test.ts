import { beforeEach, describe, expect, it, vi } from "vitest";
import { parseGuides, readGuides, saveGuides } from "@/lib/guides-store";

const EMPTY = { guides: { x: [], y: [] }, rulers: true };

describe("parseGuides", () => {
  it("kosong atau rusak: tanpa garis, penggaris tampil", () => {
    for (const raw of [null, "", "{rusak", "null", "5", '{"x":[NaN]}', '{"x":"10","y":{}}']) expect(parseGuides(raw)).toEqual(EMPTY);
  });
  it("hanya angka hingga 0..3840, dibulatkan, paling banyak 20 per sumbu", () => {
    const x = Array.from({ length: 30 }, (_, i) => i);
    const out = parseGuides(JSON.stringify({ x, y: [10.6, -1, 4000, null, "7", 3840] }).replace("]}", ",1e999]}"));
    expect(out.guides.x).toEqual(x.slice(0, 20));
    expect(out.guides.y).toEqual([11, 3840]);
  });
  it("pilihan penggaris mati diingat", () => {
    expect(parseGuides('{"rulers":false}').rulers).toBe(false);
  });
});

describe("penyimpanan", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });
  it("menulis ke lc-guides", () => {
    saveGuides({ guides: { x: [5], y: [] }, rulers: false });
    expect(JSON.parse(localStorage.getItem("lc-guides")!)).toEqual({ x: [5], y: [], rulers: false });
    expect(readGuides()).toEqual({ guides: { x: [5], y: [] }, rulers: false });
  });
  it("localStorage penuh atau tidak ada: nilai tetap dipakai, tidak melempar", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("penuh");
    });
    saveGuides({ guides: { x: [9], y: [] }, rulers: true });
    expect(readGuides().guides.x).toEqual([9]);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("diblokir");
    });
    expect(() => readGuides()).not.toThrow();
  });
});
