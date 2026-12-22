import { useRef } from "react";
import { act, fireEvent, render as rtlRender } from "@testing-library/react";
import type { ReactElement } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClosingArt } from "@/components/landing/art/ClosingArt";
import { Figure } from "@/components/landing/art/Figure";
import { HeroArt } from "@/components/landing/art/HeroArt";
import { InstallCableArt } from "@/components/landing/art/InstallCableArt";
import { RolesArt } from "@/components/landing/art/RolesArt";
import { TemplatesArt } from "@/components/landing/art/TemplatesArt";
import { findRig, IDLE_MAX_DEG, ImageRig, lookAngle, LOOK_MAX_DEG, type RigSpec } from "@/components/landing/art/Rig";
import { useArtMotion } from "@/components/landing/art/useArtMotion";

/** Render lalu jalankan setTimeout yang tertunda: art menandai diri "dekat layar" di task terpisah. */
function render(ui: ReactElement) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    const r = rtlRender(ui);
    act(() => { vi.runOnlyPendingTimers(); });
    return r;
  } finally {
    vi.useRealTimers();
  }
}

let fire = true;
/** IO uji: art langsung "dekat layar" kecuali `fire` dimatikan (art jauh di bawah, belum pernah didekati). */
const observers: IO[] = [];
class IO {
  cb: IntersectionObserverCallback;
  targets: Element[] = [];
  live = true;
  constructor(cb: IntersectionObserverCallback) { this.cb = cb; observers.push(this); }
  /** Simulasi art masuk atau keluar layar. */
  set(visible: boolean) { this.cb([{ isIntersecting: visible } as IntersectionObserverEntry], this as unknown as IntersectionObserver); }
  observe(el: Element) { this.targets.push(el); if (fire) this.cb([{ isIntersecting: true, target: el } as IntersectionObserverEntry], this as unknown as IntersectionObserver); }
  unobserve() {}
  disconnect() { this.live = false; }
  takeRecords() { return []; }
}

/** Pengamat visibilitas idle: masih tersambung dan mengamati `el` (pengamat "dekat layar" sudah putus sesudah memicu). */
const idleObserver = (el: Element) => observers.find((o) => o.live && o.targets.includes(el))!;

/** `fine` false = layar sentuh: kueri (pointer: fine) dan (hover: hover) tidak cocok. */
function setMotion(full: boolean, fine = true) {
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: !fine && /pointer: fine|hover: hover/.test(q) ? false
      : full ? !q.includes("reduce)") || q.includes("no-preference") : q.includes("reduce)") && !q.includes("no-preference"),
    media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
  }));
}

beforeEach(() => { fire = true; observers.length = 0; vi.stubGlobal("IntersectionObserver", IO); });
afterEach(() => vi.unstubAllGlobals());

const tweens = () => gsap.globalTimeline.getChildren(false, true, true).length;

// Rig kecil dari gambar: nama sendi sama dengan tokoh SVG, jadi animasi yang sama harus bekerja di keduanya.
const MINI: RigSpec = {
  name: "img",
  parts: [
    { name: "torso", image: "torso.webp", size: [40, 60], pivot: [20, 60], parent: null, z: 0 },
    { name: "head", image: "head.webp", size: [20, 24], pivot: [10, 24], parent: "torso", at: [20, 4], z: 1 },
    { name: "upperArmR", image: "arm.webp", size: [10, 30], pivot: [5, 4], parent: "torso", at: [36, 8], z: -1 },
  ],
};
const JOINTS = ["body", "torso", "head", "upperArmR"];

function Pair({ react }: { react?: boolean }) {
  const root = useRef<SVGSVGElement>(null);
  useArtMotion(root, null, {
    scrub: (tl, _q, rig) => ["svg", "img"].forEach((n) => tl.from(rig(n)!.joint("upperArmR"), { rotation: 20 }, 0)),
    react: react ? (tl, rig) => ["svg", "img"].forEach((n) => tl.to(rig(n)!.joint("upperArmR"), { rotation: -30 }, 0)) : undefined,
  });
  return (
    <svg ref={root} viewBox="0 0 200 100">
      <Figure name="svg" x={40} y={100} coat="var(--bg)" hat="cap" near={{ d: "M6 -71Q12 -56 9 -43", hand: [9, -43] }} />
      <g transform="translate(140 100)">
        <ImageRig spec={MINI} base="/x" />
      </g>
    </svg>
  );
}

describe("rig: SVG dan gambar berperilaku sama", () => {
  it("nama sendi dan pivot tersedia di kedua rig", () => {
    const { container, unmount } = render(<Pair />);
    for (const n of ["svg", "img"]) {
      const rig = findRig(container, n)!;
      for (const j of JOINTS) expect(rig.joint(j)?.getAttribute("data-svg-origin"), `${n}.${j}`).toMatch(/^-?[\d.]+ -?[\d.]+$/);
      // Sendi tidak punya transform sendiri: GSAP memegang seluruh transform-nya.
      for (const j of JOINTS) expect(rig.joint(j)!.hasAttribute("transform")).toBe(false);
    }
    unmount();
  });

  it("gerak penuh: idle dan scrub menyentuh sendi kedua rig; unmount membersihkan semuanya", () => {
    setMotion(true);
    const base = tweens();
    const { container, unmount } = render(<Pair />);
    for (const n of ["svg", "img"]) {
      const rig = findRig(container, n)!;
      expect(gsap.getTweensOf(rig.joint("torso")).length, n).toBeGreaterThan(0);
      expect(gsap.getTweensOf(rig.joint("upperArmR")).length, n).toBeGreaterThan(0);
    }
    unmount();
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(tweens()).toBe(base);
  });

  it("gerak minimal: tidak ada timeline di rig mana pun", () => {
    setMotion(false);
    const base = tweens();
    const { container, unmount } = render(<Pair />);
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(tweens()).toBe(base);
    for (const n of ["svg", "img"]) expect(gsap.getTweensOf(findRig(container, n)!.joint("torso"))).toHaveLength(0);
    unmount();
  });

  it("art yang belum pernah mendekati layar tidak membangun timeline atau trigger", () => {
    setMotion(true);
    fire = false;
    const base = tweens();
    const { unmount } = render(<Pair />);
    expect(ScrollTrigger.getAll()).toHaveLength(0);
    expect(tweens()).toBe(base);
    unmount();
  });

  it("idle dijeda saat art di luar layar atau tab tersembunyi, jalan lagi saat terlihat", () => {
    setMotion(true);
    const { container, unmount } = render(<Pair />);
    const idle = gsap.getTweensOf(findRig(container, "img")!.joint("torso"))[0].parent as gsap.core.Timeline;
    const seen = idleObserver(container.querySelector("svg")!);
    seen.set(false);
    expect(idle.paused()).toBe(true);
    seen.set(true);
    expect(idle.paused()).toBe(false);
    seen.set(false);
    expect(idle.paused()).toBe(true);
    seen.set(true);
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(idle.paused()).toBe(true);
    hidden.mockRestore();
    unmount();
  });

  it("reaksi kursor: maju saat kursor dekat art, mundur saat menjauh", () => {
    setMotion(true);
    const { container, unmount } = render(<Pair react />);
    const svg = container.querySelector("svg")!;
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0, toJSON() {} });
    const arm = findRig(container, "img")!.joint("upperArmR");
    const reaction = gsap.getTweensOf(arm).map((t) => t.parent as gsap.core.Timeline).find((tl) => tl.vars.paused)!;
    expect(reaction.paused()).toBe(true);
    fireEvent.pointerMove(window, { clientX: 100, clientY: 50 });
    expect(reaction.paused() || reaction.reversed()).toBe(false);
    fireEvent.pointerMove(window, { clientX: 900, clientY: 600 });
    expect(reaction.reversed()).toBe(true);
    unmount();
  });

  it("layar sentuh (tanpa pointer: fine): tidak ada listener pointermove dan tidak ada timeline reaksi", () => {
    setMotion(true, false);
    const add = vi.spyOn(window, "addEventListener");
    const { container, unmount } = render(<Pair react />);
    expect(add.mock.calls.some(([type]) => type === "pointermove")).toBe(false);
    const arm = findRig(container, "img")!.joint("upperArmR");
    expect(gsap.getTweensOf(arm).some((t) => (t.parent as gsap.core.Timeline | null)?.vars.paused)).toBe(false);
    add.mockRestore();
    unmount();
  });

  it("tolehan kepala lewat onMove tetap dalam batas pada koordinat ekstrem, dan kembali 0 sesudah revert", () => {
    setMotion(true);
    const { container, unmount } = render(<Pair />);
    const svg = container.querySelector("svg")!;
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0, toJSON() {} });
    const heads = ["svg", "img"].map((n) => findRig(container, n)!.joint("head")!);
    // Selesaikan tween quickTo "look" seketika (jsdom tidak memajukan waktu GSAP).
    const settle = () => gsap.globalTimeline.getChildren(true, true, false)
      .filter((t) => (t as gsap.core.Tween).targets().some((o) => o && typeof o === "object" && "look" in o))
      .forEach((t) => t.progress(1));
    for (const [x, y] of [[1e6, 1e6], [-1e6, -1e6], [1e6, -1e6]]) {
      fireEvent.pointerMove(window, { clientX: x, clientY: y });
      settle();
      for (const h of heads) {
        const r = Math.abs(gsap.getProperty(h, "rotation") as number);
        // Batas tolehan ditambah miring idle yang dijumlahkan pada rotasi kepala yang sama.
        expect(r).toBeLessThanOrEqual(LOOK_MAX_DEG + IDLE_MAX_DEG);
        expect(r).toBeGreaterThan(0);
      }
    }
    unmount();
    for (const h of heads) expect(gsap.getProperty(h, "rotation")).toBe(0);
  });
});

describe("lookAngle", () => {
  it("selalu dalam batas +-6 derajat dan tahan nilai rusak", () => {
    expect(lookAngle("front", 5, 0)).toBe(LOOK_MAX_DEG);
    expect(lookAngle("front", -5, 0)).toBe(-LOOK_MAX_DEG);
    expect(lookAngle("side", 3, -9)).toBe(-LOOK_MAX_DEG);
    expect(lookAngle("side", 0, 0.5)).toBe(3);
    expect(lookAngle("front", Number.NaN, 0)).toBe(0);
  });
});

describe("palet art", () => {
  it("setiap fill/stroke SVG di kelima art adalah token situs atau none", () => {
    for (const Art of [HeroArt, RolesArt, TemplatesArt, InstallCableArt, ClosingArt]) {
      const { container, unmount } = render(<Art />);
      container.querySelectorAll("[fill], [stroke]").forEach((el) => {
        for (const a of ["fill", "stroke"]) {
          const v = el.getAttribute(a);
          if (v !== null) expect(v, `${Art.name} ${el.tagName} ${a}`).toMatch(/^(none|var\(--[a-z0-9-]+\))$/);
        }
      });
      unmount();
    }
  });
});

describe("pivot sendi", () => {
  it("setiap tween from/fromTo di sendi kelima art membawa svgOrigin = data-pivot (origin tidak bergeser setelah refresh)", () => {
    setMotion(true);
    let n = 0;
    for (const Art of [HeroArt, RolesArt, TemplatesArt, InstallCableArt, ClosingArt]) {
      const { container, unmount } = render(<Art />);
      for (const j of container.querySelectorAll("[data-joint]")) for (const t of gsap.getTweensOf(j)) {
        // from() menandai runBackwards; fromTo() menyimpan nilai awal di startAt.
        if (!t.vars.runBackwards && !t.vars.startAt) continue;
        n++;
        expect(t.vars.startAt?.svgOrigin ?? t.vars.svgOrigin, `${Art.name} ${j.getAttribute("data-joint")}`).toBe(j.getAttribute("data-pivot"));
      }
      unmount();
    }
    expect(n).toBeGreaterThan(0);
    // Lima art dirender penuh: di mesin yang sibuk bisa lewat dari batas 5 detik bawaan.
  }, 20000);
});
