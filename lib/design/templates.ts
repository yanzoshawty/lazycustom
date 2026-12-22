import { DEFAULT_AFFIXES, DEFAULT_ELEMENTS, DEFAULT_FREE, DEFAULT_GRID, DEFAULT_ROLE_BUBBLES, LEGACY_TEMPLATE_IDS } from "./defaults";
import type { ArtId, Card, Decoration, Design, ElementAnim, Fill, GridCell, RoleOverride, Surface, TemplateId } from "./model";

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
// Maskot bertengger di tepi atas bubble: tepi ada di 56/64 tinggi art, jadi hanya cakar (8px terbawah) yang masuk dan baris nama tidak tertutup.
// 60 bukan 64 supaya jarak baris cukup 48 (batas skema).
const art = (id: string, a: ArtId): Decoration => ({ id, kind: "art", art: a, anchor: "top-right", size: 60, offsetX: 14, offsetY: -52 });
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
 * Kartu Super Chat, Membership, dan Sticker diturunkan dari bubble supaya tampil sekeluarga. Ekor balon dan art
 * tidak ikut: kartu memotong isinya (overflow hidden), jadi keduanya akan terpotong.
 */
function cards(bubble: Surface, o: CardOpts): Pick<Design, "superChat" | "membership" | "sticker"> {
  const from = o.card ?? bubble;
  const cardSurface: Surface = {
    ...from,
    fill: from.fill.mode === "none" ? solid("#1B1F27", 90) : from.fill,
    padding: Math.max(from.padding, 10),
    decorations: from.decorations.filter((d) => d.kind !== "tail" && d.kind !== "art").map((d) => ({ ...d })),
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

/** Tab Nama: nama duduk di atas bubble sebagai tab biru es; peran bergeser terang gelapnya, owner bertepi. Template bawaan. */
function crystal(): Design {
  const ice = "#8EC9F5";
  const bubble = surface({ fill: solid("#0E1A2B", 94), radius: 12, padding: 12 });
  return make("crystal", "Tab Nama", {
    font: "dm-sans",
    edge: "none",
    animation: { style: "slide-up", duration: 340, easing: "smooth" },
    row: { ...BASE.row, gap: 10 },
    // Nama keluar dari alur sebagai tab, jadi lencana diletakkan di ujung pesan, bukan sendirian di baris pertama.
    message: { ...BASE.message, order: ["timestamp", "name", "message", "badges"] },
    bubble: { ...bubble, show: true, roleTint: false, tilt: 0 },
    nameStyle: {
      ...BASE.nameStyle,
      size: 85,
      tab: { mode: "tab", text: "#0B1726", radius: 7 },
      // Satu hue: viewer biru es, member lebih terang, moderator lebih dalam, owner hampir putih.
      colors: { viewer: ice, member: "#B8DDF8", moderator: "#62A9DE", owner: "#E3F2FD" },
    },
    text: { ...BASE.text, color: "#EAF2FB" },
    avatar: { ...BASE.avatar, size: 30 },
    elements: { ...DEFAULT_ELEMENTS, name: anim("drop", 300, 80) },
    roleBubbles: {
      ...DEFAULT_ROLE_BUBBLES,
      // Owner: badan bubble bertepi biru es, jadi tab dan badan terbaca satu blok yang lebih berat.
      owner: role(surface({ ...bubble, borderWidth: 2, borderColor: ice })),
    },
    // Super Chat memakai header biru es seperti tab, dengan huruf gelap dan nominal besar.
    ...cards(bubble, {
      header: solid(ice),
      memberHeader: solid("#B8DDF8"),
      name: "#0B1726",
      amount: "#0B1726",
      text: "#EAF2FB",
      memberText: "#0B1726",
      amountSize: 140,
    }),
  });
}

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

/** Maskot: bubble krem bergaris bawah zaitun yang sama untuk semua; maskot di tepi berganti aksesori per peran, owner bergaris lebih tebal. */
function mascot(): Design {
  const ink = "#3A2A20";
  const olive = "#6E8B3D";
  const paper = (id: string, a: ArtId, o: { line?: number; border?: number; fill?: string } = {}) =>
    surface({
      fill: solid(o.fill ?? "#FFF4E4", 100),
      radius: 16,
      padding: 12,
      borderWidth: o.border ?? 2,
      borderColor: ink,
      decorations: [bar(`${id}-line`, "bottom", olive, o.line ?? 5), art(`${id}-art`, a)],
    });
  const bubble = paper("cat", "cat-ginger");
  return make("mascot", "Maskot", {
    font: "nunito",
    edge: "none",
    animation: { style: "pop", duration: 380, easing: "bounce" },
    // Jarak baris memberi tempat maskot yang bertengger di atas bubble, tanpa menutup pesan di atasnya.
    row: { ...BASE.row, gap: 48 },
    message: { ...BASE.message, layout: "stacked", order: ["name", "badges", "timestamp", "message"] },
    bubble: { ...bubble, show: true, roleTint: false, tilt: 0 },
    nameStyle: { ...BASE.nameStyle, size: 92, colors: { viewer: "#4F6A25", member: "#4F6A25", moderator: "#4F6A25", owner: "#4F6A25" } },
    text: { ...BASE.text, color: ink, weight: 600 },
    avatar: { ...BASE.avatar, size: 34, ringWidth: 2, ringColor: ink },
    roleBubbles: {
      ...DEFAULT_ROLE_BUBBLES,
      member: role(paper("cat-member", "cat-calico")),
      moderator: role(paper("cat-mod", "cat-gray", { border: 3 })),
      owner: role(paper("cat-owner", "cat-crown", { border: 3, line: 9, fill: "#FFF9F0" })),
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

export interface Template {
  id: Exclude<TemplateId, "custom">;
  name: string;
  tagline: string;
  /** Palet tertulis: netral latar, netral teks, warna merek, dan aksen opsional dari keluarga hue yang sama. */
  palette: { bg: string; text: string; brand: string | null; accent?: string };
  design: Design;
}

export const TEMPLATES: Template[] = [
  { id: "crystal", name: "Tab Nama", tagline: "Nama jadi tab biru es di atas bubble, owner bertepi", palette: { bg: "#0E1A2B", text: "#EAF2FB", brand: "#8EC9F5" }, design: crystal() },
  { id: "window", name: "Jendela", tagline: "Tiap pesan satu jendela lawas: nama di title bar teal, tepi timbul", palette: { bg: "#C3C6C9", text: "#141414", brand: "#1D6A72" }, design: windowTpl() },
  { id: "terminal", name: "Terminal Log", tagline: "Kolom jam, <nama>, pesan; peran lewat tebal strip kiri", palette: { bg: "#1A1814", text: "#E6E1D6", brand: "#7FD69A" }, design: terminal() },
  { id: "clock", name: "Jam Besar", tagline: "Jam kirim besar di kolom kiri, baris menyambung bergaris", palette: { bg: "#151619", text: "#F1EFEA", brand: "#EE7B30" }, design: clock() },
  { id: "mascot", name: "Maskot", tagline: "Maskot bertengger di tepi bubble, aksesori beda tiap peran", palette: { bg: "#FFF4E4", text: "#3A2A20", brand: "#6E8B3D" }, design: mascot() },
  { id: "sticky", name: "Kertas Tempel", tagline: "Catatan kuning miring, nama di selotip", palette: { bg: "#F6DF6B", text: "#2B2418", brand: "#F6DF6B", accent: "#2E4A9E" }, design: sticky() },
  { id: "ticket", name: "Tiket", tagline: "Header dan isi dipisah garis sobek, stub ungu menebal per peran", palette: { bg: "#FBF3E4", text: "#2A2118", brand: "#5E44A0" }, design: ticket() },
  { id: "comic", name: "Komik", tagline: "Balon ucapan berekor ke avatar, Super Chat jadi kotak narasi", palette: { bg: "#FFFFFF", text: "#111111", brand: "#C8281F" }, design: comic() },
  { id: "plain", name: "Polos", tagline: "Tanpa bubble: teks bersih bertepi lembut", palette: { bg: "#000000", text: "#FFFFFF", brand: null, accent: "#A8AFBA" }, design: plain() },
];

export const DEFAULT_TEMPLATE_ID = "crystal" as const;

export function templateById(id: TemplateId): Template {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}

/** Template untuk `?template=` dari tautan: id sekarang, atau padanan terdekat untuk id template lama. */
export function templateForLink(id: string): Template | null {
  const target = Object.hasOwn(LEGACY_TEMPLATE_IDS, id) ? LEGACY_TEMPLATE_IDS[id] : id;
  return TEMPLATES.find((t) => t.id === target) ?? null;
}

/** Salinan dalam supaya template asli tidak pernah berubah saat desain diedit. */
export function designFromTemplate(id: TemplateId, name?: string): Design {
  const t = templateById(id);
  const copy = JSON.parse(JSON.stringify(t.design)) as Design;
  if (name) copy.name = name;
  return copy;
}

export const DEFAULT_DESIGN: Design = designFromTemplate(DEFAULT_TEMPLATE_ID);
