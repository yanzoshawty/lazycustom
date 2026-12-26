import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { generateCss } from "@/lib/design/css";
import { LEGACY_TEMPLATES, TEMPLATES } from "@/lib/design/templates";

export function cssHashes(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of [...TEMPLATES, ...LEGACY_TEMPLATES]) {
    out[t.id] = createHash("sha256").update(generateCss(t.design)).digest("hex");
  }
  return out;
}

describe("golden CSS", () => {
  it("CSS ekspor semua template identik dengan sebelum field canvas", () => {
    const golden = JSON.parse(readFileSync("tests/__golden__/css-default.json", "utf8"));
    expect(cssHashes()).toEqual(golden);
  });
});
