// Lukisan latar bab: ubah PNG Gemini (art-source/painted/<slot>.png) menjadi public/landing/painted/<slot>.webp, 1920x1080 (16:9).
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
  const buf = await sharp(from).resize(1920, 1080, { fit: "cover" }).webp({ quality: 74, smartSubsample: true }).toBuffer();
  fs.writeFileSync(path.join(out, `${slot}.webp`), buf);
  console.log(`${slot}: ${(buf.length / 1024).toFixed(0)} KB`);
}
