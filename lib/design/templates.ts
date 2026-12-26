import { DEFAULT_AFFIXES, DEFAULT_ELEMENTS, DEFAULT_FREE, DEFAULT_GRID, DEFAULT_ROLE_BUBBLES, LEGACY_TEMPLATE_IDS } from "./defaults";
import type { FontId } from "../fonts";
import type { Card, Decoration, Design, ElementAnim, Fill, GridCell, RoleOverride, Surface, TemplateId } from "./model";

/** Konstruktor kecil supaya definisi template tetap ringkas dan seragam. */
const solid = (color: string, opacity = 100): Fill => ({ mode: "solid", color, color2: color, angle: 135, opacity });
const noFill = (): Fill => ({ mode: "none", color: "#000000", color2: "#000000", angle: 135, opacity: 100 });

const bar = (id: string, side: "left" | "right" | "top" | "bottom", color: string, thickness = 3): Decoration => ({
  id,
  kind: "accent-bar",
  side,
  thickness,
  color,
  color2: color,
});
const halftone = (id: string, color: string, size = 8, opacity = 14): Decoration => ({ id, kind: "halftone", color, size, opacity });
const bevel = (id: string, light: string, dark: string, width = 2): Decoration => ({ id, kind: "bevel", light, dark, width });
const notch = (id: string, at: number, color: string, size = 7): Decoration => ({ id, kind: "notch", size, at, color });
const tail = (id: string, side: "left" | "right" | "bottom", size: number, offset: number): Decoration => ({ id, kind: "tail", side, size, offset });
const corners = (id: string, color: string, size = 10, thickness = 2): Decoration => ({ id, kind: "corners", size, thickness, color });
const anim = (style: ElementAnim["style"], duration = 320, delay = 0): ElementAnim => ({ style, duration, delay });
const cell = (col: number, row: number, alignX: GridCell["alignX"] = "start", o: Partial<GridCell> = {}): GridCell => ({
  col,
  row,
  colSpan: 1,
  rowSpan: 1,
  alignX,
  alignY: "center",
  ...o,
});

const surface = (o: Partial<Surface> = {}): Surface => ({
  fill: solid("#1B1F27", 90),
  radius: 14,
  padding: 10,
  borderWidth: 0,
  borderColor: "#7DD3FC",
  shadow: "none",
  shadowColor: "#000000",
  decorations: [],
  shape: "round",
  cut: 12,
  ...o,
});
const role = (s: Surface, textColor: string | null = null): RoleOverride => ({ surface: s, textColor });

interface CardOpts {
  header: Fill;
  memberHeader: Fill;
  /** Nama dan nominal di header. */
  name: string;
  amount: string;
  /** Teks di badan kartu (dan di header Membership). */
  text: string;
  memberText?: string;
  amountSize?: number;
  /** Permukaan kartu kalau berbeda dari bubble. */
  card?: Surface;
}

/**
 * Kartu Super Chat, Membership, dan Sticker diturunkan dari bubble supaya tampil sekeluarga. Ekor balon
 * tidak ikut: kartu memotong isinya (overflow hidden), jadi akan terpotong.
 */
function cards(bubble: Surface, o: CardOpts): Pick<Design, "superChat" | "membership" | "sticker"> {
  const from = o.card ?? bubble;
  const cardSurface: Surface = {
    ...from,
    fill: from.fill.mode === "none" ? solid("#1B1F27", 90) : from.fill,
    padding: Math.max(from.padding, 10),
    decorations: from.decorations.filter((d) => d.kind !== "tail").map((d) => ({ ...d })),
  };
  const base = (header: Fill, text: string): Card => ({
    surface: cardSurface,
    headerFill: header,
    colorMode: "custom",
    nameColor: o.name,
    amountColor: o.amount,
    textColor: text,
    amountSize: o.amountSize ?? 125,
    amountWeight: 700,
    amountGap: 6,
    showAvatar: true,
  });
  return {
    superChat: base(o.header, o.text),
    membership: { ...base(o.memberHeader, o.memberText ?? o.text), nameColor: o.memberText ?? o.name },
    // Sticker tidak punya header: nama ada di badan kartu, jadi memakai warna teks badan.
    sticker: { ...base(o.header, o.text), nameColor: o.text, size: 96 },
  };
}

const DEFAULT_ORDER: Design["message"]["order"] = ["timestamp", "name", "badges", "message"];

const PLAIN_BUBBLE = surface({ fill: noFill() });

const BASE: Design = {
  v: 2,
  name: "Plain",
  templateId: "plain",
  font: "system",
  fontSize: 20,
  panel: { color: "#0F1115", opacity: 0 },
  hideChrome: true,
  hideTicker: true,
  canvas: { preset: "portrait", width: 1080, height: 1920, vertical: "bottom" },
  edge: "soft",
  animation: { style: "slide-up", duration: 360, easing: "smooth" },
  row: { gap: 8, align: "left", maxWidth: 100, autoScale: true, refWidth: 400, avatarPosition: "left" },
  message: { layout: "inline", order: DEFAULT_ORDER, grid: DEFAULT_GRID, free: DEFAULT_FREE },
  elements: DEFAULT_ELEMENTS,
  effects: [],
  labels: [],
  affixes: DEFAULT_AFFIXES,
  roleBubbles: DEFAULT_ROLE_BUBBLES,
  bubble: { ...PLAIN_BUBBLE, show: false, roleTint: false, tilt: 0 },
  avatar: { show: true, size: 32, shape: "circle", ringWidth: 0, ringColor: "#7DD3FC", frame: { url: "", scale: 130 } },
  panelImages: [],
  nameStyle: {
    size: 100,
    weight: 700,
    uppercase: false,
    spacing: 0,
    tab: { mode: "none", text: "#FFFFFF", radius: 6 },
    colors: { viewer: "#D5D9E2", member: "#7BE5AE", moderator: "#8CC2FF", owner: "#FFD65A" },
  },
  text: { color: "#F4F5F8", weight: 500, size: 100, lineHeight: 135 },
  timestamp: { show: false, opacity: 60, size: 75 },
  badges: { show: true },
  ...cards(PLAIN_BUBBLE, {
    header: solid("#2A2C30"),
    memberHeader: solid("#2F3136"),
    name: "#F4F5F8",
    amount: "#FFFFFF",
    text: "#F4F5F8",
  }),
};

type Patch = Partial<{
  [K in keyof Design]: Design[K] extends object ? Partial<Design[K]> : Design[K];
}>;

function make(id: TemplateId, name: string, patch: Patch): Design {
  const merged: Design = { ...BASE, ...(patch as Partial<Design>) };
  for (const key of ["panel", "animation", "row", "message", "avatar", "nameStyle", "text", "timestamp", "badges"] as const) {
    const p = patch[key];
    if (p) (merged as Record<string, unknown>)[key] = { ...BASE[key], ...p };
  }
  merged.name = name;
  merged.templateId = id;
  return merged;
}

/* ---------- Template ----------
 * Setiap template punya SATU ide struktur (letak nama, bentuk bubble, atau cara peran dibedakan), bukan sekadar
 * palet. Kontras dijaga oleh tests/contrast.test.ts: teks pesan minimal 4.5:1 terhadap bubble, huruf di blok nama
 * minimal 4.5:1 terhadap warna peran.
 */

/*
 * Palet: tiap template punya satu netral latar, satu netral teks, satu warna merek (unik antar template), dan paling
 * banyak satu aksen dari keluarga hue yang sama. Peran dibedakan oleh struktur dan bobot (tebal strip, garis tepi,
 * bentuk balon, karakter, kertas), bukan oleh hue baru per peran. tests/contrast.test.ts menjaga jumlah hue.
 */

/** Jendela: tiap pesan satu jendela sistem lawas, title bar teal yang sama untuk semua; peran lewat bingkai dan lencana. */
function windowTpl(): Design {
  const teal = "#1D6A72";
  const win = (o: Partial<Surface> = {}) =>
    surface({
      fill: solid("#C3C6C9", 100),
      radius: 0,
      padding: 10,
      borderWidth: 1,
      borderColor: "#141414",
      decorations: [bevel("window-bevel", "#FFFFFF", "#6E7378", 2)],
      ...o,
    });
  const bubble = win();
  return make("window", "Jendela", {
    font: "system",
    fontSize: 19,
    edge: "none",
    animation: { style: "zoom", duration: 200, easing: "snappy" },
    row: { ...BASE.row, gap: 10 },
    message: { ...BASE.message, layout: "stacked", order: ["name", "badges", "timestamp", "message"] },
    bubble: { ...bubble, show: true, roleTint: false, tilt: 0 },
    nameStyle: { ...BASE.nameStyle, size: 90, tab: { mode: "bar", text: "#FFFFFF", radius: 0 }, colors: { viewer: teal, member: teal, moderator: teal, owner: teal } },
    text: { ...BASE.text, color: "#141414", weight: 500 },
    avatar: { ...BASE.avatar, shape: "square", size: 30, ringWidth: 1, ringColor: "#141414" },
    timestamp: { show: true, opacity: 80, size: 75 },
    roleBubbles: {
      ...DEFAULT_ROLE_BUBBLES,
      // Moderator: bingkai tebal seperti jendela aktif. Owner: bingkai tebal dan badan abu terang seperti dialog utama.
      moderator: role(win({ borderWidth: 3 })),
      owner: role(win({ borderWidth: 3, fill: solid("#DDE0E2", 100) })),
    },
    ...cards(bubble, {
      header: solid(teal),
      memberHeader: solid(teal),
      name: "#FFFFFF",
      amount: "#FFFFFF",
      text: "#141414",
      memberText: "#FFFFFF",
      amountSize: 140,
    }),
  });
}

/** Terminal Log: satu baris per pesan dalam kolom (jam, <nama>, pesan), fosfor hijau di atas arang hangat; peran lewat tebal strip kiri. */
function terminal(): Design {
  const green = "#7FD69A";
  const coal = "#1A1814";
  const bubble = surface({ fill: solid(coal, 90), radius: 0, padding: 7 });
  const gutter = (id: string, w: number, fill = coal) => role(surface({ ...bubble, fill: solid(fill, 90), decorations: [bar(id, "left", green, w)] }));
  return make("terminal", "Terminal Log", {
    font: "jetbrains-mono",
    fontSize: 16,
    edge: "none",
    animation: { style: "fade", duration: 160, easing: "linear" },
    row: { ...BASE.row, gap: 2 },
    message: {
      ...BASE.message,
      layout: "grid",
      grid: {
        columns: [2, 5, 8],
        rows: 1,
        gap: 8,
        cells: {
          timestamp: cell(1, 1, "start", { alignY: "start" }),
          name: cell(2, 1, "start", { alignY: "start" }),
          badges: cell(2, 1, "end", { alignY: "start" }),
          message: cell(3, 1, "stretch", { alignY: "start" }),
          label1: cell(1, 1),
          label2: cell(1, 1),
        },
      },
    },
    bubble: { ...bubble, show: true, roleTint: false, tilt: 0 },
    badges: { show: false },
    // Satu hijau untuk semua nama; owner memakai hijau yang lebih terang dari keluarga yang sama.
    nameStyle: { ...BASE.nameStyle, size: 85, colors: { viewer: green, member: green, moderator: green, owner: "#C2F2CF" } },
    text: { ...BASE.text, color: "#E6E1D6", weight: 400, lineHeight: 140 },
    timestamp: { show: true, opacity: 70, size: 85 },
    avatar: { ...BASE.avatar, show: false },
    affixes: { name: { prefix: "<", suffix: ">" }, message: { prefix: "", suffix: "" } },
    elements: { ...DEFAULT_ELEMENTS, message: anim("wipe", 420, 60) },
    roleBubbles: {
      ...DEFAULT_ROLE_BUBBLES,
      member: gutter("term-member", 2),
      moderator: gutter("term-mod", 5),
      owner: gutter("term-owner", 8, "#24211B"),
    },
    ...cards(bubble, {
      card: surface({ fill: solid(coal, 94), radius: 0, padding: 10, borderWidth: 1, borderColor: green }),
      header: solid("#1F3324"),
      memberHeader: solid("#1F3324"),
      name: "#E6E1D6",
      amount: green,
      text: "#E6E1D6",
    }),
  });
}

/** Jam Besar: jam kirim besar di kolom kiri, baris menyambung bergaris di atas arang; peran lewat tebal strip jingga. */
function clock(): Design {
  const orange = "#EE7B30";
  const rule = "#2E2F33";
  const coal = "#151619";
  const bubble = surface({ fill: solid(coal, 94), radius: 0, padding: 10, decorations: [bar("clock-rule", "bottom", rule, 2)] });
  const marked = (id: string, w: number, fill = coal) =>
    role(surface({ ...bubble, fill: solid(fill, 94), decorations: [bar(`${id}-rule`, "bottom", rule, 2), bar(`${id}-mark`, "left", orange, w)] }));
  return make("clock", "Jam Besar", {
    font: "chakra-petch",
    fontSize: 19,
    edge: "none",
    animation: { style: "slide-left", duration: 240, easing: "snappy" },
    row: { ...BASE.row, gap: 0 },
    message: {
      ...BASE.message,
      layout: "grid",
      grid: {
        columns: [2, 5],
        rows: 2,
        gap: 4,
        cells: {
          timestamp: cell(1, 1, "start", { rowSpan: 2 }),
          name: cell(2, 1),
          badges: cell(2, 1, "end"),
          message: cell(2, 2, "stretch", { alignY: "start" }),
          label1: cell(2, 1, "end"),
          label2: cell(2, 1, "end"),
        },
      },
    },
    bubble: { ...bubble, show: true, roleTint: false, tilt: 0 },
    // Nama netral untuk semua; owner jingga, satu-satunya nama berwarna.
    nameStyle: { ...BASE.nameStyle, size: 80, uppercase: true, spacing: 2, colors: { viewer: "#B4AFA6", member: "#B4AFA6", moderator: "#B4AFA6", owner: orange } },
    text: { ...BASE.text, color: "#F1EFEA", weight: 500 },
    timestamp: { show: true, opacity: 100, size: 190 },
    avatar: { ...BASE.avatar, show: false },
    elements: { ...DEFAULT_ELEMENTS, timestamp: anim("drop", 260) },
    roleBubbles: {
      ...DEFAULT_ROLE_BUBBLES,
      member: marked("clock-member", 3),
      moderator: marked("clock-mod", 6),
      owner: marked("clock-owner", 10, "#1E1A16"),
    },
    ...cards(bubble, {
      header: solid(orange),
      memberHeader: solid("#2A2B30"),
      name: "#1A0E05",
      amount: "#1A0E05",
      text: "#F1EFEA",
      memberText: "#F1EFEA",
      amountSize: 150,
    }),
  });
}

/** Kartu Krem (id lama "mascot", dipertahankan demi link): bubble krem bergaris bawah zaitun dengan siku bingkai zaitun; owner bergaris lebih tebal dan siku lebih besar. */
function creamCard(): Design {
  const ink = "#3A2A20";
  const olive = "#6E8B3D";
  const paper = (id: string, o: { line?: number; border?: number; fill?: string; corner?: number } = {}) =>
    surface({
      fill: solid(o.fill ?? "#FFF4E4", 100),
      radius: 16,
      padding: 12,
      borderWidth: o.border ?? 2,
      borderColor: ink,
      decorations: [bar(`${id}-line`, "bottom", olive, o.line ?? 5), corners(`${id}-corners`, olive, o.corner ?? 10, o.corner ? 3 : 2)],
    });
  const bubble = paper("card");
  return make("mascot", "Kartu Krem", {
    font: "nunito",
    edge: "none",
    animation: { style: "pop", duration: 380, easing: "bounce" },
    message: { ...BASE.message, layout: "stacked", order: ["name", "badges", "timestamp", "message"] },
    bubble: { ...bubble, show: true, roleTint: false, tilt: 0 },
    nameStyle: { ...BASE.nameStyle, size: 92, colors: { viewer: "#4F6A25", member: "#4F6A25", moderator: "#4F6A25", owner: "#4F6A25" } },
    text: { ...BASE.text, color: ink, weight: 600 },
    avatar: { ...BASE.avatar, size: 34, ringWidth: 2, ringColor: ink },
    roleBubbles: {
      ...DEFAULT_ROLE_BUBBLES,
      member: role(paper("card-member", { corner: 12 })),
      moderator: role(paper("card-mod", { border: 3, corner: 14 })),
      owner: role(paper("card-owner", { border: 3, line: 9, fill: "#FFF9F0", corner: 18 })),
    },
    ...cards(bubble, {
      header: solid("#E2EACF"),
      memberHeader: solid("#E2EACF"),
      name: ink,
      amount: "#4F6A25",
      text: ink,
    }),
  });
}

/** Kertas Tempel: catatan kuning miring, nama di selotip; owner menulis dengan tinta pulpen biru, moderator di kartu putih. */
function sticky(): Design {
  const note = (fill: string, o: Partial<Surface> = {}) => surface({ fill: solid(fill, 100), radius: 2, padding: 12, shadow: "soft", shadowColor: "#000000", ...o });
  const yellow = "#F6DF6B";
  const pen = "#2E4A9E";
  const bubble = note(yellow);
  return make("sticky", "Kertas Tempel", {
    font: "special-elite",
    edge: "none",
    animation: { style: "pop", duration: 360, easing: "bounce" },
    row: { ...BASE.row, gap: 14, maxWidth: 90 },
    message: { ...BASE.message, order: ["timestamp", "name", "message", "badges"] },
    bubble: { ...bubble, show: true, roleTint: false, tilt: -2 },
    // Selotip krem yang sama untuk semua; owner memakai selotip bertinta biru pulpen yang pucat.
    nameStyle: { ...BASE.nameStyle, size: 85, tab: { mode: "tape", text: "#2B2418", radius: 1 }, colors: { viewer: "#F3EFE4", member: "#F3EFE4", moderator: "#F3EFE4", owner: "#D4DCF2" } },
    text: { ...BASE.text, color: "#2B2418", weight: 400, lineHeight: 140 },
    avatar: { ...BASE.avatar, shape: "square", size: 30, ringWidth: 2, ringColor: "#FFFFFF" },
    roleBubbles: {
      ...DEFAULT_ROLE_BUBBLES,
      moderator: role(note("#FFFDF5")),
      owner: role(note(yellow, { shadow: "hard", shadowColor: "#2B2418" }), pen),
    },
    ...cards(bubble, {
      card: note("#FFFDF5"),
      header: solid(yellow),
      memberHeader: solid(yellow),
      name: "#2B2418",
      amount: pen,
      text: "#2B2418",
      amountSize: 140,
    }),
  });
}

/** Tiket: header dan isi dipisah garis sobek dengan gigitan di kedua sisi; stub ungu di kiri menebal per peran. */
function ticket(): Design {
  const violet = "#5E44A0";
  const stub = (id: string, w: number, o: { fill?: string; color?: string } = {}) =>
    surface({
      fill: solid(o.fill ?? "#FBF3E4", 100),
      radius: 8,
      padding: 12,
      decorations: [bar(`${id}-stub`, "left", o.color ?? violet, w), notch(`${id}-notch`, 36, "#B5A88F", 7)],
    });
  const bubble = stub("ticket", 4);
  return make("ticket", "Tiket", {
    font: "space-grotesk",
    fontSize: 19,
    edge: "none",
    animation: { style: "slide-up", duration: 320, easing: "smooth" },
    row: { ...BASE.row, gap: 8 },
    message: {
      ...BASE.message,
      layout: "grid",
      grid: {
        // Lencana dan jam di kolom sendiri: di bubble sempit keduanya tidak saling tindih.
        columns: [4, 1, 1],
        rows: 2,
        gap: 9,
        cells: {
          name: cell(1, 1),
          badges: cell(2, 1, "end"),
          timestamp: cell(3, 1, "end"),
          message: cell(1, 2, "stretch", { colSpan: 3, alignY: "start" }),
          label1: cell(2, 1, "start"),
          label2: cell(2, 1, "start"),
        },
      },
    },
    bubble: { ...bubble, show: true, roleTint: false, tilt: 0 },
    nameStyle: { ...BASE.nameStyle, size: 88, uppercase: true, spacing: 1, colors: { viewer: "#4A3385", member: "#4A3385", moderator: "#4A3385", owner: "#4A3385" } },
    text: { ...BASE.text, color: "#2A2118", weight: 500 },
    timestamp: { show: true, opacity: 75, size: 80 },
    avatar: { ...BASE.avatar, shape: "rounded", size: 32 },
    roleBubbles: {
      ...DEFAULT_ROLE_BUBBLES,
      member: role(stub("ticket-member", 7)),
      // Moderator: stub tinta gelap. Owner: stub paling tebal di kertas yang lebih tua.
      moderator: role(stub("ticket-mod", 7, { color: "#2A2118" })),
      owner: role(stub("ticket-owner", 12, { fill: "#F4E6CC" })),
    },
    ...cards(bubble, {
      card: surface({ fill: solid("#FBF3E4", 100), radius: 8, padding: 12, decorations: [notch("ticket-card-notch", 64, "#B5A88F", 9)] }),
      header: solid(violet),
      memberHeader: solid(violet),
      name: "#FFFFFF",
      amount: "#FFFFFF",
      text: "#2A2118",
      memberText: "#FFFFFF",
      amountSize: 150,
    }),
  });
}

/** Komik: balon ucapan bergaris tinta dengan ekor ke avatar; owner berteriak di balon merah, moderator di balon kotak, Super Chat kotak narasi. */
function comic(): Design {
  const ink = "#111111";
  const red = "#C8281F";
  const balloon = (fill: string, o: Partial<Surface> = {}) =>
    surface({ fill: solid(fill, 100), radius: 20, padding: 12, borderWidth: 3, borderColor: ink, decorations: [tail("comic-tail", "left", 16, 8)], ...o });
  const bubble = balloon("#FFFFFF");
  return make("comic", "Komik", {
    font: "baloo-2",
    edge: "none",
    animation: { style: "pop", duration: 300, easing: "bounce" },
    row: { ...BASE.row, gap: 10 },
    bubble: { ...bubble, show: true, roleTint: false, tilt: 0 },
    nameStyle: { ...BASE.nameStyle, uppercase: true, spacing: 1, size: 88, colors: { viewer: ink, member: ink, moderator: ink, owner: "#FFFFFF" } },
    text: { ...BASE.text, color: ink, weight: 600 },
    avatar: { ...BASE.avatar, size: 36, ringWidth: 3, ringColor: ink },
    roleBubbles: {
      ...DEFAULT_ROLE_BUBBLES,
      moderator: role(balloon("#FFFFFF", { radius: 4 })),
      owner: role(balloon(red, { borderWidth: 4, decorations: [tail("comic-owner-tail", "left", 18, 8), halftone("comic-owner-dots", ink, 7, 16)] }), "#FFFFFF"),
    },
    ...cards(bubble, {
      card: surface({ fill: solid("#F6F2E9", 100), radius: 0, padding: 12, borderWidth: 3, borderColor: ink, shadow: "hard", shadowColor: ink }),
      header: solid(ink),
      memberHeader: solid(ink),
      name: "#FFFFFF",
      amount: "#FFFFFF",
      text: ink,
      memberText: "#FFFFFF",
      amountSize: 140,
    }),
  });
}

/** Tanpa bubble: font sistem (tanpa unduhan), teks bersih bertepi lembut supaya terbaca di atas game apa pun. */
function plain(): Design {
  return make("plain", "Polos", {
    edge: "soft",
    // Tanpa hue: empat tingkat abu, makin terang makin tinggi perannya (owner putih seperti pesan, tapi tebal). Semua minimal 7:1 di atas hitam.
    nameStyle: { ...BASE.nameStyle, colors: { viewer: "#A8AFBA", member: "#C9CFD8", moderator: "#E8EBEF", owner: "#FFFFFF" } },
    text: { ...BASE.text, color: "#FFFFFF", weight: 600 },
  });
}


/* ---------- Arah Balon ----------
 * Avatar bulat, balon bicara berekor ke avatar, nama kecil di baris atas balon, balon berwarna per peran.
 * Satu pembangun untuk enam template; yang membedakan tiap template bukan hanya palet: font, bentuk tepi, sisi
 * avatar, dan cara owner dibalik (terbalik terang-gelap, tepi tebal, atau balon berwarna merek).
 */
interface BalonRole {
  fill: string;
  /** Warna nama di dalam balon ini. */
  name: string;
  /** Warna teks pesan bila berbeda dari teks dasar. */
  text?: string;
  border?: [number, string];
}
interface BalonDef {
  id: TemplateId;
  name: string;
  font: FontId;
  radius: number;
  side?: "left" | "right";
  text: string;
  viewer: BalonRole;
  member: BalonRole;
  moderator: BalonRole;
  owner: BalonRole;
  /** Border balon dasar (peran yang tidak menyebut border sendiri ikut ini). */
  border?: [number, string];
  header: { viewer: string; member: string; name: string; amount: string; memberText: string };
}

function balon(b: BalonDef): Design {
  const side = b.side ?? "left";
  const mk = (r: BalonRole): Surface => {
    const [bw, bc] = r.border ?? b.border ?? [0, r.fill];
    return surface({ fill: solid(r.fill, 96), radius: b.radius, padding: 10, borderWidth: bw, borderColor: bc, decorations: [tail("balon-tail", side, 9, 10)] });
  };
  const bubble = mk(b.viewer);
  return make(b.id, b.name, {
    font: b.font,
    edge: "none",
    animation: { style: "slide-up", duration: 320, easing: "smooth" },
    row: { ...BASE.row, gap: 9, align: side, avatarPosition: side },
    // Nama dan lencana satu baris kecil di atas pesan, di dalam balon.
    message: { ...BASE.message, layout: "stacked", order: ["name", "badges", "timestamp", "message"] },
    bubble: { ...bubble, show: true, roleTint: false, tilt: 0 },
    nameStyle: {
      ...BASE.nameStyle,
      size: 82,
      weight: 700,
      colors: { viewer: b.viewer.name, member: b.member.name, moderator: b.moderator.name, owner: b.owner.name },
    },
    text: { ...BASE.text, color: b.text, weight: 500 },
    avatar: { ...BASE.avatar, size: 32 },
    roleBubbles: {
      ...DEFAULT_ROLE_BUBBLES,
      member: role(mk(b.member), b.member.text ?? null),
      moderator: role(mk(b.moderator), b.moderator.text ?? null),
      owner: role(mk(b.owner), b.owner.text ?? null),
    },
    ...cards(bubble, {
      header: solid(b.header.viewer),
      memberHeader: solid(b.header.member),
      name: b.header.name,
      amount: b.header.amount,
      text: b.text,
      memberText: b.header.memberText,
      amountSize: 140,
    }),
  });
}

/** Balon Kristal (bawaan): balon tinta biru, peran lewat warna balon; owner berbalon biru kristal. */
const crystal = (): Design =>
  balon({
    id: "crystal", name: "Balon Kristal", font: "dm-sans", radius: 16, text: "#F4F6F8",
    viewer: { fill: "#1C2733", name: "#C5D2E0" },
    member: { fill: "#173A24", name: "#7BE3A0" },
    moderator: { fill: "#1E2F66", name: "#A9C0FF" },
    owner: { fill: "#57C1F0", name: "#0B1726", text: "#0B1726" },
    header: { viewer: "#57C1F0", member: "#57C1F0", name: "#0B1726", amount: "#0B1726", memberText: "#0B1726" },
  });

/** Balon Krem: kertas krem bertinta, serif; owner dibalik jadi balon terakota. */
const balonKrem = (): Design =>
  balon({
    id: "balon-krem", name: "Balon Krem", font: "fraunces", radius: 14, text: "#2A2118", border: [2, "#2A2118"],
    viewer: { fill: "#FBF3E4", name: "#5A4A38" },
    member: { fill: "#E6EFCB", name: "#3E6B1F" },
    moderator: { fill: "#DDE6FA", name: "#2B4A9E" },
    owner: { fill: "#B5452B", name: "#FFFFFF", text: "#FFFFFF" },
    header: { viewer: "#B5452B", member: "#B5452B", name: "#FFFFFF", amount: "#FFFFFF", memberText: "#FFFFFF" },
  });

/** Balon Arang: tanpa hue; peran lewat tebal garis tepi, owner dibalik terang. */
const balonArang = (): Design =>
  balon({
    id: "balon-arang", name: "Balon Arang", font: "space-grotesk", radius: 12, text: "#F5F5F5",
    viewer: { fill: "#1B1B1B", name: "#BDBDBD", border: [0, "#1B1B1B"] },
    member: { fill: "#1B1B1B", name: "#D9D9D9", border: [1, "#BDBDBD"] },
    moderator: { fill: "#1B1B1B", name: "#EEEEEE", border: [3, "#EEEEEE"] },
    owner: { fill: "#F5F5F5", name: "#1B1B1B", text: "#1B1B1B", border: [0, "#F5F5F5"] },
    header: { viewer: "#F5F5F5", member: "#BDBDBD", name: "#1B1B1B", amount: "#1B1B1B", memberText: "#1B1B1B" },
  });

/** Balon Hutan: hijau tua membulat penuh; owner berbalon hijau muda. */
const balonHutan = (): Design =>
  balon({
    id: "balon-hutan", name: "Balon Hutan", font: "nunito", radius: 22, text: "#F1F5E9",
    viewer: { fill: "#16301F", name: "#B9D1BF" },
    member: { fill: "#1E4A2C", name: "#A5E8B4" },
    moderator: { fill: "#1F4559", name: "#A8DAF2" },
    owner: { fill: "#CDEBB0", name: "#14301F", text: "#14301F" },
    header: { viewer: "#CDEBB0", member: "#CDEBB0", name: "#14301F", amount: "#14301F", memberText: "#14301F" },
  });

/** Balon Senja: ungu anggur hangat; owner berbalon jingga. */
const balonSenja = (): Design =>
  balon({
    id: "balon-senja", name: "Balon Senja", font: "baloo-2", radius: 18, text: "#FFF1E6",
    viewer: { fill: "#3A1F3D", name: "#E3C2E6" },
    member: { fill: "#5A2A44", name: "#FFB3C7" },
    moderator: { fill: "#3C2A6B", name: "#CBBFFF" },
    owner: { fill: "#F4A259", name: "#2A1330", text: "#2A1330" },
    header: { viewer: "#F4A259", member: "#F4A259", name: "#2A1330", amount: "#2A1330", memberText: "#2A1330" },
  });

/** Balon Salju: putih bertepi tipis untuk latar gelap; avatar dan ekor di kanan, owner berbalon indigo. */
const balonSalju = (): Design =>
  balon({
    id: "balon-salju", name: "Balon Salju", font: "dm-sans", radius: 16, side: "right", text: "#14181F", border: [1, "#CBD2DC"],
    viewer: { fill: "#FFFFFF", name: "#4A5565" },
    member: { fill: "#E3F4EA", name: "#1F7A46" },
    moderator: { fill: "#E4EAFF", name: "#2F4FBF" },
    owner: { fill: "#3B3FD9", name: "#FFFFFF", text: "#FFFFFF", border: [1, "#3B3FD9"] },
    header: { viewer: "#3B3FD9", member: "#3B3FD9", name: "#FFFFFF", amount: "#FFFFFF", memberText: "#FFFFFF" },
  });

/**
 * Panel Manga: balon kotak bergaris tinta tebal, screentone titik di sudut, nama di label miring; peran lewat
 * tebal garis dan screentone, owner berbalon merah muda. Slot GIF dipakai lewat pin gambar dan gambar panel milik
 * user (template tidak membawa GIF berhak cipta).
 */
const manga = (): Design => {
  const ink = "#111111";
  const pink = "#F25C8A";
  const panel = (fill: string, o: Partial<Surface> = {}) =>
    surface({ fill: solid(fill, 100), radius: 2, padding: 10, borderWidth: 3, borderColor: ink, shadow: "hard", shadowColor: ink, decorations: [tail("manga-tail", "left", 9, 10), halftone("manga-dots", ink, 6, 12)], ...o });
  const d = balon({
    id: "manga", name: "Panel Manga", font: "bebas-neue", radius: 2, text: ink, border: [3, ink],
    viewer: { fill: "#FFFFFF", name: ink },
    member: { fill: "#FFFFFF", name: "#1F7A46" },
    moderator: { fill: "#E4EAFF", name: "#2F4FBF" },
    owner: { fill: pink, name: ink, text: ink, border: [4, ink] },
    header: { viewer: ink, member: ink, name: "#FFFFFF", amount: "#FFFFFF", memberText: "#FFFFFF" },
  });
  const bubble = panel("#FFFFFF");
  return {
    ...d,
    bubble: { ...bubble, show: true, roleTint: false, tilt: 0 },
    nameStyle: { ...d.nameStyle, uppercase: true, spacing: 1, size: 90, tab: { mode: "tab", text: "#FFFFFF", radius: 0 }, colors: { viewer: ink, member: "#1F7A46", moderator: "#2F4FBF", owner: ink } },
    text: { ...d.text, weight: 600 },
    avatar: { ...d.avatar, ringWidth: 3, ringColor: ink },
    roleBubbles: {
      ...d.roleBubbles,
      member: role(panel("#FFFFFF", { borderWidth: 4 })),
      moderator: role(panel("#E4EAFF", { borderWidth: 4, decorations: [tail("manga-tail", "left", 9, 10)] })),
      owner: role(panel(pink, { borderWidth: 5, decorations: [tail("manga-owner-tail", "left", 12, 10), halftone("manga-owner-dots", ink, 7, 22)] }), ink),
    },
  };
};

export interface Template {
  id: Exclude<TemplateId, "custom">;
  name: string;
  tagline: string;
  /** Palet tertulis: netral latar, netral teks, warna merek, dan aksen opsional dari keluarga hue yang sama. */
  palette: { bg: string; text: string; brand: string | null; accent?: string; /** Hue peran (member, moderator) yang sah selain merek, khusus keluarga Balon. */ roles?: string[] };
  design: Design;
}

/** Template lama: tidak tampil di galeri, tetap dibaca lewat `?template=` dan desain tersimpan. */
export const LEGACY_TEMPLATES: Template[] = [
  { id: "window", name: "Jendela", tagline: "Tiap pesan satu jendela lawas: nama di title bar teal, tepi timbul", palette: { bg: "#C3C6C9", text: "#141414", brand: "#1D6A72" }, design: windowTpl() },
  { id: "terminal", name: "Terminal Log", tagline: "Kolom jam, <nama>, pesan; peran lewat tebal strip kiri", palette: { bg: "#1A1814", text: "#E6E1D6", brand: "#7FD69A" }, design: terminal() },
  { id: "clock", name: "Jam Besar", tagline: "Jam kirim besar di kolom kiri, baris menyambung bergaris", palette: { bg: "#151619", text: "#F1EFEA", brand: "#EE7B30" }, design: clock() },
  { id: "mascot", name: "Kartu Krem", tagline: "Kartu krem bersiku zaitun, garis bawah dan siku menebal per peran", palette: { bg: "#FFF4E4", text: "#3A2A20", brand: "#6E8B3D" }, design: creamCard() },
  { id: "sticky", name: "Kertas Tempel", tagline: "Catatan kuning miring, nama di selotip", palette: { bg: "#F6DF6B", text: "#2B2418", brand: "#F6DF6B", accent: "#2E4A9E" }, design: sticky() },
  { id: "ticket", name: "Tiket", tagline: "Header dan isi dipisah garis sobek, stub ungu menebal per peran", palette: { bg: "#FBF3E4", text: "#2A2118", brand: "#5E44A0" }, design: ticket() },
  { id: "comic", name: "Komik", tagline: "Balon ucapan berekor ke avatar, Super Chat jadi kotak narasi", palette: { bg: "#FFFFFF", text: "#111111", brand: "#C8281F" }, design: comic() },
  { id: "plain", name: "Polos", tagline: "Tanpa bubble: teks bersih bertepi lembut", palette: { bg: "#000000", text: "#FFFFFF", brand: null, accent: "#A8AFBA" }, design: plain() },
];
export const TEMPLATES: Template[] = [
  { id: "crystal", name: "Balon Kristal", tagline: "Balon tinta berekor ke avatar, peran lewat warna balon, owner biru kristal", palette: { bg: "#1C2733", text: "#F4F6F8", brand: "#57C1F0", roles: ["#2BA640", "#5E84F1"] }, design: crystal() },
  { id: "balon-krem", name: "Balon Krem", tagline: "Kertas krem bertepi tinta, huruf serif, owner balon terakota", palette: { bg: "#FBF3E4", text: "#2A2118", brand: "#B5452B", roles: ["#6E8F3F", "#4A6BC4"] }, design: balonKrem() },
  { id: "balon-arang", name: "Balon Arang", tagline: "Tanpa warna: peran lewat tebal garis, owner dibalik terang", palette: { bg: "#1B1B1B", text: "#F5F5F5", brand: null, accent: "#BDBDBD" }, design: balonArang() },
  { id: "balon-hutan", name: "Balon Hutan", tagline: "Hijau tua membulat penuh, owner hijau muda", palette: { bg: "#16301F", text: "#F1F5E9", brand: "#CDEBB0", roles: ["#3A7CA5"] }, design: balonHutan() },
  { id: "balon-senja", name: "Balon Senja", tagline: "Ungu anggur hangat, owner jingga", palette: { bg: "#3A1F3D", text: "#FFF1E6", brand: "#F4A259", roles: ["#7A3D5A", "#5A4AA8"] }, design: balonSenja() },
  { id: "manga", name: "Panel Manga", tagline: "Balon kotak bertinta tebal, screentone, label nama miring, slot GIF milikmu", palette: { bg: "#FFFFFF", text: "#111111", brand: "#F25C8A", roles: ["#1F7A46", "#2F4FBF"] }, design: manga() },
  { id: "balon-salju", name: "Balon Salju", tagline: "Putih bertepi tipis, avatar dan ekor di kanan, owner indigo", palette: { bg: "#FFFFFF", text: "#14181F", brand: "#3B3FD9", roles: ["#1F7A46", "#2F4FBF"] }, design: balonSalju() },
];


export const DEFAULT_TEMPLATE_ID = "crystal" as const;

export function templateById(id: TemplateId): Template {
  return TEMPLATES.find((t) => t.id === id) ?? LEGACY_TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}

/** Template untuk `?template=` dari tautan: id sekarang, atau padanan terdekat untuk id template lama. */
export function templateForLink(id: string): Template | null {
  const target = Object.hasOwn(LEGACY_TEMPLATE_IDS, id) ? LEGACY_TEMPLATE_IDS[id] : id;
  return TEMPLATES.find((t) => t.id === target) ?? LEGACY_TEMPLATES.find((t) => t.id === target) ?? null;
}

/** Salinan dalam supaya template asli tidak pernah berubah saat desain diedit. */
export function designFromTemplate(id: TemplateId, name?: string): Design {
  const t = templateById(id);
  const copy = JSON.parse(JSON.stringify(t.design)) as Design;
  if (name) copy.name = name;
  return copy;
}

export const DEFAULT_DESIGN: Design = designFromTemplate(DEFAULT_TEMPLATE_ID);
