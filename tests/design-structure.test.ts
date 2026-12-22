import postcss from "postcss";
import { describe, expect, it } from "vitest";
import { artUrl, familyArts, withArtFamily } from "@/lib/design/art";
import { generateCss } from "@/lib/design/css";
import { ART_IDS, LEGACY_TEMPLATE_IDS, decorationSlotTaken, parseDesign, type Decoration, type Design } from "@/lib/design/model";
import { designFromTemplate, templateForLink, TEMPLATES } from "@/lib/design/templates";
import { decodeDesign, encodeDesign } from "@/lib/design/share";
import { LEGACY_CRYSTAL_SHARE } from "./legacy-share";
import { RING, ringedDesign } from "./ringed-design";

const base = (): Design => {
  const d = ringedDesign();
  d.row.autoScale = false;
  return d;
};
const section = (css: string, name: string) => css.split(`/* ${name} */`)[1]?.split("\n\n/* ")[0] ?? "";
const TAIL: Decoration = { id: "tail-aaaa", kind: "tail", side: "left", size: 12, offset: 10 };
const ART: Decoration = { id: "art-aaaa", kind: "art", art: "cat-ginger", anchor: "top-right", size: 44, offsetX: 16, offsetY: -24 };
const NOTCH: Decoration = { id: "notch-aaaa", kind: "notch", size: 7, at: 30, color: "#9A9A9A" };

describe("dekorasi struktur", () => {
  it("bevel menjadi dua bayangan inset terang dan gelap", () => {
    const d = base();
    d.bubble.decorations = [{ id: "bevel-aaaa", kind: "bevel", light: "#FFFFFF", dark: "#555555", width: 3 }];
    expect(generateCss(d)).toMatch(/#content \{[^}]*box-shadow: inset 3px 3px 0 #FFFFFF, inset -3px -3px 0 #555555/);
  });

  it("gigitan tiket memakai mask di dua sisi dan garis sobek di ketinggian yang sama", () => {
    const d = base();
    d.bubble.decorations = [NOTCH];
    const css = generateCss(d);
    expect(css).toMatch(/#content \{[^}]*-webkit-mask: radial-gradient\(circle at 0 30px, transparent 7px, #000 7\.5px\) left \/ 51% 100% no-repeat, radial-gradient\(circle at 100% 30px/);
    expect(css).toMatch(/#content \{[^}]*background-position: 0 29px/);
  });

  it("peran tanpa gigitan mematikan mask milik bubble utama", () => {
    const d = base();
    d.bubble.decorations = [NOTCH];
    d.roleBubbles.owner = { surface: { ...d.bubble, decorations: [] }, textColor: null };
    expect(section(generateCss(d), "Bubble per peran")).toMatch(/\[author-type="owner"\] #content \{[^}]*mask: none/);
  });

  it("ekor balon digambar di ::before dengan garis bubble di dua sisi luar", () => {
    const d = base();
    d.bubble.decorations = [TAIL];
    d.bubble.borderWidth = 3;
    d.bubble.borderColor = "#111111";
    const before = generateCss(d).match(/#content::before \{[^}]*\}/)![0];
    expect(before).toContain("transform: rotate(45deg)");
    expect(before).toContain("left: -9px");
    expect(before).toContain("border-left: 3px solid #111111");
    expect(before).toContain("border-bottom: 3px solid #111111");
    expect(before).toContain("z-index: -1");
  });

  it("ekor tidak menimpa gradient border yang memakai slot yang sama", () => {
    const d = base();
    d.bubble.decorations = [RING, TAIL];
    const css = generateCss(d);
    expect(css).toMatch(/#content::before \{[^}]*mask-composite/);
    expect(css).not.toMatch(/#content::before \{[^}]*rotate\(45deg\)/);
  });

  it("peran tanpa ekor menyembunyikan ekor bubble utama", () => {
    const d = base();
    d.bubble.decorations = [TAIL];
    d.roleBubbles.member = { surface: { ...d.bubble, decorations: [] }, textColor: null };
    expect(section(generateCss(d), "Bubble per peran")).toMatch(/\[author-type="member"\] #content::before \{[^}]*display: none/);
  });

  it("art bawaan di ::after sebagai SVG data URI, posisi dinolkan dulu lalu dipasang", () => {
    const d = base();
    d.bubble.decorations = [ART];
    const after = generateCss(d).match(/#content::after \{[^}]*\}/)![0];
    expect(after).toContain('background: url("data:image/svg+xml,');
    expect(after).toMatch(/left: auto[^}]*right: 16px/);
    expect(after).toMatch(/top: -24px/);
    expect(() => postcss.parse(generateCss(d))).not.toThrow();
  });

  it.each(ART_IDS)("art %s: data URI tanpa karakter yang bisa memutus url() atau string", (id) => {
    const url = artUrl(id);
    expect(url.startsWith("data:image/svg+xml,")).toBe(true);
    expect(url).not.toMatch(/["'()\s\\<>]/);
    // Skala otomatis melewati isi url(): tidak ada angka px di dalam SVG.
    expect(decodeURIComponent(url)).not.toMatch(/\dpx/);
    expect(url.length, "ukuran data URI").toBeLessThan(3500);
  });

  it.each(ART_IDS)("art %s: CSS ekspor sah dan tanpa fitur yang tidak didukung OBS", (id) => {
    const d = base();
    d.bubble.decorations = [{ ...ART, art: id }];
    const css = generateCss(d);
    expect(() => postcss.parse(css)).not.toThrow();
    expect(css).toContain(artUrl(id));
    for (const re of [/color-mix\(/, /:has\(/, /@layer/, /@container/, /backdrop-filter/, /\bNaN\b/, /undefined/]) expect(css).not.toMatch(re);
  });

  // Baris nama ada di dalam display: contents (urutan bagian), jadi tidak bisa diberi ruang: kucing harus duduk di atas bubble.
  it("template Maskot: maskot hanya menempel cakarnya di tepi atas dan tidak menimpa bubble di atasnya", () => {
    const d = TEMPLATES.find((x) => x.id === "mascot")!.design;
    const arts = [d.bubble, ...Object.values(d.roleBubbles).map((o) => o?.surface)].flatMap((s) => s?.decorations.filter((x) => x.kind === "art") ?? []);
    expect(arts.length).toBeGreaterThanOrEqual(4);
    for (const a of arts) {
      if (a.kind !== "art") continue;
      expect(a.anchor.startsWith("top")).toBe(true);
      expect(a.offsetY + a.size, "bagian maskot di dalam bubble").toBeLessThanOrEqual(8);
      expect(-a.offsetY - d.row.gap, "tumpang tindih dengan bubble sebelumnya").toBeLessThanOrEqual(4);
    }
  });

  it("skala otomatis tidak menyentuh isi art", () => {
    const d = base();
    d.row.autoScale = true;
    d.bubble.decorations = [ART];
    const css = generateCss(d);
    expect(css).toContain(artUrl("cat-ginger"));
  });

  // Aturan pseudo bubble peran menumpuk di atas milik bubble utama: jenis yang berbeda harus menolkan sisa jenis lain.
  const roleRule = (css: string, role: string, pseudo: string) => section(css, "Bubble per peran").match(new RegExp(`\\[author-type="${role}"\\] #content${pseudo} \\{[^}]*\\}`))![0];
  it("ekor di bubble utama, ring di bubble peran: ring tidak mewarisi ukuran, putaran, dan garis ekor", () => {
    const d = base();
    d.bubble.decorations = [TAIL];
    d.roleBubbles.moderator = { surface: { ...d.bubble, decorations: [RING] }, textColor: null };
    const r = roleRule(generateCss(d), "moderator", "::before");
    for (const s of ["width: auto", "height: auto", "transform: none", "border: 0", "mask-composite"]) expect(r).toContain(s);
  });

  it("ring di bubble utama, ekor di bubble peran: ekor tidak berlubang oleh mask dan padding ring", () => {
    const d = base();
    d.bubble.decorations = [RING];
    d.roleBubbles.moderator = { surface: { ...d.bubble, decorations: [TAIL] }, textColor: null };
    const r = roleRule(generateCss(d), "moderator", "::before");
    for (const s of ["padding: 0", "-webkit-mask: none", "mask: none", "rotate(45deg)"]) expect(r).toContain(s);
  });

  it("art di bubble utama, gambar di bubble peran: gambar mengisi bubble, bukan kotak art", () => {
    const d = base();
    d.bubble.decorations = [ART];
    const image: Decoration = { id: "image-aaaa", kind: "image", url: "https://example.com/a.png", fit: "cover", position: "center", opacity: 50 };
    d.roleBubbles.moderator = { surface: { ...d.bubble, decorations: [image] }, textColor: null };
    const r = roleRule(generateCss(d), "moderator", "::after");
    for (const s of ["width: auto", "height: auto", "transform: none", "top: 0", "left: 0", 'background-image: url("https://example.com/a.png")']) expect(r).toContain(s);
  });

  it("slot pseudo-element: ring dan ekor berbagi ::before, gambar dan art berbagi ::after", () => {
    expect(decorationSlotTaken("tail", [RING])).toBe(true);
    expect(decorationSlotTaken("gradient-border", [TAIL])).toBe(true);
    expect(decorationSlotTaken("art", [{ id: "image-aaaa", kind: "image", url: "", fit: "cover", position: "center", opacity: 50 } as Decoration])).toBe(true);
    expect(decorationSlotTaken("art", [RING, TAIL])).toBe(false);
    expect(decorationSlotTaken("glow", [RING, TAIL, ART])).toBe(false);
  });
});

describe("nama sebagai blok dan bubble miring", () => {
  it("mode none dan tilt 0 tidak menulis bagian apa pun", () => {
    const css = generateCss(base());
    expect(css).not.toContain("Nama sebagai tab");
    expect(css).not.toContain("Bubble miring");
  });

  it("mode bebas mengabaikan blok nama", () => {
    const d = base();
    d.nameStyle.tab.mode = "tab";
    d.message.layout = "free";
    expect(generateCss(d)).not.toContain("Nama sebagai tab");
  });

  it("title bar: baris pertama bubble tanpa padding atas, jam di bawahnya diberi jarak, juga untuk bubble peran", () => {
    const d = base();
    d.nameStyle.tab = { mode: "bar", text: "#FFFFFF", radius: 0 };
    d.nameStyle.size = 100;
    d.timestamp.show = true;
    const c = section(generateCss(d), "Nama sebagai tab");
    expect(c).toMatch(/#content,\nyt-live-chat-text-message-renderer\[author-type\] #content \{[^}]*padding-top: 0/);
    expect(c).toMatch(/#timestamp \{[^}]*margin-top: 7px/);
  });

  it.each(["tab", "bar", "tape"] as const)("blok nama %s: nama panjang dipotong ellipsis di dalam bubble, bubble punya lebar minimum", (mode) => {
    const d = base();
    d.nameStyle.tab = { mode, text: "#FFFFFF", radius: 4 };
    const c = section(generateCss(d), "Nama sebagai tab");
    const name = c.match(/#author-name \{[^}]*\}/)![0];
    expect(name).toContain("overflow: hidden");
    expect(name).toContain("text-overflow: ellipsis");
    expect(name).toContain("box-sizing: border-box");
    const holder = mode === "bar" ? name : c.match(/yt-live-chat-author-chip \{[^}]*\}/)![0];
    expect(holder).toMatch(mode === "bar" ? /max-width: calc\(100% - 3\.5em\)/ : /max-width: calc\(100% - \d+px\)/);
    expect(c).toMatch(/#content,\nyt-live-chat-text-message-renderer\[author-type\] #content \{[^}]*min-width: 10em/);
  });

  it("selotip miring dan bubble turun memberi ruang", () => {
    const d = base();
    d.nameStyle.tab = { mode: "tape", text: "#222222", radius: 1 };
    const c = section(generateCss(d), "Nama sebagai tab");
    expect(c).toMatch(/yt-live-chat-author-chip \{[^}]*transform: rotate\(-2deg\)/);
    expect(c).toMatch(/margin-top: 0\.6em/);
  });

  it("tilt tidak bergantung pada urutan baris: tidak ada nth-child, dan membuang pesan pertama tidak mengubah miring yang lain", () => {
    const d = designFromTemplate("sticky");
    d.row.autoScale = false;
    const css = generateCss(d);
    expect(css).not.toMatch(/nth-|first-child|last-child/);
    const host = document.createElement("div");
    host.innerHTML = '<style></style>' + Array.from({ length: 5 }, (_, i) => `<yt-live-chat-text-message-renderer id="m${i}"><div id="content">x</div></yt-live-chat-text-message-renderer>`).join("");
    host.querySelector("style")!.textContent = css;
    document.body.append(host);
    const tilt = () => [...host.querySelectorAll("yt-live-chat-text-message-renderer")].map((r) => [r.id, getComputedStyle(r.querySelector("#content")!).transform]);
    const before = tilt();
    expect(before.every(([, t]) => t === "rotate(-2deg)"), "setiap catatan miring").toBe(true);
    host.querySelector("#m0")!.remove();
    expect(tilt()).toEqual(before.slice(1));
    host.remove();
  });

  it.each(["float", "shake"] as const)("bubble miring dengan %s: transform miring tanpa !important, keyframes bubble memuat rotate", (kind) => {
    const d = designFromTemplate("sticky");
    d.row.autoScale = false;
    d.effects = [{ id: `fx-${kind}-1`, kind, speed: 5, intensity: 5 }];
    const css = generateCss(d);
    const tilt = section(css, "Bubble miring");
    expect(tilt).toMatch(/#content \{\n  transform: rotate\(-2deg\);/);
    expect(tilt).not.toMatch(/transform: rotate[^;]*!important/);
    const frames = css.match(new RegExp(`@keyframes lc-fx-${kind}-0-tilt \\{[\\s\\S]*?\\n\\}`))![0];
    const steps = frames.match(/transform: [^;]+;/g)!;
    expect(steps.length).toBeGreaterThan(1);
    for (const s of steps) expect(s).toMatch(/translate[XY]\([^)]*\) rotate\(-2deg\);/);
    // Bubble chat memakai keyframes miring, kartu Super Chat tetap keyframes biasa tanpa rotate.
    expect(css).toMatch(new RegExp(`text-message-renderer #content \\{\\n  animation: lc-fx-${kind}-0-tilt `));
    expect(css).toMatch(new RegExp(`paid-message-renderer #card \\{\\n  animation: lc-fx-${kind}-0 `));
    expect(css.match(new RegExp(`@keyframes lc-fx-${kind}-0 \\{[\\s\\S]*?\\n\\}`))![0]).not.toContain("rotate");
    expect(() => postcss.parse(css)).not.toThrow();
  });

  it("bubble miring diberi ruang lebar supaya sudutnya tidak keluar panel", () => {
    const d = designFromTemplate("sticky");
    d.row.autoScale = false;
    expect(section(generateCss(d), "Bubble miring")).toContain(`max-width: calc(${d.row.maxWidth}% - 0.105em) !important`);
  });

  it("tab dan selotip tetap terlihat saat bubble berbentuk atau bergigitan; title bar tidak perlu", () => {
    for (const [mode, expected] of [["tab", true], ["tape", true], ["bar", false]] as const) {
      for (const make of [(d: Design) => (d.bubble.shape = "chamfer"), (d: Design) => (d.bubble.decorations = [NOTCH])]) {
        const d = base();
        d.bubble.show = true;
        make(d);
        d.nameStyle.tab = { mode, text: "#FFFFFF", radius: 4 };
        const c = section(generateCss(d), "Nama sebagai tab");
        const reset = /#content \{[^}]*clip-path: none[^;]*;[^}]*mask: none/.test(c);
        expect(reset, mode).toBe(expected);
      }
    }
  });

  it("tepi teks mati: blok nama tidak menulis text-shadow", () => {
    const d = base();
    d.edge = "none";
    d.nameStyle.tab.mode = "tab";
    expect(generateCss(d)).not.toContain("text-shadow");
  });
});

describe("kompatibilitas template lama", () => {
  it("desain tersimpan dengan id template lama tetap terbaca sebagai custom, isinya utuh", () => {
    for (const old of Object.keys(LEGACY_TEMPLATE_IDS)) {
      const raw = JSON.parse(JSON.stringify(designFromTemplate("crystal")));
      raw.templateId = old;
      const r = parseDesign(raw);
      expect(r.ok, old).toBe(true);
      if (r.ok) expect(r.design.templateId).toBe("custom");
    }
  });

  it("desain v2 lama tanpa field baru mendapat nilai bawaan", () => {
    const raw = JSON.parse(JSON.stringify(designFromTemplate("plain")));
    delete raw.nameStyle.tab;
    delete raw.bubble.tilt;
    raw.timestamp.size = 75;
    const r = parseDesign(raw);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.design.nameStyle.tab.mode).toBe("none");
      expect(r.design.bubble.tilt).toBe(0);
      // Dibuat sebelum desain ulang: label "plain" lama tidak dipertahankan.
      expect(r.design.templateId).toBe("custom");
    }
  });

  it("id template yang tidak pernah ada tetap ditolak", () => {
    const raw = JSON.parse(JSON.stringify(designFromTemplate("plain")));
    raw.templateId = "toString";
    expect(parseDesign(raw).ok).toBe(false);
  });

  it("?template= lama diarahkan ke padanan yang ada, id sekarang ke dirinya, id asing ke null", () => {
    for (const [old, next] of Object.entries(LEGACY_TEMPLATE_IDS)) {
      expect(TEMPLATES.some((t) => t.id === next), old).toBe(true);
      expect(templateForLink(old)?.id).toBe(next);
    }
    for (const t of TEMPLATES) expect(templateForLink(t.id)?.id).toBe(t.id);
    expect(templateForLink("tidak-ada")).toBeNull();
    expect(templateForLink("constructor")).toBeNull();
  });

  it("link Share dengan art kucing lama (cat-ginger, ukuran 44) tetap terbuka dan memakai gambar baru", async () => {
    const old = designFromTemplate("mascot", "Kucing lama");
    old.bubble.decorations = old.bubble.decorations.map((x) => (x.kind === "art" ? { ...x, art: "cat-ginger", size: 44, offsetY: -38 } : x));
    const r = await decodeDesign(await encodeDesign(old));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const a = r.design.bubble.decorations.find((x) => x.kind === "art");
    expect(a && a.kind === "art" && [a.art, a.size]).toEqual(["cat-ginger", 44]);
    expect(generateCss(r.design)).toContain(artUrl("cat-ginger"));
  });

  it("ganti keluarga maskot: tiap bubble peran mendapat art perannya, dekorasi lain tidak berubah", () => {
    const d = withArtFamily(designFromTemplate("mascot", "x"), "gecko");
    const artOf = (s?: { decorations: Decoration[] }) => s?.decorations.find((x) => x.kind === "art");
    const arts = [d.bubble, d.roleBubbles.member?.surface, d.roleBubbles.moderator?.surface, d.roleBubbles.owner?.surface].map((s) => {
      const a = artOf(s);
      return a && a.kind === "art" ? a.art : null;
    });
    expect(arts).toEqual(Object.values(familyArts("gecko")));
    expect(d.bubble.decorations.map((x) => x.kind)).toEqual(designFromTemplate("mascot", "x").bubble.decorations.map((x) => x.kind));
    expect(Object.values(familyArts("cat"))).toEqual(["cat-ginger", "cat-calico", "cat-gray", "cat-crown"]);
  });

  it("link Share asli dari Crystal lama tetap terbuka sebagai custom dengan ring dan glow-nya", async () => {
    const r = await decodeDesign(LEGACY_CRYSTAL_SHARE);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.design.templateId).toBe("custom");
    expect(r.design.name).toBe("Crystal lama");
    expect(r.design.bubble.decorations.map((x) => x.kind)).toEqual(expect.arrayContaining(["gradient-border", "glow"]));
    expect(r.design.nameStyle.tab.mode).toBe("none");
    const css = generateCss(r.design);
    expect(() => postcss.parse(css)).not.toThrow();
    expect(css).toMatch(/#content::before \{[^}]*linear-gradient/);
    expect(css).not.toMatch(/NaN|undefined/);
  });
});
