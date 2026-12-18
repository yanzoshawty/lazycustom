// Render produk untuk landing: tangkap preview asli (hero + tiap template) lalu simpan WebP dan manifes.
// Jalankan dev server dulu (next dev -p 3100), lalu: npm run shots
const { chromium } = require("playwright-core");
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const BASE = process.env.BASE_URL || "http://localhost:3100/";
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "public", "landing");
const MAX_W = 1280;
const MAX_BYTES = 120 * 1024;
// Playwright-core tanpa browser bawaan: pakai browser terpasang, urutan ini.
const SCALE = Number(process.env.SHOT_SCALE || 2);
// Tanpa ini, iframe sandbox (origin buram) tergambar 1x di pojok saat deviceScaleFactor 2.
const ISOLATION_OFF = ["--disable-features=IsolateSandboxedIframes,site-per-process", "--disable-site-isolation-trials"];
const CHANNELS = ["msedge", "chrome"];

async function launch() {
  let last;
  for (const channel of CHANNELS) {
    try { return await chromium.launch({ channel, args: ISOLATION_OFF }); } catch (e) { last = e; }
  }
  throw last;
}

async function toWebp(png, name) {
  const base = sharp(png).resize({ width: MAX_W, withoutEnlargement: true });
  for (const q of [80, 70, 60, 50]) {
    const buf = await base.clone().webp({ quality: q }).toBuffer();
    if (buf.length < MAX_BYTES || q === 50) {
      fs.writeFileSync(path.join(OUT, name + ".webp"), buf);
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
  const ids = [...fs.readFileSync(path.join(ROOT, "lib/design/templates.ts"), "utf8").matchAll(/^\s*\{ id: "([\w-]+)", name:/gm)].map((m) => m[1]);
  if (!ids.length) throw new Error("template tidak ditemukan di templates.ts");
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
    const log = (n, r) => { shots[n] = { src: r.src, width: r.width, height: r.height }; console.log(`${n}: ${r.width}x${r.height} ${(r.bytes / 1024).toFixed(1)} KB q${r.q}`); };
    // Screenshot lewat clip halaman (bukan elemen) supaya iframe tidak dihitung ulang saat capture.
    const snap = async (p, loc) => { const b = await loc.boundingBox(); return p.screenshot({ clip: b }); };

    const h = await ctx.newPage();
    await h.goto(BASE, { waitUntil: "load" });
    const hf = h.locator(".hero-preview iframe").first();
    await hf.waitFor();
    await waitMessages(hf, 4);
    await hf.scrollIntoViewIfNeeded();
    await h.waitForTimeout(400); // jeda singkat: animasi masuk pesan terakhir selesai
    log("hero", await toWebp(await snap(h, hf), "hero"));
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
      // Kontrol "Send": jenis pesan memakai pesan contoh bawaan preview.
      const kinds = ["Message", "Member", "Moderator", "Super Chat", "Message", "Owner"];
      for (const k of kinds) {
        const before = await sig(frame);
        await p.getByRole("button", { name: k, exact: true }).click();
        await waitChange(frame, before, id + " kirim " + k);
      }
      await p.waitForTimeout(500); // jeda singkat: animasi masuk pesan terakhir selesai
      log("tpl-" + id, await toWebp(await snap(p, frame), "tpl-" + id));
      await p.close();
    }

    const body = Object.entries(shots).map(([k, v]) => `  ${JSON.stringify(k)}: { src: ${JSON.stringify(v.src)}, width: ${v.width}, height: ${v.height} },`).join("\n");
    fs.writeFileSync(path.join(ROOT, "lib/landing-shots.ts"),
      `// Dihasilkan oleh e2e/render-landing.js (npm run shots). Jangan diedit tangan.\nexport type ShotName = "hero" | \`tpl-\${string}\`;\n\nexport const SHOTS: Record<ShotName, { src: string; width: number; height: number }> = {\n${body}\n};\n`);
    console.log("manifes ditulis:", Object.keys(shots).length, "gambar");
  } finally {
    await browser.close();
  }
}

main().catch((e) => { console.error("SKRIP BERHENTI:", e.message.slice(0, 600)); process.exit(1); });
