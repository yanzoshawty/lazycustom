import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Landing tidak boleh memuat zod di first load: impor runtime dari lib/design/model (atau modul lain yang
// mengimpor zod) menarik zod ke bundle "/". Impor `import type` hilang saat kompilasi, jadi boleh.

const ROOT = resolve(__dirname, "..");
const rel = (p: string) => relative(ROOT, p).replace(/\\/g, "/");
const files = (dir: string) =>
  (readdirSync(join(ROOT, dir), { recursive: true }) as string[])
    .map((f) => join(ROOT, dir, f))
    .filter((f) => /\.tsx?$/.test(f));

/** Semua impor/ekspor-ulang runtime: [spesifier modul]. Impor yang seluruhnya `type` dilewati. */
function runtimeImports(src: string): string[] {
  const out: string[] = [];
  const re = /^\s*(import|export)\s+(type\s+)?([\s\S]*?)\s*from\s*["']([^"']+)["']|^\s*import\s*["']([^"']+)["']/gm;
  for (const m of src.matchAll(re)) {
    if (m[5]) { out.push(m[5]); continue; }
    if (m[2]) continue;
    const braces = m[3].match(/^\{([\s\S]*)\}$/);
    // `import { type A, type B }` juga hanya tipe.
    if (braces && braces[1].split(",").map((s) => s.trim()).filter(Boolean).every((s) => s.startsWith("type "))) continue;
    out.push(m[4]);
  }
  return out;
}

/** Spesifier -> path relatif repo (tanpa ekstensi diselesaikan ke .ts/.tsx/index), atau null untuk paket. */
function resolveSpec(from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = join(ROOT, spec.slice(2));
  else if (spec.startsWith(".")) base = resolve(dirname(from), spec);
  else return spec;
  for (const c of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")]) {
    if (/\.tsx?$/.test(c) && existsSync(c)) return rel(c);
  }
  return rel(base);
}

const libFiles = files("lib");
const zodModules = new Set(
  libFiles.filter((f) => runtimeImports(readFileSync(f, "utf8")).includes("zod")).map(rel),
);
const BANNED = new Set(["zod", "lib/design/model.ts", ...zodModules]);

function offenders(file: string, src: string): string[] {
  return runtimeImports(src)
    .map((s) => resolveSpec(file, s))
    .filter((r): r is string => r !== null && BANNED.has(r));
}

const SCANNED = [
  ...files("components/landing"),
  ...["css", "fx", "templates", "preview-doc", "art", "layers"].map((n) => join(ROOT, "lib/design", `${n}.ts`)),
];

describe("landing tanpa zod", () => {
  it("model.ts memang modul zod (pemeriksaan ini tidak kosong)", () => {
    expect(zodModules.has("lib/design/model.ts")).toBe(true);
  });

  it("pemindai menangkap baris pelanggar sintetis dan melewatkan impor tipe", () => {
    const f = join(ROOT, "components/landing/Fake.tsx");
    expect(offenders(f, 'import { DEFAULT_GRID } from "@/lib/design/model";')).toEqual(["lib/design/model.ts"]);
    expect(offenders(f, 'import {\n  type Design,\n  DesignSchema,\n} from "../../lib/design/model";')).toHaveLength(1);
    expect(offenders(f, 'export { x } from "@/lib/design/model";')).toHaveLength(1);
    expect(offenders(f, 'import { z } from "zod";')).toEqual(["zod"]);
    expect(offenders(f, 'import "@/lib/design/model";')).toHaveLength(1);
    expect(offenders(f, 'import type { Design } from "@/lib/design/model";')).toHaveLength(0);
    expect(offenders(f, 'import { type Design, type Layer } from "@/lib/design/model";')).toHaveLength(0);
    expect(offenders(f, 'import { ROLE_IDS } from "@/lib/design/defaults";')).toHaveLength(0);
  });

  it("tidak ada impor runtime dari model atau modul zod di landing dan modul desain yang dipakainya", () => {
    expect(SCANNED.length).toBeGreaterThan(6);
    const bad = SCANNED.flatMap((f) => offenders(f, readFileSync(f, "utf8")).map((o) => `${rel(f)} -> ${o}`));
    expect(bad).toEqual([]);
  });
});
