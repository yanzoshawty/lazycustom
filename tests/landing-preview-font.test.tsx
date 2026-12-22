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

  it("srcdoc iframe landing tidak menyebut fonts.googleapis.com, juga saat font situs tidak terbaca", async () => {
    const { container } = render(<LivePreview design={demoDesign()} title="uji" />);
    await waitFor(() => expect(container.querySelector("iframe")).not.toBeNull());
    const doc = container.querySelector("iframe")!.getAttribute("srcdoc")!;
    expect(doc).toContain("yt-live-chat");
    expect(doc).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/);
  });
});
