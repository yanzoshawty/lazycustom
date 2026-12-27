"use client";

import { CaretDown, CaretUp, DotsSixVertical, DotsThreeVertical, Eye, EyeSlash } from "@phosphor-icons/react";
import { Reorder, useDragControls } from "motion/react";
import { useReducer, useRef, type ReactNode } from "react";
import { layerById, PART_LABELS, PART_LAYER } from "@/lib/design/layers";
import type { Design, LayerId, PanelImage, PartId } from "@/lib/design/model";
import { CHAT_ROW, reorderImages, stackOrder } from "@/lib/design/panel-stack";
import type { Edit } from "./Inspector";

interface Props {
  design: Design;
  selected: LayerId | null;
  onSelect: (layer: LayerId) => void;
  edit: Edit;
  /** Menu layer dibuat di Editor, sama dengan menu klik kanan di canvas. */
  onMenu: (target: MenuTarget, x: number, y: number) => void;
}

export type MenuTarget = { image: string } | { part: PartId };

function LayerRow({
  layer,
  selected,
  onSelect,
  indent = false,
}: {
  layer: LayerId;
  selected: boolean;
  onSelect: (layer: LayerId) => void;
  indent?: boolean;
}) {
  const info = layerById(layer);
  return (
    <li className={indent ? "ml-4 border-l border-line pl-2" : ""}>
      <button
        type="button"
        onClick={() => onSelect(layer)}
        aria-current={selected ? "true" : undefined}
        className={`grid w-full gap-0.5 rounded-field border px-3 py-2 text-left transition ${
          selected
            ? "border-accent bg-accent-soft text-ink"
            : "border-transparent text-ink hover:border-line-strong hover:bg-surface-2"
        }`}
      >
        <span className="font-display text-sm font-semibold">{info.label}</span>
        <span className="text-xs text-ink-2">{info.hint}</span>
      </button>
    </li>
  );
}

const iconButton =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-field text-ink-2 transition hover:bg-surface-2 hover:text-ink active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-ink-2";

/** Baris yang bisa diseret dan punya menu. Mouse menyeret dari mana saja; sentuhan hanya dari ikon titik supaya sidebar tetap bisa digulir. */
function DragRow({
  value,
  label,
  selected,
  onMenu,
  children,
}: {
  value: string;
  label: string;
  selected: boolean;
  onMenu: (x: number, y: number) => void;
  children: ReactNode;
}) {
  const controls = useDragControls();
  // Klik yang menyusul seretan tidak boleh memilih layer atau menekan tombol.
  const dragged = useRef(false);
  const menuAt = (el: Element) => {
    const r = el.getBoundingClientRect();
    onMenu(r.left, r.bottom);
  };
  return (
    <Reorder.Item
      as="li"
      value={value}
      dragListener={false}
      dragControls={controls}
      whileDrag={{ scale: 1.02, boxShadow: "0 8px 24px rgba(0,0,0,0.35)" }}
      onDragStart={() => (dragged.current = true)}
      onPointerDown={(e) => {
        dragged.current = false;
        // Getar beberapa px di tombol ikon tidak boleh menelan klik atau memindah baris.
        const action = (e.target as Element).closest("button[data-nodrag], [data-nodrag] button");
        if (e.pointerType === "mouse" && e.button === 0 && !action) controls.start(e);
      }}
      onClickCapture={(e) => {
        if (!dragged.current) return;
        dragged.current = false;
        e.stopPropagation();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        onMenu(e.clientX, e.clientY);
      }}
      onKeyDown={(e) => {
        dragged.current = false;
        if (e.key !== "F10" || !e.shiftKey) return;
        e.preventDefault();
        menuAt(e.target as Element);
      }}
      className={`relative flex select-none flex-wrap items-center justify-end rounded-field border bg-surface py-1 pl-1 pr-1 ${
        selected ? "border-accent bg-accent-soft" : "border-line"
      }`}
    >
      <button
        type="button"
        aria-label={`Seret ${label} untuk mengubah urutan`}
        onPointerDown={(e) => e.pointerType !== "mouse" && controls.start(e)}
        className={`${iconButton} cursor-grab touch-none active:cursor-grabbing`}
      >
        <DotsSixVertical size={18} weight="bold" aria-hidden="true" />
      </button>
      {children}
      <button type="button" aria-label={`${label}: menu`} aria-haspopup="menu" data-nodrag onClick={(e) => menuAt(e.currentTarget)} className={iconButton}>
        <DotsThreeVertical size={18} weight="bold" aria-hidden="true" />
      </button>
    </Reorder.Item>
  );
}

function ImageList({ images, onSelect, onMenu, edit }: { images: PanelImage[] } & Pick<Props, "onSelect" | "onMenu" | "edit">) {
  const { front, behind } = stackOrder(images);
  const rows = [...front.map((i) => i.id), CHAT_ROW, ...behind.map((i) => i.id)];
  // Reorder.Group mengabaikan geseran berikutnya sampai dirender ulang, juga setelah susunan yang ditolak.
  const [, rerender] = useReducer((n: number) => n + 1, 0);

  return (
    <section className="grid gap-2 rounded-panel border border-line bg-surface-2/40 p-3" aria-labelledby="images-title">
      <div className="grid gap-0.5">
        <h3 id="images-title" className="font-display text-sm font-semibold text-ink-2">
          Gambar panel
        </h3>
        <p className="text-xs text-ink-2">Yang paling atas paling depan. Seret melewati Pesan chat untuk memindah gambar ke depan atau belakang pesan.</p>
      </div>
      <Reorder.Group
        axis="y"
        values={rows}
        onReorder={(next: string[]) => {
          if (!reorderImages(images, next)) return rerender();
          edit((d) => ({ ...d, panelImages: reorderImages(d.panelImages, next) ?? d.panelImages }), "panel.order");
        }}
        as="ul"
        aria-labelledby="images-title"
        className="grid gap-1.5"
      >
        {rows.map((id) => {
          if (id === CHAT_ROW) {
            return (
              <Reorder.Item key={id} as="li" value={id} dragListener={false} className="select-none border-y border-dashed border-line-strong py-1.5 text-center text-xs font-semibold text-ink-3">
                Pesan chat
              </Reorder.Item>
            );
          }
          const at = images.findIndex((i) => i.id === id);
          const label = `Gambar ${at + 1}`;
          return (
            <DragRow key={id} value={id} label={label} selected={false} onMenu={(x, y) => onMenu({ image: id }, x, y)}>
              <button type="button" onClick={() => onSelect("panel")} className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-field px-2 text-left text-sm font-semibold text-ink">
                <span className="checker grid size-8 shrink-0 place-items-center overflow-hidden rounded-[6px] border border-line">
                  {/* Sumber yang sama sudah dimuat preview. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {images[at].url ? <img src={images[at].url} alt="" className="max-h-full max-w-full object-contain" draggable={false} /> : null}
                </span>
                {label}
              </button>
            </DragRow>
          );
        })}
      </Reorder.Group>
    </section>
  );
}

function PartRow({
  part,
  index,
  total,
  selected,
  visible,
  onSelect,
  onToggle,
  onMove,
  onMenu,
}: {
  part: PartId;
  index: number;
  total: number;
  selected: boolean;
  /** null berarti bagian ini tidak bisa disembunyikan. */
  visible: boolean | null;
  onSelect: (layer: LayerId) => void;
  onToggle: () => void;
  onMove: (from: number, to: number) => void;
  onMenu: (x: number, y: number) => void;
}) {
  const label = PART_LABELS[part];
  const layer = PART_LAYER[part];
  return (
    <DragRow value={part} label={label} selected={selected} onMenu={onMenu}>
      <button
        type="button"
        onClick={() => onSelect(layer)}
        aria-current={selected ? "true" : undefined}
        className="min-h-9 min-w-0 flex-1 truncate rounded-field px-2 py-1.5 text-left text-sm font-semibold text-ink"
      >
        <span className="mr-2 font-mono text-xs font-normal text-ink-3">{index + 1}</span>
        {label}
      </button>
      {/* Baris kedua: enam tombol 36px tidak muat sebaris di sidebar. */}
      <div data-nodrag className="order-last flex w-full justify-end">
        {visible !== null ? (
          <button
            type="button"
            onClick={onToggle}
            aria-pressed={visible}
            aria-label={visible ? `Sembunyikan ${label}` : `Tampilkan ${label}`}
            className={iconButton}
          >
            {visible ? <Eye size={18} weight="bold" aria-hidden="true" /> : <EyeSlash size={18} weight="bold" aria-hidden="true" />}
          </button>
        ) : null}
        <button
          type="button"
          disabled={index === 0}
          onClick={() => onMove(index, index - 1)}
          aria-label={`Pindahkan ${label} ke atas`}
          className={iconButton}
        >
          <CaretUp size={16} weight="bold" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={index === total - 1}
          onClick={() => onMove(index, index + 1)}
          aria-label={`Pindahkan ${label} ke bawah`}
          className={iconButton}
        >
          <CaretDown size={16} weight="bold" aria-hidden="true" />
        </button>
      </div>
    </DragRow>
  );
}

export function LayersPanel({ design, selected, onSelect, edit, onMenu }: Props) {
  const order = design.message.order;

  function setOrder(next: PartId[]) {
    edit((d) => ({ ...d, message: { ...d.message, order: next as Design["message"]["order"] } }), "parts.order");
  }

  function move(from: number, to: number) {
    const next = [...order];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    edit((d) => ({ ...d, message: { ...d.message, order: next as Design["message"]["order"] } }));
  }

  const visibility: Record<PartId, boolean | null> = {
    timestamp: design.timestamp.show,
    name: null,
    badges: design.badges.show,
    message: null,
  };

  function toggle(part: PartId) {
    if (part === "timestamp") edit((d) => ({ ...d, timestamp: { ...d.timestamp, show: !d.timestamp.show } }));
    if (part === "badges") edit((d) => ({ ...d, badges: { show: !d.badges.show } }));
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm text-ink-2">Pilih layer untuk mengeditnya di Properties. Kamu juga bisa mengklik langsung bagian chat di preview.</p>

      <ul className="grid gap-1">
        <LayerRow layer="panel" selected={selected === "panel"} onSelect={onSelect} />
        <LayerRow layer="row" selected={selected === "row"} onSelect={onSelect} />
        <LayerRow layer="bubble" selected={selected === "bubble"} onSelect={onSelect} indent />
        <LayerRow layer="avatar" selected={selected === "avatar"} onSelect={onSelect} indent />
      </ul>

      {design.panelImages.length > 0 ? <ImageList images={design.panelImages} onSelect={onSelect} onMenu={onMenu} edit={edit} /> : null}

      <section className="grid gap-2 rounded-panel border border-line bg-surface-2/40 p-3" aria-labelledby="parts-title">
        <div className="grid gap-0.5">
          <h3 id="parts-title" className="font-display text-sm font-semibold text-ink-2">
            Urutan bagian pesan
          </h3>
          <p className="text-xs text-ink-2">Seret baris (layar sentuh: ikon titik), atau pakai tombol panah, untuk mengatur urutan dari kiri ke kanan.</p>
        </div>
        <Reorder.Group axis="y" values={order} onReorder={setOrder} as="ul" className="grid gap-1.5">
          {order.map((part, index) => (
            <PartRow
              key={part}
              part={part}
              index={index}
              total={order.length}
              selected={selected === PART_LAYER[part]}
              visible={visibility[part]}
              onSelect={onSelect}
              onToggle={() => toggle(part)}
              onMove={move}
              onMenu={(x, y) => onMenu({ part }, x, y)}
            />
          ))}
        </Reorder.Group>
      </section>

      <ul className="grid gap-1">
        <LayerRow layer="superchat" selected={selected === "superchat"} onSelect={onSelect} />
        <LayerRow layer="membership" selected={selected === "membership"} onSelect={onSelect} />
        <LayerRow layer="sticker" selected={selected === "sticker"} onSelect={onSelect} />
        <LayerRow layer="animation" selected={selected === "animation"} onSelect={onSelect} />
      </ul>
    </div>
  );
}
