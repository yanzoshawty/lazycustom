// Koordinat layar untuk isi iframe preview. Canvas dirender pada piksel aslinya lalu diperkecil dengan CSS transform,
// dan boundingBox() serta click() Playwright mengabaikan skala itu untuk elemen di dalam iframe.
const FRAME = 'iframe[title^="Preview chat"]';

/** Pojok iframe di layar, skala s (piksel layar per piksel canvas), dan k (piksel layar per piksel desain, lebar acuan 400). */
const view = (p) =>
  p.locator(FRAME).evaluate((f) => {
    const r = f.getBoundingClientRect();
    return { x: r.x, y: r.y, s: r.width / f.offsetWidth, k: r.width / 400 };
  });

/** Kotak layar dari elemen terakhir yang cocok di dalam preview. */
async function screenRect(p, selector, firstLine = false) {
  const v = await view(p);
  const fr = await (await p.locator(FRAME).elementHandle()).contentFrame();
  const r = await fr.evaluate(([s, first]) => { const e = [...document.querySelectorAll(s)].pop(); if (!e) return null; const b = first ? e.getClientRects()[0] : e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }, [selector, firstLine]);
  if (!r) throw new Error("tidak ada di preview: " + selector);
  return { x: v.x + r.x * v.s, y: v.y + r.y * v.s, w: r.w * v.s, h: r.h * v.s };
}

/** Titik tengah elemen di layar (baris pertama untuk teks yang turun baris, karena tengah kotaknya bisa jatuh di celah), untuk mouse.click atau touchscreen.tap. */
async function screenCenter(p, selector) {
  const r = await screenRect(p, selector, true);
  return [r.x + r.w / 2, r.y + r.h / 2];
}

module.exports = { view, screenRect, screenCenter };
