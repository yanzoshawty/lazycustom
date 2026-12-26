/**
 * Urutan dan posisi gambar panel, untuk menu klik kanan dan daftar lapisan. Urutan tumpukan mengikuti
 * PANEL_SLOTS di css.ts: di depan, elemen yang lebih akhir dalam array ada di atas; di belakang, yang lebih awal.
 */
import { designSchema, type Design, type PanelImage } from "./model";

export type StackOp = "front" | "back" | "up" | "down" | "duplicate" | "remove";
type Order = { front: PanelImage[]; behind: PanelImage[] };
type Size = { width: number; height: number };

/** Geseran salinan (px desain), supaya tidak tepat menutupi aslinya. */
const DUPLICATE_SHIFT = 16;

/** Tiap daftar dari atas ke bawah. */
export function stackOrder(images: PanelImage[]): Order {
  return {
    front: images.filter((i) => i.layer === "front").reverse(),
    behind: images.filter((i) => i.layer === "behind"),
  };
}

export function fromStackOrder(order: Order): PanelImage[] {
  return [...order.behind, ...[...order.front].reverse()];
}

/** Penanda "Pesan chat" di daftar baris; di luar pola id gambar. */
export const CHAT_ROW = "|chat";

/** Susunan baris hasil seret (atas ke bawah) menjadi array gambar, atau null bila satu lapisan jadi lebih dari dua. */
export function reorderImages(images: PanelImage[], rows: string[]): PanelImage[] | null {
  const split = rows.indexOf(CHAT_ROW);
  const pick = (ids: string[], layer: PanelImage["layer"]) => ids.map((id) => ({ ...images.find((i) => i.id === id)!, layer }));
  const front = pick(rows.slice(0, split), "front");
  const behind = pick(rows.slice(split + 1), "behind");
  return front.length > 2 || behind.length > 2 ? null : fromStackOrder({ front, behind });
}

export function applyOp(design: Design, id: string, op: StackOp, newId: () => string): Design {
  const img = design.panelImages.find((i) => i.id === id);
  if (!img) return design;
  const order = stackOrder(design.panelImages);
  const list = order[img.layer];
  const at = list.indexOf(img);
  const done = (): Design => ({ ...design, panelImages: fromStackOrder(order) });

  if (op === "remove") {
    list.splice(at, 1);
  } else if (op === "up" || op === "down") {
    const to = op === "up" ? at - 1 : at + 1;
    if (to < 0 || to >= list.length) return design;
    list[at] = list[to];
    list[to] = img;
  } else if (op === "duplicate") {
    const shift = (v: number) => (v + DUPLICATE_SHIFT > 1000 ? v - DUPLICATE_SHIFT : v + DUPLICATE_SHIFT);
    list.splice(at, 0, { ...img, id: newId(), offsetX: shift(img.offsetX), offsetY: shift(img.offsetY) });
    // Skema menjaga batas dua per lapisan dan total unggahan.
    const next = done();
    return designSchema.safeParse(next).success ? next : design;
  } else {
    const layer = op === "front" ? "front" : "behind";
    if (img.layer === layer || order[layer].length >= 2) return design;
    list.splice(at, 1);
    order[layer].unshift({ ...img, layer });
  }
  return done();
}

export function canApply(design: Design, id: string, op: StackOp): boolean {
  return applyOp(design, id, op, () => "cek-duplikat") !== design;
}

/** Kotak gambar dalam px canvas. Rumusnya sama dengan G.toBox di gizmo-script.ts (CSP melarang eval string itu di sini). */
export function panelRect(img: PanelImage, canvas: Size, scale: number): { x: number; y: number; w: number; h: number } {
  const w = img.width * scale;
  const h = img.height * scale;
  const ox = img.offsetX * scale;
  const oy = img.offsetY * scale;
  const x = img.anchor.endsWith("left") ? ox : img.anchor.endsWith("right") ? canvas.width - w - ox : (canvas.width - w) / 2 + ox;
  const y = img.anchor.startsWith("top") ? oy : img.anchor.startsWith("bottom") ? canvas.height - h - oy : (canvas.height - h) / 2 + oy;
  return { x, y, w, h };
}

/** Id gambar teratas di titik (x, y), atau null. Gambar tanpa url tidak digambar, jadi dilewati. */
export function hitPanelImage(images: PanelImage[], canvas: Size, scale: number, x: number, y: number): string | null {
  const { front, behind } = stackOrder(images);
  const hit = [...front, ...behind].find((img) => {
    if (img.url === "") return false;
    const r = panelRect(img, canvas, scale);
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  });
  return hit?.id ?? null;
}
