import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import NotFound, { metadata } from "@/app/not-found";

describe("halaman 404", () => {
  it("judul h1, judul tab sendiri, dan tautan kembali ke beranda", () => {
    render(<NotFound />);
    expect(screen.getByRole("heading", { level: 1, name: "Halaman tidak ditemukan" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kembali ke beranda" })).toHaveAttribute("href", "/");
    expect(document.body.textContent).not.toContain("Kembali ke editor");
    expect(metadata.title).toBe("Halaman tidak ditemukan");
  });
});
