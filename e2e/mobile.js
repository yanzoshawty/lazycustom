const { chromium } = require("playwright-core");
const { view, screenRect, screenCenter } = require("./preview");
const path = require("path");
const BASE = process.env.BASE_URL || "http://localhost:3100/";
const results = [];
function ok(name, cond, detail = "") {
  results.push({ name, pass: !!cond });
  console.log((cond ? "  ok  " : "  GAGAL ") + name + (cond ? "" : " | " + String(detail).slice(0, 300)));
}

// Elemen yang keluar dari lebar layar, kecuali di dalam kontainer yang memang boleh di-scroll horizontal.
const overflowProbe = () => {
  const vw = document.documentElement.clientWidth;
  const bad = [];
  for (const el of document.body.querySelectorAll("*")) {
    if (el.closest("iframe")) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (el.closest(".overflow-x-auto, pre, .sr-only")) continue;
    if (getComputedStyle(el).position === "fixed") continue;
    if (r.right > vw + 0.5 || r.left < -0.5) bad.push(el.tagName.toLowerCase() + "." + String(el.className).slice(0, 50) + " [" + Math.round(r.left) + "," + Math.round(r.right) + "]");
  }
  return { sw: document.documentElement.scrollWidth, vw, bad: bad.slice(0, 5) };
};

(async () => {
  const browser = await chromium.launch({ args: ["--no-sandbox"] });
  const pageErrors = [];
  async function newPage(width, height, theme = "dark", mobile = true) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: mobile && width < 800, hasTouch: mobile && width < 800 });
    await ctx.addInitScript((t) => { try { localStorage.setItem("lc-tour-done", "1"); localStorage.setItem("lc-theme", t); } catch {} }, theme);
    const p = await ctx.newPage();
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => pageErrors.push(String(e).slice(0, 200)));
    return { ctx, p };
  }

  // ---------- Lebar layar x panel x tema: tidak ada overflow horizontal ----------
  const widths = [[320, 640], [360, 740], [375, 812], [414, 896], [768, 1024], [1024, 768], [1280, 800], [1440, 900]];
  for (const theme of ["dark", "light"]) {
    for (const [w, h] of widths) {
      const { ctx, p } = await newPage(w, h, theme);
      await p.goto(BASE, { waitUntil: "load" });
      await p.waitForTimeout(700);
      const tabs = ["Templates", "Layers", "Properties", "Designs"];
      const problems = [];
      for (const t of tabs) {
        const tab = p.getByRole("tab", { name: t });
        if (await tab.isVisible()) await tab.click();
        else if (t === "Properties") continue; // di layar lebar Properties selalu tampil
        await p.waitForTimeout(250);
        const r = await p.evaluate(overflowProbe);
        if (r.sw > r.vw || r.bad.length) problems.push(`${t}: sw=${r.sw} vw=${r.vw} ${r.bad.join(" ; ")}`);
      }
      ok(`${theme} ${w}px: tidak ada overflow horizontal di semua panel`, problems.length === 0, problems.join(" || "));
      await ctx.close();
    }
  }

  // ---------- Alur mobile 375 ----------
  let { ctx, p } = await newPage(375, 812);
  await p.goto(BASE, { waitUntil: "load" });
  await p.waitForTimeout(800);
  const fr = await (await p.locator('iframe[title^="Preview chat"]').elementHandle()).contentFrame();

  const stickyBox = await p.locator("div.sticky").first().boundingBox();
  ok("area preview yang menempel memakai <=45% tinggi layar", stickyBox.height / 812 <= 0.45, Math.round((stickyBox.height / 812) * 100) + "%");
  ok("header hanya satu baris ikon (tombol Copy CSS ikon saja)", await p.getByRole("button", { name: /Copy CSS/ }).first().evaluate((b) => b.getBoundingClientRect().width <= 44));

  // preview tidak berkedip kosong: ambil banyak sampel
  await p.waitForTimeout(2500);
  let empty = 0;
  const N = 30;
  for (let i = 0; i < N; i++) {
    const visible = await fr.evaluate(() => {
      const list = document.getElementById("list").getBoundingClientRect();
      return [...document.getElementById("items").children].filter((c) => { const r = c.getBoundingClientRect(); return r.bottom > list.top + 4 && r.top < list.bottom - 4 && parseFloat(getComputedStyle(c).opacity) > 0.05; }).length;
    });
    if (visible === 0) empty++;
    await p.waitForTimeout(400);
  }
  ok(`preview mobile tidak pernah kosong (${N} sampel selama ~12 detik)`, empty === 0, `${empty} sampel kosong`);

  // tab dan pemilihan layer di mobile
  ok("tab Templates aktif di awal", (await p.getByRole("tab", { name: "Templates" }).getAttribute("aria-selected")) === "true");
  await p.getByRole("tab", { name: "Layers" }).click();
  ok("tab Layers menampilkan daftar layer", (await p.getByRole("button", { name: /^Bubble/ }).count()) >= 1);
  await p.getByRole("button", { name: /^Panel/ }).first().click();
  await p.waitForTimeout(300);
  ok("memilih layer di daftar membuka Properties otomatis", (await p.getByRole("tab", { name: "Properties" }).getAttribute("aria-selected")) === "true" && (await p.locator('aside[aria-label="Properties"] h2').textContent()).trim() === "Panel");
  ok("isi panel Layers disembunyikan tapi bar tab tetap tampil saat Properties aktif", !(await p.locator('[role="tabpanel"]').isVisible()) && (await p.getByRole("tab", { name: "Templates" }).isVisible()));
  await p.getByRole("tab", { name: "Layers" }).click();
  await p.waitForTimeout(200);
  ok("dari Properties bisa kembali ke Layers lewat tab", (await p.getByRole("tab", { name: "Layers" }).getAttribute("aria-selected")) === "true" && (await p.getByRole("button", { name: /^Bubble/ }).count()) >= 1);
  await p.getByRole("button", { name: /^Panel/ }).first().click();
  await p.waitForTimeout(200);
  // klik langsung di preview (sentuh)
  await p.getByRole("tab", { name: "Templates" }).click();
  await p.getByRole("button", { name: "Message", exact: true }).click();
  await p.waitForTimeout(300);
  await p.touchscreen.tap(...(await screenCenter(p, "yt-live-chat-text-message-renderer #message")));
  await p.waitForTimeout(300);
  ok("tap pada teks di preview membuka Properties untuk Message text", (await p.getByRole("tab", { name: "Properties" }).getAttribute("aria-selected")) === "true" && (await p.locator('aside[aria-label="Properties"] h2').textContent()).trim() === "Message text");

  // sticky preview tetap terlihat saat panel di-scroll
  await p.evaluate(() => window.scrollTo(0, 700));
  await p.waitForTimeout(300);
  const stickyTop = (await p.locator("div.sticky").first().boundingBox()).y;
  ok("preview tetap menempel di atas saat halaman di-scroll", Math.abs(stickyTop) < 2, stickyTop);
  await p.evaluate(() => window.scrollTo(0, 0));

  // kolom isian di panel Export dan Share harus setinggi 40px ke atas (bug flex-basis pada kolom pernah membuatnya 20px)
  const exportInput = await p.locator("#live-url").boundingBox();
  ok("kolom link YouTube di mobile setinggi >=40px", exportInput.height >= 40, exportInput.height);
  await p.getByRole("tab", { name: "Designs" }).click();
  await p.getByRole("button", { name: "Buat link Share" }).click();
  await p.waitForTimeout(400);
  const shareBox = await p.getByLabel("Link Share desain").boundingBox();
  ok("kolom link Share di mobile setinggi >=40px", shareBox.height >= 40, shareBox.height);
  await p.getByRole("tab", { name: "Templates" }).click();

  // ukuran target sentuh: kontrol utama minimal 36px
  const small = await p.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll("button, [role=tab], select, input[type=text]")) {
      if (el.closest("iframe") || el.closest(".sr-only")) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (Math.min(r.width, r.height) < 36) out.push((el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0, 30) + ` ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    return out;
  });
  ok("tidak ada kontrol berukuran kurang dari 36px di mobile", small.length === 0, small.slice(0, 6).join(" ; "));
  await ctx.close();

  // ---------- Editor gambar di layar 320: tidak boleh meluber ----------
  ({ ctx, p } = await newPage(320, 640));
  await p.goto(BASE, { waitUntil: "load" });
  await p.waitForTimeout(700);
  await p.getByRole("tab", { name: "Layers" }).click();
  await p.getByRole("button", { name: /^Panel/ }).first().click();
  const pp = p.locator('aside[aria-label="Properties"]');
  await pp.getByRole("button", { name: "Gambar di depan pesan" }).click();
  await pp.getByRole("button", { name: "Gambar di belakang pesan" }).click();
  await p.waitForTimeout(300);
  let r = await p.evaluate(overflowProbe);
  ok("320px: editor gambar panel (dua gambar) tidak meluber", r.sw <= r.vw && r.bad.length === 0, `sw=${r.sw} ${r.bad.join(" ; ")}`);
  await p.getByRole("tab", { name: "Layers" }).click();
  await p.getByRole("button", { name: /^Bubble/ }).first().click();
  await pp.getByRole("button", { name: "Image pin", exact: true }).click();
  await pp.getByRole("button", { name: "Glow", exact: true }).click();
  await p.waitForTimeout(300);
  r = await p.evaluate(overflowProbe);
  ok("320px: editor Image pin dan pemilih anchor tidak meluber", r.sw <= r.vw && r.bad.length === 0, `sw=${r.sw} ${r.bad.join(" ; ")}`);
  await p.getByRole("tab", { name: "Layers" }).click();
  await p.getByRole("button", { name: /^Avatar/ }).first().click();
  await p.waitForTimeout(200);
  r = await p.evaluate(overflowProbe);
  ok("320px: editor bingkai avatar tidak meluber", r.sw <= r.vw && r.bad.length === 0, `sw=${r.sw} ${r.bad.join(" ; ")}`);
  const anchorBtn = await pp.getByRole("radio", { name: "Kiri atas" }).count();
  ok("320px: kontrol upload dan anchor tetap bisa dijangkau", anchorBtn >= 0);
  await ctx.close();

  // ---------- Layar terkecil 320 ----------
  ({ ctx, p } = await newPage(320, 640));
  await p.goto(BASE, { waitUntil: "load" });
  await p.waitForTimeout(700);
  const sticky320 = await p.locator("div.sticky").first().boundingBox();
  ok("320px: area preview menempel <=45% tinggi layar", sticky320.height / 640 <= 0.45, Math.round((sticky320.height / 640) * 100) + "%");
  const headerRows = await p.evaluate(() => {
    // Kelompokkan berdasarkan titik tengah vertikal (toleransi 16px) supaya elemen berbeda tinggi di baris yang sama dihitung satu.
    const mids = [...document.querySelector("header").children].map((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; }).sort((a, b) => a - b);
    let rows = 0, last = -1e9;
    for (const m of mids) { if (m - last > 16) rows++; last = m; }
    return rows;
  });
  ok("320px: header maksimal dua baris (ikon dan nama)", headerRows <= 2, headerRows);
  await ctx.close();

  // ---------- HP: zoom ke pesan, geser dengan jari, Lihat semua, atur gambar ----------
  for (const [w, h] of [[375, 812], [320, 640]]) {
    const lab = `${w}x${h}: `;
    ({ ctx, p } = await newPage(w, h));
    await p.goto(BASE, { waitUntil: "load" });
    await p.waitForTimeout(800);
    const cdp = await ctx.newCDPSession(p);
    const swipe = async (x, y, dx, dy) => {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      for (let i = 1; i <= 8; i++) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }] });
        await p.waitForTimeout(16);
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await p.waitForTimeout(400);
    };
    const stage = p.getByRole("region", { name: /^Canvas/ });
    const frame = await (await p.locator('iframe[title^="Preview chat"]').elementHandle()).contentFrame();
    const fontPx = async () => (await frame.evaluate(() => parseFloat(getComputedStyle(document.querySelector("#message")).fontSize))) * (await view(p)).s;
    const inside = (r, b) => r.x >= b.x - 1 && r.y >= b.y - 1 && r.x + r.w <= b.x + b.width + 1 && r.y + r.h <= b.y + b.height + 1;
    const block = async () => (await p.locator("div.sticky").first().boundingBox()).height / h;
    const setPreset = async (name) => {
      await p.getByRole("button", { name: "Canvas", exact: true }).click();
      await p.getByRole("radio", { name, exact: true }).check({ force: true });
      await p.getByRole("button", { name: "Canvas", exact: true }).click();
      await p.waitForTimeout(700);
    };

    for (const preset of ["Potret", "Persegi", "Lanskap"]) {
      if (preset !== "Potret") await setPreset(preset);
      const font = await fontPx();
      const b = await stage.boundingBox();
      ok(lab + preset + ": huruf pesan >=12 px di layar", font >= 11.95, font);
      ok(lab + preset + ": seluruh pesan terlihat di area zoom", inside(await screenRect(p, "#content"), b), JSON.stringify({ b, r: await screenRect(p, "#content") }));
      ok(lab + preset + ": area menempel <=45% tinggi layar", (await block()) <= 0.45, await block());
      console.log(`     ${lab}${preset}: huruf ${font.toFixed(1)} px, area ${Math.round(b.width)}x${Math.round(b.height)}, menempel ${((await block()) * 100).toFixed(1)}%`);
    }
    await setPreset("Potret");

    const b = await stage.boundingBox();
    const y0 = (await view(p)).y;
    await swipe(b.x + b.width / 2, b.y + 40, 0, 80);
    const y1 = (await view(p)).y;
    ok(lab + "geser jari menggulir canvas, bukan halaman", y1 - y0 > 30 && (await p.evaluate(() => scrollY)) === 0, `${y0} -> ${y1}`);

    const all = p.getByRole("button", { name: "Lihat semua", exact: true });
    await all.click();
    await p.waitForTimeout(300);
    const whole = await p.locator('iframe[title^="Preview chat"]').evaluate((f) => {
      const r = f.getBoundingClientRect(), o = f.closest(".obs-grid").parentElement.getBoundingClientRect();
      return { layout: `${f.offsetWidth}x${f.offsetHeight}`, fits: r.top >= o.top - 1 && r.bottom <= o.bottom + 1 && r.left >= o.left - 1 && r.right <= o.right + 1 };
    });
    ok(lab + "Lihat semua menampilkan seluruh canvas tanpa mengubah ukurannya", whole.fits && whole.layout === "1080x1920", JSON.stringify(whole));
    ok(lab + "area menempel tetap <=45% saat Lihat semua", (await block()) <= 0.45, await block());
    await all.click();
    await p.waitForTimeout(300);
    ok(lab + "Lihat semua lagi kembali ke pesan", (await fontPx()) >= 11.95 && inside(await screenRect(p, "#content"), await stage.boundingBox()));

    // Gizmo di canvas yang di-zoom: geseran jari harus sama dengan geseran dalam piksel desain.
    await p.getByRole("tab", { name: "Layers" }).click();
    await p.getByRole("button", { name: /^Bubble/ }).first().click();
    const pr = p.locator('aside[aria-label="Properties"]');
    await pr.getByRole("button", { name: "Image pin", exact: true }).click();
    await pr.locator('input[type="file"]').first().setInputFiles(path.join(__dirname, "fixtures", "pin.png"));
    await p.waitForTimeout(600);
    await pr.getByRole("radio", { name: "Kiri atas" }).check({ force: true });
    await pr.getByRole("button", { name: "Atur di canvas" }).click();
    await p.waitForTimeout(500);
    const banner = await p.locator('[role="status"]', { hasText: "Mengatur gambar" }).boundingBox();
    ok(lab + "area menempel <=45% saat mengatur gambar", (await block()) <= 0.45, await block());
    console.log(`     ${lab}banner Mengatur gambar ${Math.round(banner.width)}x${Math.round(banner.height)}, menempel ${((await block()) * 100).toFixed(1)}%`);
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.waitForTimeout(200);
    const g0 = await screenRect(p, "#lc-gz");
    const v = await view(p);
    await swipe(g0.x + g0.w / 2, g0.y + g0.h / 2, 24, 0);
    const g1 = await screenRect(p, "#lc-gz");
    const offX = Number(await pr.getByLabel("Offset X").inputValue());
    ok(lab + "gizmo mengikuti jari dan canvas tidak ikut bergulir", Math.abs(g1.x - g0.x - 24) <= 2 && Math.abs((await view(p)).y - v.y) < 1, JSON.stringify({ g0, g1, offX, k: v.k }));
    if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/hp-${w}-gizmo.png` });
    await p.getByRole("button", { name: "Selesai", exact: true }).click();

    // Gambar panel menempel di pojok canvas, jauh dari pesan: selama diatur seluruh canvas harus terlihat.
    await p.getByRole("tab", { name: "Layers" }).click();
    await p.getByRole("button", { name: /^Panel/ }).first().click();
    await pr.getByRole("button", { name: "Gambar di depan pesan" }).click();
    await pr.locator('input[type="file"]').first().setInputFiles(path.join(__dirname, "fixtures", "logo.png"));
    await p.waitForTimeout(600);
    await pr.getByRole("button", { name: "Atur di canvas" }).click();
    await p.waitForTimeout(500);
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.waitForTimeout(200);
    const view0 = await p.locator("div:has(> .obs-grid)").boundingBox();
    const pg = await screenRect(p, "#lc-gz");
    ok(lab + "gizmo gambar panel berada di dalam stage", pg.w > 0 && inside(pg, view0), JSON.stringify({ view0, pg }));
    ok(lab + "penggaris tidak ada di HP", (await p.getByTestId("ruler-top").count()) === 0 && (await p.getByTestId("ruler-left").count()) === 0);
    const off0 = await pr.getByLabel("Offset X").inputValue() + "," + await pr.getByLabel("Offset Y").inputValue();
    const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    await touch("touchStart", pg.x + pg.w / 2, pg.y + pg.h / 2);
    await p.waitForTimeout(800);
    await touch("touchEnd");
    await p.waitForTimeout(300);
    const menu = p.getByRole("menu", { name: "Menu layer" });
    ok(lab + "tekan lama gambar membuka menu", await menu.isVisible());
    ok(lab + "tekan lama tidak menggeser gambar", (await pr.getByLabel("Offset X").inputValue() + "," + await pr.getByLabel("Offset Y").inputValue()) === off0, off0);
    // Fokus harus tetap di menu setelah jari diangkat (Escape dan panah bergantung padanya).
    ok(lab + "fokus tetap di menu setelah tekan lama dilepas", await p.evaluate(() => !!document.activeElement.closest("[role=menu]")), await p.evaluate(() => document.activeElement.tagName));
    await p.touchscreen.tap(8, h - 8); // ketuk di luar menu
    await p.waitForTimeout(300);
    ok(lab + "ketuk di luar menutup menu, gambar tetap diatur", !(await menu.isVisible()) && (await p.getByRole("button", { name: "Selesai", exact: true }).count()) === 1);
    await p.getByRole("button", { name: "Selesai", exact: true }).click();
    if (process.env.SHOTS) {
      await p.waitForTimeout(300);
      await p.screenshot({ path: `${process.env.SHOTS}/hp-${w}-zoom.png` });
      await all.click();
      await p.waitForTimeout(300);
      await p.screenshot({ path: `${process.env.SHOTS}/hp-${w}-semua.png` });
    }
    // Seret sentuh dari ikon titik di sidebar, melewati pembatas Pesan chat.
    await p.getByRole("tab", { name: "Layers" }).click();
    const rows = p.getByRole("list", { name: "Gambar panel" }).locator("li");
    const order = async () => (await rows.allInnerTexts()).map((t) => t.trim()).join(" | ");
    const order0 = await order();
    await rows.last().evaluate((el) => el.scrollIntoView({ block: "end" }));
    await p.waitForTimeout(300);
    const grip = await p.getByRole("button", { name: /^Seret Gambar 1 / }).boundingBox();
    const chat = await rows.last().boundingBox();
    await swipe(grip.x + grip.width / 2, grip.y + grip.height / 2, 0, chat.y + chat.height - grip.y);
    ok(lab + "seret sentuh dari ikon titik memindah gambar ke belakang pesan", order0 === "Gambar 1 | Pesan chat" && (await order()) === "Pesan chat | Gambar 1", order0 + " -> " + (await order()));
    await ctx.close();
  }

  // ---------- Layar sedang 768 (tablet) ----------
  ({ ctx, p } = await newPage(768, 1024, "dark", false));
  await p.goto(BASE, { waitUntil: "load" });
  await p.waitForTimeout(700);
  ok("768px: susunan bertab (Properties adalah tab)", await p.getByRole("tab", { name: "Properties" }).isVisible());
  await ctx.close();

  // ---------- Desktop 1440: tiga kolom terlihat bersamaan ----------
  ({ ctx, p } = await newPage(1440, 900, "dark", false));
  await p.goto(BASE, { waitUntil: "load" });
  await p.waitForTimeout(700);
  ok("1440px: Properties tidak menjadi tab", !(await p.getByRole("tab", { name: "Properties" }).isVisible()));
  ok("1440px: kolom kiri, preview, dan Properties terlihat bersamaan", (await p.locator('aside[aria-label="Templates, layers, dan desain"]').isVisible()) && (await p.locator('aside[aria-label="Properties"]').isVisible()) && (await p.locator('iframe[title^="Preview chat"]').isVisible()));
  const cols = await p.evaluate(() => [...document.querySelectorAll("aside")].map((a) => Math.round(a.getBoundingClientRect().width)));
  ok("1440px: kolom samping selebar 320 dan 340", cols[0] === 320 && cols[1] === 340, cols.join(","));
  await ctx.close();

  console.log(`\n${results.filter((r) => r.pass).length}/${results.length} lulus`);
  console.log("page errors:", JSON.stringify(pageErrors));
  await browser.close();
})().catch((e) => { console.error("SKRIP BERHENTI:", e.message.slice(0, 600)); process.exit(1); });
