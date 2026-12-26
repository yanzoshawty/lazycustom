import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CanvasFrame } from "@/components/CanvasFrame";
import { Editor } from "@/components/Editor";
import { CANVAS_LIMITS } from "@/lib/design/canvas";
import { designStore } from "@/lib/design/store";

vi.mock("@/lib/report", () => ({ report: vi.fn(() => "LC-TEST") }));

const design = () => designStore.getSnapshot().design;
const button = (name: string) => screen.getByRole("button", { name });
const frame = () => screen.getByTitle<HTMLIFrameElement>("Preview chat dengan gayamu");
const openPanel = () => {
  render(<Editor />);
  fireEvent.click(button("Canvas"));
};
const pick = (name: string) => fireEvent.click(screen.getByRole("radio", { name }));
/** Pesan dari iframe preview ke aplikasi. */
const fromFrame = (data: unknown) =>
  act(() => void window.dispatchEvent(new MessageEvent("message", { data, source: frame().contentWindow })));

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("lc-tour-done", "1");
  designStore._resetForTests();
});
afterEach(() => {
  vi.restoreAllMocks();
  designStore._resetForTests();
});

describe("Stage: satu pesan tanpa simulasi", () => {
  it("kontrol simulasi dan S/M/L tidak ada, Ulangi masuk ada", () => {
    render(<Editor />);
    for (const name of [/^Play$/, /^Pause$/, /Restart|Mulai ulang/, /^Clear$|Kosongkan chat/]) expect(screen.queryByRole("button", { name })).toBeNull();
    for (const name of ["Kecepatan chat", "Lebar chat di preview"]) expect(screen.queryByRole("group", { name })).toBeNull();
    expect(button("Ulangi masuk")).toBeInTheDocument();
  });

  it("klik segmen dan Ulangi masuk mengirim show untuk segmen aktif, tanpa pesan simulasi", () => {
    render(<Editor />);
    const post = vi.spyOn(frame().contentWindow!, "postMessage");
    fireEvent.click(button("Super Chat"));
    expect(post).toHaveBeenCalledWith({ type: "show", kind: "superchat" }, "*");
    post.mockClear();
    fireEvent.click(button("Ulangi masuk"));
    expect(post.mock.calls).toEqual([[{ type: "show", kind: "superchat" }, "*"]]);
    fromFrame({ type: "lc-ready" });
    const types = post.mock.calls.map(([m]) => (m as { type: string }).type);
    for (const t of ["send", "play", "pause", "speed", "restart", "clear"]) expect(types).not.toContain(t);
  });
});

describe("Stage: ukuran canvas", () => {
  it("panel Canvas tertutup di awal dan dibuka lewat tombolnya", () => {
    render(<Editor />);
    expect(button("Canvas")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("group", { name: "Posisi chat" })).toBeNull();
    fireEvent.click(button("Canvas"));
    expect(button("Canvas")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("group", { name: "Posisi chat" })).toBeInTheDocument();
  });

  it("iframe berukuran piksel canvas dan mengikuti preset", () => {
    openPanel();
    expect([frame().width, frame().height]).toEqual(["1080", "1920"]);
    pick("Lanskap");
    expect(design().canvas).toMatchObject({ preset: "landscape", width: 1920, height: 1080 });
    expect([frame().width, frame().height]).toEqual(["1920", "1080"]);
  });

  it("ukuran saja tidak mengubah templateId, Lanskap pada lebar baris 100 mengubahnya", () => {
    openPanel();
    expect(design().row.maxWidth).toBe(100);
    pick("Persegi");
    expect(design()).toMatchObject({ templateId: "crystal", canvas: { preset: "square" } });
    pick("Lanskap");
    expect(design()).toMatchObject({ templateId: "custom", row: { maxWidth: 40 } });
  });

  it("kolom angka hanya tampil untuk Kustom, dan ditinggalkan tanpa ketikan tidak mengubah apa pun", () => {
    openPanel();
    expect(screen.queryByLabelText("Lebar (px)")).toBeNull();
    pick("Kustom");
    expect(design().canvas).toMatchObject({ preset: "custom", width: 1080, height: 1920 });
    fireEvent.blur(screen.getByLabelText("Lebar (px)"));
    expect(design()).toMatchObject({ templateId: "crystal", canvas: { preset: "custom", width: 1080, height: 1920 } });
  });

  it.each([
    ["", 1080],
    ["abc", 1080],
    ["0", CANVAS_LIMITS.minW],
    ["-5", CANVAS_LIMITS.minW],
    ["99999", CANVAS_LIMITS.maxW],
    ["900", 900],
  ])("lebar kustom %j menjadi %i saat kolom ditinggalkan", (typed, width) => {
    openPanel();
    pick("Kustom");
    const input = screen.getByLabelText<HTMLInputElement>("Lebar (px)");
    fireEvent.change(input, { target: { value: typed } });
    expect(design().canvas.width).toBe(1080);
    fireEvent.blur(input);
    expect(design().canvas).toMatchObject({ preset: "custom", width, height: 1920 });
    expect(input.value).toBe(String(width));
  });

  it("Enter mengomit tinggi kustom", () => {
    openPanel();
    pick("Kustom");
    const input = screen.getByLabelText("Tinggi (px)");
    fireEvent.change(input, { target: { value: "50" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(design().canvas).toMatchObject({ width: 1080, height: CANVAS_LIMITS.minH });
  });
});

describe("Stage: posisi chat", () => {
  it("kisi 3x3 mengatur rata dan posisi vertikal, dan menandai sel aktif", () => {
    openPanel();
    const grid = screen.getByRole("group", { name: "Posisi chat" });
    expect(within(grid).getAllByRole("button")).toHaveLength(9);
    expect(within(grid).getByRole("button", { name: "Kiri bawah" })).toHaveAttribute("aria-pressed", "true");
    for (const [name, align, vertical] of [
      ["Kanan bawah", "right", "bottom"],
      ["Tengah", "center", "center"],
      ["Kiri atas", "left", "top"],
    ]) {
      fireEvent.click(within(grid).getByRole("button", { name }));
      expect(design()).toMatchObject({ templateId: "custom", row: { align }, canvas: { vertical } });
      expect(within(grid).getAllByRole("button", { pressed: true }).map((b) => b.getAttribute("aria-label"))).toEqual([name]);
    }
  });
});

describe("Stage: geser bagian di canvas", () => {
  it("jarak geser dalam piksel canvas dikonversi ke piksel desain", () => {
    render(<Editor />);
    act(() => designStore.update((d) => ({ ...d, message: { ...d.message, layout: "free" }, row: { ...d.row, autoScale: true, refWidth: 400 } })));
    const { x, y } = design().message.free.parts.name;
    fromFrame({ type: "lc-move", part: "name", dx: 270, dy: 54 });
    expect(design().message.free.parts.name).toMatchObject({ x: x + 100, y: y + 20 });
  });
});

describe("CanvasFrame", () => {
  const box = () => screen.getByTestId("canvas-box");

  it("skala 1, bukan NaN, saat kontainer belum punya lebar", () => {
    render(<CanvasFrame width={1080} height={1920}>isi</CanvasFrame>);
    expect(box().style.transform).toBe("scale(1)");
    expect([box().style.width, box().style.height]).toEqual(["1080px", "1920px"]);
  });

  it("mengecilkan isi supaya muat dan melaporkan skalanya", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(542);
    window.innerHeight = 4000;
    const onScale = vi.fn();
    render(<CanvasFrame width={1080} height={1920} onScale={onScale}>isi</CanvasFrame>);
    window.innerHeight = 768;
    expect(box().style.transform).toBe("scale(0.5)");
    expect(box().parentElement!.style.width).toBe("540px");
    expect(onScale).toHaveBeenLastCalledWith(0.5);
  });
});
