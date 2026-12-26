import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ExportPanel } from "@/components/ExportPanel";

vi.mock("@/lib/report", () => ({ report: vi.fn(() => "LC-TEST") }));

const show = (width: number, height: number) =>
  render(<ExportPanel css="a{}" codeRef={{ current: null }} copyState="idle" onCopy={() => {}} canvas={{ width, height }} />);

describe("ExportPanel langkah 3", () => {
  it("menyebut ukuran canvas lanskap", () => {
    show(1920, 1080);
    expect(screen.getByText(/Width ke 1920/)).toBeTruthy();
    expect(screen.getByText(/Height ke 1080/)).toBeTruthy();
  });
  it("memberi tahu bahwa posisi atas dan tengah belum teruji", () => {
    show(1080, 1920);
    expect(screen.getByText("Posisi atas dan tengah belum teruji di chat YouTube asli. Jika tidak bergeser di OBS, pakai Bawah.")).toBeTruthy();
  });
  it("menyebut ukuran canvas potret", () => {
    show(1080, 1920);
    expect(screen.getByText(/Width ke 1080 dan Height ke 1920/)).toBeTruthy();
  });
});
