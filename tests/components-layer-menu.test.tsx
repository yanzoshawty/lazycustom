import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Editor } from "@/components/Editor";
import { LayerMenu } from "@/components/LayerMenu";
import type { PanelImage } from "@/lib/design/model";
import { designStore } from "@/lib/design/store";

vi.mock("@/lib/report", () => ({ report: vi.fn(() => "LC-TEST") }));

const item = (name: string) => screen.getByRole("menuitem", { name });
const key = (k: string) => fireEvent.keyDown(document.activeElement!, { key: k });

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("lc-tour-done", "1");
  designStore._resetForTests();
});
afterEach(() => designStore._resetForTests());

describe("LayerMenu", () => {
  const setup = () => {
    const run = vi.fn();
    const off = vi.fn();
    const close = vi.fn();
    const opener = document.body.appendChild(document.createElement("button"));
    opener.focus();
    const view = render(<LayerMenu x={1} y={2} onClose={close} items={[{ label: "Satu", disabled: true, run: off }, { label: "Dua", run }, { label: "Tiga", run }]} />);
    return { run, off, close, opener, view };
  };

  it("fokus ke item aktif pertama, panah berputar, Home dan End", () => {
    setup();
    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(item("Dua")).toHaveFocus();
    key("ArrowDown");
    key("ArrowDown");
    expect(item("Satu")).toHaveFocus();
    key("ArrowUp");
    expect(item("Tiga")).toHaveFocus();
    key("Home");
    expect(item("Satu")).toHaveFocus();
    key("End");
    expect(item("Tiga")).toHaveFocus();
  });

  it("item nonaktif tidak menjalankan apa pun; item aktif jalan lalu menutup", () => {
    const t = setup();
    expect(item("Satu")).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(item("Satu"));
    expect(t.off).not.toHaveBeenCalled();
    expect(t.close).not.toHaveBeenCalled();
    fireEvent.click(item("Dua"));
    expect(t.run).toHaveBeenCalledOnce();
    expect(t.close).toHaveBeenCalledOnce();
  });

  // Jari yang diangkat setelah tekan lama mengirim klik tiruan ke item yang kebetulan ada di bawahnya.
  it("klik pointer tanpa pointerdown di menu diabaikan; keyboard tetap jalan", () => {
    const t = setup();
    fireEvent.click(item("Dua"), { detail: 1 });
    expect(t.run).not.toHaveBeenCalled();
    expect(t.close).not.toHaveBeenCalled();
    fireEvent.pointerDown(item("Dua"));
    fireEvent.click(item("Dua"), { detail: 1 });
    fireEvent.click(item("Tiga"), { detail: 0 });
    expect(t.run).toHaveBeenCalledTimes(2);
  });

  // Setelah tekan lama dilepas, browser sentuh mengirim mousedown tiruan yang memindah fokus ke body.
  it("mousedown di menu atau latarnya tidak memindah fokus", () => {
    const t = setup();
    for (const el of [screen.getByRole("menu"), item("Tiga"), screen.getByTestId("menu-backdrop")]) expect(fireEvent.mouseDown(el)).toBe(false);
    expect(t.close).not.toHaveBeenCalled();
  });

  it("Escape, Tab, dan klik luar menutup; fokus kembali ke pembuka", () => {
    const t = setup();
    key("Escape");
    key("Tab");
    fireEvent.pointerDown(screen.getByTestId("menu-backdrop"));
    expect(t.close).toHaveBeenCalledTimes(3);
    t.view.unmount();
    expect(t.opener).toHaveFocus();
    t.opener.remove();
  });
});

describe("menu di editor", () => {
  const img = (id: string): PanelImage => ({ id, url: "https://x.test/a.png", layer: "front", anchor: "top-left", width: 100, height: 100, offsetX: 0, offsetY: 0, opacity: 100, fit: "contain" });
  const design = () => designStore.getSnapshot().design;
  const frame = () => screen.getByTitle<HTMLIFrameElement>("Preview chat dengan gayamu");
  const fromFrame = (data: unknown) => act(() => void window.dispatchEvent(new MessageEvent("message", { data, source: frame().contentWindow })));
  const open = (layer = "panel", x = 10, y = 10) => fromFrame({ type: "lc-menu", x, y, layer });
  const addImages = (...ids: string[]) => act(() => designStore.update((d) => ({ ...d, panelImages: ids.map(img) })));
  const ids = () => design().panelImages.map((i) => i.id);

  it("mengirim kotak gambar ke iframe", () => {
    render(<Editor />);
    fromFrame({ type: "lc-ready" });
    const post = vi.spyOn(frame().contentWindow!, "postMessage");
    addImages("aaa");
    const s = design().canvas.width / design().row.refWidth;
    expect(post).toHaveBeenCalledWith({ type: "hits", rects: [{ x: 0, y: 0, w: 100 * s, h: 100 * s }] }, "*");
  });

  it("Hapus hanya menghapus gambar teratas di titik itu dan bisa di-undo", () => {
    render(<Editor />);
    addImages("aaa", "bbb");
    open();
    fireEvent.click(item("Hapus"));
    expect(ids()).toEqual(["aaa"]);
    expect(screen.queryByRole("menu")).toBeNull();
    act(() => designStore.undo());
    expect(ids()).toEqual(["aaa", "bbb"]);
  });

  it("saat gambar diatur, menu di atas kotaknya mengenai gambar itu, bukan yang teratas", () => {
    render(<Editor />);
    addImages("aaa", "bbb");
    fireEvent.click(screen.getByRole("tab", { name: "Layers" }));
    fireEvent.click(screen.getAllByRole("button", { name: /^Panel/ })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "Atur di canvas" })[0]);
    open();
    fireEvent.click(item("Hapus"));
    expect(ids()).toEqual(["bbb"]);
  });

  it("Duplikat memakai id yang lolos skema", () => {
    render(<Editor />);
    addImages("aaa");
    open();
    expect(item("Naik")).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(item("Duplikat"));
    expect(ids()).toHaveLength(2);
  });

  it("menutup bila gambarnya hilang atau desain diganti", () => {
    render(<Editor />);
    addImages("aaa");
    open();
    act(() => designStore.undo());
    expect(screen.queryByRole("menu")).toBeNull();
    act(() => designStore.redo());
    expect(screen.queryByRole("menu")).toBeNull();
    open();
    // Salinan desain memakai id gambar yang sama.
    act(() => void designStore.duplicate());
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("bagian pesan: Naik, Turun, dan Sembunyikan untuk Waktu", () => {
    render(<Editor />);
    act(() => designStore.update((d) => ({ ...d, message: { ...d.message, layout: "inline", order: ["timestamp", "name", "badges", "message"] }, timestamp: { ...d.timestamp, show: true } })));
    open("name", 500, 500);
    fireEvent.click(item("Naik"));
    expect(design().message.order).toEqual(["name", "timestamp", "badges", "message"]);
    open("timestamp", 500, 500);
    fireEvent.click(item("Sembunyikan"));
    expect(design().timestamp.show).toBe(false);
  });

  // Next menghidrasi di document, jadi listener React dan listener Editor berada di node yang sama dan
  // stopPropagation tidak menahannya. Yang bisa diandalkan hanya defaultPrevented.
  it("Escape yang sudah dipakai menu tidak mengakhiri pengaturan gambar", () => {
    render(<Editor />);
    addImages("aaa");
    fireEvent.click(screen.getByRole("tab", { name: "Layers" }));
    fireEvent.click(screen.getByRole("button", { name: /^Panel/ }));
    fireEvent.click(screen.getByRole("button", { name: "Atur di canvas" }));
    const escape = (used: boolean) => {
      const e = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
      if (used) e.preventDefault();
      act(() => void document.dispatchEvent(e));
    };
    escape(true);
    expect(screen.getByRole("button", { name: "Selesai mengatur" })).toBeInTheDocument();
    escape(false);
    expect(screen.queryByRole("button", { name: "Selesai mengatur" })).toBeNull();
  });

  it("tanpa target tidak membuka menu", () => {
    render(<Editor />);
    open("panel", 500, 500);
    open("bubble", 500, 500);
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
