"use client";

import { useEffect, useRef, useState } from "react";
import { ToggleField } from "./controls";

export interface GuideOpts {
  /** Ukuran sel grid dalam px canvas; 0 = mati. */
  grid: 0 | 8 | 16 | 24 | 32;
  snap: boolean;
  thirds: boolean;
  safe: boolean;
  rulers: boolean;
}

export const NO_GUIDES: GuideOpts = { grid: 0, snap: false, thirds: false, safe: false, rulers: false };
export const GRID_SIZES = [0, 8, 16, 24, 32] as const;

/** Panel pilihan panduan: grid + snap, sepertiga, area aman, penggaris. */
export function GuideControls({ value, onChange }: { value: GuideOpts; onChange: (v: GuideOpts) => void }) {
  const set = <K extends keyof GuideOpts>(k: K, v: GuideOpts[K]) => onChange({ ...value, [k]: v });
  return (
    <div role="group" aria-label="Panduan tata letak" className="grid gap-2.5 rounded-field border border-line bg-surface-2 p-3 sm:grid-cols-2">
      <label className="grid gap-1 text-sm text-ink">
        <span className="font-semibold">Garis grid</span>
        <select
          value={value.grid}
          onChange={(e) => {
            const grid = Number(e.target.value) as GuideOpts["grid"];
            onChange({ ...value, grid, snap: grid === 0 ? false : value.snap });
          }}
          className="h-10 rounded-field border border-line-strong bg-surface px-2 text-sm"
        >
          {GRID_SIZES.map((g) => (
            <option key={g} value={g}>
              {g === 0 ? "Mati" : `${g} px`}
            </option>
          ))}
        </select>
      </label>
      <ToggleField label="Tempel ke grid (snap)" hint={value.grid === 0 ? "Pilih ukuran grid dulu." : "Posisi dan lebar gambar yang digeser menempel ke kelipatan grid."} checked={value.snap} onChange={(v) => set("snap", v && value.grid > 0)} />
      <ToggleField label="Sepertiga dan tengah" hint="Garis bagi tiga dan garis tengah untuk menata komposisi." checked={value.thirds} onChange={(v) => set("thirds", v)} />
      <ToggleField label="Area aman OBS" hint="Bingkai putus-putus 5 dan 10 persen dari tepi: chat di dalamnya tidak terpotong layar." checked={value.safe} onChange={(v) => set("safe", v)} />
      <ToggleField label="Penggaris dan koordinat" hint="Skala px di tepi canvas, dan posisi kursor saat melintas di preview." checked={value.rulers} onChange={(v) => set("rulers", v)} />
    </div>
  );
}

const LINE = "rgb(87 193 240 / 0.55)";
const EDGE = "rgb(255 213 74 / 0.9)";

/**
 * Lapisan panduan di atas preview (tidak menangkap klik). Semua ukuran memakai satuan cqw terhadap lebar lapisan
 * dan lebar OBS yang diwakilinya, jadi garisnya tetap pas walau iframe menyusut di layar sempit.
 */
export function GuideOverlay({ opts, width, pos }: { opts: GuideOpts; width: number; pos: { x: number; y: number } | null }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: width, h: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    setSize({ w: el.clientWidth, h: el.clientHeight });
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = size.w > 0 ? width / size.w : 1; // px canvas per px layar
  const heightDesign = size.h * scale;
  const cell = `${(opts.grid / width) * 100}cqw`;
  // Angka tiap 2 garis. Jarak garis melebar saat canvas mengecil supaya angkanya tidak bertumpuk.
  const step = [50, 100, 250, 500].find((s) => s / scale >= 14) ?? 1000;
  const xTicks = Array.from({ length: Math.floor(width / step) + 1 }, (_, i) => i * step);
  const yTicks = Array.from({ length: Math.floor(heightDesign / step) + 1 }, (_, i) => i * step);
  return (
    <div ref={box} aria-hidden="true" className="pointer-events-none absolute inset-0 [container-type:inline-size]" data-testid="guide-overlay">
      {opts.grid > 0 ? (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(to right, ${LINE} 1px, transparent 1px), linear-gradient(to bottom, ${LINE} 1px, transparent 1px)`,
            backgroundSize: `${cell} ${cell}`,
          }}
        />
      ) : null}
      {opts.thirds ? (
        <svg className="absolute inset-0 size-full" preserveAspectRatio="none" viewBox="0 0 100 100">
          {[33.333, 66.667].map((p) => (
            <g key={p} stroke={LINE} strokeWidth="1" vectorEffect="non-scaling-stroke">
              <line x1={p} x2={p} y1="0" y2="100" vectorEffect="non-scaling-stroke" />
              <line x1="0" x2="100" y1={p} y2={p} vectorEffect="non-scaling-stroke" />
            </g>
          ))}
          <g stroke={EDGE} strokeDasharray="4 4">
            <line x1="50" x2="50" y1="0" y2="100" vectorEffect="non-scaling-stroke" />
            <line x1="0" x2="100" y1="50" y2="50" vectorEffect="non-scaling-stroke" />
          </g>
        </svg>
      ) : null}
      {opts.safe ? (
        <>
          <div className="absolute inset-[5%] border border-dashed" style={{ borderColor: EDGE }} />
          <div className="absolute inset-[10%] border border-dashed" style={{ borderColor: LINE }} />
        </>
      ) : null}
      {opts.rulers ? (
        <>
          <div className="absolute inset-x-0 top-0 h-4 bg-black/55 text-[9px] leading-none text-white/80">
            {xTicks.map((x) => (
              <span key={x} className="absolute top-0 border-l border-white/50 pl-0.5" style={{ left: `${(x / width) * 100}%`, height: x % (step * 2) === 0 ? "100%" : "40%" }}>
                {x % (step * 2) === 0 ? x : ""}
              </span>
            ))}
          </div>
          <div className="absolute inset-y-0 left-0 w-4 bg-black/55 text-[9px] leading-none text-white/80">
            {yTicks.map((y) => (
              <span key={y} className="absolute left-0 border-t border-white/50 pt-0.5" style={{ top: `${(y / Math.max(heightDesign, 1)) * 100}%`, width: y % (step * 2) === 0 ? "100%" : "40%" }}>
                {y % (step * 2) === 0 ? <span className="[writing-mode:vertical-rl]">{y}</span> : ""}
              </span>
            ))}
          </div>
          {pos ? <div className="absolute bottom-1 right-1 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[11px] text-white">{pos.x}, {pos.y} px</div> : null}
        </>
      ) : null}
    </div>
  );
}
