"use client";

import { FONT_IDS, FONTS } from "@/lib/fonts";
import { contrastRatio } from "@/lib/color";
import { ANIMATION_STYLES, EASINGS, type AnimationStyle, type Card, type Design, type LayerId, type Surface } from "@/lib/design/model";
import { layerById } from "@/lib/design/layers";
import { dataImageChars } from "@/lib/design/model";
import { ColorField, FillField, Hint, Section, SelectField, Segmented, SliderField, ToggleField } from "./controls";
import { ImageBudgetContext, ImageSourceField } from "./ImageSourceField";
import { PanelImagesEditor } from "./PanelImagesEditor";
import { BubbleLayoutEditor } from "./BubbleLayoutEditor";
import { RoleBubbleEditor } from "./RoleBubbleEditor";
import { SurfaceEditor } from "./SurfaceEditor";

export type Edit = (fn: (d: Design) => Design, key?: string) => void;

const WEIGHTS = [
  { value: 400 as const, label: "Regular" },
  { value: 500 as const, label: "Medium" },
  { value: 600 as const, label: "Semi" },
  { value: 700 as const, label: "Bold" },
];

const ANIMATION_LABEL: Record<AnimationStyle, string> = {
  none: "None (tanpa animasi)",
  fade: "Fade",
  "slide-up": "Slide up",
  "slide-left": "Slide from left",
  "slide-right": "Slide from right",
  pop: "Pop",
  zoom: "Zoom",
  "blur-in": "Blur in",
};

const EASING_LABEL = { smooth: "Smooth", snappy: "Snappy", bounce: "Bounce", linear: "Linear" } as const;

function bubbleContrast(d: Design): number | null {
  const b = d.bubble;
  if (!b.show || b.fill.mode === "none" || b.fill.opacity < 70) return null;
  const colors = b.fill.mode === "gradient" ? [b.fill.color, b.fill.color2] : [b.fill.color];
  return Math.min(...colors.map((c) => contrastRatio(d.text.color, c)));
}

/* ---------- Kartu ---------- */

type CardKey = "superChat" | "membership" | "sticker";

const CARD_LABEL: Record<CardKey, string> = { superChat: "Super Chat", membership: "Membership", sticker: "Sticker" };

function CardEditor({ kind, design, edit }: { kind: CardKey; design: Design; edit: Edit }) {
  const card = design[kind] as Card;
  const tier = card.colorMode === "tier" && kind !== "membership";
  // Badan kartu Sticker memakai fill template, jadi warna nama dan teksnya tetap bisa diatur di mode tier.
  const tierText = tier && kind === "superChat";
  const patch = (fn: (c: Card) => Card, key: string) =>
    edit((d) => ({ ...d, [kind]: { ...d[kind], ...fn(d[kind] as Card) } }), `${kind}.${key}`);
  const patchSurface = (fn: (s: Surface) => Surface, key: string) =>
    patch((c) => ({ ...c, surface: fn(c.surface) }), key);

  const headerLabel = kind === "sticker" ? "Chip nominal" : "Header";

  return (
    <div className="grid gap-7">
      {kind !== "membership" ? (
        <Section title="Warna">
          <Segmented
            label="Color source"
            small
            value={card.colorMode}
            options={[
              { value: "tier", label: "Tier colors" },
              { value: "custom", label: "Custom" },
            ]}
            onChange={(colorMode) => patch((c) => ({ ...c, colorMode }), "colorMode")}
          />
          {tier ? (
            <p className="text-xs text-ink-3">
              {kind === "superChat"
                ? "Warna header dan badan mengikuti tier nominal dari YouTube. Warna di preview hanya contoh."
                : "Warna chip nominal mengikuti tier dari YouTube. Warna di preview hanya contoh."}
            </p>
          ) : null}
        </Section>
      ) : null}

      {tier && kind === "superChat" ? null : (
        <Section title={headerLabel}>
          <FillField
            label={`Fill ${headerLabel.toLowerCase()}`}
            allowNone={false}
            value={card.headerFill}
            onChange={(headerFill) => patch((c) => ({ ...c, headerFill }), "headerFill")}
          />
        </Section>
      )}

      <SurfaceEditor
        scope={kind === "superChat" ? "superchat" : kind === "membership" ? "membership" : "sticker"}
        surface={card.surface}
        onChange={patchSurface}
        hideFill={tier && kind === "superChat"}
        fillLabel={kind === "sticker" ? "Fill kartu" : "Fill badan"}
      />

      <Section title="Teks">
        {tierText ? (
          <p className="text-xs text-ink-3">
            Warna teks mengikuti YouTube supaya tetap terbaca di semua tier warna (ada yang terang, ada yang gelap). Pilih Custom di atas kalau ingin mengatur warna teks sendiri.
          </p>
        ) : (
          <ColorField label="Warna nama" value={card.nameColor} onChange={(nameColor) => patch((c) => ({ ...c, nameColor }), "nameColor")} />
        )}
        {kind !== "membership" ? (
          <>
            {tier ? (
              kind === "sticker" ? (
                <p className="text-xs text-ink-3">Warna teks chip nominal mengikuti YouTube.</p>
              ) : null
            ) : (
              <ColorField label="Warna nominal" value={card.amountColor} onChange={(amountColor) => patch((c) => ({ ...c, amountColor }), "amountColor")} />
            )}
            <SliderField label="Amount gap" value={card.amountGap} min={0} max={24} unit="px" onChange={(amountGap) => patch((c) => ({ ...c, amountGap }), "amountGap")} />
            <SliderField label="Ukuran nominal" value={card.amountSize} min={80} max={200} unit="%" onChange={(amountSize) => patch((c) => ({ ...c, amountSize }), "amountSize")} />
            <Segmented label="Amount weight" small value={card.amountWeight} options={WEIGHTS} onChange={(amountWeight) => patch((c) => ({ ...c, amountWeight }), "amountWeight")} />
          </>
        ) : null}
        {tierText ? null : (
          <ColorField label="Warna teks" value={card.textColor} onChange={(textColor) => patch((c) => ({ ...c, textColor }), "textColor")} />
        )}
      </Section>

      <Section title="Elemen">
        <ToggleField label="Tampilkan avatar" checked={card.showAvatar} onChange={(showAvatar) => patch((c) => ({ ...c, showAvatar }), "showAvatar")} />
        {kind === "sticker" ? (
          <SliderField label="Ukuran sticker" value={design.sticker.size} min={40} max={160} unit="px" onChange={(size) => edit((d) => ({ ...d, sticker: { ...d.sticker, size } }), "sticker.size")} />
        ) : null}
      </Section>

      <Hint>
        Selector {CARD_LABEL[kind]} mengikuti pola yang dipakai komunitas OBS. Cek sekali di OBS dengan donasi atau member sungguhan.
      </Hint>
    </div>
  );
}

/* ---------- Inspector ---------- */

interface InspectorProps {
  design: Design;
  layer: LayerId;
  edit: Edit;
  /** Mode geser bagian langsung di preview (layout Free). */
  dragMode?: boolean;
  onDragMode?: (on: boolean) => void;
}

export function Inspector({ design, layer, edit, dragMode = false, onDragMode = () => undefined }: InspectorProps) {
  const info = layerById(layer);
  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <h2 className="font-display text-lg font-bold tracking-tight text-ink">{info.label}</h2>
        <p className="text-sm text-ink-2">{info.hint}</p>
      </header>
      <ImageBudgetContext.Provider value={dataImageChars(design)}>
        <LayerFields design={design} layer={layer} edit={edit} dragMode={dragMode} onDragMode={onDragMode} />
      </ImageBudgetContext.Provider>
    </div>
  );
}

function LayerFields({ design: d, layer, edit, dragMode, onDragMode }: Required<InspectorProps>) {
  switch (layer) {
    case "panel":
      return (
        <div className="grid gap-7">
          <Section title="Font">
            <SelectField
              label="Font chat"
              value={d.font}
              options={FONT_IDS.map((id) => ({ value: id, label: `${FONTS[id].label} (${FONTS[id].hint})` }))}
              onChange={(font) => edit((x) => ({ ...x, font }))}
            />
            <SliderField label="Base font size" value={d.fontSize} min={12} max={36} unit="px" onChange={(fontSize) => edit((x) => ({ ...x, fontSize }), "fontSize")} />
          </Section>
          <Section title="Panel background">
            <ColorField label="Background color" value={d.panel.color} onChange={(color) => edit((x) => ({ ...x, panel: { ...x.panel, color } }), "panel.color")} />
            <SliderField label="Opacity" value={d.panel.opacity} min={0} max={100} unit="%" hint="0% berarti transparan penuh, cocok untuk ditumpuk di atas gameplay." onChange={(opacity) => edit((x) => ({ ...x, panel: { ...x.panel, opacity } }), "panel.opacity")} />
          </Section>
          <Section title="Panel images">
            <PanelImagesEditor images={d.panelImages} onChange={(updater, key) => edit((x) => ({ ...x, panelImages: updater(x.panelImages) }), key)} />
          </Section>
          <Section title="Elemen bawaan YouTube">
            <ToggleField label="Sembunyikan header dan kolom kirim" hint="Biasanya tidak perlu tampil di OBS." checked={d.hideChrome} onChange={(hideChrome) => edit((x) => ({ ...x, hideChrome }))} />
            <ToggleField label="Sembunyikan bar Super Chat" hint="Baris donasi yang menempel di atas chat." checked={d.hideTicker} onChange={(hideTicker) => edit((x) => ({ ...x, hideTicker }))} />
          </Section>
        </div>
      );

    case "row":
      return (
        <div className="grid gap-7">
          <Section title="Message layout">
            <Segmented
              label="Layout"
              small
              value={d.message.layout}
              options={[
                { value: "inline", label: "Inline" },
                { value: "stacked", label: "Stacked" },
                { value: "grid", label: "Grid" },
                { value: "free", label: "Free" },
              ]}
              onChange={(layout) => edit((x) => ({ ...x, message: { ...x.message, layout } }))}
            />
            <p className="text-xs text-ink-3">
              Inline: nama dan pesan sebaris. Stacked: pesan turun ke baris sendiri. Grid: kerangka baris dan kolom buatanmu. Free: tiap bagian di koordinat sendiri.
            </p>
            <Segmented
              label="Avatar position"
              small
              value={d.row.avatarPosition}
              options={[
                { value: "left", label: "Left" },
                { value: "right", label: "Right" },
                { value: "top", label: "Top" },
              ]}
              onChange={(avatarPosition) => edit((x) => ({ ...x, row: { ...x.row, avatarPosition } }))}
            />
            <Segmented
              label="Message align"
              small
              value={d.row.align}
              options={[
                { value: "left", label: "Left" },
                { value: "center", label: "Center" },
                { value: "right", label: "Right" },
              ]}
              onChange={(align) => edit((x) => ({ ...x, row: { ...x.row, align } }))}
            />
          </Section>
          <Section title="Spacing and width">
            <SliderField label="Message gap" value={d.row.gap} min={0} max={48} unit="px" onChange={(gap) => edit((x) => ({ ...x, row: { ...x.row, gap } }), "row.gap")} />
            <SliderField label="Max bubble width" value={d.row.maxWidth} min={40} max={100} unit="%" onChange={(maxWidth) => edit((x) => ({ ...x, row: { ...x.row, maxWidth } }), "row.maxWidth")} />
            <ToggleField
              label="Auto scale with panel width"
              hint="Teks, avatar, dan bubble ikut membesar atau mengecil saat lebar Browser Source di OBS diubah."
              checked={d.row.autoScale}
              onChange={(autoScale) => edit((x) => ({ ...x, row: { ...x.row, autoScale } }), "row.autoScale")}
            />
            {d.row.autoScale ? (
              <SliderField
                label="Reference width"
                value={d.row.refWidth}
                min={200}
                max={1200}
                step={10}
                unit="px"
                hint="Angka px di desain dihitung pada lebar ini. Chat ikut membesar atau mengecil mengikuti lebar Browser Source."
                onChange={(refWidth) => edit((x) => ({ ...x, row: { ...x.row, refWidth } }), "row.refWidth")}
              />
            ) : (
              <p className="text-sm text-ink-2">autoScale mati: ukuran px tidak ikut canvas</p>
            )}
          </Section>
          {d.message.layout === "grid" || d.message.layout === "free" ? (
            <BubbleLayoutEditor design={d} edit={edit} dragMode={dragMode} onDragMode={onDragMode} />
          ) : (
            <p className="rounded-field bg-surface-2 px-3 py-2 text-sm text-ink-2">
              Urutan Name, Badges, Timestamp, dan Message diatur dengan drag and drop di tab Layers.
            </p>
          )}
        </div>
      );

    case "bubble": {
      const ratio = bubbleContrast(d);
      return (
        <div className="grid gap-7">
          <Section title="Bubble">
            <ToggleField label="Tampilkan bubble" hint="Matikan untuk teks tanpa latar." checked={d.bubble.show} onChange={(show) => edit((x) => ({ ...x, bubble: { ...x.bubble, show } }))} />
            {d.bubble.show ? (
              <>
                <ToggleField label="Role tint" hint="Member, moderator, dan owner mendapat sedikit warna sesuai peran." checked={d.bubble.roleTint} onChange={(roleTint) => edit((x) => ({ ...x, bubble: { ...x.bubble, roleTint } }))} />
                <SliderField label="Miring" hint="Semua bubble miring ke arah yang sama, seperti kertas tempel." value={d.bubble.tilt} min={-6} max={6} unit={"\u00b0"} onChange={(tilt) => edit((x) => ({ ...x, bubble: { ...x.bubble, tilt } }), "bubble.tilt")} />
              </>
            ) : null}
          </Section>
          {ratio !== null && ratio < 4.5 ? (
            <Hint>
              Teks dan bubble hanya berkontras {ratio.toFixed(1)}:1. Angka di bawah 4.5 biasanya sulit dibaca di layar penonton.
            </Hint>
          ) : null}
          {d.bubble.show ? (
            <RoleBubbleEditor design={d} edit={edit}>
              <SurfaceEditor
                surface={d.bubble}
                onChange={(fn, key) => edit((x) => ({ ...x, bubble: { ...x.bubble, ...fn(x.bubble) } }), `bubble.${key}`)}
              />
            </RoleBubbleEditor>
          ) : (
            <p className="rounded-field bg-surface-2 px-3 py-2 text-sm text-ink-2">Nyalakan bubble untuk mengatur fill, border, dan dekorasi.</p>
          )}
        </div>
      );
    }

    case "avatar":
      return (
        <div className="grid gap-7">
          <Section title="Avatar">
            <ToggleField label="Tampilkan avatar" checked={d.avatar.show} onChange={(show) => edit((x) => ({ ...x, avatar: { ...x.avatar, show } }))} />
            <SliderField label="Ukuran" value={d.avatar.size} min={16} max={64} unit="px" onChange={(size) => edit((x) => ({ ...x, avatar: { ...x.avatar, size } }), "avatar.size")} />
            <Segmented
              label="Bentuk"
              small
              value={d.avatar.shape}
              options={[
                { value: "circle", label: "Circle" },
                { value: "rounded", label: "Rounded" },
                { value: "square", label: "Square" },
                { value: "hexagon", label: "Hexagon" },
              ]}
              onChange={(shape) => edit((x) => ({ ...x, avatar: { ...x.avatar, shape } }))}
            />
          </Section>
          <Section title="Avatar frame">
            <p className="text-xs text-ink-3">Gambar transparan (PNG atau GIF) yang menutupi foto profil sebagai bingkai. Berlaku juga di kartu Super Chat, Membership, dan Sticker.</p>
            <ImageSourceField label="Link gambar bingkai" value={d.avatar.frame.url} onChange={(url) => edit((x) => ({ ...x, avatar: { ...x.avatar, frame: { ...x.avatar.frame, url } } }))} />
            {d.avatar.frame.url !== "" ? (
              <SliderField label="Ukuran bingkai" value={d.avatar.frame.scale} min={100} max={200} unit="%" hint="Di atas 100% bingkai lebih besar dari foto." onChange={(scale) => edit((x) => ({ ...x, avatar: { ...x.avatar, frame: { ...x.avatar.frame, scale } } }), "avatar.frame.scale")} />
            ) : null}
          </Section>
          <Section title="Ring">
            {d.avatar.shape === "hexagon" ? (
              <p className="text-xs text-ink-3">Ring tidak tersedia untuk bentuk Hexagon.</p>
            ) : (
              <>
                <SliderField label="Ring width" value={d.avatar.ringWidth} min={0} max={4} unit="px" onChange={(ringWidth) => edit((x) => ({ ...x, avatar: { ...x.avatar, ringWidth } }), "avatar.ring")} />
                {d.avatar.ringWidth > 0 ? (
                  <ColorField label="Warna ring" value={d.avatar.ringColor} onChange={(ringColor) => edit((x) => ({ ...x, avatar: { ...x.avatar, ringColor } }), "avatar.ringColor")} />
                ) : null}
              </>
            )}
          </Section>
        </div>
      );

    case "name":
      return (
        <div className="grid gap-7">
          <Section title="Gaya nama">
            <SliderField label="Ukuran" value={d.nameStyle.size} min={70} max={140} unit="%" onChange={(size) => edit((x) => ({ ...x, nameStyle: { ...x.nameStyle, size } }), "name.size")} />
            <Segmented label="Weight" small value={d.nameStyle.weight} options={WEIGHTS} onChange={(weight) => edit((x) => ({ ...x, nameStyle: { ...x.nameStyle, weight } }))} />
            <ToggleField label="Uppercase" checked={d.nameStyle.uppercase} onChange={(uppercase) => edit((x) => ({ ...x, nameStyle: { ...x.nameStyle, uppercase } }))} />
            <SliderField label="Letter spacing" value={d.nameStyle.spacing} min={0} max={4} onChange={(spacing) => edit((x) => ({ ...x, nameStyle: { ...x.nameStyle, spacing } }), "name.spacing")} />
          </Section>
          <Section title="Blok nama">
            <Segmented
              label="Bentuk"
              small
              value={d.nameStyle.tab.mode}
              options={[
                { value: "none", label: "Teks" },
                { value: "tab", label: "Tab" },
                { value: "bar", label: "Title bar" },
                { value: "tape", label: "Selotip" },
              ]}
              onChange={(mode) => edit((x) => ({ ...x, nameStyle: { ...x.nameStyle, tab: { ...x.nameStyle.tab, mode } } }))}
            />
            {d.nameStyle.tab.mode !== "none" ? (
              <>
                <ColorField label="Warna huruf di blok" value={d.nameStyle.tab.text} onChange={(text) => edit((x) => ({ ...x, nameStyle: { ...x.nameStyle, tab: { ...x.nameStyle.tab, text } } }), "name.tab.text")} />
                <SliderField label="Sudut blok" value={d.nameStyle.tab.radius} min={0} max={12} unit="px" onChange={(radius) => edit((x) => ({ ...x, nameStyle: { ...x.nameStyle, tab: { ...x.nameStyle.tab, radius } } }), "name.tab.radius")} />
                <p className="text-xs text-ink-3">Warna blok memakai warna peran di bawah. Tidak berlaku di kerangka bebas.</p>
              </>
            ) : null}
          </Section>
          <Section title="Role colors">
            {(["viewer", "member", "moderator", "owner"] as const).map((role) => (
              <ColorField
                key={role}
                label={role === "viewer" ? "Viewer" : role === "member" ? "Member" : role === "moderator" ? "Moderator" : "Owner"}
                value={d.nameStyle.colors[role]}
                onChange={(color) => edit((x) => ({ ...x, nameStyle: { ...x.nameStyle, colors: { ...x.nameStyle.colors, [role]: color } } }), `name.color.${role}`)}
              />
            ))}
            <ToggleField
              label="Warna sendiri untuk Verified"
              hint="Mati: channel bercentang ikut warna Viewer. Atribut Verified di chat YouTube belum terkonfirmasi, jadi cek sekali di OBS."
              checked={d.nameStyle.colors.verified !== undefined}
              onChange={(on) =>
                edit((x) => {
                  const { verified, ...rest } = x.nameStyle.colors;
                  void verified;
                  return { ...x, nameStyle: { ...x.nameStyle, colors: on ? { ...rest, verified: rest.viewer } : rest } };
                })
              }
            />
            {d.nameStyle.colors.verified !== undefined ? (
              <ColorField
                label="Verified"
                value={d.nameStyle.colors.verified}
                onChange={(color) => edit((x) => ({ ...x, nameStyle: { ...x.nameStyle, colors: { ...x.nameStyle.colors, verified: color } } }), "name.color.verified")}
              />
            ) : null}
          </Section>
        </div>
      );

    case "badges":
      return (
        <Section title="Badges">
          <ToggleField label="Tampilkan badges" hint="Ikon moderator, member, dan verified di samping nama." checked={d.badges.show} onChange={(show) => edit((x) => ({ ...x, badges: { show } }))} />
        </Section>
      );

    case "timestamp":
      return (
        <Section title="Timestamp">
          <ToggleField label="Tampilkan timestamp" hint="Jam kirim pesan." checked={d.timestamp.show} onChange={(show) => edit((x) => ({ ...x, timestamp: { ...x.timestamp, show } }))} />
          {d.timestamp.show ? (
            <>
              <SliderField label="Opacity" value={d.timestamp.opacity} min={20} max={100} unit="%" onChange={(opacity) => edit((x) => ({ ...x, timestamp: { ...x.timestamp, opacity } }), "timestamp.opacity")} />
              <SliderField label="Ukuran" value={d.timestamp.size} min={60} max={240} unit="%" onChange={(size) => edit((x) => ({ ...x, timestamp: { ...x.timestamp, size } }), "timestamp.size")} />
            </>
          ) : null}
        </Section>
      );

    case "text": {
      const ratio = bubbleContrast(d);
      return (
        <div className="grid gap-7">
          <Section title="Teks pesan">
            <ColorField label="Warna teks" value={d.text.color} onChange={(color) => edit((x) => ({ ...x, text: { ...x.text, color } }), "text.color")} />
            <Segmented label="Weight" small value={d.text.weight} options={WEIGHTS} onChange={(weight) => edit((x) => ({ ...x, text: { ...x.text, weight } }))} />
            <SliderField label="Ukuran" value={d.text.size} min={80} max={140} unit="%" onChange={(size) => edit((x) => ({ ...x, text: { ...x.text, size } }), "text.size")} />
            <SliderField label="Line height" value={d.text.lineHeight} min={100} max={200} unit="%" onChange={(lineHeight) => edit((x) => ({ ...x, text: { ...x.text, lineHeight } }), "text.lineHeight")} />
          </Section>
          {ratio !== null && ratio < 4.5 ? (
            <Hint>Teks dan bubble hanya berkontras {ratio.toFixed(1)}:1. Ubah warna teks atau fill bubble supaya lebih terbaca.</Hint>
          ) : null}
          <Section title="Text edge">
            <Segmented
              label="Edge style"
              small
              value={d.edge}
              options={[
                { value: "none", label: "None" },
                { value: "soft", label: "Soft" },
                { value: "outline", label: "Outline" },
              ]}
              onChange={(edge) => edit((x) => ({ ...x, edge }))}
            />
            <p className="text-xs text-ink-3">Tepi membantu teks terbaca di atas gameplay yang ramai. Tidak diperlukan kalau bubble sudah pekat.</p>
          </Section>
        </div>
      );
    }

    case "superchat":
      return <CardEditor kind="superChat" design={d} edit={edit} />;
    case "membership":
      return <CardEditor kind="membership" design={d} edit={edit} />;
    case "sticker":
      return <CardEditor kind="sticker" design={d} edit={edit} />;

    case "animation":
      return (
        <div className="grid gap-7">
          <Section title="Pesan masuk">
            <SelectField
              label="Gaya animasi"
              value={d.animation.style}
              options={ANIMATION_STYLES.map((style) => ({ value: style, label: ANIMATION_LABEL[style] }))}
              onChange={(style) => edit((x) => ({ ...x, animation: { ...x.animation, style } }))}
            />
            <SliderField label="Durasi" value={d.animation.duration} min={120} max={1200} step={20} unit="ms" onChange={(duration) => edit((x) => ({ ...x, animation: { ...x.animation, duration } }), "animation.duration")} />
            <Segmented
              label="Easing"
              small
              value={d.animation.easing}
              options={EASINGS.map((e) => ({ value: e, label: EASING_LABEL[e] }))}
              onChange={(easing) => edit((x) => ({ ...x, animation: { ...x.animation, easing } }))}
            />
          </Section>
          <p className="rounded-field bg-surface-2 px-3 py-2 text-sm text-ink-2">
            Animasi hanya untuk pesan masuk. YouTube langsung menghapus pesan lama, jadi animasi keluar tidak bisa dibuat. Pakai tombol Send di preview untuk melihat animasi berulang.
          </p>
        </div>
      );
  }
}
