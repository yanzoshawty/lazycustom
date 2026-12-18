import { render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const lenis = vi.hoisted(() => ({ stop: vi.fn(), start: vi.fn(), on: vi.fn(), raf: vi.fn(), destroy: vi.fn() }));
vi.mock("lenis", () => ({ default: function Lenis() { return lenis; } }));
import { SmoothScroll } from "@/components/landing/SmoothScroll";

const html = document.documentElement;

afterEach(() => {
  html.classList.remove("intro-pending");
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("SmoothScroll dan intro", () => {
  it("berhenti selama intro-pending dan jalan lagi saat kelas dilepas", async () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }));
    html.classList.add("intro-pending");
    render(<SmoothScroll />);
    expect(lenis.stop).toHaveBeenCalled();
    html.classList.remove("intro-pending");
    await waitFor(() => expect(lenis.start).toHaveBeenCalled());
  });
});
