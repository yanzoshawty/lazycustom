import postcss from "postcss";
import { describe, expect, it } from "vitest";
import { ALWAYS_HIDDEN, generateCss } from "@/lib/design/css";
import type { Design } from "@/lib/design/model";
import { designFromTemplate, TEMPLATES } from "@/lib/design/templates";
import { ringedDesign } from "./ringed-design";

const FORBIDDEN = [/color-mix\(/, /:has\(/, /@layer/, /@container/, /@property/, /backdrop-filter/, /\bNaN\b/, /undefined/, /\[object/];

const clone = (id = "ringed"): Design => {
  const d = id === "ringed" ? ringedDesign() : designFromTemplate(id as never);
  d.row.autoScale = false;
  return d;
};

describe.each(TEMPLATES)("generateCss: template $id", ({ design }) => {
  const css = generateCss(design);

  it("adalah CSS yang valid", () => {
    expect(() => postcss.parse(css)).not.toThrow();
  });

  it("tidak memakai fitur CSS yang berisiko di OBS", () => {
    for (const re of FORBIDDEN) expect(css).not.toMatch(re);
  });

  it("menaruh @import sebagai aturan pertama bila ada", () => {
    const first = postcss.parse(css).nodes.find((n) => n.type !== "comment");
    if (design.font === "system") expect(css).not.toContain("@import");
    else expect(first).toMatchObject({ type: "atrule", name: "import" });
  });

  it("memuat selector untuk semua jenis pesan", () => {
    for (const tag of [
      "yt-live-chat-text-message-renderer",
      "yt-live-chat-paid-message-renderer",
      "yt-live-chat-membership-item-renderer",
      "yt-live-chat-paid-sticker-renderer",
    ]) {
      expect(css).toContain(tag);
    }
  });

  it("tidak memuat em-dash atau en-dash", () => {
    expect(css).not.toMatch(/[\u2013\u2014]/);
  });

  it("tidak membiarkan rule kosong atau tanda kurung tidak seimbang", () => {
    expect(css.split("{").length).toBe(css.split("}").length);
    expect(css).not.toMatch(/\{\s*\}/);
  });
});

describe("panel dan elemen bawaan", () => {
  it("membuat latar halaman transparan", () => {
    const css = generateCss(clone());
    expect(css).toMatch(/body \{[^}]*overflow: hidden !important/);
    expect(css).toMatch(/body \{[^}]*rgba\(0, 0, 0, 0\)/);
  });

  it("menyembunyikan elemen YouTube yang tidak berguna, tiap selector tepat satu kali", () => {
    for (const d of [clone(), clone("crystal")]) {
      const css = generateCss(d);
      for (const sel of ALWAYS_HIDDEN) expect(css.split("\n").filter((l) => l === `${sel},` || l === `${sel} {`).length, sel).toBe(1);
      expect(css).toMatch(/yt-live-chat-poll-renderer,[^}]*display: none !important/);
      expect(css).toMatch(/::-webkit-scrollbar \{\s*width: 0 !important;\s*height: 0 !important/);
    }
  });

  it("selector tersembunyi tidak mencakup kartu atau toggle per desain, dan [hidden] menang atas aturan peran", () => {
    for (const sel of ALWAYS_HIDDEN) expect(sel).not.toMatch(/membership-item|paid-message-renderer$|paid-sticker|header-renderer|ticker/);
    expect(ALWAYS_HIDDEN).toContain("yt-live-chat-text-message-renderer[hidden][hidden][hidden]");
  });

  it("blok selector tersembunyi tetap kecil dan tidak mengubah desain lama", () => {
    const css = generateCss(clone());
    expect(css.slice(css.indexOf("/* Elemen yang disembunyikan */"), css.indexOf("/* Baris pesan */")).length).toBeLessThan(1500);
    expect(css).toMatch(/html \{[^}]*margin: 0 !important/);
    expect(css).toMatch(/body \{[^}]*margin: 0 !important/);
  });

  it("menyembunyikan header dan kolom kirim hanya bila diminta", () => {
    const d = clone();
    d.hideChrome = true;
    expect(generateCss(d)).toContain("yt-live-chat-header-renderer");
    d.hideChrome = false;
    expect(generateCss(d)).not.toContain("yt-live-chat-header-renderer");
  });

  it("menyembunyikan bar Super Chat hanya bila diminta", () => {
    const d = clone();
    d.hideTicker = true;
    expect(generateCss(d)).toContain("yt-live-chat-ticker-renderer");
    d.hideTicker = false;
    expect(generateCss(d)).not.toContain("yt-live-chat-ticker-renderer");
  });

  it("memakai warna panel hanya bila kepekatan lebih dari nol", () => {
    const d = clone();
    d.panel = { color: "#102030", opacity: 40 };
    expect(generateCss(d)).toContain("rgba(16, 32, 48, 0.4)");
    d.panel.opacity = 0;
    expect(generateCss(d)).not.toContain("rgba(16, 32, 48");
  });
});

describe("urutan bagian pesan", () => {
  it("menerjemahkan urutan ke CSS order dan membuka chip dengan display: contents", () => {
    const d = clone();
    d.message.order = ["message", "badges", "name", "timestamp"];
    d.timestamp.show = true;
    const css = generateCss(d);
    expect(css).toMatch(/yt-live-chat-author-chip \{\s*display: contents/);
    expect(css).toMatch(/#message-container,\nyt-live-chat-text-message-renderer #hover-message \{[^}]*order: 0 !important/);
    expect(css).toMatch(/#chat-badges \{[^}]*order: 1 !important/);
    // Struktur asli YouTube: tombol Top Fan mengikuti lencana, badge prepend mengikuti nama.
    expect(css).toMatch(/#before-content-buttons > \* \{[^}]*order: 1 !important/);
    expect(css).toMatch(/#prepend-chat-badges > \* \{[^}]*order: \d+ !important/);
    // #message bukan anak #content, jadi tidak boleh membawa order sendiri.
    expect(css).not.toMatch(/#message \{[^}]*order:/);
    expect(css).toMatch(/#author-name \{[^}]*order: 2 !important/);
    expect(css).toMatch(/#timestamp \{[^}]*order: 3 !important/);
  });

  it("layout stacked memaksa pesan turun ke baris sendiri, inline memberi kolom teks", () => {
    const d = clone();
    d.message.layout = "stacked";
    expect(generateCss(d)).toMatch(/#message-container,[^{]*\{[^}]*flex: 1 1 100% !important/);
    d.message.layout = "inline";
    expect(generateCss(d)).toMatch(/#message-container,[^{]*\{[^}]*flex: 1 1 auto !important/);
  });

  it("menyembunyikan timestamp dan lencana saat dimatikan", () => {
    const d = clone();
    d.timestamp.show = false;
    d.badges.show = false;
    const css = generateCss(d);
    expect(css).toMatch(/#timestamp \{\s*display: none !important/);
    expect(css).toMatch(/#chat-badges,\nyt-live-chat-text-message-renderer #before-content-buttons,\nyt-live-chat-text-message-renderer yt-live-chat-author-badge-renderer \{\s*display: none/);
  });

  it("memberi warna nama untuk setiap peran lewat tiga bentuk selector", () => {
    const d = clone();
    const css = generateCss(d);
    for (const role of ["member", "moderator", "owner"] as const) {
      expect(css).toContain(`[author-type="${role}"] #author-name`);
      expect(css).toContain(`#author-name.${role}`);
      expect(css).toContain(`#author-name[type="${role}"]`);
      expect(css).toContain(d.nameStyle.colors[role]);
    }
  });

  it("mengatur uppercase dan letter-spacing nama", () => {
    const d = clone();
    d.nameStyle.uppercase = true;
    d.nameStyle.spacing = 2;
    const css = generateCss(d);
    expect(css).toMatch(/text-transform: uppercase/);
    expect(css).toMatch(/letter-spacing: 1px/);
  });
});

describe("avatar dan baris", () => {
  it("menaruh avatar di kanan lewat row-reverse dan di atas lewat column", () => {
    const d = clone();
    d.row.avatarPosition = "right";
    expect(generateCss(d)).toMatch(/flex-direction: row-reverse/);
    d.row.avatarPosition = "top";
    expect(generateCss(d)).toMatch(/yt-live-chat-text-message-renderer,[^{]*\{[^}]*flex-direction: column/);
    d.row.avatarPosition = "left";
    expect(generateCss(d)).not.toMatch(/row-reverse/);
  });

  it("meratakan baris ke kanan dengan benar untuk tiap posisi avatar", () => {
    const d = clone();
    d.row.align = "right";
    d.row.avatarPosition = "left";
    expect(generateCss(d)).toMatch(/justify-content: flex-end/);
    d.row.avatarPosition = "right";
    const css = generateCss(d);
    const rowBlock = css.split("/* Avatar */")[0];
    expect(rowBlock).toMatch(/flex-direction: row-reverse/);
    expect(rowBlock).toMatch(/justify-content: flex-start/);
  });

  it("membuat avatar hexagon dengan clip-path dan tanpa ring", () => {
    const d = clone();
    d.avatar.shape = "hexagon";
    d.avatar.ringWidth = 3;
    const css = generateCss(d);
    expect(css).toContain("clip-path: polygon(");
    expect(css).not.toMatch(/#author-photo \{[^}]*0 0 0 3px/);
  });

  it("membuat ring avatar bila bukan hexagon", () => {
    const d = clone();
    d.avatar.shape = "circle";
    d.avatar.ringWidth = 3;
    d.avatar.ringColor = "#123456";
    expect(generateCss(d)).toContain("0 0 0 3px #123456");
  });

  it("menyembunyikan avatar saat dimatikan", () => {
    const d = clone();
    d.avatar.show = false;
    expect(generateCss(d)).toMatch(/yt-live-chat-text-message-renderer #author-photo \{\s*display: none/);
  });

  it("membatasi lebar maksimum bubble", () => {
    const d = clone();
    d.row.maxWidth = 80;
    expect(generateCss(d)).toMatch(/#content \{[^}]*max-width: 80%/);
  });
});

describe("dekorasi bubble", () => {
  it("menjadikan glow sebagai box-shadow bertumpuk", () => {
    const d = clone();
    d.bubble.decorations = [
      { id: "glow-aaaa", kind: "glow", color: "#FF9ECF", blur: 20, spread: 0, opacity: 28 },
      { id: "glow-bbbb", kind: "glow", color: "#B9A6FF", blur: 26, spread: 0, opacity: 24 },
    ];
    const css = generateCss(d);
    expect(css).toMatch(/box-shadow: 0 0 20px 0px rgba\(255, 158, 207, 0\.28\), 0 0 26px 0px rgba\(185, 166, 255, 0\.24\)/);
  });

  it("membuat gradient border lewat ::before bermask", () => {
    const css = generateCss(clone());
    expect(css).toMatch(/#content::before \{[^}]*-webkit-mask-composite: xor/);
    expect(css).toMatch(/#content::before \{[^}]*mask-composite: exclude/);
    expect(css).toMatch(/#content::before \{[^}]*z-index: -1/);
    expect(css).toMatch(/#content \{[^}]*isolation: isolate/);
  });

  it("membuat corner brackets sebagai delapan lapisan background", () => {
    const d = clone("plain");
    d.bubble.show = true;
    d.bubble.decorations = [{ id: "c-1", kind: "corners", size: 10, thickness: 2, color: "#7DD3FC" }];
    const css = generateCss(d);
    const sizes = css.match(/background-size: ([^;]+) !important/g)!;
    const bubbleSizes = sizes.find((s) => s.includes("10px 2px"))!;
    expect(bubbleSizes.split(",").filter((x) => /10px 2px|2px 10px/.test(x))).toHaveLength(8);
  });

  it("membuat accent bar di sisi yang dipilih", () => {
    const d = clone("plain");
    d.bubble.show = true;
    d.bubble.decorations = [{ id: "b-1", kind: "accent-bar", side: "right", thickness: 5, color: "#7DD3FC", color2: "#FFFFFF" }];
    const css = generateCss(d);
    expect(css).toContain("background-size: 5px 100%");
    expect(css).toContain("background-position: right top");
    expect(css).toContain("linear-gradient(to bottom, #7DD3FC, #FFFFFF)");
  });

  it("membuat scanlines dengan repeating-linear-gradient", () => {
    const d = clone();
    d.bubble.decorations = [{ id: "scan-aaaa", kind: "scanlines", gap: 4, opacity: 6, color: "#C6FF3D" }];
    expect(generateCss(d)).toMatch(/repeating-linear-gradient\(0deg, rgba\(198, 255, 61, 0\.06\) 0px/);
  });

  it("menaruh gambar di ::after dengan opacity, hanya bila link terisi", () => {
    const d = clone("plain");
    d.bubble.show = true;
    d.bubble.decorations = [
      { id: "i-1", kind: "image", url: "https://cdn.example.com/a.gif", fit: "cover", position: "right", opacity: 40 },
    ];
    const css = generateCss(d);
    expect(css).toMatch(/#content::after \{[^}]*background-image: url\("https:\/\/cdn\.example\.com\/a\.gif"\)/);
    expect(css).toMatch(/#content::after \{[^}]*opacity: 0\.4/);
    d.bubble.decorations = [{ id: "i-2", kind: "image", url: "", fit: "cover", position: "center", opacity: 40 }];
    expect(generateCss(d)).not.toContain("::after");
  });

  it("mengabaikan seluruh dekorasi dan fill saat bubble dimatikan", () => {
    const d = clone();
    d.bubble.show = false;
    const css = generateCss(d);
    const bubble = css.split("/* Bubble */")[1].split("/* Urutan")[0];
    expect(bubble).not.toContain("::before");
    expect(bubble).toMatch(/#content \{[^}]*box-shadow: none/);
    expect(bubble).toMatch(/#content \{[^}]*padding: 0 !important/);
  });

  it("memberi semburat peran hanya saat bubble aktif dan opsi dinyalakan", () => {
    const d = clone();
    d.bubble.roleTint = true;
    expect(generateCss(d)).toContain("/* Bubble menurut peran */");
    d.bubble.roleTint = false;
    expect(generateCss(d)).not.toContain("/* Bubble menurut peran */");
    d.bubble.roleTint = true;
    d.bubble.show = false;
    expect(generateCss(d)).not.toContain("/* Bubble menurut peran */");
  });

  it("mempertahankan dekorasi bentuk di varian semburat peran", () => {
    const d = clone();
    d.bubble.decorations = [{ id: "scan-aaaa", kind: "scanlines", gap: 4, opacity: 6, color: "#C6FF3D" }];
    d.bubble.roleTint = true;
    const css = generateCss(d);
    const tinted = css.split("/* Bubble menurut peran */")[1].split("/* Urutan")[0];
    expect(tinted).toContain("repeating-linear-gradient");
    expect(tinted).toContain("rgba(");
  });
});

describe("kartu", () => {
  it("Super Chat mode tier memakai variabel warna YouTube dengan warna cadangan", () => {
    const d = clone();
    d.superChat.colorMode = "tier";
    const css = generateCss(d);
    expect(css).toMatch(/var\(--yt-live-chat-paid-message-primary-color, #[0-9A-F]{6}\)/);
    expect(css).toMatch(/var\(--yt-live-chat-paid-message-secondary-color, #[0-9A-F]{6}\)/);
  });

  it("Super Chat mode custom tidak memakai variabel tier", () => {
    const d = clone();
    d.superChat.colorMode = "custom";
    const sc = generateCss(d).split("/* Super Chat */")[1].split("/* Membership */")[0];
    expect(sc).not.toContain("--yt-live-chat-paid-message");
  });

  it("mode tier tidak menimpa warna teks sama sekali (tier terang harus tetap terbaca)", () => {
    const d = clone();
    d.superChat.colorMode = "tier";
    d.superChat.nameColor = "#ABCDEF";
    d.superChat.amountColor = "#FEDCBA";
    d.superChat.textColor = "#123456";
    const sc = generateCss(d).split("/* Super Chat */")[1].split("/* Membership */")[0];
    for (const c of ["#ABCDEF", "#FEDCBA", "#123456"]) expect(sc).not.toContain(c);
    expect(sc).not.toMatch(/(^|[\s;{])color:/m);
    // Ukuran dan ketebalan nominal tetap bisa diatur.
    expect(sc).toMatch(new RegExp(`#purchase-amount[^{]*\\{[^}]*font-size: ${d.superChat.amountSize}%`));
  });

  it("mode custom menerapkan warna teks pilihan", () => {
    const d = clone();
    d.superChat.colorMode = "custom";
    d.superChat.nameColor = "#ABCDEF";
    d.superChat.textColor = "#123456";
    const sc = generateCss(d).split("/* Super Chat */")[1].split("/* Membership */")[0];
    expect(sc).toMatch(/#author-name[^{]*\{[^}]*color: #ABCDEF/);
    expect(sc).toMatch(/#message[^{]*\{[^}]*color: #123456/);
  });

  it("Sticker mode tier menyerahkan teks chip ke YouTube tapi tetap memakai warna nama template", () => {
    const d = clone();
    d.sticker.colorMode = "tier";
    d.sticker.amountColor = "#FEDCBA";
    d.sticker.nameColor = "#ABCDEF";
    const st = generateCss(d).split("/* Sticker */")[1];
    // Badan kartu Sticker memakai fill template, jadi nama harus tetap terbaca di atasnya.
    expect(st).toMatch(/#author-name[^{]*\{[^}]*color: #ABCDEF/);
    expect(st).not.toContain("#FEDCBA");
  });

  it("Membership tidak pernah memakai mode tier", () => {
    const d = clone();
    d.membership.colorMode = "tier";
    const m = generateCss(d).split("/* Membership */")[1].split("/* Sticker */")[0];
    expect(m).not.toContain("--yt-live-chat-paid");
  });

  it("Sticker mode tier memakai warna chip YouTube dan mengatur ukuran sticker", () => {
    const d = clone();
    d.sticker.colorMode = "tier";
    d.sticker.size = 120;
    const st = generateCss(d).split("/* Sticker */")[1];
    expect(st).toContain("var(--yt-live-chat-paid-sticker-chip-background-color");
    expect(st).toMatch(/#sticker img \{[^}]*width: 120px/);
  });

  it("mengatur warna teks, jumlah donasi, dan menyembunyikan avatar kartu", () => {
    const d = clone();
    d.superChat.colorMode = "custom";
    d.superChat.amountColor = "#112233";
    d.superChat.amountSize = 150;
    d.superChat.showAvatar = false;
    const sc = generateCss(d).split("/* Super Chat */")[1].split("/* Membership */")[0];
    expect(sc).toMatch(/#purchase-amount[^{]*\{[^}]*color: #112233/);
    expect(sc).toMatch(/font-size: 150%/);
    expect(sc).toMatch(/#author-photo \{\s*display: none/);
  });

  it("membuat kartu memakai overflow hidden agar header ikut membulat", () => {
    const sc = generateCss(clone()).split("/* Super Chat */")[1].split("/* Membership */")[0];
    expect(sc).toMatch(/#card \{[^}]*overflow: hidden/);
  });

  it("menerapkan dekorasi surface juga ke kartu", () => {
    const sc = generateCss(clone()).split("/* Super Chat */")[1].split("/* Membership */")[0];
    expect(sc).toContain("#card::before");
  });
});

describe("jarak nominal", () => {
  it("Sticker: nama dan chip nominal diberi jarak dan boleh turun baris", () => {
    const d = clone();
    d.sticker.amountGap = 14;
    const st = generateCss(d).split("/* Sticker */")[1];
    expect(st).toMatch(/#author-info \{[^}]*display: flex/);
    expect(st).toMatch(/#author-info \{[^}]*flex-wrap: wrap/);
    expect(st).toMatch(/#author-info \{[^}]*gap: 4px 14px/);
  });

  it("Super Chat: nama dan nominal bertumpuk dengan jarak vertikal", () => {
    const d = clone();
    d.superChat.amountGap = 6;
    const sc = generateCss(d).split("/* Super Chat */")[1].split("/* Membership */")[0];
    expect(sc).toMatch(/#header-content-primary-column \{[^}]*flex-direction: column/);
    expect(sc).toMatch(/#header-content-primary-column \{[^}]*row-gap: 6px/);
  });

  it("jarak nol berarti tanpa celah, dan Membership tidak terpengaruh", () => {
    const d = clone();
    d.sticker.amountGap = 0;
    expect(generateCss(d).split("/* Sticker */")[1]).toMatch(/gap: 4px 0px/);
    expect(generateCss(d).split("/* Membership */")[1].split("/* Sticker */")[0]).not.toContain("#author-info");
  });

  it("semua template memberi jarak bawaan pada nominal", () => {
    for (const t of TEMPLATES) {
      expect(t.design.superChat.amountGap, t.id).toBeGreaterThan(0);
      expect(t.design.sticker.amountGap, t.id).toBeGreaterThan(0);
    }
  });
});

describe("bar Super Chat", () => {
  it("semua template menyembunyikannya secara bawaan", () => {
    for (const t of TEMPLATES) {
      expect(t.design.hideTicker, t.id).toBe(true);
      expect(generateCss(t.design), t.id).toContain("yt-live-chat-ticker-renderer");
    }
  });
});

describe("animasi", () => {
  it("tidak membuat @keyframes dan animation saat mati", () => {
    const d = clone();
    d.animation.style = "none";
    const css = generateCss(d);
    expect(css).not.toContain("@keyframes");
    expect(css).not.toContain("animation:");
  });

  it.each(["fade", "slide-up", "slide-left", "slide-right", "pop", "zoom", "blur-in"] as const)(
    "membuat keyframes dan rule untuk %s pada semua jenis pesan",
    (style) => {
      const d = clone();
      d.animation = { style, duration: 500, easing: "bounce" };
      const css = generateCss(d);
      expect(css).toContain(`@keyframes lc-${style}`);
      expect(css).toContain(`animation: lc-${style} 500ms cubic-bezier(0.34, 1.56, 0.64, 1) both`);
      const rule = css.split("/* Animasi pesan masuk */")[1];
      for (const tag of ["text-message", "paid-message", "membership-item", "paid-sticker"]) {
        expect(rule).toContain(`yt-live-chat-${tag}-renderer`);
      }
    },
  );
});

describe("tepi teks dan font", () => {
  it("membuat tepi teks garis dari delapan arah", () => {
    const d = clone();
    d.edge = "outline";
    d.text.color = "#FFFFFF";
    const line = generateCss(d).split("\n").find((l) => l.includes("text-shadow"))!;
    expect(line.split(", ")).toHaveLength(8);
  });

  it("tidak memakai text-shadow bila tepi mati", () => {
    const d = clone();
    d.edge = "none";
    expect(generateCss(d)).not.toContain("text-shadow");
  });

  it("memuat font Google untuk font non-sistem", () => {
    const d = clone();
    d.font = "orbitron";
    expect(generateCss(d)).toContain("family=Orbitron:wght@400;500;600;700");
  });
});

describe("jarak lencana ke nama", () => {
  // Jarak nama ke lencana tersusun dari margin/gap/padding kiri lencana. Tiap deklarasi em pada elemen lencana
  // tidak boleh melebihi 0.3em, di semua template, supaya lencana tidak menjauh dari nama.
  it.each(TEMPLATES.map((t) => [t.id]))("template %s: celah lencana paling jauh 0.3em", (id) => {
    const root = postcss.parse(generateCss(clone(id)));
    const bad: string[] = [];
    root.walkRules((r) => {
      // #author-name ikut: margin-nya (GAP_HALF) adalah sisi nama dari celah yang sama.
      if (!/#chat-badges|author-badge-renderer|#author-name/.test(r.selector)) return;
      r.walkDecls(/^(gap|column-gap|margin|margin-left|margin-right)$/, (decl) => {
        if (/px|calc\(/.test(decl.value) && !/#author-name/.test(r.selector)) bad.push(`${r.selector} { ${decl.prop}: ${decl.value} }`);
        // margin kiri = nilai kedua (margin: 0 kanan 0 kiri) atau keempat; periksa semua angka em di deklarasi.
        for (const m of decl.value.matchAll(/(-?[\d.]+)em/g)) if (Number(m[1]) > 0.3) bad.push(`${r.selector} { ${decl.prop}: ${decl.value} }`);
        // gap pada wadah lencana ikut menghitung ::before nol-lebar, jadi menambah jarak ke nama: dilarang.
        if (/gap$/.test(decl.prop) && parseFloat(decl.value) > 0) bad.push(`${r.selector} { ${decl.prop}: ${decl.value} }`);
      });
    });
    expect(bad).toEqual([]);
  });
});

describe("rata tengah dan posisi vertikal", () => {
  const LIST = "yt-live-chat-item-list-renderer";
  const withDesign = (fn: (d: Design) => void): string => {
    const d = clone();
    fn(d);
    return generateCss(d);
  };

  it("align center memusatkan baris dan teks", () => {
    const of = (align: Design["row"]["align"]) => withDesign((d) => { d.row.align = align; });
    const row = /yt-live-chat-text-message-renderer\[author-type="verified"\] \{[^}]*justify-content: center/;
    const content = /yt-live-chat-text-message-renderer #content \{[^}]*justify-content: center[^}]*text-align: center/;
    for (const re of [row, content]) {
      expect(of("center")).toMatch(re);
      expect(of("left")).not.toMatch(re);
      expect(of("right")).not.toMatch(re);
    }
  });
  it("align center dengan avatar di atas memusatkan lintang", () => {
    const css = withDesign((d) => { d.row.align = "center"; d.row.avatarPosition = "top"; });
    expect(css).toMatch(/flex-direction: column[^;]*;\s*justify-content: flex-start[^;]*;\s*align-items: center/);
  });
  it("vertical top, center, bottom", () => {
    const top = withDesign((d) => { d.canvas.vertical = "top"; });
    expect(top).toMatch(new RegExp(`${LIST}[^{]*\\{[^}]*justify-content: flex-start !important`));
    const mid = withDesign((d) => { d.canvas.vertical = "center"; });
    expect(mid).toMatch(new RegExp(`${LIST}[^{]*\\{[^}]*justify-content: center !important`));
    const bot = withDesign((d) => { d.canvas.vertical = "bottom"; });
    expect(bot).not.toContain(LIST);
    // Deklarasi dengan dua !important tidak sah dan dibuang browser.
    for (const css of [top, mid]) expect(css).not.toMatch(/!important\s*!important/);
  });
  it("autoScale: tidak ada panjang px tersisa di seluruh CSS canvas baru, dan px yang disengaja terdeteksi", () => {
    // Batas bawah garis tipis max(1px, ...) memang px; string dan url() bukan panjang.
    const pxDecls = (css: string) => {
      const bad: string[] = [];
      postcss.parse(css).walkDecls((decl) => {
        const v = decl.value.replace(/"(?:[^"\\]|\\.)*"|url\([^)]*\)|max\(1px,/g, "");
        if (/[1-9]\d*(\.\d+)?px\b|\.\d+px\b/.test(v)) bad.push(`${decl.prop}: ${decl.value}`);
      });
      return bad;
    };
    const css = (autoScale: boolean) => withDesign((d) => { d.canvas = { preset: "landscape", width: 1920, height: 1080, vertical: "top" }; d.row = { ...d.row, align: "right", maxWidth: 40, refWidth: 1000, autoScale }; });
    expect(pxDecls(css(true))).toEqual([]);
    expect(css(true)).toMatch(/font-size: [\d.]+vw/);
    expect(pxDecls(css(false)).length).toBeGreaterThan(20);
    expect(pxDecls(`${css(true)}\na { padding: 7px; }`)).toEqual(["padding: 7px"]);
  });
});

describe("kartu mengikuti kolom bubble", () => {
  const CARDS = ["yt-live-chat-paid-message-renderer", "yt-live-chat-membership-item-renderer", "yt-live-chat-paid-sticker-renderer"];
  /** margin dan max-width tiap #card. */
  const cards = (fn: (d: Design) => void) => {
    const d = clone();
    fn(d);
    const root = postcss.parse(generateCss(d));
    return CARDS.map((c) => {
      const out: Record<string, string> = {};
      root.walkRules(`${c} #card`, (r) => r.walkDecls(/^(margin|max-width)$/, (x) => void (out[x.prop] = x.value)));
      return out;
    });
  };
  const all = (o: Record<string, string>) => CARDS.map(() => o);

  it("potret bawah kiri atau kanan: kartu selebar canvas seperti sebelumnya", () => {
    expect(cards((d) => { d.row.maxWidth = 60; })).toEqual(all({ margin: "0" }));
    expect(cards((d) => { d.row.maxWidth = 60; d.row.align = "right"; })).toEqual(all({ margin: "0" }));
  });
  it.each([
    ["left", "0 auto 0 0"],
    ["center", "0 auto"],
    ["right", "0 0 0 auto"],
  ] as const)("lanskap %s: lebar kolom dan sisi yang sama dengan bubble", (align, margin) => {
    expect(cards((d) => { d.canvas.preset = "landscape"; d.row.maxWidth = 40; d.row.align = align; })).toEqual(all({ margin, "max-width": "40%" }));
  });
  it("posisi vertikal atau rata tengah di potret juga mengaktifkannya", () => {
    expect(cards((d) => { d.canvas.vertical = "top"; d.row.maxWidth = 60; })).toEqual(all({ margin: "0 auto 0 0", "max-width": "60%" }));
    expect(cards((d) => { d.row.align = "center"; d.row.maxWidth = 60; })).toEqual(all({ margin: "0 auto", "max-width": "60%" }));
  });
});
