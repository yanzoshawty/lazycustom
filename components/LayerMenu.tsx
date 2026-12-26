"use client";

import { useLayoutEffect, useRef, type KeyboardEvent, type MouseEvent } from "react";

export type MenuItem = { label: string; disabled?: boolean; run: () => void };

/** Menu konteks di titik (x, y) layar. Fokus kembali ke elemen sebelumnya saat ditutup. */
export function LayerMenu({ x, y, items, onClose }: { x: number; y: number; items: MenuItem[]; onClose: () => void }) {
  const menu = useRef<HTMLDivElement>(null);
  const pressed = useRef(false);
  const buttons = () => Array.from(menu.current!.querySelectorAll("button"));

  // Layout effect, dan sebelum yang memindah fokus: pembuka harus dicatat lebih dulu.
  useLayoutEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  useLayoutEffect(() => {
    const el = menu.current!;
    pressed.current = false;
    // Ditahan di dalam layar.
    el.style.left = `${Math.max(8, Math.min(x, window.innerWidth - el.offsetWidth - 8))}px`;
    el.style.top = `${Math.max(8, Math.min(y, window.innerHeight - el.offsetHeight - 8))}px`;
    (buttons().find((b) => b.getAttribute("aria-disabled") !== "true") ?? buttons()[0])?.focus();
  }, [x, y]);

  // Setelah tekan lama dilepas, browser sentuh mengirim mousedown tiruan; tanpa ini fokus pindah ke body.
  const keepFocus = (e: MouseEvent) => e.preventDefault();

  function onKeyDown(e: KeyboardEvent) {
    const all = buttons();
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      all[(to + all.length) % all.length].focus();
    } else if (e.key === "Escape" || e.key === "Tab") {
      // Editor mengabaikan Escape yang sudah di-preventDefault, jadi pengaturan gambar tidak ikut berakhir.
      e.preventDefault();
      onClose();
    }
  }

  return (
    <>
      {/* Menutup lewat klik di luar, termasuk di atas iframe yang tidak meneruskan event ke halaman. */}
      <div data-testid="menu-backdrop" aria-hidden="true" className="fixed inset-0 z-40" onPointerDown={onClose} onMouseDown={keepFocus} />
      <div
        ref={menu}
        role="menu"
        aria-label="Menu layer"
        onKeyDown={onKeyDown}
        onMouseDown={keepFocus}
        onPointerDown={() => (pressed.current = true)}
        onContextMenu={(e) => e.preventDefault()}
        className="fixed z-50 grid min-w-48 rounded-field border border-line-strong bg-surface p-1 shadow-lg"
      >
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            tabIndex={-1}
            aria-disabled={item.disabled || undefined}
            onClick={(e) => {
              // detail 0: keyboard. Klik pointer tanpa pointerdown di menu adalah klik tiruan dari jari yang diangkat setelah tekan lama.
              if (item.disabled || (e.detail !== 0 && !pressed.current)) return;
              item.run();
              onClose();
            }}
            className="h-10 rounded-field px-3 text-left text-sm font-semibold text-ink hover:bg-surface-2 focus-visible:bg-surface-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-transparent"
          >
            {item.label}
          </button>
        ))}
      </div>
    </>
  );
}
