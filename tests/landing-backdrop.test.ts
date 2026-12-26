import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { generateCss } from "@/lib/design/css";
import { TEMPLATES } from "@/lib/design/templates";

// Pemilik: latar foto orang di gunung "tidak masuk". Berkasnya tetap ada (milik pemilik), tapi tidak dirujuk lagi.
const ROOT = path.resolve(__dirname, "..");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

describe("latar foto", () => {
  it("app, components, lib tidak merujuk backdrop-gameplay", () => {
    const hits = ["app", "components", "lib"]
      .flatMap((d) => walk(path.join(ROOT, d)))
      .filter((f) => /\.(tsx?|css)$/.test(f) && readFileSync(f, "utf8").includes("backdrop-gameplay"))
      .map((f) => path.relative(ROOT, f));
    expect(hits).toEqual([]);
  });

  it("berkas milik pemilik tidak dihapus", () => expect(existsSync(path.join(ROOT, "public/backdrop-gameplay.webp"))).toBe(true));
});

// Pemilik: ganti latar dengan PNG transparan berbentuk papan catur, supaya terlihat latar chat di OBS transparan.
describe("papan catur transparan", () => {
  const tile = path.join(ROOT, "public/checker-tile.png");
  const read = (f: string) => readFileSync(path.join(ROOT, f), "utf8");

  it("ubin kecil dengan alfa asli dan dua nada netral", async () => {
    expect(statSync(tile).size).toBeLessThan(2048);
    const { data, info } = await sharp(tile).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    expect([info.width, info.height]).toEqual([32, 32]);
    const px = (x: number, y: number) => [...data.subarray((y * info.width + x) * 4, (y * info.width + x) * 4 + 4)];
    const [a, b] = [px(0, 0), px(16, 0)];
    expect(a[3]).toBeGreaterThan(0);
    expect(a[3]).toBeLessThan(64);
    expect(b[3]).toBe(a[3]);
    expect(a[0]).not.toBe(b[0]);
    expect(px(16, 16)).toEqual(a);
    expect(px(0, 16)).toEqual(b);
  });

  it("dipakai panggung editor dan bingkai OBS landing lewat kelas obs-grid", () => {
    expect(read("app/globals.css")).toMatch(/\.obs-grid \{[^}]*url\("\/checker-tile\.png"\)[^}]*background-repeat: repeat/);
    expect(read("components/CanvasFrame.tsx")).toContain("obs-grid");
    expect(read("components/landing/ObsFrame.tsx")).toContain("obs-grid");
    expect(read("components/landing/ObsFrame.tsx")).not.toMatch(/linear-gradient/);
    expect(read("components/landing/LivePreview.tsx")).not.toMatch(/backgroundColor|BACKDROP/);
  });

  it("CSS keluaran OBS tidak memuat papan catur", () => {
    for (const { design } of TEMPLATES) {
      const css = generateCss(design);
      expect(css).not.toContain("checker");
      expect(css).not.toContain("obs-grid");
    }
  });
});
