import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ToastProvider, useToast } from "@/components/Toaster";

function Pusher({ texts }: { texts: string[] }) {
  const push = useToast();
  return <button onClick={() => texts.forEach(push)}>kirim</button>;
}
const narrow = (matches: boolean) =>
  vi.stubGlobal("matchMedia", (q: string) => ({ matches, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));

afterEach(() => vi.unstubAllGlobals());

describe("toast", () => {
  it("layar sempit: toast baru menggantikan yang lama", () => {
    narrow(true);
    render(<ToastProvider><Pusher texts={["satu", "dua", "tiga"]} /></ToastProvider>);
    fireEvent.click(screen.getByRole("button", { name: "kirim" }));
    expect(screen.getByText("tiga")).toBeInTheDocument();
    // Toast lama hanya boleh tersisa sebagai animasi keluar, bukan tumpukan yang tetap.
    expect(screen.getByRole("status").querySelectorAll("p").length).toBeLessThanOrEqual(2);
    expect(screen.queryByText("satu")).toBeNull();
  });

  it("layar lebar: paling banyak tiga toast", () => {
    narrow(false);
    render(<ToastProvider><Pusher texts={["a1", "a2", "a3", "a4"]} /></ToastProvider>);
    fireEvent.click(screen.getByRole("button", { name: "kirim" }));
    for (const t of ["a2", "a3", "a4"]) expect(screen.getByText(t)).toBeInTheDocument();
  });
});
