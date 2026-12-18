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
const CHANNELS = ["msedge", "chrome"];

async function launch() {
  let last;
  for (const channel of CHANNELS) {
    try { return await chromium.launch({ channel }); } catch (e) { last = e; }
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

(async () => {
  const ids = [...fs.readFileSync(path.join(ROOT, "lib/design/templates.ts"), "utf8").matchAll(/^\s*\{ id: "([\w-]+)", name:/gm)].map((m) => m[1]);
  if (!ids.length) throw new Error("template tidak ditemukan di templates.ts");
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("lc-tour-done", "1");
      localStorage.setItem("lc-theme", "dark");
      sessionStorage.setItem("lc-intro-seen", "1");
    } catch {}
  });
  const shots = {};
  const log = (n, r) => { shots[n] = { src: r.src, width: r.width, height: r.height }; console.log(`${n}: ${r.width}x${r.height} ${(r.bytes / 1024).toFixed(1)} KB q${r.q}`); };

  // hero
  const h = await ctx.newPage();
  await h.goto(BASE, { waitUntil: "load" });
  const hf = h.locator(".hero-preview iframe").first();
  await hf.waitFor();
  await h.waitForTimeout(9000); // biarkan simulasi mengisi pesan
  await hf.scrollIntoViewIfNeeded();
  await h.waitForTimeout(1200);
  log("hero", await toWebp(await hf.screenshot(), "hero"));
  await h.close();

  for (const id of ids) {
    const p = await ctx.newPage();
    await p.goto(`${BASE}editor?template=${id}`, { waitUntil: "load" });
    const frame = p.locator('iframe[title^="Preview chat"]');
    await frame.waitFor();
    await p.waitForTimeout(1200);
    await p.getByRole("button", { name: "Mulai ulang simulasi" }).click();
    await p.getByRole("button", { name: "Kosongkan chat" }).click();
    const pause = p.getByRole("button", { name: "Pause", exact: true });
    if (await pause.isVisible()) await pause.click();
    // Kontrol "Send": jenis pesan memakai pesan contoh bawaan preview.
    for (const k of ["Message", "Member", "Moderator", "Super Chat", "Message", "Owner"]) {
      await p.getByRole("button", { name: k, exact: true }).click();
      await p.waitForTimeout(220);
    }
    await p.waitForTimeout(900);
    log("tpl-" + id, await toWebp(await frame.screenshot(), "tpl-" + id));
    await p.close();
  }
  await browser.close();

  const body = Object.entries(shots).map(([k, v]) => `  ${JSON.stringify(k)}: { src: ${JSON.stringify(v.src)}, width: ${v.width}, height: ${v.height} },`).join("\n");
  fs.writeFileSync(path.join(ROOT, "lib/landing-shots.ts"),
    `// Dihasilkan oleh e2e/render-landing.js (npm run shots). Jangan diedit tangan.\nexport type ShotName = "hero" | \`tpl-\${string}\`;\n\nexport const SHOTS: Record<string, { src: string; width: number; height: number }> = {\n${body}\n};\n`);
  console.log("manifes ditulis:", Object.keys(shots).length, "gambar");
})().catch((e) => { console.error("SKRIP BERHENTI:", e.message.slice(0, 600)); process.exit(1); });
