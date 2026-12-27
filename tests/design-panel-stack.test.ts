import { describe, expect, it } from "vitest";
import { generateCss } from "@/lib/design/css";
import { GEOMETRY_JS } from "@/lib/design/gizmo-script";
import { ANCHORS, designSchema, type Design, type PanelImage } from "@/lib/design/model";
import { applyOp, canApply, fromStackOrder, hitPanelImage, panelRect, stackOrder, type StackOp } from "@/lib/design/panel-stack";
import { TEMPLATES } from "@/lib/design/templates";

const G = new Function(`${GEOMETRY_JS}\nreturn G;`)() as {
  toBox: (a: string, ox: number, oy: number, w: number, h: number, cw: number, ch: number, s: number) => { x: number; y: number };
};

const img = (id: string, layer: PanelImage["layer"], extra: Partial<PanelImage> = {}): PanelImage => ({
  id, url: `https://x.test/${id}.png`, layer, anchor: "top-left", width: 100, height: 100, offsetX: 0, offsetY: 0, opacity: 100, fit: "contain", ...extra,
});
const design = (...panelImages: PanelImage[]): Design => designSchema.parse({ ...TEMPLATES[0].design, panelImages });
const ids = (list: PanelImage[]) => list.map((i) => i.id);
const newId = () => "new-id";
/** Isi aturan CSS untuk satu selector panel. */
const block = (d: Design, selector: string) => generateCss(d).split(`\n${selector} {`)[1]?.split("}")[0] ?? "";

// Urutan dari atas: depan f2, f1; belakang b1, b2.
const four = () => design(img("img-f1", "front"), img("img-b1", "behind"), img("img-f2", "front"), img("img-b2", "behind"));

describe("stackOrder", () => {
  it("atas ke bawah: depan elemen terakhir di atas, belakang elemen pertama di atas", () => {
    const o = stackOrder(four().panelImages);
    expect(ids(o.front)).toEqual(["img-f2", "img-f1"]);
    expect(ids(o.behind)).toEqual(["img-b1", "img-b2"]);
  });

  it("fromStackOrder adalah kebalikannya", () => {
    const o = stackOrder(four().panelImages);
    expect(stackOrder(fromStackOrder(o))).toEqual(o);
  });
});

describe("up / down", () => {
  it("lapisan depan: gambar bawah naik ke body::after", () => {
    const d = four();
    expect(block(d, "body::after")).toContain("img-f2.png");
    expect(block(applyOp(d, "img-f1", "up", newId), "body::after")).toContain("img-f1.png");
    expect(block(applyOp(d, "img-f2", "down", newId), "body::after")).toContain("img-f1.png");
  });

  it("lapisan belakang: gambar bawah naik ke slot renderer::before", () => {
    const d = four();
    const slot = "yt-live-chat-renderer::before";
    expect(block(d, slot)).toContain("img-b1.png");
    expect(block(applyOp(d, "img-b2", "up", newId), slot)).toContain("img-b2.png");
  });

  it("mentok: tidak bisa, referensi desain sama", () => {
    const d = four();
    for (const [id, op] of [["img-f2", "up"], ["img-f1", "down"], ["img-b1", "up"], ["img-b2", "down"]] as const) {
      expect(canApply(d, id, op)).toBe(false);
      expect(applyOp(d, id, op, newId)).toBe(d);
    }
  });
});

describe("front / back", () => {
  it("pindah ke posisi teratas lapisan tujuan", () => {
    const d = design(img("img-f1", "front"), img("img-b1", "behind"));
    const front = applyOp(d, "img-b1", "front", newId);
    expect(ids(stackOrder(front.panelImages).front)).toEqual(["img-b1", "img-f1"]);
    const back = applyOp(d, "img-f1", "back", newId);
    expect(ids(stackOrder(back.panelImages).behind)).toEqual(["img-f1", "img-b1"]);
  });

  it("tidak bisa bila tujuan penuh atau sudah di sana", () => {
    const d = four();
    expect(canApply(d, "img-b1", "front")).toBe(false);
    expect(canApply(d, "img-f1", "back")).toBe(false);
    expect(canApply(design(img("img-f1", "front")), "img-f1", "front")).toBe(false);
  });
});

describe("duplicate / remove", () => {
  it("salinan tepat di atas aslinya, digeser sedikit supaya terlihat", () => {
    for (const layer of ["front", "behind"] as const) {
      const d = design(img("img-a1", layer, { offsetX: 1000 }));
      const next = applyOp(d, "img-a1", "duplicate", newId);
      const list = stackOrder(next.panelImages)[layer];
      expect(ids(list)).toEqual(["new-id", "img-a1"]);
      expect(list[0]).toMatchObject({ url: d.panelImages[0].url, offsetX: 984, offsetY: 16 });
      expect(designSchema.safeParse(next).success).toBe(true);
    }
  });

  it("tidak bisa bila lapisan penuh", () => {
    expect(canApply(four(), "img-f1", "duplicate")).toBe(false);
  });

  it("tidak bisa bila hasilnya melebihi batas unggahan desain", () => {
    const url = `data:image/png;base64,${"A".repeat(110_000)}`;
    const d = design(img("img-f1", "front", { url }), img("img-b1", "behind", { url }));
    expect(canApply(d, "img-f1", "duplicate")).toBe(false);
    expect(applyOp(d, "img-f1", "duplicate", newId)).toBe(d);
  });

  it("remove menghapus, id tak dikenal tidak mengubah apa pun", () => {
    const d = four();
    expect(ids(applyOp(d, "img-f1", "remove", newId).panelImages)).not.toContain("img-f1");
    for (const op of ["front", "back", "up", "down", "duplicate", "remove"] satisfies StackOp[]) {
      expect(canApply(d, "tidak-ada", op)).toBe(false);
    }
  });
});

describe("panelRect", () => {
  it.each(ANCHORS)("anchor %s sama dengan G.toBox di iframe", (anchor) => {
    const i = img("img-a1", "front", { anchor, width: 120, height: 80, offsetX: 13, offsetY: -7 });
    const box = G.toBox(anchor, 13, -7, 240, 160, 1080, 1920, 2);
    expect(panelRect(i, { width: 1080, height: 1920 }, 2)).toEqual({ ...box, w: 240, h: 160 });
  });
});

describe("hitPanelImage", () => {
  const canvas = { width: 400, height: 400 };
  const hit = (images: PanelImage[], x = 50, y = 50) => hitPanelImage(images, canvas, 1, x, y);

  it("memilih yang teratas", () => {
    expect(hit(four().panelImages)).toBe("img-f2");
    expect(hit([img("img-b1", "behind"), img("img-b2", "behind")])).toBe("img-b1");
    expect(hit([img("img-f1", "front"), img("img-b1", "behind")])).toBe("img-f1");
  });

  it("null di ruang kosong; gambar tanpa url diabaikan", () => {
    expect(hit(four().panelImages, 300, 300)).toBeNull();
    expect(hit([img("img-f1", "front", { url: "" }), img("img-b1", "behind")])).toBe("img-b1");
    expect(hit([img("img-f1", "front", { url: "" })])).toBeNull();
  });
});
