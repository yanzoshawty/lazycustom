"use client";

import { useRef, useState, type HTMLAttributes, type KeyboardEvent, type PointerEvent } from "react";
import { MAX_GUIDES, type Guides } from "@/lib/guides-store";

/** Tebal penggaris (px layar). */
export const RULER = 20;

export interface GizmoBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RulerProps {
  guides: Guides;
  onChange: (guides: Guides) => void;
  /** Kotak gambar yang sedang digeser (px canvas), untuk label jarak ke tepi. */
  box: GizmoBox | null;
}

type Axis = keyof Guides;
/** index null: garis baru yang sedang ditarik dari penggaris. value null: akan dibuang. */
type Drag = { axis: Axis; index: number | null; value: number | null };

const clamp = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v)));

/** Hit area 8px dengan garis 1px; px screen, jadi tebalnya tidak ikut diperkecil. */
function GuideLine({ axis, value, scale, ...props }: HTMLAttributes<HTMLDivElement> & { axis: Axis; value: number; scale: number }) {
  return (
    <div
      {...props}
      className={`pointer-events-auto absolute touch-none outline-none [&:focus-visible>i]:bg-[#ffd54a] ${axis === "x" ? "inset-y-0 w-2 cursor-col-resize" : "inset-x-0 h-2 cursor-row-resize"}`}
      style={axis === "x" ? { left: value * scale - 4 } : { top: value * scale - 4 }}
    >
      <i aria-hidden="true" className={`absolute bg-[#ff3d9a] ${axis === "x" ? "inset-y-0 left-1 w-px" : "inset-x-0 top-1 h-px"}`} />
    </div>
  );
}

/** Penggaris, garis panduan, dan label jarak. Anak-anak dari grid 20px + canvas milik CanvasFrame. */
export function Rulers({ width, height, scale, guides, onChange, box }: RulerProps & { width: number; height: number; scale: number }) {
  const layer = useRef<HTMLDivElement>(null);
  const leftRuler = useRef<HTMLDivElement>(null);
  const topRuler = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  // x: garis tegak, diukur dari kiri dan dibuat dari penggaris kiri. y: mendatar, dari penggaris atas.
  const size = { x: width, y: height };

  const add = (axis: Axis, v: number) => {
    if (guides[axis].includes(v) || guides[axis].length >= MAX_GUIDES) return;
    onChange({ ...guides, [axis]: [...guides[axis], v] });
  };
  const set = (axis: Axis, index: number, v: number | null) =>
    onChange({ ...guides, [axis]: v === null ? guides[axis].filter((_, i) => i !== index) : guides[axis].map((old, i) => (i === index ? v : old)) });

  /** Posisi pointer dalam px canvas, atau null bila kembali ke penggaris. */
  function at(axis: Axis, e: PointerEvent): number | null {
    const strip = (axis === "x" ? leftRuler : topRuler).current!.getBoundingClientRect();
    const origin = layer.current!.getBoundingClientRect();
    if (axis === "x" ? e.clientX <= strip.right : e.clientY <= strip.bottom) return null;
    return clamp((axis === "x" ? e.clientX - origin.left : e.clientY - origin.top) / scale, size[axis]);
  }

  const dragHandlers = (axis: Axis, index: number | null) => {
    const mine = drag && drag.axis === axis && drag.index === index ? drag : null;
    return {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (e.button > 0) return;
        e.preventDefault();
        // Garis menerima fokus supaya bisa lanjut digeser dengan panah; penggaris tidak, supaya cincin fokusnya tidak tertinggal.
        if (index !== null) e.currentTarget.focus();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        // Belum bergerak: nilai lama, jadi klik saja tidak mengubah apa pun.
        setDrag({ axis, index, value: index === null ? null : guides[axis][index] });
      },
      onPointerMove(e: PointerEvent) {
        if (mine) setDrag({ axis, index, value: at(axis, e) });
      },
      onPointerUp() {
        if (!mine) return;
        setDrag(null);
        if (index === null) {
          if (mine.value !== null) add(axis, mine.value);
        } else if (mine.value !== guides[axis][index]) set(axis, index, mine.value);
      },
      onPointerCancel: () => setDrag(null),
    };
  };

  function onLineKey(axis: Axis, index: number, e: KeyboardEvent) {
    // Seretan memegang index garis; menghapus atau menggeser sekarang akan merusak garis lain saat dilepas.
    if (drag) return e.preventDefault();
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      set(axis, index, null);
      (axis === "x" ? leftRuler : topRuler).current?.focus();
      return;
    }
    const dir = axis === "x" ? { ArrowLeft: -1, ArrowRight: 1 }[e.key] : { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    set(axis, index, clamp(guides[axis][index] + dir * (e.shiftKey ? 10 : 1), size[axis]));
  }

  // Jarak antar garis skala melebar saat canvas mengecil supaya angkanya tidak bertumpuk.
  const step = [50, 100, 250, 500].find((s) => s * scale >= 14) ?? 1000;

  const strip = (axis: Axis) => {
    const top = axis === "y"; // penggaris atas membuat garis y
    const length = top ? width : height;
    return (
      <div
        ref={top ? topRuler : leftRuler}
        role="button"
        tabIndex={0}
        aria-label={top ? "Penggaris atas: tarik ke bawah atau tekan Enter untuk membuat garis mendatar" : "Penggaris kiri: tarik ke kanan atau tekan Enter untuk membuat garis tegak"}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          add(axis, Math.round(size[axis] / 2));
        }}
        {...dragHandlers(axis, null)}
        data-testid={top ? "ruler-top" : "ruler-left"}
        className={`sticky z-20 touch-none focus-visible:-outline-offset-2! select-none overflow-hidden bg-surface-2 font-mono text-[9px] leading-none text-ink-2 ${top ? "top-0 col-start-2 row-span-2 row-start-1 cursor-row-resize self-start" : "left-0 col-span-2 col-start-1 row-start-2 cursor-col-resize justify-self-start"}`}
        style={top ? { height: RULER, width: width * scale + 2 } : { width: RULER, height: height * scale + 2 }}
      >
        {Array.from({ length: Math.floor(length / step) + 1 }, (_, i) => i * step).map((v) => {
          const major = v % (step * 2) === 0;
          // +1: tebal bingkai canvas, supaya garis 0 pas dengan piksel 0 iframe.
          return (
            <span
              key={v}
              aria-hidden="true"
              className={`pointer-events-none absolute border-line-strong ${top ? "bottom-0 border-l pl-0.5" : "right-0 border-t pt-0.5 [writing-mode:vertical-rl]"}`}
              style={top ? { left: v * scale + 1, height: major ? RULER : 6 } : { top: v * scale + 1, width: major ? RULER : 6 }}
            >
              {major ? v : ""}
            </span>
          );
        })}
      </div>
    );
  };

  const gap = (value: number, x: number, y: number, key: string) => (
    <span
      key={key}
      data-testid="gap-label"
      className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded bg-black/75 px-1 font-mono text-[11px] text-white"
      // Ditahan di dalam canvas supaya jarak kecil atau negatif tetap terbaca.
      style={{ left: Math.max(20, Math.min(width * scale - 20, x * scale)), top: Math.max(8, Math.min(height * scale - 8, y * scale)) }}
    >
      {Math.round(value)} px
    </span>
  );

  return (
    <>
      <div aria-hidden="true" className="sticky left-0 top-0 z-30 col-span-2 col-start-1 row-span-2 row-start-1 self-start justify-self-start bg-surface-2" style={{ width: RULER, height: RULER }} />
      {strip("y")}
      {strip("x")}
      <div ref={layer} data-testid="guide-layer" className="pointer-events-none relative z-10 col-start-2 row-start-2 m-px">
        {(["x", "y"] as const).map((axis) =>
          guides[axis].map((v, i) => {
            if (v > size[axis]) return null;
            const moving = drag && drag.axis === axis && drag.index === i ? drag.value : v;
            const shown = moving ?? v;
            return (
              <GuideLine
                key={`${axis}${i}`}
                axis={axis}
                value={shown}
                scale={scale}
                role="separator"
                tabIndex={0}
                aria-orientation={axis === "x" ? "vertical" : "horizontal"}
                aria-label={`Garis panduan ${axis === "x" ? "tegak" : "mendatar"}. Panah untuk menggeser, Delete untuk menghapus.`}
                aria-valuenow={shown}
                aria-valuemin={0}
                aria-valuemax={size[axis]}
                onKeyDown={(e) => onLineKey(axis, i, e)}
                {...dragHandlers(axis, i)}
              />
            );
          }),
        )}
        {drag && drag.index === null && drag.value !== null ? <GuideLine axis={drag.axis} value={drag.value} scale={scale} aria-hidden="true" /> : null}
        {box
          ? [
              gap(box.x, box.x / 2, box.y + box.h / 2, "left"),
              gap(width - box.x - box.w, (width + box.x + box.w) / 2, box.y + box.h / 2, "right"),
              gap(box.y, box.x + box.w / 2, box.y / 2, "top"),
              gap(height - box.y - box.h, box.x + box.w / 2, (height + box.y + box.h) / 2, "bottom"),
            ]
          : null}
      </div>
    </>
  );
}
