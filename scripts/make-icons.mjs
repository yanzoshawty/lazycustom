// Ikon sentuh Apple 180x180 dari app/icon.svg (satu sumber vektor). Jalankan: node scripts/make-icons.mjs
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const app = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "app");
await sharp(path.join(app, "icon.svg"), { density: 576 }).resize(180, 180).flatten({ background: "#14140D" }).png({ compressionLevel: 9 }).toFile(path.join(app, "apple-icon.png"));
console.log("ditulis app/apple-icon.png");
