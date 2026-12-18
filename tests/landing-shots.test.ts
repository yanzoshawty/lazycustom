import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { TEMPLATES } from "@/lib/design/templates";
import { SHOTS } from "@/lib/landing-shots";

const pub = path.join(process.cwd(), "public");

describe("landing shots", () => {
  it("tiap template punya shot", () => {
    for (const t of TEMPLATES) expect(SHOTS["tpl-" + t.id], t.id).toBeDefined();
    expect(SHOTS.hero).toBeDefined();
  });
  it("berkas ada dan di bawah 120 KB", () => {
    for (const [name, s] of Object.entries(SHOTS)) {
      const size = fs.statSync(path.join(pub, s.src)).size;
      expect(size, name).toBeLessThan(120 * 1024);
    }
  });
  it("dimensi manifes valid", () => {
    for (const s of Object.values(SHOTS)) {
      expect(s.width).toBeGreaterThan(0);
      expect(s.height).toBeGreaterThan(0);
    }
  });
});
