import type { ReactNode } from "react";
import { gsap } from "gsap";

/**
 * Lapisan rig tokoh: satu tokoh = pohon sendi bernama, tiap sendi punya titik putar (pivot). Isi sendi boleh
 * grup SVG (Figure.tsx) atau gambar bagian (WebP beralfa dari spesifikasi JSON). Animasi hanya memakai nama
 * sendi lewat `findRig(...).joint(nama)`, tidak pernah selector ke isi SVG, jadi kedua jenis isi bisa ditukar.
 *
 * Pivot ditulis ke `data-svg-origin`: GSAP membacanya sebagai svgOrigin saat pertama mengurai transform, jadi
 * semua tween (idle, kursor, scroll) di sendi yang sama berputar di titik yang sama tanpa gsap.set dulu.
 * Sendi tidak boleh punya atribut transform sendiri; pose diam diberi lewat grup di dalamnya.
 *
 * Nama sendi baku: body (akar, pivot di kaki), torso, head, eye, upperArmL/R, forearmL/R, thighL/R, bootL/R,
 * legL/R, dan prop bebas (trumpet, scrollOpen, ...). L/R = sisi kiri/kanan gambar, bukan sisi tubuh tokoh.
 */
// Pasangan [x, y]; ditulis longgar supaya JSON sendi bisa diimpor langsung.
export type Pivot = readonly number[];
/** Arah hadap: menentukan arti "menoleh ke kursor" (profil mengangguk naik turun, depan memiringkan kepala). */
export type Facing = "side" | "front";

export function Joint({ name, pivot, hidden, children }: { name: string; pivot: Pivot; hidden?: boolean; children?: ReactNode }) {
  return (
    <g data-joint={name} data-pivot={`${pivot[0]} ${pivot[1]}`} data-svg-origin={`${pivot[0]} ${pivot[1]}`} opacity={hidden ? 0 : undefined} data-alt={hidden ? "" : undefined}>
      {children}
    </g>
  );
}

export function Rig({ name, facing = "side", children }: { name: string; facing?: Facing; children: ReactNode }) {
  return (
    <g data-rig={name} data-facing={facing}>
      {children}
    </g>
  );
}

/** Satu bagian gambar. pivot = titik putar di piksel bagian itu; at = letak pivot itu di piksel induknya. */
export type RigPart = {
  name: string;
  image: string;
  size: Pivot;
  pivot: Pivot;
  parent: string | null;
  at?: Pivot;
  /** Urutan terhadap induk: negatif digambar di belakang induk, nol/positif di depan. */
  z: number;
  /** Pose diam (derajat) di sekitar pivot, ikut diwarisi anak. */
  rotate?: number;
  /** Bagian pengganti yang awalnya tersembunyi (misal gulungan tertutup); dimunculkan lewat opacity. */
  hidden?: boolean;
};
export type RigSpec = { name: string; facing?: string; parts: readonly RigPart[] };

/**
 * Rig dari gambar bagian. Koordinat ruang rig = piksel lembar dengan pivot akar di (0, 0). Tanpa JS gambar
 * tetap tersusun utuh dalam pose diam. onError dipanggil sekali bila ada bagian yang gagal dimuat.
 */
export function ImageRig({ spec, base, onError }: { spec: RigSpec; base: string; onError?: () => void }) {
  const kids = (name: string) => spec.parts.filter((p) => p.parent === name).sort((a, b) => a.z - b.z);
  const root = spec.parts.find((p) => p.parent === null);
  if (!root) return null;
  // pos = letak pivot bagian di ruang rig. Anak tidak diberi transform posisi: koordinat gambar sudah absolut.
  const part = (p: RigPart, pos: Pivot): ReactNode => {
    const x = pos[0] - p.pivot[0];
    const y = pos[1] - p.pivot[1];
    const children = kids(p.name);
    const place = (c: RigPart) => part(c, [x + (c.at?.[0] ?? 0), y + (c.at?.[1] ?? 0)]);
    const body = (
      <>
        {children.filter((c) => c.z < 0).map((c) => <g key={c.name}>{place(c)}</g>)}
        <image href={`${base}/${p.image}`} x={x} y={y} width={p.size[0]} height={p.size[1]} onError={onError} />
        {children.filter((c) => c.z >= 0).map((c) => <g key={c.name}>{place(c)}</g>)}
      </>
    );
    return (
      <Joint name={p.name} pivot={pos} hidden={p.hidden}>
        {p.rotate ? <g transform={`rotate(${p.rotate} ${pos[0]} ${pos[1]})`}>{body}</g> : body}
      </Joint>
    );
  };
  return (
    <Rig name={spec.name} facing={spec.facing === "front" ? "front" : "side"}>
      <Joint name="body" pivot={[0, 0]}>
        {part(root, [0, 0])}
      </Joint>
    </Rig>
  );
}

export type RigHandle = { name: string; el: Element; facing: Facing; joint: (name: string) => Element | null };

/** Cari rig bernama di dalam art. Sendi dicari hanya di rig itu (rig bersarang tidak ikut). */
export function findRig(root: Element, name: string): RigHandle | null {
  const el = root.querySelector(`[data-rig="${name}"]`);
  return el ? handle(el) : null;
}

export function allRigs(root: Element): RigHandle[] {
  return [...root.querySelectorAll("[data-rig]")].map(handle);
}

function handle(el: Element): RigHandle {
  return {
    name: el.getAttribute("data-rig") ?? "",
    el,
    facing: el.getAttribute("data-facing") === "front" ? "front" : "side",
    joint: (n) => [...el.querySelectorAll(`[data-joint="${n}"]`)].find((j) => j.closest("[data-rig]") === el) ?? null,
  };
}

/**
 * svgOrigin sendi, wajib di tween `from` pada sendi: setelah ScrollTrigger me-revert tween `from` saat refresh,
 * GSAP menghitung ulang origin dari kotak elemen (terlihat di browser: lengan berputar di sudut kotaknya, bukan
 * di bahu). `data-pivot` tidak pernah disentuh GSAP. Jangan dipakai di tween lain: svgOrigin di vars memaksa
 * getComputedStyle per tween (diukur: ratusan ms di ponsel saat semua art dibangun).
 */
export function pivot(el: Element | null | undefined): { svgOrigin?: string } {
  const v = el?.getAttribute("data-pivot");
  return v ? { svgOrigin: v } : {};
}

/** Batas gerak idle (permintaan pemilik): kecil, hanya transform. */
export const IDLE_MAX_DEG = 3;
export const LOOK_MAX_DEG = 6;

/** Sudut menoleh dari posisi kursor relatif art (-1..1), selalu dalam batas +-max. */
export function lookAngle(facing: Facing, nx: number, ny: number, max = LOOK_MAX_DEG): number {
  const v = facing === "front" ? nx : ny;
  return gsap.utils.clamp(-max, max, (Number.isFinite(v) ? v : 0) * max);
}

/**
 * Idle satu rig: napas (torso), goyang badan, kepala miring sedikit, kedip bila ada sendi mata. Timeline
 * berulang, dibuat dalam keadaan pause; pemanggil memutarnya hanya saat art terlihat. Kepala tidak di-tween
 * langsung: miring idle dan tolehan kursor dijumlahkan di `head` lewat proxy supaya tidak berebut rotation.
 */
export function idleTimeline(rig: RigHandle, offset: number, head: HeadProxy | null): gsap.core.Timeline {
  const tl = gsap.timeline({ repeat: -1, paused: true, defaults: { ease: "sine.inOut" } });
  const torso = rig.joint("torso");
  const body = rig.joint("body");
  const eye = rig.joint("eye");
  if (torso) tl.to(torso, { scaleY: 1.012, duration: 1.6, yoyo: true, repeat: 1 }, 0);
  if (body) tl.to(body, { rotation: 0.8, duration: 1.6, yoyo: true, repeat: 1 }, 0);
  if (head) tl.to(head.p, { tilt: 1.5, duration: 1.2, yoyo: true, repeat: 1, onUpdate: head.apply }, 0.4);
  if (eye) tl.to(eye, { scaleY: 0.15, duration: 0.07, yoyo: true, repeat: 1, ease: "none" }, 2.7);
  // Panjang siklus tetap 3.2 detik walau rig tidak punya semua sendi.
  tl.set({}, {}, 3.2);
  tl.time(offset % 3.2);
  return tl;
}

export type HeadProxy = { p: { tilt: number; look: number }; apply: () => void };

/** Rotasi kepala = tolehan + miring idle. Tanpa sendi head tidak ada proxy. */
export function headProxy(rig: RigHandle): HeadProxy | null {
  const head = rig.joint("head");
  if (!head) return null;
  const p = { tilt: 0, look: 0 };
  return { p, apply: () => gsap.set(head, { rotation: p.look + p.tilt }) };
}
