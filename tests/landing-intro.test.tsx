import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { gsap } from "gsap";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Intro } from "@/components/landing/Intro";
import { INTRO_KEY } from "@/components/landing/intro-boot";

const html = document.documentElement;
let resolveFonts: () => void;

function setReadyState(v: DocumentReadyState) {
  Object.defineProperty(document, "readyState", { value: v, configurable: true });
}

beforeEach(() => {
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  const fontsReady = new Promise<void>((r) => (resolveFonts = r));
  Object.defineProperty(document, "fonts", { value: { ready: fontsReady }, configurable: true });
  setReadyState("complete");
  sessionStorage.clear();
  html.classList.add("intro-pending");
  gsap.globalTimeline.timeScale(60); // 2 detik intro jadi sekejap
});

afterEach(() => {
  gsap.globalTimeline.timeScale(1);
  html.classList.remove("intro-pending");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  setReadyState("complete");
});

describe("intro", () => {
  it("tombol Lewati intro pertama di urutan fokus dan menyelesaikan intro", async () => {
    setReadyState("loading"); // tahan intro supaya tombol yang menyelesaikannya
    const { container } = render(<Intro />);
    const btn = screen.getByRole("button", { name: "Lewati intro" });
    expect(container.querySelector("button, a, [tabindex]")).toBe(btn);
    btn.focus();
    expect(document.activeElement).toBe(btn);
    fireEvent.click(btn);
    await waitFor(() => expect(html.classList.contains("intro-pending")).toBe(false));
    expect(sessionStorage.getItem(INTRO_KEY)).toBe("1");
  });

  it("Escape melepas intro-pending dan menyimpan kunci sesi", async () => {
    setReadyState("loading");
    render(<Intro />);
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(html.classList.contains("intro-pending")).toBe(false));
    expect(sessionStorage.getItem(INTRO_KEY)).toBe("1");
  });

  it("tanpa sessionStorage tidak melempar", async () => {
    setReadyState("loading");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<Intro />);
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(html.classList.contains("intro-pending")).toBe(false));
  });

  it("garis tidak penuh sebelum load", async () => {
    setReadyState("loading");
    const { container } = render(<Intro />);
    const line = container.querySelector(".intro-line") as HTMLElement;
    await new Promise((r) => setTimeout(r, 150)); // setara beberapa detik, jauh melewati 2 detik
    expect(Number(gsap.getProperty(line, "scaleX"))).toBeLessThanOrEqual(0.85);
    expect(html.classList.contains("intro-pending")).toBe(true);

    await act(async () => {
      resolveFonts(); // font siap, load belum
    });
    await new Promise((r) => setTimeout(r, 100));
    expect(Number(gsap.getProperty(line, "scaleX"))).toBeLessThanOrEqual(0.85);
    expect(html.classList.contains("intro-pending")).toBe(true);

    await act(async () => {
      setReadyState("complete");
      window.dispatchEvent(new Event("load"));
    });
    await waitFor(() => expect(html.classList.contains("intro-pending")).toBe(false));
    expect(Number(gsap.getProperty(line, "scaleX"))).toBe(1);
  });
});
