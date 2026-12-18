import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(path.resolve(__dirname, "..", p), "utf8");

describe("token landing", () => {
  const css = read("app/globals.css");
  it("crystal ada di terang dan gelap", () => {
    for (const sel of [":root", "\\.dark"]) {
      const m = css.match(new RegExp(`${sel}\\s*\\{([^}]*)\\}`))!;
      expect(m[1]).toMatch(/--crystal:\s*#[0-9a-f]{6}/i);
    }
  });
  it("tema browser mengikuti bg", () => {
    const layout = read("app/layout.tsx");
    expect(layout).toContain("#f7f7ee");
    expect(layout).toContain("#14140d");
  });
});
