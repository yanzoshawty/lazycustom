const { chromium } = require("playwright-core");
const { T, DEFAULT } = require("./templates");
const { view, screenRect, screenCenter } = require("./preview");
const fs = require("fs");
const BASE = process.env.BASE_URL || "http://localhost:3100/";
const results = [];
function ok(name, cond, detail = "") {
  results.push({ name, pass: !!cond, detail: cond ? "" : String(detail).slice(0, 300) });
  console.log((cond ? "  ok  " : "  GAGAL ") + name + (cond ? "" : " | " + String(detail).slice(0, 200)));
}

(async () => {
  const browser = await chromium.launch({ args: ["--no-sandbox"] });
  const pageErrors = [];
  const badLocal = [];

  async function newPage(opts = {}, theme = "dark") {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, ...opts });
    await ctx.addInitScript((t) => { try { localStorage.setItem("lc-tour-done", "1"); if (!localStorage.getItem("lc-theme")) localStorage.setItem("lc-theme", t); } catch {} }, theme);
    const p = await ctx.newPage();
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => pageErrors.push(String(e).slice(0, 200)));
    p.on("response", (r) => { if (r.status() >= 400 && r.url().startsWith(BASE)) badLocal.push(r.status() + " " + r.url()); });
    return { ctx, p };
  }
  const frameOf = async (p) => (await p.locator('iframe[title^="Preview chat"]').elementHandle()).contentFrame();
  const props = (p) => p.locator('aside[aria-label="Properties"]');
  const heading = async (p) => (await props(p).locator("h2").first().textContent()).trim();
  const cssText = (p) => p.locator("pre code").first().textContent();

  // ---------- 1. Muat halaman: satu pesan diam, tanpa simulasi ----------
  let { ctx, p } = await newPage({ permissions: ["clipboard-read", "clipboard-write"] });
  await p.goto(BASE, { waitUntil: "load" });
  await p.waitForTimeout(600);
  let fr = await frameOf(p);
  ok(`halaman tampil dengan judul dan template default ${DEFAULT.name}`, (await p.title()).includes("CSS LAZY") && (await p.inputValue("#design-name")) === DEFAULT.name);
  const count = () => fr.evaluate(() => window.__lc.count());
  const lastText = () => fr.evaluate(() => document.getElementById("items").lastElementChild.textContent);
  ok("canvas memuat tepat satu pesan", (await count()) === 1, await count());
  ok("pesan awal dari segmen Message", (await fr.locator("yt-live-chat-text-message-renderer:not([author-type])").count()) === 1);
  const textBefore = await lastText();
  await p.waitForTimeout(3500);
  ok("pesan diam: tidak ada pesan baru yang datang sendiri", (await count()) === 1 && (await lastText()) === textBefore, `${await count()} pesan`);
  await fr.evaluate(() => { document.getElementById("items").lastElementChild.dataset.lama = "1"; });
  await p.getByRole("button", { name: "Ulangi masuk", exact: true }).click();
  await p.waitForTimeout(300);
  ok("Ulangi masuk mengganti pesan dengan yang baru, tetap satu", (await count()) === 1 && (await fr.locator("[data-lama]").count()) === 0);

  for (const [label, sel] of [["Super Chat", "yt-live-chat-paid-message-renderer"], ["Membership", "yt-live-chat-membership-item-renderer"], ["Sticker", "yt-live-chat-paid-sticker-renderer"], ["Owner", 'yt-live-chat-text-message-renderer[author-type="owner"]']]) {
    await p.getByRole("button", { name: label, exact: true }).click();
    await p.waitForTimeout(250);
    ok(`segmen ${label} menampilkan satu pesan jenisnya`, (await fr.locator(sel).count()) === 1 && (await count()) === 1, await count());
  }

  // ---------- Ukuran canvas: Lanskap ----------
  const frameSize = () => p.locator('iframe[title^="Preview chat"]').evaluate((f) => `${f.offsetWidth}x${f.offsetHeight}`); // ukuran tata letak, tidak terpengaruh skala
  const canvasBtn = p.getByRole("button", { name: "Canvas", exact: true });
  ok("canvas bawaan Potret 1080x1920", (await frameSize()) === "1080x1920", await frameSize());
  await canvasBtn.click();
  try {
    await p.getByRole("radio", { name: "Lanskap", exact: true }).check({ force: true });
    await p.waitForTimeout(300);
    ok("Lanskap: iframe preview berukuran 1920x1080", (await frameSize()) === "1920x1080", await frameSize());
    await p.getByRole("button", { name: /Copy CSS/ }).first().click();
    await p.waitForTimeout(250);
    ok("Lanskap: CSS tersalin memuat max-width: 40%", (await p.evaluate(() => navigator.clipboard.readText())).includes("max-width: 40%"));
    const fontPx = await fr.evaluate(() => parseFloat(getComputedStyle(document.querySelector("#message")).fontSize));
    ok("Lanskap: huruf pesan paling besar 48 px canvas", fontPx <= 48, fontPx);

    // Kartu mengikuti kolom bubble. Pesan dibuat panjang supaya bubble selebar kolomnya, lalu rect dihitung dalam px canvas.
    await p.getByRole("button", { name: "Kanan bawah", exact: true }).click();
    const v = await view(p);
    const inCanvas = async (sel) => { const r = await screenRect(p, sel); return { x: (r.x - v.x) / v.s, w: r.w / v.s, h: r.h / v.s, b: (r.y + r.h - v.y) / v.s }; };
    await fr.evaluate(() => { document.querySelector("#message").textContent = "pesan panjang ".repeat(30); });
    await p.waitForTimeout(700);
    const bubble = await inCanvas("yt-live-chat-text-message-renderer #content");
    await p.getByRole("button", { name: "Super Chat", exact: true }).click();
    await p.waitForTimeout(900);
    const card = await inCanvas("yt-live-chat-paid-message-renderer #card");
    ok("Lanskap kanan: x dan lebar kartu Super Chat sama dengan kolom bubble", Math.abs(card.x - bubble.x) <= 4 && Math.abs(card.w - bubble.w) <= 4, JSON.stringify({ bubble, card }));
    console.log("     ukuran Lanskap:", JSON.stringify({ fontPx, bubble, card }));
    await p.getByRole("button", { name: "Message", exact: true }).click();

    // Posisi atas di /simulasi: pesan terbaru tetap utuh setelah daftar penuh.
    for (const [cell, name] of [["Kanan atas", "Atas"], ["Kanan tengah", "Tengah"]]) {
      await p.getByRole("button", { name: cell, exact: true }).click();
      await p.getByRole("button", { name: /Copy CSS/ }).first().click();
      await p.waitForTimeout(250);
      const sim = await ctx.newPage();
      await sim.setViewportSize({ width: 1920, height: 1080 });
      await sim.goto(new URL("/simulasi?speed=fast", BASE).href);
      await sim.addStyleTag({ content: await p.evaluate(() => navigator.clipboard.readText()) });
      await sim.evaluate(() => {
        window.__masuk = 0;
        new MutationObserver((ms) => ms.forEach((m) => (window.__masuk += m.addedNodes.length))).observe(document.getElementById("items"), { childList: true });
      });
      await sim.waitForFunction(() => window.__masuk >= 20, null, { timeout: 40000 });
      await sim.evaluate(() => window.__lc.pause());
      await sim.waitForTimeout(900);
      const r = await sim.evaluate(() => ({ bottom: document.getElementById("items").lastElementChild.getBoundingClientRect().bottom, top: document.getElementById("items").firstElementChild.getBoundingClientRect().top, tinggi: innerHeight, pesan: window.__lc.count() }));
      ok(`/simulasi vertikal ${name}: pesan terbaru utuh setelah 20 pesan`, r.bottom <= r.tinggi && r.top >= 0, JSON.stringify(r));
      console.log(`     /simulasi ${name}:`, JSON.stringify(r));
      await sim.close();
    }
    await p.getByRole("button", { name: "Kiri bawah", exact: true }).click();
  } finally {
    await p.getByRole("radio", { name: "Potret", exact: true }).check({ force: true });
    await canvasBtn.click();
    await p.waitForTimeout(300);
  }
  ok("kembali ke Potret: iframe 1080x1920", (await frameSize()) === "1080x1920", await frameSize());

  // ---------- 2. Klik elemen di preview memilih layer ----------
  // Canvas hanya menampilkan segmen terpilih, jadi pindah ke segmen yang memuat elemennya dulu.
  const segOf = { "Message text": "Member", Name: "Member", Avatar: "Member" };
  const pick = async (sel, expected, label) => {
    await p.getByRole("button", { name: segOf[expected] || expected, exact: true }).click();
    await p.waitForTimeout(300);
    await p.mouse.click(...(await screenCenter(p, sel)));
    await p.waitForTimeout(150);
    const h = await heading(p);
    ok(`klik ${label} memilih layer ${expected}`, h === expected, h);
  };
  await pick('yt-live-chat-text-message-renderer[author-type="member"] #message', "Message text", "teks pesan");
  await pick('yt-live-chat-text-message-renderer[author-type="member"] #author-name', "Name", "nama");
  await pick('yt-live-chat-text-message-renderer[author-type="member"] #author-photo', "Avatar", "avatar");
  await pick("yt-live-chat-paid-message-renderer #purchase-amount", "Super Chat", "kartu Super Chat");
  await pick("yt-live-chat-membership-item-renderer #header-subtext", "Membership", "kartu Membership");
  await pick("yt-live-chat-paid-sticker-renderer #sticker", "Sticker", "kartu Sticker");
  // area bubble: klik di tepi kiri dalam bubble (padding), bukan pada teks
  await p.getByRole("button", { name: "Member", exact: true }).click();
  await p.waitForTimeout(300);
  const bb = await screenRect(p, 'yt-live-chat-text-message-renderer[author-type="member"] #content');
  await p.mouse.click(bb.x + 3, bb.y + bb.h / 2);
  await p.waitForTimeout(150);
  ok("klik padding bubble memilih layer Bubble", (await heading(p)) === "Bubble", await heading(p));
  // sorotan layer terpilih
  const hl = await fr.evaluate(() => document.getElementById("lc-hl").textContent);
  ok("layer terpilih disorot di preview", hl.includes("outline"), hl);

  // ---------- 3. Edit properti langsung mengubah preview dan CSS ----------
  await p.getByRole("tab", { name: "Layers" }).click();
  await p.getByRole("button", { name: /Message text$/ }).click();
  ok("memilih layer lewat daftar Layers", (await heading(p)) === "Message text");
  const colorInput = props(p).getByLabel("Warna teks", { exact: true }).first();
  await colorInput.fill("#FF0000");
  await p.waitForTimeout(400);
  ok("edit warna teks masuk ke CSS", (await cssText(p)).includes("color: #FF0000"));
  const inFrame = await fr.evaluate(() => document.getElementById("lc-style").textContent.includes("#FF0000"));
  ok("edit warna teks sampai ke iframe preview", inFrame);
  const computed = await fr.evaluate(() => getComputedStyle(document.querySelector("yt-live-chat-text-message-renderer #message")).color);
  ok("warna teks benar-benar tampil merah di preview", computed === "rgb(255, 0, 0)", computed);
  await p.getByRole("button", { name: "Undo", exact: true }).click();
  await p.waitForTimeout(300);
  ok("Undo mengembalikan warna", !(await cssText(p)).includes("color: #FF0000"));
  await p.getByRole("button", { name: "Redo", exact: true }).click();
  await p.waitForTimeout(300);
  ok("Redo menerapkan lagi", (await cssText(p)).includes("color: #FF0000"));
  await p.getByRole("tab", { name: "Templates" }).click();
  const activeTemplates = await p.locator('button[aria-label^="Pakai template"][aria-pressed="true"]').count();
  ok("edit menandai desain sebagai custom (tidak ada template yang Aktif)", activeTemplates === 0, activeTemplates);
  await p.getByRole("tab", { name: "Layers" }).click();

  // ---------- 4. Template ----------
  await p.getByRole("tab", { name: "Templates" }).click();
  await p.getByRole("button", { name: `Pakai template ${T["balon-krem"].name}` }).click();
  await p.waitForTimeout(400);
  ok(`template ${T["balon-krem"].name} diterapkan (font Fraunces)`, (await cssText(p)).includes("family=Fraunces"));
  ok("nama desain dipertahankan saat ganti template", (await p.inputValue("#design-name")) === DEFAULT.name);
  ok("template aktif ditandai", await p.getByRole("button", { name: `Pakai template ${T["balon-krem"].name}` }).getAttribute("aria-pressed") === "true");
  ok("perubahan warna teks hilang setelah template", !(await cssText(p)).includes("color: #FF0000"));
  await p.getByRole("button", { name: "Undo", exact: true }).click();
  await p.waitForTimeout(250);
  ok("Undo membatalkan pergantian template", (await cssText(p)).includes("color: #FF0000"));

  // ---------- 5. Layers: urutan bagian pesan ----------
  await p.getByRole("button", { name: `Pakai template ${T["balon-arang"].name}` }).click();
  await p.getByRole("tab", { name: "Layers" }).click();
  const order = async () => p.locator('[aria-labelledby="parts-title"] ul > li').evaluateAll((els) => els.map((e) => e.textContent.replace(/^\s*\d+/, "").trim()));
  const before = await order();
  ok("urutan awal: Name, Badges, Timestamp, Message text", before.join("|") === "Name|Badges|Timestamp|Message text", before.join("|"));
  await p.getByRole("button", { name: "Pindahkan Message text ke atas" }).click();
  await p.waitForTimeout(300);
  const after = await order();
  ok("tombol panah memindahkan bagian", after.join("|") === "Name|Badges|Message text|Timestamp", after.join("|"));
  ok("urutan baru masuk ke CSS (message order: 2)", /#message-container,[^{]*\{[^}]*order: 2 !important/.test(await cssText(p)));
  // drag & drop dengan mouse
  const handle = p.getByRole("button", { name: "Seret Timestamp untuk mengubah urutan" });
  const target = p.getByRole("button", { name: "Seret Message text untuk mengubah urutan" });
  const hb = await handle.boundingBox();
  const tb = await target.boundingBox();
  await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await p.mouse.down();
  await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2 + 10, { steps: 4 });
  await p.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 14 });
  await p.mouse.up();
  await p.waitForTimeout(500);
  const dragged = await order();
  ok("drag and drop memindahkan Timestamp ke atas Message text", dragged.join("|") === "Name|Badges|Timestamp|Message text", dragged.join("|"));
  // toggle visibilitas
  await p.getByRole("button", { name: "Tampilkan Timestamp" }).click();
  await p.waitForTimeout(250);
  ok("mata Timestamp menampilkan timestamp di CSS", /#timestamp \{[^}]*display: block/.test(await cssText(p)));

  // ---------- 6. Dekorasi ----------
  await p.getByRole("button", { name: `Pakai template ${DEFAULT.name}` }).click().catch(async () => { await p.getByRole("tab", { name: "Templates" }).click(); await p.getByRole("button", { name: `Pakai template ${DEFAULT.name}` }).click(); });
  await p.getByRole("tab", { name: "Layers" }).click();
  await p.getByRole("button", { name: /^Bubble/ }).first().click();
  await props(p).getByRole("button", { name: "Corner brackets", exact: true }).click();
  await p.waitForTimeout(300);
  ok("tambah Corner brackets masuk ke CSS", /background-size:[^;]*[\d.]+(?:px|vw)[^,;]*[\d.]+(?:px|vw)/.test(await cssText(p)));
  await props(p).getByRole("button", { name: "Scanlines", exact: true }).click();
  await p.waitForTimeout(250);
  ok("tambah Scanlines masuk ke CSS", (await cssText(p)).includes("repeating-linear-gradient"));
  await props(p).getByRole("button", { name: "Image (latar)", exact: true }).click();
  const url = props(p).getByLabel("Link gambar atau GIF", { exact: true });
  await url.fill('https://x.test/a.png")}body{display:none');
  await p.waitForTimeout(250);
  ok("link gambar berbahaya ditolak dengan pesan", (await props(p).getByText(/harus diawali https/).count()) === 1);
  ok("link berbahaya tidak masuk ke CSS", !(await cssText(p)).includes("display:none") && !(await cssText(p)).includes("x.test"));
  await url.fill("https://cdn.example.com/hiasan.gif");
  await p.waitForTimeout(300);
  ok("link gambar valid masuk ke CSS", (await cssText(p)).includes('url("https://cdn.example.com/hiasan.gif")'));
  ok("Image hanya satu per permukaan (tombol nonaktif)", await props(p).getByRole("button", { name: "Image (latar)", exact: true }).isDisabled());
  await props(p).getByRole("button", { name: /Hapus Scanlines/ }).click();
  await p.waitForTimeout(250);
  ok("hapus dekorasi menghilangkannya dari CSS", !(await cssText(p)).includes("repeating-linear-gradient"));

  await ctx.close();

  // ---------- 3. Jendela: lencana dan #1 satu baris dengan nama, di dalam title bar ----------
  {
    const { ctx: c2, p: p2 } = await newPage();
    await p2.goto(BASE + "?template=" + "window", { waitUntil: "load" });
    await p2.waitForTimeout(600);
    // Jarak huruf besar nama ke tepi atas dan bawah title bar, dalam piksel desain (lebar canvas / 400).
    for (const k of ["Message", "Member", "Moderator", "Owner"]) {
      await p2.getByRole("button", { name: k, exact: true }).click();
      await p2.waitForTimeout(400);
      const m = await (await frameOf(p2)).evaluate(() => {
        const k = innerWidth / 400;
        const name = document.querySelector("#author-name"), bar = name.getBoundingClientRect(), cs = getComputedStyle(name);
        const range = document.createRange();
        range.selectNodeContents(name.firstChild);
        const pen = document.createElement("canvas").getContext("2d");
        pen.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const h = pen.measureText("H");
        const baseline = range.getBoundingClientRect().top + h.fontBoundingBoxAscent;
        const badge = document.querySelector("#before-content-buttons button, #chat-badges yt-live-chat-author-badge-renderer");
        const b = badge && badge.getBoundingClientRect();
        return {
          width: innerWidth, top: (baseline - h.actualBoundingBoxAscent - bar.top) / k, bottom: (bar.bottom - baseline) / k,
          badge: b && { off: ((b.top + b.bottom) / 2 - (bar.top + bar.bottom) / 2) / k, h: (b.bottom - b.top) / k },
        };
      });
      ok(`Jendela ${k}: huruf nama di tengah title bar (selisih <= 1), jarak atas tidak lebih besar`, m.width === 1080 && Math.abs(m.top - m.bottom) <= 1 && m.top <= m.bottom, JSON.stringify(m));
      if (k !== "Message") ok(`Jendela ${k}: lencana di sumbu tengah title bar dan ikut skala canvas`, m.badge && Math.abs(m.badge.off) <= 1 && m.badge.h >= 14, JSON.stringify(m));
    }
    for (const k of ["Moderator", "Owner"]) {
    // Canvas hanya menampilkan segmen terpilih: ukur tiap peran bergantian.
    await p2.getByRole("button", { name: k, exact: true }).click();
    await p2.waitForTimeout(400);
    const f2 = await frameOf(p2);
    await f2.evaluate(() => document.querySelectorAll("yt-live-chat-text-message-renderer #author-name").forEach((n) => { n.firstChild.textContent = "NamaPanjangSekali_".repeat(6); }));
    await p2.waitForTimeout(300);
    const rows = await f2.evaluate(() => [...document.querySelectorAll("yt-live-chat-text-message-renderer")].filter((r) => getComputedStyle(r).display !== "none").map((r) => {
      const k = innerWidth / 400; // hasil dalam piksel desain, supaya batas di bawah tidak bergantung lebar canvas
      const rect = (e) => { const b = e.getBoundingClientRect(); return { x: b.x / k, r: b.right / k, y: b.y / k, cy: (b.y + b.height / 2) / k, b: b.bottom / k, w: b.width }; };
      const box = (q) => { const e = r.querySelector(q); const b = e && rect(e); return b && b.w > 0 ? b : null; };
      const content = rect(r.querySelector("#content"));
      const msg = rect(r.querySelector("#message-container"));
      return { type: r.getAttribute("author-type"), name: box("#author-name"), badge: box("#chat-badges") || box("#before-content-buttons button"), content, msgTop: msg.y };
    }));
    for (const r of rows) {
      const lab = "Jendela " + r.type + ": ";
      ok(lab + "lencana satu baris dengan nama", r.name && r.badge && Math.abs(r.name.cy - r.badge.cy) < 4, JSON.stringify(r));
      ok(lab + "lencana tepat setelah nama (kanan nama), di dalam bubble", r.badge && r.badge.x >= r.name.r - 1 && r.badge.r <= r.content.r + 1, JSON.stringify(r));
      ok(lab + "nama dan lencana di title bar, di atas pesan", r.name && r.badge && r.name.b <= r.msgTop && r.badge.b <= r.msgTop && r.name.y <= r.content.y + 4, JSON.stringify(r));
    }
    }
    await c2.close();
  }

  // ---------- Ringkasan ----------
  fs.writeFileSync("/tmp/e2e_core.json", JSON.stringify({ results, pageErrors, badLocal }, null, 1));
  const failed = results.filter((r) => !r.pass);
  console.log(`${results.length - failed.length}/${results.length} lulus`);
  for (const f of failed) console.log("GAGAL:", f.name, "|", f.detail);
  console.log("page errors:", JSON.stringify(pageErrors));
  console.log("respons lokal gagal:", JSON.stringify(badLocal));
  await browser.close();
})().catch((e) => { console.error("SKRIP BERHENTI:", e.message.slice(0, 500)); process.exit(1); });
