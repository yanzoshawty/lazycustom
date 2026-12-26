// @vitest-environment node
import { JSDOM } from "jsdom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { generateCss } from "@/lib/design/css";
import { LAYERS } from "@/lib/design/layers";
import { buildPreviewDoc, SEND_KINDS, SPEEDS, type PreviewMode, type SpeedId } from "@/lib/design/preview-doc";
import { DEFAULT_DESIGN } from "@/lib/design/templates";

type LC = {
  add: (k: string) => Element;
  count: () => number;
  layerOf: (el: Element) => string;
  select: (l: string | null) => void;
  play: () => void;
  pause: () => void;
  isPlaying: () => boolean;
  seed: () => void;
};

const opened: JSDOM[] = [];
function open(mode: PreviewMode = "live", css = generateCss(DEFAULT_DESIGN), opts?: Parameters<typeof buildPreviewDoc>[2]) {
  const dom = new JSDOM(buildPreviewDoc(css, mode, opts), { runScripts: "dangerously", pretendToBeVisual: true });
  opened.push(dom);
  const w = dom.window as unknown as Window & { __lc: LC; MessageEvent: typeof MessageEvent };
  return { dom, w, doc: w.document, lc: w.__lc };
}
afterEach(() => {
  opened.splice(0).forEach((d) => d.window.close());
  vi.useRealTimers();
});

type Win = ReturnType<typeof open>["w"];
const post = (w: Win, data: unknown) => w.dispatchEvent(new w.MessageEvent("message", { data, source: w }));

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("mode thumb", () => {
  it("menampilkan dua pesan statis tanpa animasi dan tanpa header atau kolom kirim", () => {
    const { doc, lc } = open("thumb");
    expect(lc.count()).toBe(2);
    expect(doc.querySelector("yt-live-chat-header-renderer")).toBeNull();
    expect(doc.querySelector("yt-live-chat-message-input-renderer")).toBeNull();
    expect(doc.getElementById("lc-motion")!.textContent).toContain("animation:none");
    expect(doc.querySelectorAll("yt-live-chat-text-message-renderer")).toHaveLength(2);
    expect(doc.querySelector("yt-live-chat-paid-message-renderer")).toBeNull();
  });

  it("tidak menambah pesan seiring waktu", async () => {
    const { lc } = open("thumb");
    await wait(400);
    expect(lc.count()).toBe(2);
  });
});

describe("mode sim", () => {
  it("memuat pesan awal bertahap lalu terus menambah pesan", async () => {
    const { lc } = open("sim");
    expect(lc.count()).toBeLessThanOrEqual(1);
    await wait(1200);
    expect(lc.count()).toBeGreaterThanOrEqual(4);
    expect(lc.isPlaying()).toBe(true);
  });

  it("jumlah pesan naik seiring waktu setelah pesan awal", () => {
    vi.useFakeTimers();
    const { lc } = open("sim");
    vi.advanceTimersByTime(1000);
    const awal = lc.count();
    vi.advanceTimersByTime(10_000);
    expect(lc.count()).toBeGreaterThan(awal);
  });

  it("Pause menghentikan penambahan dan Play melanjutkannya", () => {
    vi.useFakeTimers();
    const { lc } = open("sim");
    vi.advanceTimersByTime(1200);
    lc.pause();
    const before = lc.count();
    vi.advanceTimersByTime(10_000);
    expect(lc.count()).toBe(before);
    expect(lc.isPlaying()).toBe(false);
  });

  it.each([
    ["bottom", 3],
    ["center", 2],
    ["top", 2],
  ] as const)("vertikal %s: daftar 250 px berisi pesan 100 px menyisakan %i pesan", (vertical, left) => {
    const d = { ...DEFAULT_DESIGN, canvas: { ...DEFAULT_DESIGN.canvas, vertical } };
    const { w, doc, lc } = open("sim", generateCss(d));
    const items = doc.getElementById("items")!;
    // jsdom tidak menghitung tata letak: tiap pesan dianggap 100 px.
    (w as unknown as { Element: typeof Element }).Element.prototype.getBoundingClientRect = function (this: Element) {
      return { height: this === items ? items.children.length * 100 : 100 } as DOMRect;
    };
    Object.defineProperty(doc.getElementById("list")!, "clientHeight", { value: 250 });
    let last: Element | null = null;
    for (let i = 0; i < 8; i++) last = lc.add("viewer");
    // Bawah: pesan tertua boleh terpotong di tepi atas. Atas dan tengah: semua yang tersisa harus muat.
    expect(lc.count()).toBe(left);
    expect(items.lastElementChild).toBe(last);
  });

  it("opts.speed mengatur jeda antar pesan, bawaannya normal", () => {
    const delay = (speed?: SpeedId) => {
      vi.useFakeTimers();
      const dom = new JSDOM(buildPreviewDoc("", "sim", speed && { speed }), {
        runScripts: "dangerously",
        // Jeda diacak 0.75 sampai 1.25 kali. 0.5 membuatnya tepat 1.
        beforeParse: (win) => void (win.Math.random = () => 0.5),
      });
      opened.push(dom);
      const lc = (dom.window as unknown as { __lc: LC }).__lc;
      vi.advanceTimersByTime(4 * 260);
      const awal = lc.count();
      let ms = 0;
      while (lc.count() === awal && ms < 5000) {
        vi.advanceTimersByTime(10);
        ms += 10;
      }
      return ms;
    };
    expect(delay("fast")).toBe(SPEEDS.fast);
    expect(delay("slow")).toBe(SPEEDS.slow);
    expect(delay()).toBe(SPEEDS.normal);
  });

  it("tidak memuat alat edit", () => {
    const { doc } = open("sim");
    for (const id of ["lc-gzcss", "lc-hover", "lc-hl", "lc-free"]) expect(doc.getElementById(id)).toBeNull();
    const html = buildPreviewDoc("", "sim");
    for (const s of ["lc-select", "lc-gz", "lc-move", "addEventListener", "imgsel"]) expect(html).not.toContain(s);
  });

  it("mengabaikan pesan dari induk", () => {
    const { w, doc, lc } = open("sim");
    lc.add("viewer");
    const before = doc.getElementById("lc-style")!.textContent;
    post(w, { type: "css", css: "body{color:red}" });
    post(w, { type: "clear" });
    expect(doc.getElementById("lc-style")!.textContent).toBe(before);
    expect(lc.count()).toBe(1);
  });
});

describe("mode live: satu pesan", () => {
  const messages = (doc: Document) => [...doc.getElementById("items")!.children];

  it("tetap satu pesan viewer dan tidak pernah memasang timer, walau diminta play", () => {
    vi.useFakeTimers();
    const { w, doc, lc } = open("live");
    vi.advanceTimersByTime(5000);
    expect(lc.count()).toBe(1);
    expect(messages(doc)[0].matches("yt-live-chat-text-message-renderer:not([author-type])")).toBe(true);
    post(w, { type: "speed", ms: 300 });
    post(w, { type: "play" });
    vi.advanceTimersByTime(5000);
    expect(lc.count()).toBe(1);
    expect(lc.isPlaying()).toBe(false);
  });

  it("show menyisakan tepat satu pesan jenis itu dan tidak menumpuk", () => {
    const { w, doc } = open("live");
    for (const kind of ["superchat", "viewer", "moderator", "moderator"]) post(w, { type: "show", kind });
    expect(messages(doc)).toHaveLength(1);
    expect(messages(doc)[0].getAttribute("author-type")).toBe("moderator");
    expect(w.getComputedStyle(messages(doc)[0]).display).not.toBe("none");
  });

  it("show dengan jenis tidak dikenal diabaikan", () => {
    const { w, doc } = open("live");
    const before = messages(doc)[0];
    for (const kind of ["<script>", "toString", null, 3]) post(w, { type: "show", kind });
    expect(messages(doc)).toEqual([before]);
  });

  it.each([
    ["focus lalu show", ["focus", "show"]],
    ["show lalu focus", ["show", "focus"]],
  ])("%s tetap satu pesan yang terlihat", (_, types) => {
    const { w, doc } = open("live");
    post(w, { type: "focus", kind: "member" });
    for (const type of types) post(w, { type, kind: "owner" });
    expect(messages(doc)).toHaveLength(1);
    expect(messages(doc)[0].getAttribute("author-type")).toBe("owner");
    expect(w.getComputedStyle(messages(doc)[0]).display).not.toBe("none");
  });

  it("focus null kembali ke pesan viewer", () => {
    const { w, doc } = open("live");
    post(w, { type: "focus", kind: "owner" });
    post(w, { type: "focus", kind: null });
    expect(messages(doc)).toHaveLength(1);
    expect(messages(doc)[0].getAttribute("author-type")).toBeNull();
  });

  it("restart membuat ulang pesan yang sama supaya animasi masuk terulang", () => {
    const { w, doc } = open("live");
    post(w, { type: "show", kind: "superchat" });
    const before = messages(doc)[0];
    post(w, { type: "restart" });
    expect(messages(doc)).toHaveLength(1);
    expect(messages(doc)[0]).not.toBe(before);
    expect(messages(doc)[0].outerHTML).toBe(before.outerHTML);
  });

  it("gizmo gambar tetap terpasang dan pindah ke pesan baru setelah show", async () => {
    const { w, doc } = open("live");
    // jsdom tidak menghitung tata letak: anggap setiap elemen terlihat.
    (w as unknown as { Element: typeof Element }).Element.prototype.getClientRects = () => [{}] as unknown as DOMRectList;
    post(w, { type: "imgsel", ref: 0, target: { kind: "pin", scope: "moderator", id: "a", url: "", anchor: "top-left", width: 32, offsetX: 0, offsetY: 0 } });
    await wait(50);
    expect(doc.getElementById("lc-gz")!.style.display).toBe("none");
    post(w, { type: "show", kind: "moderator" });
    await wait(50);
    expect(doc.querySelectorAll("#lc-gz")).toHaveLength(1);
    expect(doc.getElementById("lc-gz")!.style.display).toBe("block");
  });
});

describe("mode live dengan simulate (landing)", () => {
  const openSim = () => {
    vi.useFakeTimers();
    return open("live", undefined, { simulate: true });
  };
  const shown = (w: Win, doc: Document) => [...doc.getElementById("items")!.children].filter((el) => w.getComputedStyle(el).display !== "none");
  const kinds = (els: Element[]) => new Set(els.map((el) => el.getAttribute("author-type") ?? el.tagName.toLowerCase()));

  it("chat campuran mengalir dan terus bertambah", () => {
    const { w, doc, lc } = openSim();
    vi.advanceTimersByTime(4 * 260);
    expect(lc.count()).toBe(4);
    vi.advanceTimersByTime(10_000);
    expect(lc.count()).toBeGreaterThan(8);
    expect(kinds(shown(w, doc)).size).toBeGreaterThan(2);
  });

  it("focus hanya menampilkan satu jenis, pesan berikutnya juga jenis itu, dan null mengembalikan campuran", () => {
    const { w, doc, lc } = openSim();
    vi.advanceTimersByTime(3000);
    post(w, { type: "focus", kind: "owner" });
    const awal = shown(w, doc).length;
    const total = lc.count();
    expect(awal).toBeGreaterThan(0);
    vi.advanceTimersByTime(6000);
    expect(lc.count()).toBeGreaterThan(total);
    expect(shown(w, doc).length - awal).toBe(lc.count() - total);
    expect(kinds(shown(w, doc))).toEqual(new Set(["owner"]));
    post(w, { type: "focus", kind: null });
    expect(shown(w, doc)).toHaveLength(lc.count());
  });

  it("pause menghentikan, play melanjutkan, clear dan restart mengulang chat", () => {
    const { w, lc } = openSim();
    vi.advanceTimersByTime(3000);
    post(w, { type: "pause" });
    const before = lc.count();
    vi.advanceTimersByTime(10_000);
    expect(lc.count()).toBe(before);
    post(w, { type: "send", kind: "member" });
    expect(lc.count()).toBe(before + 1);
    post(w, { type: "speed", ms: 300 });
    post(w, { type: "play" });
    vi.advanceTimersByTime(1000);
    expect(lc.count()).toBeGreaterThanOrEqual(before + 3);
    post(w, { type: "clear" });
    expect(lc.count()).toBe(0);
    post(w, { type: "restart" });
    vi.advanceTimersByTime(4 * 260);
    expect(lc.count()).toBeGreaterThanOrEqual(4);
  });
});

describe("mode live: struktur dan alat edit", () => {
  it.each(SEND_KINDS)("kirim pesan %s membuat struktur DOM yang sesuai", (kind) => {
    const { doc, lc } = open("live");
    const el = lc.add(kind);
    const tag = el.tagName.toLowerCase();
    if (kind === "superchat") {
      expect(tag).toBe("yt-live-chat-paid-message-renderer");
      expect(el.querySelector("#card #header #purchase-amount")).not.toBeNull();
      expect(el.getAttribute("style")).toContain("--yt-live-chat-paid-message-primary-color");
    } else if (kind === "membership") {
      expect(tag).toBe("yt-live-chat-membership-item-renderer");
      expect(el.querySelector("#card #header #author-name")).not.toBeNull();
    } else if (kind === "sticker") {
      expect(tag).toBe("yt-live-chat-paid-sticker-renderer");
      expect(el.querySelector("#sticker img")).not.toBeNull();
      expect(el.querySelector("#purchase-amount-chip")).not.toBeNull();
    } else {
      expect(tag).toBe("yt-live-chat-text-message-renderer");
      expect(el.querySelector("#content #message")).not.toBeNull();
      if (kind === "viewer") expect(el.getAttribute("author-type")).toBeNull();
      else expect(el.getAttribute("author-type")).toBe(kind);
    }
    expect(doc.getElementById("items")!.lastElementChild).toBe(el);
  });

  it("membatasi jumlah pesan di DOM", () => {
    const { lc } = open("live");
    for (let i = 0; i < 80; i++) lc.add("viewer");
    expect(lc.count()).toBeLessThanOrEqual(40);
  });

  it("memakai avatar data URI tanpa permintaan jaringan", () => {
    const { doc, lc } = open("live");
    lc.add("superchat");
    for (const img of doc.querySelectorAll("img")) expect(img.getAttribute("src")).toMatch(/^data:/);
  });

  it("style penyembunyi fokus hanya ada saat simulasi, editor tidak memerlukannya", () => {
    expect(open("live").doc.getElementById("lc-focus")).toBeNull();
    expect(open("live", undefined, { simulate: true }).doc.getElementById("lc-focus")).not.toBeNull();
  });

  it("zoom membesarkan alat edit sebesar pengecilan canvas, dan nilai asing jatuh ke 1", () => {
    const { w, doc } = open("live");
    const k = () => doc.documentElement.style.getPropertyValue("--lc-k");
    post(w, { type: "zoom", k: 4 });
    expect(k()).toBe("4");
    for (const bad of ["x", null, -3, Infinity]) {
      post(w, { type: "zoom", k: bad });
      expect(Number(k())).toBeGreaterThanOrEqual(1);
      expect(Number(k())).toBeLessThanOrEqual(20);
    }
  });

  it("menerima pembaruan CSS hanya dari jendela induk", () => {
    const { w, doc } = open("live");
    const style = doc.getElementById("lc-style")!;
    w.dispatchEvent(new w.MessageEvent("message", { data: { type: "css", css: "body{color:red}" }, source: w }));
    expect(style.textContent).toBe("body{color:red}");
    const other = new JSDOM("").window;
    w.dispatchEvent(new w.MessageEvent("message", { data: { type: "css", css: "body{color:blue}" }, source: other as never }));
    expect(style.textContent).toBe("body{color:red}");
  });

  it("mengabaikan pesan yang bentuknya salah", () => {
    const { w, doc } = open("live");
    const before = doc.getElementById("lc-style")!.textContent;
    for (const data of [null, "teks", 5, { type: "css", css: 123 }, { type: "tidak-ada" }, { type: "send", kind: "<script>" }]) {
      w.dispatchEvent(new w.MessageEvent("message", { data, source: w }));
    }
    expect(doc.getElementById("lc-style")!.textContent).toBe(before);
  });

  it("menyorot layer terpilih dengan outline dan menghapusnya saat null", () => {
    const { doc, lc } = open("live");
    lc.select("bubble");
    const hl = doc.getElementById("lc-hl")!.textContent!;
    expect(hl).toContain("yt-live-chat-text-message-renderer #content");
    expect(hl).toMatch(/outline:calc\(2px\*var\(--lc-k,1\)\) solid/);
    lc.select(null);
    expect(doc.getElementById("lc-hl")!.textContent).toBe("");
    lc.select("layer-tidak-ada");
    expect(doc.getElementById("lc-hl")!.textContent).toBe("");
  });

  it("memetakan klik pada elemen ke layer yang benar", () => {
    const { lc } = open("live");
    const msg = lc.add("member");
    const q = (sel: string) => msg.querySelector(sel)!;
    expect(lc.layerOf(q("#message"))).toBe("text");
    expect(lc.layerOf(q("#author-name"))).toBe("name");
    expect(lc.layerOf(q("#chat-badges"))).toBe("badges");
    expect(lc.layerOf(q("yt-live-chat-author-badge-renderer"))).toBe("badges");
    expect(lc.layerOf(q("#timestamp"))).toBe("timestamp");
    expect(lc.layerOf(q("#author-photo"))).toBe("avatar");
    expect(lc.layerOf(q("#author-photo").querySelector("img")!)).toBe("avatar");
    expect(lc.layerOf(q("#content"))).toBe("bubble");
    expect(lc.layerOf(msg)).toBe("row");

    const sc = lc.add("superchat");
    expect(lc.layerOf(sc.querySelector("#purchase-amount")!)).toBe("superchat");
    expect(lc.layerOf(sc.querySelector("#author-photo")!)).toBe("avatar");
    expect(lc.layerOf(lc.add("membership").querySelector("#header-subtext")!)).toBe("membership");
    expect(lc.layerOf(lc.add("sticker").querySelector("#sticker")!)).toBe("sticker");
    expect(lc.layerOf(msg.ownerDocument.body)).toBe("panel");
  });

  it("menyediakan target sorotan untuk setiap layer", () => {
    for (const l of LAYERS) expect(l.targets.length).toBeGreaterThan(0);
  });
});

describe("deteksi tap (pengganti click di iframe bersandbox)", () => {
  function selections(w: Window & { MessageEvent: typeof MessageEvent }) {
    const got: string[] = [];
    w.addEventListener("message", (e) => {
      const d = (e as MessageEvent).data as { type?: string; layer?: string } | null;
      if (d?.type === "lc-select" && d.layer) got.push(d.layer);
    });
    return got;
  }
  const ptr = (w: Window, type: string, el: Element, x = 10, y = 10, button = 0) => {
    const ev = new (w as unknown as { MouseEvent: typeof MouseEvent }).MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button });
    Object.assign(ev, { pointerId: 1 });
    el.dispatchEvent(ev);
  };

  it("pointerdown lalu pointerup di tempat yang sama memilih layer, tanpa event click", async () => {
    const { w, lc, doc } = open("live");
    const el = lc.add("viewer").querySelector("#message")!;
    const got = selections(w);
    ptr(w, "pointerdown", el);
    ptr(w, "pointerup", el);
    await wait(30);
    expect(got).toEqual(["text"]);
    expect(doc.getElementById("items")).not.toBeNull();
  });

  it("menggeser jari (scroll halaman) tidak dihitung tap", async () => {
    const { w, lc } = open("live");
    const el = lc.add("viewer").querySelector("#message")!;
    const got = selections(w);
    ptr(w, "pointerdown", el, 10, 10);
    ptr(w, "pointerup", el, 10, 80);
    await wait(30);
    expect(got).toEqual([]);
  });

  it("pointercancel (browser mengambil alih untuk scroll) membatalkan tap", async () => {
    const { w, lc } = open("live");
    const el = lc.add("viewer").querySelector("#message")!;
    const got = selections(w);
    ptr(w, "pointerdown", el);
    ptr(w, "pointercancel", el);
    ptr(w, "pointerup", el);
    await wait(30);
    expect(got).toEqual([]);
  });

  it("tombol kanan atau tengah mouse tidak memilih layer", async () => {
    const { w, lc } = open("live");
    const el = lc.add("viewer").querySelector("#message")!;
    const got = selections(w);
    ptr(w, "pointerdown", el, 10, 10, 2);
    ptr(w, "pointerup", el, 10, 10, 2);
    await wait(30);
    expect(got).toEqual([]);
  });

  it("menyentuh kartu Super Chat memilih layer kartu, avatar tetap avatar", async () => {
    const { w, lc } = open("live");
    const sc = lc.add("superchat");
    const got = selections(w);
    for (const el of [sc.querySelector("#purchase-amount")!, sc.querySelector("#author-photo")!]) {
      ptr(w, "pointerdown", el);
      ptr(w, "pointerup", el);
    }
    await wait(30);
    expect(got).toEqual(["superchat", "avatar"]);
  });
});

describe("keamanan dokumen", () => {
  it("tidak membiarkan penutup style menyusup lewat CSS", () => {
    const html = buildPreviewDoc("body{}</style><script>window.pwned=1</script>", "live");
    const dom = new JSDOM(html, { runScripts: "dangerously" });
    opened.push(dom);
    expect((dom.window as unknown as { pwned?: number }).pwned).toBeUndefined();
    expect(dom.window.document.querySelectorAll("script")).toHaveLength(1);
  });

  it("menaruh CSS keluaran apa adanya di style lc-style", () => {
    const css = generateCss(DEFAULT_DESIGN);
    const { doc } = open("live", css);
    expect(doc.getElementById("lc-style")!.textContent).toBe(css);
  });
});
