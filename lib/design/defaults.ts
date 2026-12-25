import type { ElementAnim, FreeLayout, GridCell, GridLayout, TemplateId } from "./model";

/** Konstanta desain tanpa zod: dipakai template dan CSS di landing tanpa memuat skema. model.ts mengekspor ulang. */
export const TEMPLATE_IDS = ["crystal", "window", "terminal", "clock", "mascot", "sticky", "ticket", "comic", "plain", "balon-krem", "balon-arang", "balon-hutan", "balon-senja", "balon-salju","manga", "custom"] as const;

/**
 * Id template lama (sebelum desain ulang) dan padanan terdekatnya. Dipakai untuk `?template=` dari tautan
 * lama. Desain tersimpan dan link Share yang masih membawa id lama dibaca sebagai "custom", karena isinya
 * tetap gaya lama dan tidak jujur kalau diberi label template baru.
 */
export const LEGACY_TEMPLATE_IDS: Readonly<Record<string, Exclude<TemplateId, "custom">>> = {
  frost: "crystal",
  grid: "clock",
  hud: "terminal",
  holo: "sticky",
  pulse: "mascot",
  "lite-glass": "ticket",
  "sticker-pop": "comic",
  aurora: "mascot",
  brutal: "comic",
  phantom: "comic",
  quest: "window",
  arena: "clock",
  cyber: "terminal",
};

const noAnim = (): ElementAnim => ({ style: "none", duration: 400, delay: 0 });
export const DEFAULT_ELEMENTS = {
  avatar: noAnim(),
  name: noAnim(),
  badges: noAnim(),
  timestamp: noAnim(),
  message: noAnim(),
};

export const DEFAULT_AFFIXES = { name: { prefix: "", suffix: "" }, message: { prefix: "", suffix: "" } };

const cell = (col: number, row: number, alignX: GridCell["alignX"] = "start", colSpan = 1): GridCell => ({
  col,
  row,
  colSpan,
  rowSpan: 1,
  alignX,
  alignY: "center",
});
export const DEFAULT_GRID: GridLayout = {
  columns: [1, 3],
  rows: 2,
  gap: 6,
  cells: {
    name: cell(1, 1),
    badges: cell(2, 1),
    timestamp: cell(2, 1, "end"),
    message: cell(1, 2, "stretch", 2),
    label1: cell(1, 1),
    label2: cell(2, 1, "end"),
  },
};

export const DEFAULT_FREE: FreeLayout = {
  width: 340,
  height: 72,
  parts: {
    name: { x: 10, y: 8 },
    badges: { x: 140, y: 8 },
    timestamp: { x: 280, y: 8 },
    message: { x: 10, y: 32, w: 320, lines: 2 },
    label1: { x: 10, y: 8 },
    label2: { x: 250, y: 8 },
  },
};

export const ROLE_IDS = ["member", "verified", "moderator", "owner"] as const;

export const DEFAULT_ROLE_BUBBLES = { member: null, verified: null, moderator: null, owner: null };
