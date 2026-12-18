import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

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
