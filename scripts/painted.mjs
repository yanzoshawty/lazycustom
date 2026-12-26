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

// Tiga tokoh bertransparansi: margin transparan dipangkas (sisakan ~2%), lalu lebar 640; alpha dijaga tinggi supaya tepi tidak berhalo.
// Ukuran hasilnya dicatat di lib/painted.ts (CHAR_SIZE) dan dijaga tests/landing-painted.test.tsx.
fs.mkdirSync(path.join(out, "chars"), { recursive: true });
// Pecahan tinggi tokoh yang dipertahankan dari atas: Yeet badan penuh, moderator setengah badan, owner bust (kepala sampai dada).
// Potongan memudar di ~16% terbawah supaya tidak ada garis potong keras.
const KEEP = { yeet: 1, moderator: 0.62, owner: 0.4 };
for (const who of ["yeet", "moderator", "owner"]) {
  const from = path.join(src, `${who}.png`);
  if (!fs.existsSync(from)) continue;
  const { data, info } = await sharp(from).ensureAlpha().extractChannel("alpha").raw().toBuffer({ resolveWithObject: true });
  let [x0, y0, x1, y1] = [info.width, info.height, -1, -1];
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[y * info.width + x] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const pad = Math.round(0.02 * Math.max(x1 - x0, y1 - y0));
  const left = Math.max(0, x0 - pad), top = Math.max(0, y0 - pad);
  const box = { left, top, width: Math.min(info.width, x1 + pad + 1) - left, height: Math.min(info.height, y1 + pad + 1) - top };
  box.height = Math.round(box.height * KEEP[who]);
  let cut = sharp(from).extract(box);
  if (KEEP[who] < 1) {
    const fade = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${box.width}" height="${box.height}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0.84" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
    cut = sharp(await cut.png().toBuffer()).composite([{ input: fade, blend: "dest-in" }]);
  }
  const cutPng = await cut.png().toBuffer();
  let buf, meta;
  for (let q = 82; ; q -= 4) {
    buf = await sharp(cutPng).resize({ width: 640, withoutEnlargement: true }).webp({ quality: q, alphaQuality: 100, smartSubsample: true }).toBuffer();
    if (buf.length <= 100 * 1024 || q <= 60) break;
  }
  meta = await sharp(buf).metadata();
  fs.writeFileSync(path.join(out, "chars", `${who}.webp`), buf);
  console.log(`${who}: ${(buf.length / 1024).toFixed(0)} KB ${meta.width}x${meta.height}`);
}
