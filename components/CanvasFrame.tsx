"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { fitScale, messageScale } from "@/lib/design/canvas";
import { RULER, Rulers, type RulerProps } from "./Rulers";

/** Bingkai 1px di tiap sisi. */
const BORDER = 2;

const isWide = () => window.matchMedia("(min-width: 1280px)").matches;

/**
 * Tinggi yang boleh dipakai canvas. Di bawah 1280px preview menempel di atas pengaturan, jadi hanya sebagian kecil
 * layar supaya kontrol di bawahnya tetap terlihat. Harus sama dengan max-h di bawah, yang menahan canvas sebelum hidrasi.
 */
function availableHeight(reserved: number): number {
  const h = window.innerHeight;
  return isWide() ? Math.max(240, h - 300 - reserved) : Math.max(150, h * 0.27);
}

interface Props {
  /** Ukuran canvas dalam piksel Browser Source. */
  width: number;
  height: number;
  /** Lapisan di atas canvas yang tidak ikut diperkecil, supaya garis dan angkanya tetap terbaca. */
  overlay?: ReactNode;
  /** Tinggi panel di bawah canvas (px). Hanya mengurangi canvas di desktop, di layar sempit panelnya mengambang. */
  reserved?: number;
  /** Di layar sempit: perbesar sampai huruf pesan (textPx, piksel canvas) terbaca, mulai dari posisi chat. Sisa canvas digulir. */
  focus?: { textPx: number; vertical: "top" | "center" | "bottom"; align: "left" | "center" | "right" } | null;
  onScale?: (scale: number) => void;
  /** Penggaris di luar canvas beserta garis panduan. Null berarti disembunyikan. */
  rulers?: RulerProps | null;
  children: ReactNode;
}

/** Merender isi pada ukuran piksel aslinya, lalu memperkecilnya supaya muat di kolom. */
export function CanvasFrame({ width, height, overlay, reserved = 0, focus = null, onScale, rulers = null, children }: Props) {
  const outer = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState({ w: 0, h: 0, narrow: false });

  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const measure = () => setAvail({ w: el.clientWidth - BORDER, h: availableHeight(reserved) - BORDER, narrow: !isWide() });
    measure();
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, [reserved]);

  const zoom = avail.narrow ? focus : null;
  const size = { w: width, h: height };
  const ruler = rulers ? RULER : 0;
  const room = { w: avail.w - ruler, h: avail.h - ruler };
  const scale = zoom ? messageScale(room, size, zoom.textPx) : fitScale(room, size);
  useEffect(() => onScale?.(scale), [scale, onScale]);

  const { vertical, align } = zoom ?? {};
  useEffect(() => {
    const el = outer.current;
    if (!el || !vertical || !align) return;
    el.scrollTop = (el.scrollHeight - el.clientHeight) * { top: 0, center: 0.5, bottom: 1 }[vertical];
    el.scrollLeft = (el.scrollWidth - el.clientWidth) * { left: 0, center: 0.5, right: 1 }[align];
  }, [vertical, align, scale, width, height]);

  return (
    <div
      ref={outer}
      {...(zoom ? { role: "region", "aria-label": "Canvas, geser untuk melihat bagian lain", tabIndex: 0 } : null)}
      className={`max-h-[max(150px,27dvh)] w-full xl:max-h-[max(240px,calc(100dvh-300px))] ${zoom ? "overflow-auto [scrollbar-width:none]" : "overflow-hidden"}`}
    >
      {/* Struktur selalu sama dengan atau tanpa penggaris, supaya iframe tidak dimuat ulang. display inline: globals.css menjadikan .grid flex. */}
      <div className="mx-auto w-max" style={rulers ? { display: "grid", gridTemplate: `${RULER}px auto / ${RULER}px auto` } : undefined}>
        {rulers ? <Rulers width={width} height={height} scale={scale} {...rulers} /> : null}
        <div className="obs-grid relative box-content overflow-hidden rounded-panel border border-line" style={{ width: width * scale, height: height * scale, gridArea: rulers ? "2 / 2" : undefined }}>
          <div data-testid="canvas-box" style={{ width, height, transform: `scale(${scale})`, transformOrigin: "top left" }}>
            {children}
          </div>
          {overlay}
        </div>
      </div>
    </div>
  );
}
