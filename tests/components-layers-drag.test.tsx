import { act, fireEvent, render, screen } from "@testing-library/react";
import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { LayersPanel } from "@/components/LayersPanel";
import type { PanelImage } from "@/lib/design/model";
import { ringedDesign } from "./ringed-design";

const lib = vi.hoisted(() => ({ start: vi.fn(), reorder: new Map<string, (next: string[]) => void>() }));

// Tiruan Reorder: jsdom tidak mengukur tata letak. Kuncinya sama dengan pustaka asli, yaitu setelah onReorder
// geseran berikutnya diabaikan sampai Group dirender ulang.
vi.mock("motion/react", () => ({
  useDragControls: () => ({ start: lib.start }),
  Reorder: {
    Group: ({ children, onReorder, ...p }: { children: ReactNode; onReorder: (next: string[]) => void; "aria-labelledby"?: string }) => {
      const locked = useRef(false);
      useEffect(() => void (locked.current = false));
      lib.reorder.set(p["aria-labelledby"] ?? "parts", (next) => {
        if (locked.current) return;
        locked.current = true;
        onReorder(next);
      });
      return <ul>{children}</ul>;
    },
    Item: ({ children, onPointerDown }: ComponentProps<"li">) => <li onPointerDown={onPointerDown}>{children}</li>,
  },
}));

const img = (id: string, layer: PanelImage["layer"]): PanelImage => ({ id, url: "", layer, anchor: "top-left", width: 100, height: 100, offsetX: 0, offsetY: 0, opacity: 100, fit: "contain" });

const show = (edit = vi.fn()) => {
  const design = { ...ringedDesign(), panelImages: [img("bbb", "behind"), img("ccc", "behind"), img("eee", "front"), img("fff", "front")] };
  design.badges = { show: true };
  render(<LayersPanel design={design} selected={null} onSelect={() => undefined} edit={edit} onMenu={() => undefined} />);
  return edit;
};

describe("LayersPanel: seret baris", () => {
  it("seretan yang ditolak tidak mengunci seretan berikutnya", () => {
    const edit = show();
    const reorder = (next: string[]) => act(() => lib.reorder.get("images-title")!(next));
    reorder(["fff", "|chat", "eee", "bbb", "ccc"]);
    expect(edit).not.toHaveBeenCalled();
    reorder(["eee", "fff", "|chat", "bbb", "ccc"]);
    expect(edit).toHaveBeenCalledOnce();
  });

  it("tombol ikon tidak memulai seretan; nama dan ikon titik memulai", () => {
    show();
    const press = (name: string | RegExp, pointerType = "mouse") => {
      lib.start.mockClear();
      fireEvent.pointerDown(screen.getByRole("button", { name }), { pointerType, button: 0 });
      return lib.start.mock.calls.length;
    };
    for (const name of ["Sembunyikan Badges", "Pindahkan Badges ke atas", "Pindahkan Badges ke bawah", "Badges: menu", "Gambar 1: menu"]) expect(press(name), name).toBe(0);
    expect(press(/^\d+Badges$/)).toBe(1);
    expect(press("Gambar 1")).toBe(1);
    expect(press("Seret Badges untuk mengubah urutan")).toBe(1);
    expect(press("Seret Badges untuk mengubah urutan", "touch")).toBe(1);
    expect(press(/^\d+Badges$/, "touch")).toBe(0);
  });
});
