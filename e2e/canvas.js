// Uji browser: atur gambar langsung di canvas (drag, resize, keyboard) dan mode fokus per bubble.
const { chromium } = require("playwright-core");
const { view, screenRect } = require("./preview");
const path = require("path");
const BASE = process.env.BASE_URL || "http://localhost:3100/";
const FX = (n) => path.join(__dirname, "fixtures", n);
const results = [];
function ok(name, cond, detail = "") {
  results.push({ name, pass: !!cond });
  console.log((cond ? "  ok  " : "  GAGAL ") + name + (cond ? "" : " | " + String(detail).slice(0, 260)));
}

(async () => {
  const browser = await chromium.launch({ args: ["--no-sandbox"] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem("lc-tour-done", "1"); localStorage.setItem("lc-theme", "dark"); } catch {} });
  const p = await ctx.newPage();
  p.setDefaultTimeout(8000);
  const pageErrors = [];
  p.on("pageerror", (e) => pageErrors.push(String(e).slice(0, 200)));

  const props = p.locator('aside[aria-label="Properties"]');
  const frameOf = async () => (await p.locator('iframe[title^="Preview chat"]').elementHandle()).contentFrame();
  const layerBtn = (re) => p.locator('aside[aria-label^="Templates"]').getByRole("button", { name: re });
  const code = () => p.locator("pre code").first().textContent();

  /** Rect layar dari #lc-gz (gizmo) dan titik resize-nya. */
  async function gizmoRects() {
    const g = await screenRect(p, "#lc-gz");
    const i = await screenRect(p, "#lc-gz i");
    return { center: { x: g.x + g.w / 2, y: g.y + g.h / 2 }, handle: { x: i.x + i.w / 2, y: i.y + i.h / 2 }, w: g.w, h: g.h };
  }
  const waitGizmo = async () => {
    const fr = await frameOf();
    try {
      await fr.locator("#lc-gz").waitFor({ state: "attached", timeout: 4000 });
      return true;
    } catch {
      return false;
    }
  };
  const noGizmo = async () => {
    const fr = await frameOf();
    try {
      await fr.locator("#lc-gz").waitFor({ state: "hidden", timeout: 4000 });
      return true;
    } catch {
      return (await fr.locator("#lc-gz").count()) === 0;
    }
  };
  const roleAttrs = async () => {
    const fr = await frameOf();
    // getComputedStyle karena mode fokus menyembunyikan pesan lain lewat CSS (display:none), tidak menghapusnya dari DOM.
    return fr.evaluate(() =>
      [...document.querySelectorAll("yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer, yt-live-chat-paid-sticker-renderer")]
        .filter((e) => getComputedStyle(e).display !== "none")
        .map((e) => (e.tagName === "YT-LIVE-CHAT-TEXT-MESSAGE-RENDERER" ? e.getAttribute("author-type") || "viewer" : e.tagName.toLowerCase())),
    );
  };

  await p.goto(BASE, { waitUntil: "load" });
  await p.waitForTimeout(600);

  // ---------- 1. Image pin: atur di canvas (drag, resize, keyboard, selesai) ----------
  await p.getByRole("tab", { name: "Layers" }).click();
  await layerBtn(/^Bubble/).click();
  await props.getByRole("button", { name: "Image pin", exact: true }).click();
  await props.locator('input[type="file"]').first().setInputFiles(FX("pin.png"));
  await p.waitForTimeout(500);
  // Anchor Kiri atas dulu, supaya ada ruang tumbuh ke kanan/bawah untuk resize dan drag di bawah.
  // (Default-nya Kanan atas, dekat tepi bubble, sehingga resize/drag ke kanan langsung mentok.)
  await props.getByRole("radio", { name: "Kiri atas" }).check({ force: true });
  await p.waitForTimeout(200);

  const offX = () => props.getByLabel("Offset X").inputValue();
  const offY = () => props.getByLabel("Offset Y").inputValue();
  const widthOf = () => props.getByLabel("Lebar").inputValue();

  await props.getByRole("button", { name: "Atur di canvas" }).click();
  ok("gizmo muncul di preview setelah klik Atur di canvas", !!(await waitGizmo()));
  ok("tombol berubah jadi Selesai mengatur", await props.getByRole("button", { name: "Selesai mengatur" }).isVisible());

  let rect = await gizmoRects();
  ok("gizmo terukur (punya lebar dan tinggi)", !!rect && rect.w > 0 && rect.h > 0, JSON.stringify(rect));

  // Keyboard dulu (geseran kecil, aman dari tepi): fokus gizmo, panah kanan beberapa kali.
  const fr1 = await frameOf();
  await fr1.locator("#lc-gz").focus();
  const beforeKey = Number(await offX());
  for (let i = 0; i < 5; i++) await fr1.locator("#lc-gz").press("ArrowRight");
  await p.waitForTimeout(250);
  const afterKey = Number(await offX());
  ok("panah kanan menggeser Offset X", afterKey > beforeKey, JSON.stringify({ beforeKey, afterKey }));

  // Resize: tarik titik sudut untuk menambah lebar. Masih dekat kiri atas, jadi ruang tumbuh cukup.
  rect = await gizmoRects();
  const widthBefore = Number(await widthOf());
  await p.mouse.move(rect.handle.x, rect.handle.y);
  await p.mouse.down();
  await p.mouse.move(rect.handle.x + 30, rect.handle.y + 30, { steps: 8 });
  await p.mouse.up();
  await p.waitForTimeout(250);
  const widthAfter = Number(await widthOf());
  ok("resize menambah Lebar", widthAfter > widthBefore, JSON.stringify({ widthBefore, widthAfter }));

  // Drag: geser gizmo ~30px ke kanan-bawah. Dilakukan terakhir karena boleh mendekati tepi.
  rect = await gizmoRects();
  const beforeDrag = { x: await offX(), y: await offY() };
  await p.mouse.move(rect.center.x, rect.center.y);
  await p.mouse.down();
  await p.mouse.move(rect.center.x + 30, rect.center.y + 20, { steps: 8 });
  await p.mouse.up();
  await p.waitForTimeout(250);
  const afterDrag = { x: await offX(), y: await offY() };
  ok("drag mengubah Offset X/Y di Properties", afterDrag.x !== beforeDrag.x || afterDrag.y !== beforeDrag.y, JSON.stringify({ beforeDrag, afterDrag }));

  // Batas: nilai tidak pernah melebihi rentang skema (pin: width 8..400, offset -100..800).
  ok("Offset X tidak melebihi batas skema", afterKey <= 800 && afterKey >= -100, afterKey);
  ok("Lebar tidak melebihi batas skema", widthAfter <= 400, widthAfter);

  // Escape menutup mode atur, gizmo hilang.
  await fr1.locator("#lc-gz").press("Escape");
  await p.waitForTimeout(250);
  ok("Escape menutup mode atur di canvas", !!(await noGizmo()));
  ok("tombol kembali ke Atur di canvas", await props.getByRole("button", { name: "Atur di canvas" }).isVisible());

  // CSS akhirnya benar-benar membawa offset dan lebar yang baru (bukan cuma tampilan Properties).
  const css1 = await code();
  ok("CSS memuat lebar image pin yang baru", new RegExp(`${widthAfter}px`).test(css1) || /vw/.test(css1), widthAfter);

  // ---------- 2. Tombol Selesai di banner mengakhiri mode atur ----------
  await props.getByRole("button", { name: "Atur di canvas" }).click();
  ok("gizmo muncul lagi", !!(await waitGizmo()));
  await p.getByRole("button", { name: "Selesai", exact: true }).click();
  await p.waitForTimeout(250);
  ok("tombol Selesai di banner menutup mode atur", !!(await noGizmo()));

  // ---------- 3. Gambar panel: atur di canvas juga bekerja ----------
  await p.getByRole("tab", { name: "Properties" }).click().catch(() => {});
  await layerBtn(/^Panel/).click();
  await props.getByRole("button", { name: "Gambar di depan pesan" }).click();
  await props.locator('input[type="file"]').first().setInputFiles(FX("frame.png"));
  await p.waitForTimeout(500);
  await props.getByRole("button", { name: "Atur di canvas" }).click();
  ok("gizmo gambar panel muncul", !!(await waitGizmo()));
  const panelWidthBefore = Number(await props.getByLabel("Lebar").inputValue());
  const prect = await gizmoRects();
  await p.mouse.move(prect.handle.x, prect.handle.y);
  await p.mouse.down();
  await p.mouse.move(prect.handle.x + 40, prect.handle.y + 40, { steps: 8 });
  await p.mouse.up();
  await p.waitForTimeout(250);
  const panelWidthAfter = Number(await props.getByLabel("Lebar").inputValue());
  ok("resize gambar panel menambah Lebar", panelWidthAfter > panelWidthBefore, JSON.stringify({ panelWidthBefore, panelWidthAfter }));
  await props.getByRole("button", { name: "Selesai mengatur" }).click();
  await p.waitForTimeout(200);

  // ---------- 4. Segmen: canvas hanya menampilkan satu peran, ganti segmen mengganti perannya ----------
  await p.getByRole("tab", { name: "Layers" }).click();
  await layerBtn(/Message text$/).click();
  const seg = (n) => p.getByRole("group", { name: "Segmen pesan yang diedit" }).getByRole("button", { name: n, exact: true });
  await seg("Owner").click();
  await p.waitForTimeout(500);
  ok("tombol Fokus lama sudah tidak ada", (await p.getByRole("button", { name: /^Fokus/ }).count()) === 0);
  const kindsOwner = await roleAttrs();
  ok("segmen Owner hanya menampilkan pesan owner", kindsOwner.length > 0 && new Set(kindsOwner).size === 1, JSON.stringify(kindsOwner));
  await seg("Moderator").click();
  await p.waitForTimeout(600);
  const kindsMod = await roleAttrs();
  ok("segmen Moderator menggantikan owner", kindsMod.length > 0 && new Set(kindsMod).size === 1 && kindsMod[0] !== kindsOwner[0], JSON.stringify({ kindsOwner, kindsMod }));

  // ---------- 5. Klik bubble Member di preview memilih tab peran Member ----------
  await p.getByRole("button", { name: "Member", exact: true }).click();
  await p.waitForTimeout(300);
  const box = await screenRect(p, 'yt-live-chat-text-message-renderer[author-type="member"] #content');
  await p.mouse.click(box.x + 5, box.y + 5);
  await p.waitForTimeout(300);
  ok("klik bubble Member membuka Properties Bubble", (await props.locator("h2").first().textContent())?.trim() === "Bubble");
  ok("tab peran ikut berpindah ke Member", await props.getByRole("radio", { name: "Member", exact: true }).isChecked());

  // Memilih Bubble lewat Layers (tanpa info peran) kembali ke Default, tidak diam-diam memakai Member.
  await p.getByRole("tab", { name: "Layers" }).click();
  await layerBtn(/^Bubble/).click();
  await p.waitForTimeout(200);
  ok("memilih Bubble lewat Layers kembali ke tab Default", await props.getByRole("radio", { name: "Default", exact: true }).isChecked());

  // ---------- 6. Penggaris: tarik garis, gambar menempel; menu layer di canvas ----------
  await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: "load" });
  await p.waitForTimeout(600);
  await p.getByRole("tab", { name: "Layers" }).click();
  await layerBtn(/^Panel/).click();
  await props.getByRole("button", { name: "Gambar di depan pesan" }).click();
  await props.locator('input[type="file"]').first().setInputFiles(FX("logo.png"));
  await p.waitForTimeout(600);

  const v = await view(p);
  const canvasH = await p.locator('iframe[title^="Preview chat"]').evaluate((f) => f.offsetHeight);
  const ruler = await p.getByTestId("ruler-top").boundingBox();
  await p.mouse.move(ruler.x + ruler.width / 2, ruler.y + ruler.height / 2);
  await p.mouse.down();
  await p.mouse.move(ruler.x + ruler.width / 2, v.y + canvasH * v.s * 0.5, { steps: 8 });
  await p.mouse.up();
  const line = p.getByRole("separator", { name: /^Garis panduan mendatar/ });
  ok("menarik dari penggaris atas membuat garis mendatar", (await line.count()) === 1);
  const guide = Number(await line.getAttribute("aria-valuenow"));

  await props.getByRole("button", { name: "Atur di canvas" }).click();
  await waitGizmo();
  await p.waitForTimeout(300);
  /** Kotak gizmo dalam px canvas. */
  const gzCanvas = async () => (await frameOf()).evaluate(() => { const r = document.getElementById("lc-gz").getBoundingClientRect(); return { top: r.top, bottom: r.bottom, w: r.width }; });
  // Faktor skala otomatis yang sebenarnya: lebar gambar di canvas dibagi Lebar desain.
  const factor = (await gzCanvas()).w / Number(await props.getByLabel("Lebar").inputValue());
  const tol = factor / 2 + 0.01;
  /** Seret gambar sampai tepinya 4 px layar dari garis, lalu lepas. */
  async function dragToGuide(edge) {
    const from = await gizmoRects();
    const dy = (guide - (await gzCanvas())[edge]) * v.s + 4;
    await p.mouse.move(from.center.x, from.center.y);
    await p.mouse.down();
    await p.mouse.move(from.center.x, from.center.y + dy, { steps: 10 });
    await p.waitForTimeout(150);
    const labels = await p.getByTestId("gap-label").count();
    await p.mouse.up();
    await p.waitForTimeout(250);
    return { labels, off: Math.abs((await gzCanvas())[edge] - guide) };
  }
  const top = await dragToGuide("top");
  ok("jarak ke 4 tepi tampil saat menggeser", top.labels === 4, top.labels);
  ok("tepi atas gambar menempel ke garis (selisih <= s/2 px canvas)", top.off <= tol && top.off <= 2, JSON.stringify({ guide, off: top.off, factor }));
  const bottom = await dragToGuide("bottom");
  ok("tepi bawah gambar menempel ke garis", bottom.off <= tol && bottom.off <= 2, JSON.stringify({ guide, off: bottom.off, factor }));

  // Tepi bawah di garis: pegangan ubah ukuran tertimpa area tangkap garis (8 px). Harus tetap bisa ditangkap.
  const { handle } = await gizmoRects();
  const hit = (dy) => p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === "IFRAME", [handle.x, handle.y + dy]);
  console.log("     pegangan di garis: tengah " + (await hit(0) ? "bisa" : "TERTUTUP GARIS") + ", 6 px di atas tengah " + (await hit(-6) ? "bisa" : "tertutup"));
  const w0 = Number(await props.getByLabel("Lebar").inputValue());
  await p.mouse.move(handle.x, handle.y - 6);
  await p.mouse.down();
  await p.mouse.move(handle.x + 30, handle.y + 20, { steps: 8 });
  await p.mouse.up();
  await p.waitForTimeout(250);
  ok("pegangan ubah ukuran masih bisa ditangkap setelah menempel ke garis", Number(await props.getByLabel("Lebar").inputValue()) > w0 && Number(await line.getAttribute("aria-valuenow")) === guide, JSON.stringify({ w0, guide }));

  const menu = p.getByRole("menu", { name: "Menu layer" });
  await (await frameOf()).locator("#lc-gz").focus();
  await p.keyboard.press("Shift+F10");
  await p.waitForTimeout(300);
  ok("Shift+F10 pada gambar di canvas membuka menu", await menu.isVisible());
  await p.keyboard.press("Escape");
  await p.waitForTimeout(200);
  ok("Escape menutup menu tanpa mengakhiri atur gambar", !(await menu.isVisible()) && (await props.getByRole("button", { name: "Selesai mengatur" }).isVisible()));
  // Dicatat relatif terhadap iframe, karena canvas bergeser saat banner atur gambar hilang.
  const at = (await gizmoRects()).center, v1 = await view(p);
  await props.getByRole("button", { name: "Selesai mengatur" }).click();
  await p.waitForTimeout(300);

  // Slot CSS pertama gambar belakang adalah renderer::before, gambar depan renderer::after.
  const slot = async (s) => new RegExp(`renderer::${s}[^{]*\\{[^}]*position: fixed`).test(await code());
  const wasFront = (await slot("after")) && !(await slot("before"));
  const v2 = await view(p);
  await p.mouse.click(at.x - v1.x + v2.x, at.y - v1.y + v2.y, { button: "right" });
  await p.waitForTimeout(300);
  ok("klik kanan gambar membuka menu layer", await menu.isVisible());
  await menu.getByRole("menuitem", { name: "Ke belakang panel" }).click();
  await p.waitForTimeout(300);
  ok("Ke belakang panel memindah gambar ke lapisan belakang", wasFront && (await slot("before")) && !(await slot("after")), JSON.stringify({ wasFront }));

  ok("tidak ada page error sepanjang uji", pageErrors.length === 0, pageErrors.join(" | "));

  await browser.close();
  const fails = results.filter((r) => !r.pass);
  console.log(`${results.length - fails.length}/${results.length} lulus`);
  if (fails.length) process.exit(1);
})().catch((e) => {
  console.log("SKRIP BERHENTI:", e.message || e);
  process.exit(1);
});
