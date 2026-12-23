// @vitest-environment node
import { createRequire } from "node:module";
import postcss, { type AtRule, type Declaration, type Rule } from "postcss";
import { describe, expect, it } from "vitest";
import { generateCss } from "@/lib/design/css";
import { parseDesign, type Design } from "@/lib/design/model";
import { TEMPLATES } from "@/lib/design/templates";
import { ringedDesign } from "./ringed-design";

/**
 * Penjaga CSS OBS (audit Task 17, gerbang 4): nilai berbahaya di setiap field string harus ditolak skema, atau CSS
 * yang dihasilkan tetap aman dan kerangkanya (rule dan deklarasi) sama dengan nilai biasa. Data hanya sampai ke
 * generateCss lewat parseDesign (store, Share, impor), jadi jalur itu yang diuji. Versi audit penuh (89.780 mutasi,
 * sekitar 400 detik) dikecilkan ke sampel deterministik supaya tetap di bawah sekitar 15 detik.
 */
// shortcut: css-tree datang dari jsdom (bukan dependensi langsung), jadikan devDependency bila jsdom berhenti membawanya.
type CssNode = { type: string; name?: string; property?: string; value?: string; message?: string };
const csstree = createRequire(import.meta.url)("css-tree") as {
  parse: (css: string, o: { onParseError: (e: { message: string }) => void; parseValue: boolean; parseRulePrelude: boolean }) => unknown;
  walk: (ast: unknown, fn: (n: CssNode) => void) => void;
};

const HOSTILE = [
  "}", "{", ";", "/*", "*/", ":", "@import url(https://evil.example/x.css);", "url(javascript:alert(1))", "javascript:alert(1)",
  "expression(alert(1))", "</style><script>alert(1)</script>", "</STYLE >", "<", ">", "\n", "\r\n", "\t", "\f", "\\", "\\22 ", '\\"', '"', "'",
  "a;b:c", "red;}body{display:none}", "#FFFFFF;}*{color:red", "#ffffff", "\u2028", "\u2029", "\u0000", "\\0", "\u{1F600}", "\u202Egnp.exe",
  "\\u0022", "\\000022", "-moz-binding:url(x)", "behavior:url(x.htc)", "@layer x;", "a:has(b)", "color-mix(in srgb,red,blue)",
  "https://evil.example/a.png);}*{background:red", 'https://evil.example/a".png', "https://e.example/x;}{/*", "https://e.example/x;}{*/",
  "https://e.example/?q=javascript:alert(1)&u=expression(1)", "https://e.example/%22%29%3B%7D", "data:image/svg+xml,<svg onload=alert(1)>",
  'data:image/png;base64,AAAA");}*{x:y', "data:text/html;base64,PHNjcmlwdD4=", "data:image/svg+xml;base64,PHN2Zy8+", "HTTPS://e.example/ok.png",
  "http://e.example/a.png", "//e.example/a.png", "javascript://e.example/%0aalert(1)", "https://e.example/" + "a".repeat(600), "x".repeat(5000),
  "__proto__", "constructor", "cat-ginger", "nope-art", "system", "inter", "Comic Sans MS', serif; }", "A".repeat(25), "",
];

let seed = 1234567;
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
const randomHostile = () => {
  let s = "";
  const n = 1 + Math.floor(rnd() * 5);
  for (let i = 0; i < n; i++) s += rnd() < 0.7 ? pick(HOSTILE).slice(0, 80) : String.fromCodePoint(Math.floor(rnd() * 0x3000));
  return s;
};

/** Desain yang menyentuh setiap tempat string masuk CSS: label, awalan dan akhiran, image-pin, gambar panel, bingkai avatar, art. */
function richDesign(): Design {
  const d = ringedDesign();
  const label = (id: string, text: string, position: "start" | "end") => ({
    id, text, roles: "all" as const, position, color: "#FFFFFF", bgColor: "#000000", bgOpacity: 60, size: 100, weight: 600, uppercase: false, spacing: 0, radius: 4, padX: 4,
  });
  d.labels = [label("lab-one", "VIP", "start"), label("lab-two", "Pro", "end")] as Design["labels"];
  d.affixes = { name: { prefix: "[", suffix: "]" }, message: { prefix: ">", suffix: "<" } };
  d.bubble.decorations = [
    ...d.bubble.decorations,
    { id: "pin-aaaa", kind: "image-pin", url: "https://e.example/pin.png", anchor: "top-right", width: 40, offsetX: 0, offsetY: 0 },
    { id: "art-aaaa", kind: "art", art: "cat-ginger", anchor: "top-left", size: 64, offsetX: 0, offsetY: -56 },
  ] as Design["bubble"]["decorations"];
  d.avatar.frame = { url: "https://e.example/frame.png", scale: 130 };
  d.panelImages = [
    { id: "pan-aaaa", url: "https://e.example/panel.png", layer: "behind", anchor: "top-left", width: 100, height: 100, offsetX: 0, offsetY: 0, opacity: 80, fit: "contain" },
  ] as Design["panelImages"];
  return d;
}

type Path = (string | number)[];
function leaves(o: unknown, path: Path = [], out: Path[] = []): Path[] {
  if (typeof o === "string") out.push(path);
  else if (Array.isArray(o)) o.forEach((v, i) => leaves(v, [...path, i], out));
  else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) leaves(v, [...path, k], out);
  return out;
}
const setAt = (o: unknown, p: Path, v: unknown) => {
  let x = o as Record<string | number, unknown>;
  for (const k of p.slice(0, -1)) x = x[k] as Record<string | number, unknown>;
  x[p[p.length - 1]] = v;
};
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

const BAD_ATRULES = new Set(["layer", "container", "property", "scope", "starting-style", "supports", "document", "namespace"]);
const BAD_FUNCS = new Set(["color-mix", "expression", "light-dark", "oklch", "oklab", "lab", "lch", "round", "mod", "rem", "sin", "cos"]);
const BAD_PROPS = new Set(["behavior", "-moz-binding", "backdrop-filter", "-webkit-backdrop-filter"]);
const URL_OK = /^(data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}|data:image\/svg\+xml,[^"'()\s<>\\]*|[hH][tT][tT][pP][sS]:\/\/[^"'()\s<>\\]+)$/;
const IMPORT_OK = /^url\("https:\/\/fonts\.googleapis\.com\/css2\?family=[A-Za-z0-9+]+:wght@[0-9;.]+&display=swap"\)$/;

/** Daftar masalah; kosong berarti aman. */
function audit(css: string): string[] {
  const p: string[] = [];
  if (/<\/?(style|script)/i.test(css)) p.push("tag html di css");
  let root: postcss.Root;
  try {
    root = postcss.parse(css);
  } catch (e) {
    return [...p, "postcss: " + String(e).slice(0, 120)];
  }
  root.walkRules((r: Rule) => {
    if (r.parent?.type === "rule") p.push("rule bersarang " + r.selector);
  });
  root.walkAtRules((a: AtRule) => {
    if (a.name === "import") {
      if (root.nodes.find((n) => n.type !== "comment") !== a) p.push("@import bukan yang pertama");
      if (!IMPORT_OK.test(a.params)) p.push("@import di luar daftar: " + a.params.slice(0, 80));
    }
    if (BAD_ATRULES.has(a.name)) p.push("@" + a.name);
  });
  root.walkDecls((d: Declaration) => {
    if (/[{};]/.test(d.value.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/url\([^)]*\)/g, "url()"))) p.push("nilai keluar " + d.prop + ": " + d.value.slice(0, 60));
  });
  const errors: string[] = [];
  const ast = csstree.parse(css, { onParseError: (e) => errors.push(e.message), parseValue: true, parseRulePrelude: true });
  if (errors.length) p.push("css-tree: " + errors.slice(0, 3).join(" | "));
  csstree.walk(ast, (n) => {
    if (n.type === "Declaration" && BAD_PROPS.has(n.property!.toLowerCase())) p.push("properti " + n.property);
    if (n.type === "Function" && BAD_FUNCS.has(n.name!.toLowerCase())) p.push("fungsi " + n.name);
    if ((n.type === "PseudoClassSelector" || n.type === "PseudoElementSelector") && n.name === "has") p.push(":has");
    if (n.type === "Url" && !URL_OK.test(n.value!)) p.push("url tidak diizinkan: " + n.value!.slice(0, 80));
    if (n.type === "Identifier" && /^expression$/i.test(n.name!)) p.push("identifier expression");
  });
  return p;
}
const skeleton = (css: string) => {
  const out: string[] = [];
  postcss.parse(css).walk((n) => {
    if (n.type === "rule") out.push("R " + n.selector.replace(/"(?:[^"\\]|\\.)*"/g, '""'));
    else if (n.type === "decl") out.push("D " + n.prop);
    else if (n.type === "atrule") out.push("A " + n.name);
  });
  return out.join("\n");
};
const benignFor = (path: Path) => {
  const k = String(path[path.length - 1]);
  if (k === "url") return "https://e.example/a.png";
  if (k === "text" || k === "prefix" || k === "suffix") return "Abc";
  return null;
};

const bases: [string, Design][] = [["rich", richDesign()], ...TEMPLATES.map((t) => [t.id, clone(t.design)] as [string, Design])];

describe("CSS OBS: fuzz nilai berbahaya", () => {
  it("CSS semua template bersih, deterministik, dan sama setelah lewat skema", () => {
    for (const [id, d] of bases) {
      const css = generateCss(d);
      expect(audit(css), id).toEqual([]);
      expect(generateCss(clone(d)), id).toBe(css);
      const re = parseDesign(clone(d));
      expect(re.ok, id).toBe(true);
      if (re.ok) expect(generateCss(re.design), id).toBe(css);
    }
  });

  it("nilai berbahaya di field string: ditolak skema, atau CSS tetap aman dan kerangkanya tidak berubah", () => {
    const problems: string[] = [];
    let accepted = 0;
    const check = (id: string, base: Design, path: Path, value: string) => {
      const m = clone(base);
      setAt(m, path, value);
      const r = parseDesign(m);
      if (!r.ok) return;
      accepted++;
      const css = generateCss(r.design);
      const probs = audit(css);
      const benign = benignFor(path);
      if (benign !== null && value !== "") {
        const b = clone(base);
        setAt(b, path, benign);
        const rb = parseDesign(b);
        if (rb.ok && skeleton(generateCss(rb.design)) !== skeleton(css)) probs.push("kerangka berubah");
      }
      if (probs.length) problems.push(`${id} ${path.join(".")}=${JSON.stringify(value).slice(0, 60)}: ${probs.join("; ")}`);
    };
    // Desain kaya: setiap field string dengan setiap nilai. Template: tiap field dengan tiga nilai yang bergilir.
    const [, rich] = bases[0];
    for (const path of leaves(rich)) for (const v of HOSTILE) check("rich", rich, path, v);
    for (const [id, d] of bases.slice(1)) leaves(d).forEach((path, i) => [0, 1, 2].forEach((j) => check(id, d, path, HOSTILE[(i * 7 + j * 23) % HOSTILE.length])));
    const paths = leaves(rich);
    for (let i = 0; i < 400; i++) check("rich-acak", rich, pick(paths), randomHostile());
    for (let i = 0; i < 100; i++) {
      const m = clone(rich);
      for (let j = 0; j < 6; j++) setAt(m, pick(paths), randomHostile());
      const r = parseDesign(m);
      if (!r.ok) continue;
      accepted++;
      const probs = audit(generateCss(r.design));
      if (probs.length) problems.push("multi: " + probs.join("; "));
    }
    expect(accepted, "sebagian mutasi lolos skema dan benar-benar diaudit").toBeGreaterThan(50);
    expect(problems.slice(0, 20)).toEqual([]);
  }, 30_000);

  it("prototype pollution dan id tidak dikenal lewat parseDesign", () => {
    const base = JSON.stringify(richDesign());
    const polluted = JSON.parse(base.replace('{"v":2', '{"v":2,"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}}'));
    const r = parseDesign(polluted);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    if (r.ok) expect(Object.prototype.hasOwnProperty.call(r.design, "__proto__")).toBe(false);
    const unk = JSON.parse(base);
    unk.templateId = "evil";
    expect(parseDesign(unk).ok).toBe(false);
    const art = JSON.parse(base);
    art.bubble.decorations[3].art = "evil-art";
    expect(parseDesign(art).ok).toBe(false);
    const font = JSON.parse(base);
    font.font = "Comic Sans";
    expect(parseDesign(font).ok).toBe(false);
    const extra = JSON.parse(base);
    extra.bubble.evil = "}*{x:y}";
    const re = parseDesign(extra);
    if (re.ok) expect(generateCss(re.design)).not.toContain("x:y");
  });

  it("desain terberat (empat gambar unggahan) tetap CSS yang aman", () => {
    const d = richDesign();
    const px = "data:image/png;base64," + "A".repeat(74_000);
    const deco = (i: number) => ({ id: `pin-${i}aaa`, kind: "image-pin", url: px, anchor: "top-right", width: 40, offsetX: 0, offsetY: 0 });
    d.bubble.decorations = [...d.bubble.decorations.slice(0, 4), deco(1), deco(2), deco(3), deco(4)] as Design["bubble"]["decorations"];
    const r = parseDesign(clone(d));
    // Harus lolos skema: tanpa ini tes ini diam-diam tidak memeriksa apa pun bila batas ukuran berubah.
    expect(r.ok).toBe(true);
    if (r.ok) expect(audit(generateCss(r.design))).toEqual([]);
  });
});
