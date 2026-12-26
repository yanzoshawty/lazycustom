import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseDesign } from "@/lib/design/model";
import { generateCss } from "@/lib/design/css";
import { LEGACY_TEMPLATES, TEMPLATES } from "@/lib/design/templates";

function legacy(d: unknown) {
  const r = parseDesign({ ...(d as object), canvas: undefined });
  if (!r.ok) throw new Error(r.code);
  return r.design;
}

function cssHashes(strip = false): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of [...TEMPLATES, ...LEGACY_TEMPLATES]) {
    out[t.id] = createHash("sha256").update(generateCss(strip ? legacy(t.design) : t.design)).digest("hex");
  }
  return out;
}

const golden = () => JSON.parse(readFileSync(join(__dirname, "__golden__", "css-default.json"), "utf8"));

describe("golden CSS", () => {
  it("desain lama tanpa canvas menghasilkan CSS identik", () => {
    expect(cssHashes(true)).toEqual(golden());
  });
  it("CSS ekspor semua template identik dengan sebelum field canvas", () => {
    expect(cssHashes()).toEqual(golden());
  });
});
