"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowsClockwise, ArrowsOut, FrameCorners, GridFour } from "@phosphor-icons/react";
import type { ImageGeometry, ImagePatch } from "@/lib/design/image-target";
import { LAYER_IDS } from "@/lib/design/layers";
import { panelRect } from "@/lib/design/panel-stack";
import type { Design, LayerId } from "@/lib/design/model";
import { buildPreviewDoc, SEND_KINDS, type SendKind } from "@/lib/design/preview-doc";
import { EMPTY_STORE, readGuides, saveGuides, subscribeGuides, type Guides } from "@/lib/guides-store";
import { report } from "@/lib/report";
import { ErrorNotice } from "./ErrorNotice";
import { CanvasFrame } from "./CanvasFrame";
import { GuideControls, GuideOverlay, DEFAULT_GUIDES, type GuideOpts } from "./CanvasGuides";
import { CanvasPanel, type CanvasEdit } from "./CanvasPanel";
import { ToggleField } from "./controls";
import type { GizmoBox } from "./Rulers";

const SEND_LABEL: Record<SendKind, string> = {
  viewer: "Message",
  member: "Member",
  verified: "Verified",
  moderator: "Moderator",
  owner: "Owner",
  superchat: "Super Chat",
  membership: "Membership",
  sticker: "Sticker",
};

const READY_TIMEOUT_MS = 4000;

type FrameMessage =
  | { type: "css"; css: string }
  | { type: "ping" }
  | { type: "show"; kind: SendKind }
  | { type: "zoom"; k: number }
  | { type: "select"; layer: LayerId | null }
  | { type: "motion"; reduce: boolean }
  | { type: "free"; on: boolean }
  | { type: "focus"; kind: SendKind | null }
  | { type: "snap"; px: number }
  | ({ type: "guides" } & Guides)
  | { type: "pos"; on: boolean }
  | { type: "hits"; rects: Array<{ x: number; y: number; w: number; h: number }> }
  | { type: "imgsel"; target: ImageGeometry | null; ref: number };

/** Kirim pesan ke iframe. Gagal cukup dicatat: preview yang macet ditangani timeout siap di bawah. */
function postToFrame(frame: HTMLIFrameElement | null, message: FrameMessage): void {
  try {
    frame?.contentWindow?.postMessage(message, "*");
  } catch (error) {
    report({ code: "PREVIEW_FAILED", error, level: "warn", context: { step: "post" } });
  }
}

const media = (query: string) => ({
  subscribe: (cb: () => void) => {
    const mq = window.matchMedia(query);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
  },
  get: () => window.matchMedia(query).matches,
});
const reducedMotion = media("(prefers-reduced-motion: reduce)");
/** Di bawah 768px penggaris dan garis panduan tidak muat. */
const roomForRulers = media("(min-width: 768px)");
const off = () => false;

const toolButton =
  "inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-field border border-line-strong bg-surface px-3 text-sm font-semibold text-ink transition hover:border-accent hover:text-accent active:scale-95";

const ROLE_KINDS = ["viewer", "member", "verified", "moderator", "owner", "superchat", "membership", "sticker"];
const ANCHOR_SET = new Set(["top-left", "top-center", "top-right", "middle-left", "center", "middle-right", "bottom-left", "bottom-center", "bottom-right"]);

/** Patch dari iframe diperiksa lagi di sini. Hanya angka hingga dan anchor yang dikenal yang lolos. */
function cleanPatch(raw: unknown): ImagePatch | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const out: ImagePatch = {};
  for (const k of ["width", "height", "offsetX", "offsetY"] as const) {
    if (r[k] === undefined) continue;
    if (typeof r[k] !== "number" || !Number.isFinite(r[k]) || Math.abs(r[k] as number) > 5000) return null;
    out[k] = r[k] as number;
  }
  if (r.anchor !== undefined) {
    if (typeof r.anchor !== "string" || !ANCHOR_SET.has(r.anchor)) return null;
    out.anchor = r.anchor as ImagePatch["anchor"];
  }
  return Object.keys(out).length ? out : null;
}

/** Permintaan menu dari preview: x,y di layar (px CSS), canvasX,canvasY di canvas. */
export interface MenuRequest {
  x: number;
  y: number;
  canvasX: number;
  canvasY: number;
  layer: string;
}

interface Props {
  css: string;
  /** Ukuran Browser Source dan posisi vertikal chat. Iframe dirender pada ukuran ini lalu diperkecil. */
  canvas: Design["canvas"];
  align: Design["row"]["align"];
  /** Ukuran huruf pesan dalam piksel canvas, untuk menentukan zoom di layar sempit. */
  textPx: number;
  onCanvas: CanvasEdit;
  onPosition: CanvasEdit;
  selected: LayerId | null;
  /** role: peran pesan yang diklik di preview (viewer, member, ...), bila ada. */
  onSelect: (layer: LayerId, role?: string | null) => void;
  /** Lebar acuan skala otomatis, atau 0 bila skala mati. Dipakai gizmo gambar untuk menghitung ukuran. */
  scaleRef?: number;
  /** Hanya tampilkan satu jenis pesan di preview. Null berarti semua. */
  focusKind?: SendKind | null;
  /** Segmen yang sedang diedit. Canvas hanya menampilkan pesan jenis ini. */
  segment: SendKind;
  onSegment: (kind: SendKind) => void;
  /** Gambar yang sedang diatur di canvas. */
  imageTarget?: ImageGeometry | null;
  onImageSet?: (ref: { kind: "pin" | "panel"; scope: string; id: string }, patch: ImagePatch) => void;
  onImageDone?: () => void;
  /** Mode geser bagian pesan langsung di preview (layout Free). */
  freeDrag?: boolean;
  onMovePart?: (part: string, dx: number, dy: number) => void;
  panelImages: Design["panelImages"];
  onMenu: (request: MenuRequest) => void;
}

export function Stage({
  css,
  canvas,
  align,
  textPx,
  onCanvas,
  onPosition,
  selected,
  onSelect,
  freeDrag = false,
  onMovePart,
  scaleRef = 0,
  focusKind = null,
  segment,
  onSegment,
  imageTarget = null,
  onImageSet,
  onImageDone,
  panelImages,
  onMenu,
}: Props) {
  const [scale, setScale] = useState(1);
  const [forceMotion, setForceMotion] = useState(false);
  const [run, setRun] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [failRef, setFailRef] = useState<string | null>(null);
  const [guides, setGuides] = useState<GuideOpts>(DEFAULT_GUIDES);
  const stored = useSyncExternalStore(subscribeGuides, readGuides, () => EMPTY_STORE);
  const wideEnough = useSyncExternalStore(roomForRulers.subscribe, roomForRulers.get, off);
  const ruled = stored.rulers && wideEnough;
  const [gzBox, setGzBox] = useState<GizmoBox | null>(null);
  const [guidesOpen, setGuidesOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [canvasOpen, setCanvasOpen] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [panelsHeight, setPanelsHeight] = useState(0);
  const measurePanels = useCallback((el: HTMLDivElement | null) => {
    if (!el || typeof ResizeObserver === "undefined") return;
    // 10px: jarak antar baris di kolom ini.
    const ro = new ResizeObserver(() => setPanelsHeight(el.offsetHeight + 10));
    ro.observe(el);
    return () => {
      ro.disconnect();
      setPanelsHeight(0);
    };
  }, []);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const readyRef = useRef(false);
  const reduced = useSyncExternalStore(reducedMotion.subscribe, reducedMotion.get, off);
  const reduceInFrame = reduced && !forceMotion;
  // Dokumen awal dibuat sekali. Pembaruan berikutnya lewat postMessage supaya iframe
  // tidak dimuat ulang setiap slider digeser.
  const [initialDoc] = useState(() => buildPreviewDoc(css, "live"));

  // Menunggu sinyal siap dari iframe dan menerima pilihan layer dari klik di preview.
  useEffect(() => {
    readyRef.current = false;
    function onMessage(e: MessageEvent) {
      if (e.source !== frameRef.current?.contentWindow) return;
      const data = e.data as { type?: string; layer?: unknown; role?: unknown } | null;
      if (data?.type === "lc-ready") {
        readyRef.current = true;
        clearTimeout(timer);
        setStatus("ready");
        // Iframe yang dibangun ulang tidak pernah mengirim null untuk seret yang terputus.
        setGzBox(null);
      } else if (data?.type === "lc-gzbox") {
        const b = (data as { box?: Partial<GizmoBox> | null }).box;
        setGzBox(b && [b.x, b.y, b.w, b.h].every((n) => Number.isFinite(n)) ? (b as GizmoBox) : null);
      } else if (data?.type === "lc-move") {
        const m = data as { part?: unknown; dx?: unknown; dy?: unknown };
        const parts = ["name", "message", "timestamp", "badges"];
        if (typeof m.part === "string" && parts.includes(m.part) && typeof m.dx === "number" && typeof m.dy === "number" && Number.isFinite(m.dx) && Number.isFinite(m.dy) && Math.abs(m.dx) < 2000 && Math.abs(m.dy) < 2000) {
          onMovePart?.(m.part, m.dx, m.dy);
        }
      } else if (data?.type === "lc-select" && typeof data.layer === "string") {
        const layer = data.layer as LayerId;
        const role = typeof data.role === "string" && ROLE_KINDS.includes(data.role) ? data.role : null;
        if (LAYER_IDS.includes(layer) && layer !== "animation") onSelect(layer, role);
      } else if (data?.type === "lc-menu") {
        const m = data as { x?: unknown; y?: unknown; layer?: unknown };
        const frame = frameRef.current;
        if (frame && typeof m.layer === "string" && typeof m.x === "number" && typeof m.y === "number" && Number.isFinite(m.x) && Number.isFinite(m.y)) {
          const r = frame.getBoundingClientRect();
          const k = r.width / (frame.offsetWidth || r.width || 1);
          onMenu({ x: r.left + m.x * k, y: r.top + m.y * k, canvasX: m.x, canvasY: m.y, layer: m.layer });
        }
      } else if (data?.type === "lc-image-set") {
        const m = data as { kind?: unknown; scope?: unknown; id?: unknown; patch?: unknown };
        const patch = cleanPatch(m.patch);
        if ((m.kind === "pin" || m.kind === "panel") && typeof m.scope === "string" && typeof m.id === "string" && patch) onImageSet?.({ kind: m.kind, scope: m.scope, id: m.id }, patch);
      } else if (data?.type === "lc-image-done") {
        onImageDone?.();
      } else if (data?.type === "lc-pos") {
        const m = data as { x?: unknown; y?: unknown };
        if (typeof m.x === "number" && typeof m.y === "number" && Number.isFinite(m.x) && Number.isFinite(m.y)) setPos({ x: Math.round(m.x), y: Math.round(m.y) });
        else setPos(null);
      }
    }
    const timer = setTimeout(() => {
      if (readyRef.current) return;
      setFailRef(report({ code: "PREVIEW_FAILED", level: "warn", context: { run } }));
      setStatus("failed");
    }, READY_TIMEOUT_MS);
    window.addEventListener("message", onMessage);
    // Iframe dari HTML server bisa siap sebelum listener ini terpasang. Ping memancing balasan siap.
    postToFrame(frameRef.current, { type: "ping" });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
    };
  }, [run, onSelect, onMovePart, onImageSet, onImageDone, onMenu]);

  useEffect(() => {
    if (status === "ready") postToFrame(frameRef.current, { type: "css", css });
  }, [css, status]);

  useEffect(() => {
    if (status === "ready") postToFrame(frameRef.current, { type: "select", layer: selected });
  }, [selected, status]);

  useEffect(() => {
    if (status === "ready") postToFrame(frameRef.current, { type: "motion", reduce: reduceInFrame });
  }, [reduceInFrame, status]);

  useEffect(() => {
    if (status === "ready") postToFrame(frameRef.current, { type: "zoom", k: 1 / scale });
  }, [scale, status]);

  useEffect(() => {
    if (status === "ready") postToFrame(frameRef.current, { type: "free", on: freeDrag });
  }, [freeDrag, status]);

  useEffect(() => {
    if (status === "ready") postToFrame(frameRef.current, { type: "focus", kind: focusKind });
  }, [focusKind, status]);

  useEffect(() => {
    if (status === "ready") postToFrame(frameRef.current, { type: "imgsel", target: imageTarget, ref: scaleRef });
  }, [imageTarget, scaleRef, status]);

  useEffect(() => {
    if (status !== "ready") return;
    const s = scaleRef > 0 ? canvas.width / scaleRef : 1;
    const rects = panelImages.filter((i) => i.url !== "").map((i) => panelRect(i, canvas, s));
    postToFrame(frameRef.current, { type: "hits", rects });
  }, [panelImages, canvas, scaleRef, status]);

  // Snap grid dan koordinat kursor dijalankan di dalam iframe; di sini hanya mengirim pengaturannya.
  // Grid digambar dalam piksel canvas, sedangkan gizmo membulatkan dalam piksel desain.
  const snapPx = guides.snap ? guides.grid * (scaleRef > 0 ? scaleRef / canvas.width : 1) : 0;
  useEffect(() => {
    if (status === "ready") postToFrame(frameRef.current, { type: "snap", px: snapPx });
  }, [snapPx, status]);
  useEffect(() => {
    if (status === "ready") postToFrame(frameRef.current, { type: "pos", on: ruled });
  }, [ruled, status]);
  // Garis yang tersembunyi (penggaris mati, layar kecil, di luar canvas) tidak boleh menempel.
  useEffect(() => {
    if (status !== "ready") return;
    const within = (lines: number[], max: number) => (ruled ? lines.filter((v) => v <= max) : []);
    postToFrame(frameRef.current, { type: "guides", x: within(stored.guides.x, canvas.width), y: within(stored.guides.y, canvas.height) });
  }, [stored.guides, ruled, canvas.width, canvas.height, status]);

  /** Pesan yang sedang tampil. Berbeda dari segmen saat gambar di bubble lain sedang diatur. */
  const shownKind = focusKind ?? segment;
  const replay = () => postToFrame(frameRef.current, { type: "show", kind: shownKind });

  function retry() {
    setStatus("loading");
    setFailRef(null);
    setRun((r) => r + 1);
  }

  return (
    <section aria-label="Preview chat" className="grid min-w-0 gap-2.5">
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => (status === "failed" ? retry() : replay())}
          className={`${toolButton} px-2.5`}
        >
          <ArrowsClockwise size={16} weight="bold" aria-hidden="true" />
          <span className="max-sm:sr-only">Ulangi masuk</span>
        </button>
        <button
          type="button"
          onClick={() => setCanvasOpen((o) => !o)}
          aria-expanded={canvasOpen}
          aria-controls="canvas-panel"
          className={`${toolButton} px-2.5 aria-expanded:border-accent aria-expanded:text-accent`}
        >
          <FrameCorners size={16} weight="bold" aria-hidden="true" />
          <span className="max-sm:sr-only">Canvas</span>
        </button>
        <button
          type="button"
          onClick={() => setGuidesOpen((o) => !o)}
          aria-expanded={guidesOpen}
          aria-controls="canvas-guides"
          className={`${toolButton} px-2.5 aria-expanded:border-accent aria-expanded:text-accent`}
        >
          <GridFour size={16} weight="bold" aria-hidden="true" />
          <span className="max-sm:sr-only">Panduan</span>
        </button>
        <button
          type="button"
          onClick={() => setShowAll((s) => !s)}
          aria-pressed={showAll}
          className={`${toolButton} px-2.5 aria-pressed:border-accent aria-pressed:text-accent xl:hidden`}
        >
          <ArrowsOut size={16} weight="bold" aria-hidden="true" />
          Lihat semua
        </button>
      </div>

      {/* Satu segmen per jenis pesan: canvas hanya menampilkan pesan segmen ini, dan panel kanan mengedit segmen ini. */}
      <div role="group" aria-label="Segmen pesan yang diedit" className={`-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 ${imageTarget ? "max-xl:hidden" : ""}`}>
        {SEND_KINDS.map((kind) => (
          <button
            key={kind}
            type="button"
            aria-pressed={segment === kind}
            onClick={() => {
              onSegment(kind);
              // Pindah segmen sudah dikirim lewat pesan focus di atas; di sini hanya mengulang segmen yang sama.
              if (kind === shownKind) replay();
            }}
            className="h-9 shrink-0 whitespace-nowrap rounded-field border border-line bg-surface px-2.5 text-xs font-semibold text-ink-2 transition hover:border-accent hover:text-accent active:scale-95 aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-on-accent"
          >
            {SEND_LABEL[kind]}
          </button>
        ))}
      </div>

      {/* Layar sempit: banner satu baris menggantikan baris segmen, supaya area yang menempel tidak meninggi. */}
      {imageTarget ? (
        <div role="status" className="flex items-center justify-between gap-2 rounded-field border border-accent bg-accent-soft px-3 text-sm text-ink max-xl:pr-0 xl:flex-wrap xl:py-2">
          <span className="text-xs xl:hidden">Geser gambar atau tarik titiknya.</span>
          <span className="max-xl:hidden">Mengatur gambar di canvas. Geser untuk memindah, tarik titik di sudutnya untuk mengubah ukuran.</span>
          <button type="button" onClick={onImageDone} className="h-9 rounded-field bg-accent px-4 text-sm font-semibold text-on-accent transition active:scale-95">
            Selesai
          </button>
        </div>
      ) : null}

      <CanvasFrame
        width={canvas.width}
        height={canvas.height}
        reserved={panelsHeight}
        /* Gambar panel menempel ke canvas, bukan ke pesan, jadi bisa di luar area zoom selama diatur. */
        focus={showAll || imageTarget?.kind === "panel" ? null : { textPx, vertical: canvas.vertical, align }}
        onScale={setScale}
        overlay={<GuideOverlay opts={guides} width={canvas.width} pos={ruled ? pos : null} />}
        rulers={ruled ? { guides: stored.guides, box: gzBox, onChange: (next) => saveGuides({ ...stored, guides: next }) } : null}
      >
        <iframe
          key={run}
          ref={frameRef}
          title="Preview chat dengan gayamu"
          srcDoc={initialDoc}
          onLoad={() => postToFrame(frameRef.current, { type: "ping" })}
          sandbox="allow-scripts"
          tabIndex={-1}
          width={canvas.width}
          height={canvas.height}
          style={{ colorScheme: "normal" }}
          className="block border-0 bg-transparent"
        />
      </CanvasFrame>

      {/* Desktop: di bawah canvas, yang mengecil sebesar panel. Layar sempit: mengambang di bawah area yang menempel,
          supaya area itu tidak ikut meninggi dan canvas tetap terlihat saat diatur. */}
      {canvasOpen || guidesOpen ? (
        <div
          ref={measurePanels}
          data-testid="stage-panels"
          className="grid gap-2.5 overflow-y-auto overscroll-contain max-xl:absolute max-xl:inset-x-0 max-xl:top-full max-xl:max-h-[calc(100dvh-100%)] max-xl:border-b max-xl:border-line max-xl:bg-bg max-xl:px-3 max-xl:py-2.5 sm:max-xl:px-5 xl:max-h-[max(180px,calc(100dvh-550px))]"
        >
          {canvasOpen ? (
            <div id="canvas-panel">
              <CanvasPanel design={{ canvas, row: { align } }} onSize={onCanvas} onPosition={onPosition} />
            </div>
          ) : null}
          {guidesOpen ? (
            <div id="canvas-guides">
              <GuideControls
                value={{ ...guides, rulers: stored.rulers }}
                onChange={(v) => {
                  setGuides(v);
                  if (v.rulers !== stored.rulers) saveGuides({ ...stored, rulers: v.rulers });
                }}
              />
            </div>
          ) : null}
        </div>
      ) : null}

      {reduced ? (
        <div className="rounded-field bg-surface-2 px-3 py-2">
          <ToggleField
            label="Tampilkan animasi di preview"
            hint="Perangkatmu meminta gerak minimal, jadi animasi preview dimatikan. Nyalakan kalau kamu ingin melihatnya."
            checked={forceMotion}
            onChange={setForceMotion}
          />
        </div>
      ) : null}

      {status === "failed" ? (
        <ErrorNotice code="PREVIEW_FAILED" refId={failRef}>
          <button
            type="button"
            onClick={retry}
            className="mt-1 w-fit rounded-field bg-accent px-4 py-1.5 text-sm font-semibold text-on-accent"
          >
            Putar ulang
          </button>
        </ErrorNotice>
      ) : (
        <p className="text-xs text-ink-3 max-sm:hidden">
          Klik bagian chat di preview untuk mengeditnya. Preview mendekati tampilan asli, jadi cek sekali di OBS.
        </p>
      )}
    </section>
  );
}
