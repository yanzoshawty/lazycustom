import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DecorationsEditor, newDecoration } from "@/components/DecorationsEditor";
import { designFromTemplate } from "@/lib/design/templates";
import { decodeDesign, encodeDesign } from "@/lib/design/share";
import { DECORATION_KINDS, decorationSchema, type Decoration } from "@/lib/design/model";

/** onChange sekarang menerima fungsi pembaharu (lihat komentar di DecorationsEditor); tes membaca hasilnya dengan menerapkannya ke array sebelum-nya. */
const applied = (onChange: ReturnType<typeof vi.fn>, before: Decoration[], call = 0): [Decoration[], string] => {
  const [updater, key] = onChange.mock.calls[call] as [(prev: Decoration[]) => Decoration[], string];
  return [updater(before), key];
};

describe("newDecoration", () => {
  it.each(DECORATION_KINDS)("%s: nilai bawaan lolos validasi skema", (kind) => {
    const d = newDecoration(kind);
    expect(d.kind).toBe(kind);
    expect(decorationSchema.safeParse(d).success).toBe(true);
    expect(d.id).toMatch(/^[a-z0-9-]{3,24}$/);
  });

  it("membuat id yang berbeda tiap kali", () => {
    expect(new Set(Array.from({ length: 50 }, () => newDecoration("glow").id)).size).toBe(50);
  });
});

describe("DecorationsEditor", () => {

  it("menampilkan keadaan kosong dan menambah dekorasi dengan kunci undo yang jelas", () => {
    const onChange = vi.fn();
    render(<DecorationsEditor decorations={[]} onChange={onChange} />);
    expect(screen.getByText(/Belum ada dekorasi/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Corner brackets" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    const [next, key] = applied(onChange, []);
    expect(next).toHaveLength(1);
    expect(next[0].kind).toBe("corners");
    expect(key).toBe("deco.add.corners");
  });

  it("gradient border dan gambar hanya bisa satu per permukaan", () => {
    const ring = newDecoration("gradient-border");
    const img = newDecoration("image");
    render(<DecorationsEditor decorations={[ring, img]} onChange={() => undefined} />);
    expect(screen.getByRole("button", { name: "Gradient border" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Image (latar)" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Image pin" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Glow" })).toBeEnabled();
  });

  it("batas delapan dekorasi menonaktifkan semua tombol tambah dan memberi penjelasan", () => {
    const eight = Array.from({ length: 8 }, () => newDecoration("glow"));
    render(<DecorationsEditor decorations={eight} onChange={() => undefined} />);
    for (const name of ["Glow", "Accent bar", "Corner brackets", "Scanlines"]) expect(screen.getByRole("button", { name })).toBeDisabled();
    expect(screen.getByText(/Batas 8 dekorasi tercapai/)).toBeInTheDocument();
  });

  it("menghapus dekorasi yang dipilih saja", () => {
    const a = newDecoration("glow");
    const b = newDecoration("scanlines");
    const onChange = vi.fn();
    render(<DecorationsEditor decorations={[a, b]} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Hapus Glow #1" }));
    const [next] = applied(onChange, [a, b]);
    expect(next.map((d) => d.id)).toEqual([b.id]);
  });

  it("mengubah nilai slider glow menghasilkan dekorasi baru tanpa mengubah yang lain", () => {
    const a = newDecoration("glow");
    const b = newDecoration("scanlines");
    const onChange = vi.fn();
    render(<DecorationsEditor decorations={[a, b]} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("Blur"), { target: { value: "30" } });
    const [next] = applied(onChange, [a, b]);
    expect(next[0]).toMatchObject({ kind: "glow", blur: 30 });
    expect(next[1]).toEqual(b);
  });

  describe("link gambar", () => {
    const image: Extract<Decoration, { kind: "image" }> = { id: "image-test", kind: "image", url: "", fit: "cover", position: "center", opacity: 60 };

    it("link https yang aman langsung diterapkan", () => {
      const onChange = vi.fn();
      render(<DecorationsEditor decorations={[image]} onChange={onChange} />);
      fireEvent.change(screen.getByLabelText("Link gambar atau GIF"), { target: { value: "https://cdn.example.com/a.gif" } });
      const [next] = applied(onChange, [image]);
      expect(next[0]).toMatchObject({ kind: "image", url: "https://cdn.example.com/a.gif" });
    });

    it.each([
      "http://example.com/a.png",
      "javascript:alert(1)",
      "https://a.com/x.png\")}body{display:none",
      "https://a.com/a b.png",
      "https://a.com/(x).png",
      "data:image/png;base64,AAAA",
    ])("menolak %j dan menampilkan alasannya", (bad) => {
      const onChange = vi.fn();
      render(<DecorationsEditor decorations={[image]} onChange={onChange} />);
      fireEvent.change(screen.getByLabelText("Link gambar atau GIF"), { target: { value: bad } });
      expect(onChange).not.toHaveBeenCalled();
      expect(screen.getByText(/harus diawali https/)).toBeInTheDocument();
      expect(screen.getByLabelText("Link gambar atau GIF")).toHaveAttribute("aria-invalid", "true");
    });

    it("meninggalkan kolom dengan link tidak valid mengembalikan nilai sebelumnya", () => {
      const onChange = vi.fn();
      render(<DecorationsEditor decorations={[{ ...image, url: "https://ok.example.com/a.png" }]} onChange={onChange} />);
      const input = screen.getByLabelText("Link gambar atau GIF");
      fireEvent.change(input, { target: { value: "bukan link" } });
      fireEvent.blur(input);
      expect(input).toHaveValue("https://ok.example.com/a.png");
      expect(screen.getByText(/nilai sebelumnya kami kembalikan/)).toBeInTheDocument();
    });
  });

  it("art lama: tidak ada tombol tambah, tidak tampil di daftar dan tidak dihitung ke batas", () => {
    const art = { id: "art-aaaa", kind: "art", art: "cat-ginger", anchor: "top-right", size: 60, offsetX: 14, offsetY: -52 } as Decoration;
    render(<DecorationsEditor decorations={[art]} onChange={() => undefined} />);
    expect(screen.queryByRole("button", { name: /\bart\b|maskot/i })).toBeNull();
    expect(screen.getByText(/Belum ada dekorasi/)).toBeInTheDocument();
    expect(document.querySelector("optgroup")).toBeNull();
  });

  it("art lama tersembunyi tetap dihitung ke batas 8: editor menolak tambahan, desain tetap bisa dikodekan dan dibaca", async () => {
    const art = (i: number) => ({ id: `art-aaa${i}`, kind: "art", art: "cat-ginger", anchor: "top-right", size: 60, offsetX: 14, offsetY: -52 }) as Decoration;
    const visible = (i: number) => ({ ...newDecoration("glow"), id: `glow-aaa${i}` }) as Decoration;
    const decorations = [art(1), art(2), visible(1), visible(2), visible(3), visible(4), visible(5), visible(6)];
    render(<DecorationsEditor decorations={decorations} onChange={() => undefined} />);
    for (const b of screen.getAllByRole("button", { name: /^(Glow|Gradient border|Accent bar|Halftone|Stripes|Bevel|Image pin|Corner brackets|Scanlines|Notch|Ekor balon|Gigitan tiket)/ }).filter((x) => x.textContent && !x.getAttribute("aria-label"))) {
      expect(b).toBeDisabled();
    }
    expect(screen.getByText(/Batas 8 dekorasi tercapai/)).toBeInTheDocument();
    const d = designFromTemplate("crystal", "Penuh");
    d.bubble.decorations = decorations;
    const r = await decodeDesign(await encodeDesign(d));
    expect(r.ok).toBe(true);
  });
});
