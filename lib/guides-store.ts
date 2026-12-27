/** Garis panduan dan toggle penggaris. Hanya di localStorage browser: tidak masuk desain, CSS, atau link berbagi. */
export interface Guides {
  /** Garis tegak (posisi x, px canvas). */
  x: number[];
  /** Garis mendatar (posisi y, px canvas). */
  y: number[];
}

export interface GuideStore {
  guides: Guides;
  rulers: boolean;
}

const KEY = "lc-guides";
export const MAX_GUIDES = 20;

const lines = (v: unknown) =>
  Array.isArray(v)
    ? v.filter((n): n is number => Number.isFinite(n) && n >= 0 && n <= 3840).map(Math.round).slice(0, MAX_GUIDES)
    : [];

export function parseGuides(raw: string | null): GuideStore {
  let data: { x?: unknown; y?: unknown; rulers?: unknown } | null = null;
  try {
    data = JSON.parse(raw ?? "null");
  } catch {
    // Rusak: mulai dari kosong.
  }
  return { guides: { x: lines(data?.x), y: lines(data?.y) }, rulers: data?.rulers !== false };
}

export const EMPTY_STORE = parseGuides(null);

let lastRaw: string | null | undefined;
let current = EMPTY_STORE;
const listeners = new Set<() => void>();

export function readGuides(): GuideStore {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // localStorage diblokir: pakai yang ada di memori.
  }
  if (raw !== lastRaw) {
    lastRaw = raw;
    current = parseGuides(raw);
  }
  return current;
}

export function saveGuides(next: GuideStore): void {
  readGuides();
  current = next;
  const raw = JSON.stringify({ ...next.guides, rulers: next.rulers });
  try {
    localStorage.setItem(KEY, raw);
    lastRaw = raw;
  } catch {
    // Penuh atau diblokir: tetap berlaku sampai halaman ditutup.
  }
  listeners.forEach((l) => l());
}

export function subscribeGuides(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
