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

  /** Jenis pesan yang diminta tampil, berurutan. show dan focus sama-sama membangun ulang pesannya. */
  const spyShown = () => {
    fromFrame({ type: "lc-ready" });
    const post = vi.spyOn(frame().contentWindow!, "postMessage");
    return () => {
      const sent = post.mock.calls.map(([m]) => m as { type: string; kind?: string });
      post.mockClear();
      return sent.filter((m) => m.type === "show" || m.type === "focus").map((m) => m.kind);
    };
  };

  it("klik segmen, klik segmen yang sama, dan Ulangi masuk masing-masing membangun pesan tepat sekali", () => {
    render(<Editor />);
    const shown = spyShown();
    fireEvent.click(button("Super Chat"));
    expect(shown()).toEqual(["superchat"]);
    fireEvent.click(button("Super Chat"));
    expect(shown()).toEqual(["superchat"]);
    fireEvent.click(button("Ulangi masuk"));
    expect(shown()).toEqual(["superchat"]);
  });

  describe("saat gambar di bubble Default diatur", () => {
    const arranging = () => screen.queryByText(/Mengatur gambar di canvas/);
    const startArranging = () => {
      render(<Editor />);
      act(() =>
        designStore.update((d) => ({
          ...d,
          bubble: { ...d.bubble, decorations: [{ id: "pin1", kind: "image-pin", url: "https://example.com/a.png", anchor: "top-left", width: 32, offsetX: 0, offsetY: 0 }] },
        })),
      );
      const shown = spyShown();
      fireEvent.click(screen.getAllByRole("button", { name: "Atur di canvas" })[0]);
      expect(arranging()).not.toBeNull();
      shown();
      return shown;
    };

    it("pindah ke segmen lain mengakhiri pengaturan dan menampilkan segmen itu", () => {
      const shown = startArranging();
      fireEvent.click(button("Super Chat"));
      expect(shown()).toEqual(["superchat"]);
      expect(arranging()).toBeNull();
      expect(button("Super Chat")).toHaveAttribute("aria-pressed", "true");
    });

    it("segmen yang sama dan Ulangi masuk tetap menampilkan pesan pemilik gambar", () => {
      const shown = startArranging();
      fireEvent.click(button("Message"));
      expect(shown()).toEqual(["viewer"]);
      // Memilih layer lain tidak menggeser pesan selama gambar diatur, jadi Ulangi masuk harus mengikuti pesan itu.
      fireEvent.click(screen.getByRole("tab", { name: "Layers" }));
      fireEvent.click(screen.getByRole("button", { name: /^Super Chat.+/ }));
      shown();
      fireEvent.click(button("Ulangi masuk"));
      expect(shown()).toEqual(["viewer"]);
      expect(arranging()).not.toBeNull();
    });

    it("gambar yang dihapus tidak menahan pesan di segmen lama", () => {
      const shown = startArranging();
      act(() => designStore.update((d) => ({ ...d, bubble: { ...d.bubble, decorations: [] } })));
      expect(arranging()).toBeNull();
      fireEvent.click(screen.getByRole("tab", { name: "Layers" }));
      fireEvent.click(screen.getByRole("button", { name: /^Super Chat.+/ }));
      expect(shown()).toEqual(["superchat"]);
    });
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

describe("Stage: catatan posisi vertikal", () => {
  it("catatan belum teruji tampil di panel Canvas", () => {
    openPanel();
    expect(within(screen.getByRole("group", { name: "Pengaturan canvas" })).getByText("Posisi atas dan tengah belum teruji di chat YouTube asli. Jika tidak bergeser di OBS, pakai Bawah.")).toBeInTheDocument();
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

  it("panel yang terbuka di desktop mengurangi tinggi canvas, di layar sempit tidak", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(4000);
    window.innerHeight = 1000;
    const media = vi.spyOn(window, "matchMedia");
    const height = (wide: boolean) => {
      media.mockReturnValue({ matches: wide } as MediaQueryList);
      const { unmount } = render(<CanvasFrame width={1000} height={1000} reserved={200}>isi</CanvasFrame>);
      const h = parseFloat(box().parentElement!.style.height);
      unmount();
      return h;
    };
    expect(height(true)).toBe(498);
    expect(height(false)).toBeCloseTo(268);
    window.innerHeight = 768;
  });

  describe("zoom ke pesan di layar sempit", () => {
    const show = (wide: boolean, props: Partial<Parameters<typeof CanvasFrame>[0]> = {}) => {
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(351);
      vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(620);
      vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(220);
      vi.spyOn(window, "matchMedia").mockReturnValue({ matches: wide } as MediaQueryList);
      return render(<CanvasFrame width={1080} height={1920} focus={{ textPx: 54, vertical: "bottom", align: "left" }} {...props}>isi</CanvasFrame>);
    };
    const view = () => box().parentElement!.parentElement!.parentElement!;

    it("huruf pesan terbaca, bisa digulir, dan mulai dari posisi chat", () => {
      const { rerender } = show(false);
      expect(box().style.transform).toBe(`scale(${349 / 1080})`);
      expect(view().className).toContain("overflow-auto");
      expect(view().scrollTop).toBe(400);
      for (const [vertical, top] of [["top", 0], ["center", 200]] as const) {
        rerender(<CanvasFrame width={1080} height={1920} focus={{ textPx: 54, vertical, align: "left" }}>isi</CanvasFrame>);
        expect(view().scrollTop).toBe(top);
      }
    });
    it("tanpa focus atau di desktop seluruh canvas terlihat", () => {
      const { unmount } = show(false, { focus: null });
      expect(view().className).toContain("overflow-hidden");
      unmount();
      show(true);
      expect(view().className).toContain("overflow-hidden");
    });
  });

  it("tombol Lihat semua menampilkan seluruh canvas dan mengubah skala yang dikirim ke iframe", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(351);
    render(<Editor />);
    const zoomed = box().style.transform;
    const saved = design().canvas;
    fromFrame({ type: "lc-ready" });
    const post = vi.spyOn(frame().contentWindow!, "postMessage");
    fireEvent.click(button("Lihat semua"));
    expect(button("Lihat semua")).toHaveAttribute("aria-pressed", "true");
    expect(box().style.transform).not.toBe(zoomed);
    const scale = Number(/scale\((.+)\)/.exec(box().style.transform)![1]);
    expect(post.mock.calls.map(([m]) => m)).toContainEqual({ type: "zoom", k: 1 / scale });
    expect(design().canvas).toBe(saved);
  });

  it("mengatur gambar panel menampilkan seluruh canvas, lalu zoom kembali; gambar bubble tetap zoom", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(351);
    render(<Editor />);
    act(() =>
      designStore.update((d) => ({
        ...d,
        panelImages: [{ id: "panel-a", url: "https://example.com/a.png", layer: "front", anchor: "top-right", width: 120, height: 120, offsetX: 12, offsetY: 12, opacity: 100, fit: "contain" }],
        bubble: { ...d.bubble, decorations: [{ id: "pin1", kind: "image-pin", url: "https://example.com/a.png", anchor: "top-left", width: 32, offsetX: 0, offsetY: 0 }] },
      })),
    );
    const zoomed = () => screen.queryByRole("region", { name: /^Canvas, geser/ }) !== null;
    expect(zoomed()).toBe(true);
    fireEvent.click(screen.getAllByRole("button", { name: "Atur di canvas" })[0]);
    expect(zoomed()).toBe(true);
    fireEvent.click(button("Selesai"));
    fireEvent.click(screen.getByRole("tab", { name: "Layers" }));
    fireEvent.click(screen.getByRole("button", { name: /^Panel/ }));
    fireEvent.click(screen.getByRole("button", { name: "Atur di canvas" }));
    expect(zoomed()).toBe(false);
    fireEvent.click(button("Selesai"));
    expect(zoomed()).toBe(true);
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
