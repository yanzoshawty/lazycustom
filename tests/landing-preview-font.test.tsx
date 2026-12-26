import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { generateCss } from "@/lib/design/css";
import { demoDesign } from "@/components/landing/demo-design";
import { LivePreview } from "@/components/landing/LivePreview";
import { landingPreviewCss } from "@/components/landing/preview-font";

describe("preview landing tanpa Google Fonts", () => {
  it("CSS template untuk OBS tetap memuat @import Google Fonts", () => {
    expect(generateCss(demoDesign())).toContain("fonts.googleapis.com");
  });

  it("@import dilepas dan keluarga font template dipetakan ke font situs sebagai data URI", () => {
    const d = demoDesign();
    const css = landingPreviewCss(generateCss(d), d.font, "data:font/woff2;base64,AAAA");
    expect(css).not.toMatch(/googleapis|gstatic|@import/);
    expect(css).toMatch(/^@font-face \{\n  font-family: "DM Sans";\n  src: url\("data:font\/woff2;base64,AAAA"\)/);
  });

  it("landingFace mencari @font-face /hanken/i: nama const next/font di app/layout.tsx (asal nama keluarga) tetap memuat 'hanken'", () => {
    const page = readFileSync(resolve(__dirname, "../app/layout.tsx"), "utf8");
    const m = page.match(/const\s+(\w+)\s*=\s*localFont\(\{\s*src:\s*"[^"]*hanken-grotesk[^"]*"/);
    expect(m, "Hanken dimuat lewat localFont di app/layout.tsx").not.toBeNull();
    // next/font memberi nama keluarga dari nama variabel; ganti nama const = preview landing diam-diam kembali ke font cadangan.
    expect(m![1]).toMatch(/hanken/i);
  });

  it("srcdoc iframe landing tidak menyebut fonts.googleapis.com, juga saat font situs tidak terbaca", async () => {
    const { container } = render(<LivePreview design={demoDesign()} title="uji" />);
    await waitFor(() => expect(container.querySelector("iframe")).not.toBeNull());
    const doc = container.querySelector("iframe")!.getAttribute("srcdoc")!;
    expect(doc).toContain("yt-live-chat");
    expect(doc, "chat di landing tetap mengalir, bukan satu pesan seperti di editor").toContain('"sim":true');
    expect(doc).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/);
  });
});
