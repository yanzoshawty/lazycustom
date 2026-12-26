"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { fitScale } from "@/lib/design/canvas";

/** Bingkai 1px di tiap sisi. */
const BORDER = 2;

/**
 * Tinggi yang boleh dipakai canvas. Di bawah 1280px preview menempel di atas pengaturan, jadi hanya sebagian kecil
 * layar supaya kontrol di bawahnya tetap terlihat. Harus sama dengan max-h di bawah, yang menahan canvas sebelum hidrasi.
 */
function availableHeight(): number {
  const h = window.innerHeight;
  return window.matchMedia("(min-width: 1280px)").matches ? Math.max(240, h - 300) : Math.max(150, h * 0.28);
}

interface Props {
  /** Ukuran canvas dalam piksel Browser Source. */
  width: number;
  height: number;
  /** Lapisan di atas canvas yang tidak ikut diperkecil, supaya garis dan angkanya tetap terbaca. */
  overlay?: ReactNode;
  onScale?: (scale: number) => void;
  children: ReactNode;
}

/** Merender isi pada ukuran piksel aslinya, lalu memperkecilnya supaya muat di kolom. */
export function CanvasFrame({ width, height, overlay, onScale, children }: Props) {
  const outer = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const measure = () => setAvail({ w: el.clientWidth - BORDER, h: availableHeight() - BORDER });
    measure();
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, []);

  const scale = fitScale(avail, { w: width, h: height });
  useEffect(() => onScale?.(scale), [scale, onScale]);

  return (
    <div ref={outer} className="max-h-[max(150px,28dvh)] w-full overflow-hidden xl:max-h-[max(240px,calc(100dvh-300px))]">
      <div className="obs-grid relative mx-auto box-content overflow-hidden rounded-panel border border-line" style={{ width: width * scale, height: height * scale }}>
        <div data-testid="canvas-box" style={{ width, height, transform: `scale(${scale})`, transformOrigin: "top left" }}>
          {children}
        </div>
        {overlay}
      </div>
    </div>
  );
}
