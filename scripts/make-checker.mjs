// Ubin papan catur transparan (penanda "latar chat transparan di OBS"): 32x32, sel 16px, dua nada netral beralfa rendah.
// Putih 12% dan hitam 12% terbaca di tema terang maupun gelap. Jalankan: node scripts/make-checker.mjs
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const SIZE = 32;
const HALF = SIZE / 2;
const ALPHA = Math.round(255 * 0.12);
const buf = Buffer.alloc(SIZE * SIZE * 4);
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const light = (x < HALF) === (y < HALF);
    const v = light ? 255 : 0;
    buf.set([v, v, v, ALPHA], (y * SIZE + x) * 4);
  }
}
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "checker-tile.png");
sharp(buf, { raw: { width: SIZE, height: SIZE, channels: 4 } })
  .png({ palette: true, compressionLevel: 9 })
  .toFile(out)
  .then((i) => console.log("ditulis", out, i.size, "byte"));
