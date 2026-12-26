"use client";

import { useState } from "react";
import { applyCanvasPreset, CANVAS_LIMITS, setCanvasSize, type CanvasPreset } from "@/lib/design/canvas";
import { ANCHORS, type Anchor, type Design } from "@/lib/design/model";
import { ANCHOR_LABEL, Segmented } from "./controls";

export type CanvasEdit = (next: (d: Design) => Design) => void;

/** Sel kisi memakai nama anchor yang sama dengan pemilih posisi gambar. */
function cellPosition(a: Anchor): { align: Design["row"]["align"]; vertical: Design["canvas"]["vertical"] } {
  return {
    align: a.endsWith("left") ? "left" : a.endsWith("right") ? "right" : "center",
    vertical: a.startsWith("top") ? "top" : a.startsWith("bottom") ? "bottom" : "center",
  };
}

/** Angka baru dikomit saat kolom ditinggalkan atau Enter, supaya "1" di awal "1080" tidak langsung ditahan ke batas. */
function SizeField({ label, value, min, max, onCommit }: { label: string; value: number; min: number; max: number; onCommit: (n: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  function commit() {
    if (draft === null) return;
    setDraft(null);
    onCommit(draft.trim() === "" ? Number.NaN : Number(draft));
  }
  return (
    <label className="grid gap-1.5 text-sm font-medium text-ink">
      {label}
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={draft ?? value}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        className="h-10 w-28 rounded-field border border-line-strong bg-surface px-3 text-sm tabular-nums text-ink"
      />
    </label>
  );
}

interface Props {
  design: { canvas: Design["canvas"]; row: Pick<Design["row"], "align"> };
  onSize: CanvasEdit;
  onPosition: CanvasEdit;
}

/** Ukuran canvas (sama dengan ukuran Browser Source di OBS) dan posisi chat di dalamnya. */
export function CanvasPanel({ design, onSize, onPosition }: Props) {
  const { canvas, row } = design;

  function pickPreset(preset: CanvasPreset) {
    onSize((d) => (preset === "custom" ? { ...d, canvas: { ...d.canvas, preset } } : applyCanvasPreset(d, preset)));
  }
  function resize(width: number, height: number) {
    onSize((d) => {
      const next = setCanvasSize(d, width, height);
      // Ukuran tetap sama: jangan kembali ke nama preset, karena kolom angkanya akan hilang.
      return next.canvas.width === d.canvas.width && next.canvas.height === d.canvas.height ? d : next;
    });
  }

  return (
    <div role="group" aria-label="Pengaturan canvas" className="flex flex-wrap items-start gap-x-6 gap-y-3 rounded-field border border-line bg-surface-2 p-3">
      <div className="grid min-w-0 gap-2.5">
        <Segmented<CanvasPreset>
          small
          label="Ukuran canvas"
          value={canvas.preset}
          options={[
            { value: "portrait", label: "Potret" },
            { value: "square", label: "Persegi" },
            { value: "landscape", label: "Lanskap" },
            { value: "custom", label: "Kustom" },
          ]}
          onChange={pickPreset}
        />
        {canvas.preset === "custom" ? (
          <div className="flex flex-wrap gap-3">
            <SizeField label="Lebar (px)" value={canvas.width} min={CANVAS_LIMITS.minW} max={CANVAS_LIMITS.maxW} onCommit={(w) => resize(w, canvas.height)} />
            <SizeField label="Tinggi (px)" value={canvas.height} min={CANVAS_LIMITS.minH} max={CANVAS_LIMITS.maxH} onCommit={(h) => resize(canvas.width, h)} />
          </div>
        ) : null}
        <p className="text-xs text-ink-3">
          {canvas.width} x {canvas.height} px, sama dengan ukuran Browser Source di OBS.
        </p>
      </div>
      <div className="grid gap-1.5">
        <p id="canvas-position" className="text-sm font-medium text-ink">
          Posisi chat
        </p>
        <div role="group" aria-labelledby="canvas-position" className="grid w-fit grid-cols-3 gap-1 rounded-field bg-surface p-1">
          {ANCHORS.map((a) => {
            const { align, vertical } = cellPosition(a);
            return (
              <button
                key={a}
                type="button"
                aria-pressed={row.align === align && canvas.vertical === vertical}
                aria-label={ANCHOR_LABEL[a]}
                title={ANCHOR_LABEL[a]}
                onClick={() => onPosition((d) => ({ ...d, row: { ...d.row, align }, canvas: { ...d.canvas, vertical } }))}
                className="flex size-9 items-center justify-center rounded-[9px] text-ink-3 transition hover:text-ink aria-pressed:bg-accent aria-pressed:text-on-accent"
              >
                <span className="size-2 rounded-full bg-current" aria-hidden="true" />
              </button>
            );
          })}
        </div>
        <p className="max-w-[40ch] text-xs text-ink-3">Posisi atas dan tengah belum teruji di chat YouTube asli. Jika tidak bergeser di OBS, pakai Bawah.</p>
      </div>
    </div>
  );
}
