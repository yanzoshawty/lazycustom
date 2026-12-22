// Lembar kontak art maskot: 16 art pada 48, 96, 240 px, di bubble krem template Maskot dan di panggung papan catur gelap,
// tema terang dan gelap. Untuk dilihat mata saat menggambar ulang art. Jalankan: node scripts/art-sheet.mjs <keluaran.png>
import { chromium } from "playwright-core";
// art.ts hanya mengimpor tipe, jadi Node bisa memuatnya langsung (type stripping, Node 23.6+).
import { ART_LABEL, artUrl } from "../lib/design/art.ts";

const out = process.argv[2];
if (!out) throw new Error("pakai: node scripts/art-sheet.mjs <keluaran.png>");
// Urutan keluarga sama dengan pilihan di editor.
const ART_IDS = Object.keys(ART_LABEL);

const CHECKER = "repeating-conic-gradient(#2b2b24 0 25%, #1d1d17 0 50%) 0 0 / 32px 32px";
// Art duduk di tepi atas bubble seperti di template: 56/64 bagian di atas tepi.
const cell = (id, size, bubble) =>
  `<div class="c" style="width:${size + 24}px;padding-top:${Math.round((size * 56) / 64)}px">` +
  `<div class="b" style="${bubble ? "background:#FFF4E4;border:2px solid #3A2A20;border-bottom:5px solid #6E8B3D" : "background:transparent;border:2px dashed #555"};height:${Math.max(20, size / 3)}px">` +
  `<img src="${artUrl(id)}" width="${size}" height="${size}" style="top:-${Math.round((size * 56) / 64) + 2}px"></div></div>`;
const row = (id) =>
  `<tr><th>${ART_LABEL[id]}<br><small>${id} ${(artUrl(id).length / 1024).toFixed(2)} KB</small></th>` +
  [48, 96, 240].map((s) => `<td>${cell(id, s, true)}</td>`).join("") +
  `<td class="dark">${cell(id, 96, false)}</td><td class="sil">${cell(id, 48, false)}</td></tr>`;
const table = (theme) =>
  `<section class="${theme}"><h1>${theme}</h1><table>${ART_IDS.map(row).join("")}</table></section>`;

const html = `<!doctype html><html><head><style>
body{margin:0;font:12px system-ui;display:flex}
section{padding:16px} .light{background:#f7f7ee;color:#292919} .dark-t{background:#14140d;color:#eee}
th{text-align:left;width:150px;font-weight:600} td{padding:4px 10px;vertical-align:bottom}
.dark{background:${CHECKER}} .c{position:relative} .b{position:relative;border-radius:16px}
.b img{position:absolute;right:14px} .sil img{filter:brightness(0)}
</style></head><body>${table("light")}${table("dark-t")}</body></html>`;

const browser = await chromium.launch({ channel: "msedge", args: ["--disable-features=IsolateSandboxedIframes,site-per-process", "--disable-site-isolation-trials"] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  await page.setContent(html);
  await page.screenshot({ path: out, fullPage: true });
  console.log("ditulis", out);
} finally {
  await browser.close();
}
