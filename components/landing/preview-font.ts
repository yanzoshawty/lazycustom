import { FONTS, type FontId } from "@/lib/fonts";

/**
 * Landing tidak boleh menghubungi Google Fonts (alamat IP pengunjung). CSS template dimulai dengan @import
 * Google Fonts untuk OBS; di preview landing baris itu dilepas dan nama keluarga font template dipetakan ke
 * Hanken Grotesk yang sudah dimuat next/font/local di halaman ini, sebagai data URI karena iframe bersandbox
 * (origin null) tidak lolos CORS untuk file font milik situs.
 */
export function landingPreviewCss(css: string, font: FontId, faceDataUrl: string | null): string {
  const stripped = css.replace(/^@import url\("https:\/\/fonts\.googleapis\.com\/[^"]*"\);\n*/m, "");
  const family = FONTS[font].google;
  if (!family || !faceDataUrl) return stripped;
  return `@font-face {\n  font-family: ${JSON.stringify(family)};\n  src: url("${faceDataUrl}") format("woff2");\n  font-weight: 100 900;\n  font-display: block;\n}\n\n${stripped}`;
}

let face: Promise<string | null> | null = null;

/** File Hanken dari @font-face next/font di dokumen ini (sudah di cache browser), dibaca jadi data URI. */
export function landingFace(): Promise<string | null> {
  face ??= (async () => {
    try {
      let url: URL | null = null;
      for (const sheet of Array.from(document.styleSheets)) {
        let rules: CSSRuleList;
        try {
          rules = sheet.cssRules;
        } catch {
          continue; // stylesheet lintas origin (misalnya dari ekstensi) tidak bisa dibaca
        }
        for (const r of Array.from(rules)) {
          // Keluarga "... Fallback" dari next/font hanya local(Arial), tanpa url: dilewati.
          const s = r instanceof CSSFontFaceRule && /hanken/i.test(r.style.getPropertyValue("font-family")) ? r.style.getPropertyValue("src") : "";
          const rel = s.match(/url\("?([^")]+)"?\)/)?.[1];
          // Path di stylesheet relatif terhadap berkas CSS-nya (../media/...).
          if (rel) url = new URL(rel, sheet.href ?? location.href);
        }
      }
      if (!url || url.origin !== location.origin || !/^\/_next\/static\/media\/[\w.-]+\.woff2$/.test(url.pathname)) return null;
      const res = await fetch(url);
      if (!res.ok) return null;
      const blob = await res.blob();
      const data = await new Promise<string>((ok, fail) => {
        const fr = new FileReader();
        fr.onload = () => ok(String(fr.result));
        fr.onerror = () => fail(fr.error);
        fr.readAsDataURL(blob);
      });
      // Hanya data URI base64 biasa yang boleh masuk CSS (tanpa tanda kutip atau kurung).
      return /^data:[\w/.+-]*;base64,[A-Za-z0-9+/=]+$/.test(data) ? data.replace(/^data:[^;]*;/, "data:font/woff2;") : null;
    } catch {
      return null;
    }
  })();
  return face;
}
