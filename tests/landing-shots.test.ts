import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { TEMPLATES } from "@/lib/design/templates";
import { SHOTS } from "@/lib/landing-shots";

const pub = path.join(process.cwd(), "public");

describe("landing shots", () => {
  it("tiap template punya shot", () => {
    for (const t of TEMPLATES) expect(SHOTS[`tpl-${t.id}`], t.id).toBeDefined();
    expect(SHOTS.hero).toBeDefined();
  });
  it("berkas ada dan di bawah 120 KB", () => {
    for (const [name, s] of Object.entries(SHOTS)) {
      const size = fs.statSync(path.join(pub, s.src)).size;
      expect(size, name).toBeLessThan(120 * 1024);
    }
  });
  it("dimensi manifes sama dengan dimensi WebP asli", async () => {
    for (const [name, s] of Object.entries(SHOTS)) {
      const m = await sharp(path.join(pub, s.src)).metadata();
      expect({ name, width: m.width, height: m.height }).toEqual({ name, width: s.width, height: s.height });
    }
  });
  it("hero membawa batas bawah empat pesan (viewer, member, moderator, Super Chat), naik berurutan", () => {
    const rows = SHOTS.hero.rows!;
    expect(rows).toHaveLength(4);
    for (let i = 0; i < rows.length; i++) {
      expect(rows[i]).toBeGreaterThan(i === 0 ? 0 : rows[i - 1]);
      expect(rows[i]).toBeLessThanOrEqual(1);
    }
  });
  it("hanya template yang ada yang punya shot, tanpa sisa template lama", () => {
    const tpl = Object.keys(SHOTS).filter((k) => k.startsWith("tpl-"));
    expect(new Set(tpl)).toEqual(new Set(TEMPLATES.map((t) => `tpl-${t.id}`)));
  });
});
