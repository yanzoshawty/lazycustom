// Daftar template dibaca dari lib/design/templates.ts supaya e2e tidak menyalin nama tampilan.
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "lib/design/templates.ts"), "utf8");
const list = [...src.matchAll(/^\s*\{ id: "([\w-]+)", name: "([^"]+)"/gm)].map((m) => ({ id: m[1], name: m[2] }));
if (!list.length) throw new Error("template tidak ditemukan di templates.ts");
// T.crystal.name, T.plain.name, dan seterusnya; list untuk iterasi.
module.exports = { list, T: Object.fromEntries(list.map((t) => [t.id, t])), DEFAULT: list[0] };
