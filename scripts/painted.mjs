// Lukisan latar bab: ubah PNG Gemini (art-source/painted/<slot>.png) menjadi public/landing/painted/<slot>.webp, 1344x756 (16:9, tidak diperbesar dari sumber).
// Slot: hero, templates, roles, obs, closing. Slot tanpa PNG dilewati; situs tetap jalan tanpa berkasnya.
// Jalankan: node scripts/painted.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "art-source", "painted");
const out = path.join(root, "public", "landing", "painted");
fs.mkdirSync(out, { recursive: true });
for (const slot of ["hero", "templates", "roles", "obs", "closing"]) {
  const from = path.join(src, `${slot}.png`);
  if (!fs.existsSync(from)) {
    console.log(`${slot}: tidak ada ${path.relative(root, from)}, dilewati`);
    continue;
  }
  // Mulai q78, turunkan sampai berkas <= 118 KB (batas 120 KB per lukisan).
  let buf;
  for (let q = 78; ; q -= 4) {
    buf = await sharp(from).resize(1344, 756, { fit: "cover", withoutEnlargement: true }).webp({ quality: q, smartSubsample: true }).toBuffer();
    if (buf.length <= 118 * 1024 || q <= 50) break;
  }
  fs.writeFileSync(path.join(out, `${slot}.webp`), buf);
  console.log(`${slot}: ${(buf.length / 1024).toFixed(0)} KB`);
}

// Tiga tokoh bertransparansi: lebar 560, alpha dijaga tinggi supaya tepi tidak berhalo.
fs.mkdirSync(path.join(out, "chars"), { recursive: true });
for (const who of ["yeet", "moderator", "owner"]) {
  const from = path.join(src, `${who}.png`);
  if (!fs.existsSync(from)) continue;
  const buf = await sharp(from).resize({ width: 560, withoutEnlargement: true }).webp({ quality: 82, alphaQuality: 100, smartSubsample: true }).toBuffer();
  fs.writeFileSync(path.join(out, "chars", `${who}.webp`), buf);
  console.log(`${who}: ${(buf.length / 1024).toFixed(0)} KB`);
}
