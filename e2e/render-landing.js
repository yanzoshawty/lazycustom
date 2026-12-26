// Render produk untuk landing: tangkap preview asli (hero + tiap template) lalu simpan WebP dan manifes.
// Jalankan dev server dulu (next dev -p 3100), lalu: npm run shots
const { chromium } = require("playwright-core");
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const BASE = process.env.BASE_URL || "http://localhost:3100/";
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "public", "landing");
// Lebar penuh hasil render 2x (840 css px jadi 1680): dikecilkan ke 1280 dan dikompres sampai kualitas 50 membuat teks chat pecah.
const MAX_W = 1680;
const MAX_BYTES = 220 * 1024;
const SCALE = Number(process.env.SHOT_SCALE || 2);
// Tanpa ini, iframe sandbox (origin buram) tergambar 1x di pojok saat deviceScaleFactor 2.
const ISOLATION_OFF = ["--disable-features=IsolateSandboxedIframes,site-per-process", "--disable-site-isolation-trials"];
// Playwright-core tanpa browser bawaan: pakai browser terpasang, urutan ini.
const CHANNELS = ["msedge", "chrome"];

async function launch() {
  let last;
  for (const channel of CHANNELS) {
    try { return await chromium.launch({ channel, args: ISOLATION_OFF }); } catch (e) { last = e; }
  }
  throw last;
}

// Semua WebP ditahan di memori dan baru ditulis di akhir bila semua tangkapan lolos pemeriksaan: kegagalan tidak menimpa berkas lama.
const pending = new Map();

async function toWebp(png, name) {
  const base = sharp(png).resize({ width: MAX_W, withoutEnlargement: true });
  for (const q of [88, 82, 76, 70]) {
    // smartSubsample: tanpa ini warna pucat (kertas krem) muncul pita vertikal tipis di tepi teks.
    const buf = await base.clone().webp({ quality: q, smartSubsample: true }).toBuffer();
    if (buf.length < MAX_BYTES || q === 70) {
      pending.set(name, buf);
      const m = await sharp(buf).metadata();
      return { src: `/landing/${name}.webp`, width: m.width, height: m.height, bytes: buf.length, q };
    }
  }
}

const frameOf = async (loc) => (await loc.elementHandle()).contentFrame();
// Penanda isi daftar pesan: berubah bila ada pesan baru (jumlah bisa dibatasi preview).
const sig = async (loc) => (await frameOf(loc)).evaluate(() => { const i = document.getElementById("items"); return i ? i.children.length + "|" + (i.lastElementChild ? i.lastElementChild.textContent : "") : ""; });
const waitChange = async (loc, before, step) => (await frameOf(loc)).waitForFunction((b) => { const i = document.getElementById("items"); return i && i.children.length + "|" + (i.lastElementChild ? i.lastElementChild.textContent : "") !== b; }, before, { timeout: 20000 }).catch((e) => { throw new Error(`tidak ada pesan baru (${step}): ${e.message.split("\n")[0]}`); });
const waitMessages = async (loc, n, step = "") => (await frameOf(loc)).waitForFunction((min) => document.getElementById("items") && document.getElementById("items").children.length >= min, n, { timeout: 20000 }).catch((e) => { throw new Error(`menunggu ${n} pesan gagal (${step}): ${e.message.split("\n")[0]}`); });

async function main() {
  try { await fetch(BASE); } catch { throw new Error("server tidak terjangkau di " + BASE + ": jalankan next dev -p 3100 dulu"); }
  const ids = require("./templates").list.map((t) => t.id);
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: SCALE });
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem("lc-tour-done", "1");
        localStorage.setItem("lc-theme", "dark");
        sessionStorage.setItem("lc-intro-seen", "1");
      } catch {}
    });
    const shots = {};
    const log = (n, r) => { shots[n] = { src: r.src, width: r.width, height: r.height, ...(r.rows ? { rows: r.rows } : {}) }; console.log(`${n}: ${r.width}x${r.height} ${(r.bytes / 1024).toFixed(1)} KB q${r.q}`); };
    // Screenshot lewat clip halaman (bukan elemen) supaya iframe tidak dihitung ulang saat capture.
    const snap = async (p, loc) => { const b = await loc.boundingBox(); return p.screenshot({ clip: b }); };

    // Hero: preview asli bab Per peran, dengan latar transparan supaya chat mengapung di atas latar ObsFrame.
    const h = await ctx.newPage();
    await h.goto(BASE, { waitUntil: "load" });
    const hf = h.locator("#peran iframe").first();
    await h.locator("#peran").scrollIntoViewIfNeeded();
    await hf.waitFor();
    await hf.scrollIntoViewIfNeeded();
    await waitMessages(hf, 1, "hero");
    await h.waitForTimeout(600); // ScrollTrigger selesai memilih peran sebelum isi chat diatur
    // Bingkai ditinggikan sementara supaya empat pesan muat utuh.
    await h.setViewportSize({ width: 1440, height: 1300 }); // clip di luar viewport terpotong
    await h.evaluate(() => { document.querySelector("#peran iframe").parentElement.style.height = "760px"; });
    await hf.scrollIntoViewIfNeeded();
    await h.waitForTimeout(600); // iframe mengukur ulang tinggi daftar sebelum pesan dipangkas
    // Isi tetap dan tidak terpotong: hentikan aliran, kirim empat jenis pesan, buang pesan teratas yang terpotong.
    const top = await (await frameOf(hf)).evaluate(async () => {
      const lc = window.__lc;
      const items = document.getElementById("items");
      const list = document.getElementById("list");
      lc.pause();
      lc.setFocus(null);
      await new Promise((r) => setTimeout(r, 1500)); // pesan pembuka yang masih terjadwal selesai dulu
      lc.pause();
      items.innerHTML = "";
      for (const k of ["viewer", "member", "moderator", "superchat"]) lc.add(k);
      await new Promise((r) => setTimeout(r, 900));
      while (items.children.length > 1 && items.getBoundingClientRect().height > list.clientHeight) items.removeChild(items.firstElementChild);
      return items.firstElementChild.getBoundingClientRect().top;
    });
    // Semua latar halaman dilepas, termasuk lukisan latar bab (kelas -z-10); omitBackground membuat sisa kanvas transparan.
    await h.addStyleTag({ content: "*,html,body{background:transparent!important;box-shadow:none!important} .-z-10{display:none!important}" });
    await h.waitForTimeout(200);
    const fb = await hf.boundingBox();
    const cut = Math.max(0, top - 12);
    const png = await h.screenshot({ clip: { x: fb.x, y: fb.y + cut, width: fb.width, height: fb.height - cut }, omitBackground: true });
    // Batas bawah tiap pesan sebagai pecahan tinggi gambar: dipakai Hero untuk membuka baris satu per satu.
    const bottoms = await (await frameOf(hf)).evaluate(() => [...document.getElementById("items").children].map((el) => el.getBoundingClientRect().bottom));
    const rows = bottoms.map((b) => +Math.min(1, (b - cut) / (fb.height - cut)).toFixed(3));
    // Penjaga: hero harus memuat keempat pesan dan wajar tingginya; kalau tidak, gagal keras dan berkas lama dibiarkan.
    if (bottoms.length < 4 || rows.some((r) => !(r > 0)) || fb.height - cut < 300) throw new Error(`tangkapan hero tidak wajar (pesan ${bottoms.length}, tinggi ${Math.round(fb.height - cut)}px): berkas lama tidak diubah`);
    log("hero", { ...(await toWebp(png, "hero")), rows });
    await h.close();

    for (const id of ids) {
      const p = await ctx.newPage();
      await p.goto(`${BASE}editor?template=${id}`, { waitUntil: "load" });
      const frame = p.locator('iframe[title^="Preview chat"]');
      await frame.waitFor();
      await waitMessages(frame, 1, "awal " + id);
      await p.getByRole("button", { name: "Mulai ulang simulasi" }).click();
      await p.getByRole("button", { name: "Kosongkan chat" }).click();
      const pause = p.getByRole("button", { name: "Pause", exact: true });
      await pause.waitFor({ state: "visible" });
      await pause.click();
      await p.getByRole("button", { name: "Play", exact: true }).waitFor();
      // Pesan pembuka dari "Mulai ulang" dijadwalkan bertahap: tunggu semuanya keluar, lalu kosongkan lagi.
      await p.waitForTimeout(1400);
      await p.getByRole("button", { name: "Kosongkan chat" }).click();
      // Kontrol "Send": jenis pesan memakai pesan contoh bawaan preview.
      const kinds = ["Message", "Member", "Moderator", "Super Chat", "Message", "Owner"];
      for (const k of kinds) {
        const before = await sig(frame);
        await p.getByRole("button", { name: k, exact: true }).click();
        await waitChange(frame, before, id + " kirim " + k);
      }
      // Canvas editor kini hanya menampilkan segmen terpilih; galeri landing menampilkan semua peran bersama.
      await (await frameOf(frame)).evaluate(() => window.__lc.setFocus(null));
      await p.waitForTimeout(500); // jeda singkat: animasi masuk pesan terakhir selesai
      // Garis sorotan layer terpilih milik editor bukan bagian desain.
      await (await frameOf(frame)).evaluate(() => window.__lc.select(null));
      log("tpl-" + id, await toWebp(await snap(p, frame), "tpl-" + id));
      await p.close();
    }

    for (const [name, buf] of pending) fs.writeFileSync(path.join(OUT, name + ".webp"), buf);
    const body = Object.entries(shots).map(([k, v]) => `  ${JSON.stringify(k)}: { src: ${JSON.stringify(v.src)}, width: ${v.width}, height: ${v.height}${v.rows ? `, rows: ${JSON.stringify(v.rows).replace(/,/g, ", ")}` : ""} },`).join("\n");
    fs.writeFileSync(path.join(ROOT, "lib/landing-shots.ts"),
      `// Dihasilkan oleh e2e/render-landing.js (npm run shots). Jangan diedit tangan.\nexport type ShotName = "hero" | \`tpl-\${string}\`;\n\nexport const SHOTS: Record<ShotName, { src: string; width: number; height: number; rows?: readonly number[] }> = {\n${body}\n};\n`);
    console.log("manifes ditulis:", Object.keys(shots).length, "gambar");
  } finally {
    await browser.close();
  }
}

main().catch((e) => { console.error("SKRIP BERHENTI:", e.message.slice(0, 600)); process.exit(1); });
