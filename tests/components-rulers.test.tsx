import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CanvasFrame } from "@/components/CanvasFrame";
import { Editor } from "@/components/Editor";

const ruler = (name: RegExp) => screen.getByRole("button", { name });
const top = () => ruler(/^Penggaris atas/);
const left = () => ruler(/^Penggaris kiri/);
const lines = () => screen.queryAllByRole("separator", { name: /^Garis panduan/ });
const stored = () => JSON.parse(localStorage.getItem("lc-guides") ?? "null");
const pointer = (el: Element, type: string, clientX: number, clientY: number) =>
  act(() => void el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY })));
const drag = (el: Element, to: [number, number]) => {
  pointer(el, "pointerdown", 0, 0);
  pointer(el, "pointermove", ...to);
  pointer(el, "pointerup", ...to);
};

/** Layar lebar, kontainer 4000px: canvas tampil skala 1 dan origin canvas di (0,0). */
beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  localStorage.setItem("lc-tour-done", "1");
  vi.spyOn(window, "matchMedia").mockImplementation((q) => ({ matches: q.includes("min-width"), media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(4000);
  window.innerHeight = 4000;
  // Penggaris setebal 20px di atas dan kiri origin canvas.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, right: -1, bottom: -1 } as DOMRect);
});

describe("garis panduan", () => {
  it("tarik dari penggaris atas membuat garis mendatar, dari kiri garis tegak", () => {
    render(<Editor />);
    drag(top(), [100, 300]);
    drag(left(), [200, 50]);
    expect(stored()).toEqual({ x: [200], y: [300], rulers: true });
    expect(lines().map((l) => l.getAttribute("aria-valuenow"))).toEqual(["200", "300"]);
  });
  it("posisi pointer dikonversi ke px canvas: dikurangi origin canvas lalu dibagi skala", () => {
    // Kontainer 562px: dikurangi bingkai 2 dan penggaris 20 menyisakan 540 untuk canvas 1080, skala 0.5.
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(562);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const layer = this.getAttribute("data-testid") === "guide-layer";
      return (layer ? { left: 100, top: 40 } : { right: 99, bottom: 39 }) as unknown as DOMRect;
    });
    render(<Editor />);
    drag(top(), [200, 190]);
    drag(left(), [350, 90]);
    expect(stored()).toMatchObject({ x: [500], y: [300] });
  });
  it("klik tanpa gerak atau lepas di penggaris tidak membuat garis; tarik kembali menghapus", () => {
    render(<Editor />);
    pointer(top(), "pointerdown", 0, 0);
    pointer(top(), "pointerup", 0, 0);
    drag(top(), [10, -10]);
    expect(lines()).toHaveLength(0);
    drag(top(), [10, 300]);
    drag(lines()[0], [10, 400]);
    expect(stored().y).toEqual([400]);
    drag(lines()[0], [10, -10]);
    expect(lines()).toHaveLength(0);
    expect(stored().y).toEqual([]);
  });
  it("Enter membuat garis di tengah; panah, Shift+panah, dan Delete bekerja", () => {
    render(<Editor />);
    fireEvent.keyDown(top(), { key: "Enter" });
    expect(stored().y).toEqual([960]);
    const line = lines()[0];
    fireEvent.keyDown(line, { key: "ArrowDown" });
    fireEvent.keyDown(line, { key: "ArrowUp", shiftKey: true });
    fireEvent.keyDown(line, { key: "ArrowRight" });
    expect(stored().y).toEqual([951]);
    fireEvent.keyDown(line, { key: "Delete" });
    expect(lines()).toHaveLength(0);
    expect(top()).toHaveFocus();
  });
  it("Delete dan panah saat garis sedang diseret diabaikan", () => {
    localStorage.setItem("lc-guides", '{"x":[],"y":[130,329,528]}');
    render(<Editor />);
    const line = lines()[0];
    pointer(line, "pointerdown", 0, 0);
    pointer(line, "pointermove", 10, 200);
    fireEvent.keyDown(line, { key: "Delete" });
    fireEvent.keyDown(line, { key: "ArrowDown" });
    pointer(line, "pointerup", 10, 200);
    expect(stored().y).toEqual([200, 329, 528]);
  });
  it("localStorage yang melempar tidak membuat crash dan garis tetap tampil", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("penuh");
    });
    render(<Editor />);
    fireEvent.keyDown(left(), { key: "Enter" });
    expect(lines()).toHaveLength(1);
  });
  it("garis di luar canvas disembunyikan, tidak dihapus", () => {
    localStorage.setItem("lc-guides", '{"x":[2000,100],"y":[]}');
    render(<Editor />);
    expect(lines()).toHaveLength(1);
    fireEvent.keyDown(lines()[0], { key: "ArrowRight" });
    expect(stored().x).toEqual([2000, 101]);
  });
});

describe("pesan ke iframe", () => {
  const frame = () => screen.getByTitle("Preview chat dengan gayamu") as HTMLIFrameElement;
  const fromFrame = (data: unknown) => act(() => void window.dispatchEvent(new MessageEvent("message", { data, source: frame().contentWindow })));

  it("mengirim garis setelah siap dan saat berubah; kosong saat penggaris dimatikan", () => {
    localStorage.setItem("lc-guides", '{"x":[2000,100],"y":[50]}');
    render(<Editor />);
    const post = vi.spyOn(frame().contentWindow!, "postMessage");
    const sent = () => post.mock.calls.map(([m]) => m as { type: string }).filter((m) => m.type === "guides").at(-1);
    fromFrame({ type: "lc-ready" });
    expect(sent()).toEqual({ type: "guides", x: [100], y: [50] });
    fireEvent.keyDown(top(), { key: "Enter" });
    expect(sent()).toEqual({ type: "guides", x: [100], y: [50, 960] });
    fireEvent.click(screen.getByRole("button", { name: "Panduan" }));
    fireEvent.click(screen.getByRole("switch", { name: /Penggaris/ }));
    expect(sent()).toEqual({ type: "guides", x: [], y: [] });
    expect(screen.queryByRole("button", { name: /^Penggaris atas/ })).toBeNull();
    expect(stored()).toMatchObject({ x: [2000, 100], y: [50, 960], rulers: false });
  });
  it("di bawah 768px tidak ada penggaris dan garis yang dikirim kosong", () => {
    vi.spyOn(window, "matchMedia").mockImplementation((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList);
    localStorage.setItem("lc-guides", '{"x":[100],"y":[50]}');
    render(<Editor />);
    const post = vi.spyOn(frame().contentWindow!, "postMessage");
    fromFrame({ type: "lc-ready" });
    expect(screen.queryByRole("button", { name: /^Penggaris/ })).toBeNull();
    expect(lines()).toHaveLength(0);
    expect(post.mock.calls.map(([m]) => m)).toContainEqual({ type: "guides", x: [], y: [] });
  });
  it("jarak ke empat tepi dari lc-gzbox, hilang saat null atau iframe siap lagi", () => {
    render(<Editor />);
    const box = { type: "lc-gzbox", box: { x: 100, y: 200, w: 300, h: 400 } };
    const labels = () => screen.queryAllByTestId("gap-label").map((e) => e.textContent);
    fromFrame(box);
    expect(labels()).toEqual(["100 px", "680 px", "200 px", "1320 px"]);
    fromFrame({ type: "lc-gzbox", box: null });
    expect(labels()).toEqual([]);
    fromFrame(box);
    fromFrame({ type: "lc-ready" });
    expect(labels()).toEqual([]);
  });
});

it("penggaris mengurangi ruang canvas 20px hanya saat tampil", () => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(522);
  const scale = (rulers: boolean) => {
    const { unmount } = render(
      <CanvasFrame width={1000} height={1000} rulers={rulers ? { guides: { x: [], y: [] }, onChange() {}, box: null } : null}>isi</CanvasFrame>,
    );
    const t = screen.getByTestId("canvas-box").style.transform;
    unmount();
    return t;
  };
  expect(scale(false)).toBe("scale(0.52)");
  expect(scale(true)).toBe("scale(0.5)");
});
