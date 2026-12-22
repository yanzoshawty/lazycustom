import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Landing tidak boleh memuat zod di first load: impor runtime dari modul yang (langsung atau lewat modul lain)
// mengimpor zod menarik zod ke bundle "/". Impor yang seluruhnya `type` hilang saat kompilasi, jadi boleh.

const ROOT = resolve(__dirname, "..");
const rel = (p: string) => relative(ROOT, p).replace(/\\/g, "/");
const files = (dir: string) =>
  (readdirSync(join(ROOT, dir), { recursive: true }) as string[])
    .map((f) => join(ROOT, dir, f))
    .filter((f) => /\.tsx?$/.test(f));

/** Buang komentar, string tetap utuh (spesifier modul ada di string).
 * shortcut: literal regex yang memuat tanda kutip bisa mengacaukan pemotongan, ganti ke parser TS bila itu terjadi. */
const stripComments = (src: string) =>
  src.replace(/("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (_, s) => s ?? " ");

// Klausa impor dibatasi bentuknya (default, {..}, * as X) supaya `export type X = ...` tidak ikut tertelan.
const CLAUSE = String.raw`(?:[\w$]+\s*,\s*)?(?:\{[^{}]*\}|\*(?:\s*as\s+[\w$]+)?)|[\w$]+`;
const STATIC = new RegExp(
  String.raw`(?:^|(?<=[;{}]))\s*(import|export)(\s+type)?\s+(${CLAUSE})\s*from\s*["']([^"']+)["']|(?:^|(?<=[;{}]))\s*import\s*["']([^"']+)["']`,
  "gm",
);
const DYNAMIC = /(?<![\w$.])import\s*\(\s*["'`]([^"'`]+)["'`]\s*\)/g;

/** Semua spesifier yang diimpor saat runtime: impor/ekspor-ulang statis, impor efek samping, dan import() dinamis. */
function runtimeImports(source: string): string[] {
  const src = stripComments(source);
  const out: string[] = [];
  for (const m of src.matchAll(STATIC)) {
    if (m[5]) { out.push(m[5]); continue; }
    if (m[2]) continue;
    const clause = m[3].trim();
    const braces = clause.match(/^\{([\s\S]*)\}$/);
    // `{ type A, type B }` tanpa default = hanya tipe; `D, { type A }` atau `{ type A, b }` tetap runtime.
    if (braces && braces[1].split(",").map((s) => s.trim()).filter(Boolean).every((s) => /^type\s/.test(s))) continue;
    out.push(m[4]);
  }
  for (const m of src.matchAll(DYNAMIC)) out.push(m[1]);
  return out;
}

/** Spesifier -> path relatif repo untuk modul lokal, atau nama paket apa adanya. */
function resolveSpec(from: string, spec: string): string {
  let base: string;
  if (spec.startsWith("@/")) base = join(ROOT, spec.slice(2));
  else if (spec.startsWith(".")) base = resolve(dirname(from), spec);
  else return spec;
  for (const c of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")]) {
    if (/\.tsx?$/.test(c) && existsSync(c)) return rel(c);
  }
  return rel(base);
}

const isZod = (s: string) => s === "zod" || s.startsWith("zod/");

// Graf impor runtime seluruh lib/ dan components/, lalu tutupan transitif: modul tercemar zod.
const GRAPH = new Map(
  [...files("lib"), ...files("components")].map((f) => [rel(f), runtimeImports(readFileSync(f, "utf8")).map((s) => resolveSpec(f, s))]),
);
const TAINTED = new Set<string>();
for (let grew = true; grew; ) {
  grew = false;
  for (const [f, deps] of GRAPH) {
    if (!TAINTED.has(f) && deps.some((d) => isZod(d) || TAINTED.has(d))) { TAINTED.add(f); grew = true; }
  }
}

// Impor dinamis yang sengaja dibiarkan walau modulnya tercemar (dimuat sesudah first load). Saat ini tidak ada.
const DYNAMIC_ALLOWED = new Set<string>();

function offenders(file: string, src: string): string[] {
  const dyn = new Set([...stripComments(src).matchAll(DYNAMIC)].map((m) => m[1]));
  return runtimeImports(src)
    .filter((s) => !(dyn.has(s) && DYNAMIC_ALLOWED.has(`${rel(file)} -> ${s}`)))
    .map((s) => resolveSpec(file, s))
    .filter((r) => isZod(r) || TAINTED.has(r));
}

const SCANNED = [
  ...files("components/landing"),
  ...["css", "fx", "templates", "preview-doc", "art", "layers"].map((n) => join(ROOT, "lib/design", `${n}.ts`)),
];

describe("landing tanpa zod", () => {
  it("tutupan transitif memuat model dan modul yang memakainya (pemeriksaan ini tidak kosong)", () => {
    expect(TAINTED.has("lib/design/model.ts")).toBe(true);
    expect(TAINTED.has("lib/design/share.ts")).toBe(true);
    expect(TAINTED.has("lib/design/store.ts")).toBe(true);
    expect(TAINTED.has("lib/design/defaults.ts")).toBe(false);
  });

  it("pemindai menangkap baris pelanggar sintetis dan melewatkan impor tipe", () => {
    const f = join(ROOT, "components/landing/Fake.tsx");
    const bad = (src: string) => offenders(f, src).length;
    expect(offenders(f, 'import { DEFAULT_GRID } from "@/lib/design/model";')).toEqual(["lib/design/model.ts"]);
    expect(bad('import {\n  type Design,\n  DesignSchema,\n} from "../../lib/design/model";')).toBe(1);
    expect(bad('export { x } from "@/lib/design/model";')).toBe(1);
    expect(offenders(f, 'import { z } from "zod";')).toEqual(["zod"]);
    expect(bad('import "@/lib/design/model";')).toBe(1);
    // Kasus yang dulu lolos: runtime sesudah `export type`/`export interface` tanpa titik koma.
    expect(bad('export type X = { a: string }\nimport { DEFAULT_GRID } from "@/lib/design/model";')).toBe(1);
    expect(bad('export interface Y { a: string }\nimport { DEFAULT_GRID } from "@/lib/design/model"')).toBe(1);
    // import() dinamis.
    expect(bad('const m = await import("@/lib/design/model");')).toBe(1);
    expect(bad('const z = () => import(\'zod\')')).toBe(1);
    // Modul tercemar secara transitif (share.ts memakai parseDesign dari model).
    expect(offenders(f, 'import { encodeDesign } from "@/lib/design/share";')).toEqual(["lib/design/share.ts"]);
    // Dua impor dalam satu baris.
    expect(bad('import type { A } from "@/lib/design/model"; import { B } from "@/lib/design/model";')).toBe(1);
    expect(bad('import { a } from "@/lib/design/defaults"; import { b } from "@/lib/design/store";')).toBe(1);
    // Campuran tipe dan nilai tetap runtime.
    expect(bad('import { type A, b } from "@/lib/design/model";')).toBe(1);
    expect(bad('import D, { type A } from "@/lib/design/model";')).toBe(1);
    // Yang boleh: hanya tipe, komentar, dan modul bersih.
    expect(bad('import type { Design } from "@/lib/design/model";')).toBe(0);
    expect(bad('import { type Design, type Layer } from "@/lib/design/model";')).toBe(0);
    expect(bad('export type { Design } from "@/lib/design/model";')).toBe(0);
    expect(bad('// import { x } from "@/lib/design/model";\n/* import("zod") */')).toBe(0);
    expect(bad('import { ROLE_IDS } from "@/lib/design/defaults";')).toBe(0);
  });

  it("tidak ada impor runtime dari modul tercemar zod di landing dan modul desain yang dipakainya", () => {
    expect(SCANNED.length).toBeGreaterThan(6);
    const bad = SCANNED.flatMap((f) => offenders(f, readFileSync(f, "utf8")).map((o) => `${rel(f)} -> ${o}`));
    expect(bad).toEqual([]);
    // File yang dipindai sendiri juga tidak boleh tercemar lewat impor ke components/ atau lib/ lain.
    expect(SCANNED.map(rel).filter((f) => TAINTED.has(f))).toEqual([]);
  });
});
