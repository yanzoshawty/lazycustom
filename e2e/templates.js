// Daftar template dibaca dari lib/design/templates.ts supaya e2e tidak menyalin nama tampilan.
const fs = require("fs");
const path = require("path");
// Hanya galeri (TEMPLATES): template lama tersembunyi tidak punya tangkapan landing.
const full = fs.readFileSync(path.join(__dirname, "..", "lib/design/templates.ts"), "utf8");
const from = full.indexOf("export const TEMPLATES: Template[]");
const src = full.slice(from, full.indexOf("];", from));
const list = [...src.matchAll(/^\s*\{ id: "([\w-]+)", name: "([^"]+)"/gm)].map((m) => ({ id: m[1], name: m[2] }));
if (!list.length) throw new Error("template tidak ditemukan di templates.ts");
// T.crystal.name, T.plain.name, dan seterusnya; list untuk iterasi.
module.exports = { list, T: Object.fromEntries(list.map((t) => [t.id, t])), DEFAULT: list[0] };
