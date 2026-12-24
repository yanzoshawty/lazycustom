"use client";

import { useState, type ReactNode } from "react";
import { ROLE_IDS, type Design, type RoleId, type Surface } from "@/lib/design/model";
import { useCanvas, type BubbleScope } from "./canvas-context";
import { ColorField, Segmented, ToggleField } from "./controls";
import type { Edit } from "./Inspector";
import { SurfaceEditor } from "./SurfaceEditor";

const ROLE_LABEL: Record<RoleId, string> = { member: "Member", verified: "Verified", moderator: "Moderator", owner: "Owner" };

interface Props {
  design: Design;
  edit: Edit;
  /** Isi untuk tab Default: editor bubble utama. */
  children: ReactNode;
}

/**
 * Tab untuk mengedit bubble utama atau bubble khusus tiap peran. Viewer selalu memakai bubble utama.
 * Membuat bubble khusus menyalin bubble utama sebagai titik awal, jadi tampilannya tidak melompat.
 */
export function RoleBubbleEditor({ design: d, edit, children }: Props) {
  // Di dalam Editor, tab mengikuti bubble yang diklik di preview. Di luar Editor (uji) memakai state lokal.
  const canvas = useCanvas();
  const [localTab, setLocalTab] = useState<BubbleScope>("default");
  const tab = canvas ? canvas.scope : localTab;
  const setTab = canvas ? canvas.setScope : setLocalTab;
  const override = tab === "default" ? null : d.roleBubbles[tab];
  // Sama dengan nameTabCss: tab dan selotip nama di luar kotak bubble, jadi clip-path dan mask bubble peran dilepas.
  const tabMode = d.nameStyle.tab.mode;
  const hidesShape =
    !!override &&
    d.bubble.show &&
    (tabMode === "tab" || tabMode === "tape") &&
    d.message.layout !== "free" &&
    (override.surface.shape !== "round" || override.surface.decorations.some((x) => x.kind === "notch"));

  const setOverride = (role: RoleId, fn: (o: NonNullable<Design["roleBubbles"][RoleId]>) => NonNullable<Design["roleBubbles"][RoleId]>, key: string) =>
    edit((x) => {
      const cur = x.roleBubbles[role];
      return cur ? { ...x, roleBubbles: { ...x.roleBubbles, [role]: fn(cur) } } : x;
    }, `role.${role}.${key}`);

  function enable(role: RoleId) {
    edit((x) => {
      const { show, roleTint, tilt, ...surface } = x.bubble;
      void show;
      void roleTint;
      void tilt;
      return { ...x, roleBubbles: { ...x.roleBubbles, [role]: { surface: JSON.parse(JSON.stringify(surface)) as Surface, textColor: null } } };
    });
  }

  return (
    <div className="grid gap-6">
      <Segmented
        label="Edit bubble untuk"
        small
        value={tab}
        options={[{ value: "default" as const, label: "Default" }, ...ROLE_IDS.map((r) => ({ value: r, label: ROLE_LABEL[r] }))]}
        onChange={setTab}
      />
      {tab === "default" ? (
        children
      ) : (
        <div className="grid gap-6">
          <ToggleField
            label={`Custom bubble untuk ${ROLE_LABEL[tab]}`}
            hint="Nyalakan supaya bubble peran ini punya fill, border, bentuk, dan dekorasi sendiri. Viewer tetap memakai bubble Default."
            checked={override !== null}
            onChange={(on) => (on ? enable(tab) : edit((x) => ({ ...x, roleBubbles: { ...x.roleBubbles, [tab]: null } })))}
          />
          {tab === "verified" ? (
            <p className="rounded-field bg-warn-soft px-3 py-2 text-sm text-warn">
              Bubble Verified memakai atribut author-type=&quot;verified&quot; yang belum terkonfirmasi di chat YouTube. Cek sekali di OBS dengan pesan dari channel bercentang.
            </p>
          ) : null}
          {override ? (
            <>
              <ToggleField
                label="Custom text color"
                checked={override.textColor !== null}
                onChange={(on) => setOverride(tab, (o) => ({ ...o, textColor: on ? "#FFFFFF" : null }), "textColorOn")}
              />
              {override.textColor !== null ? (
                <ColorField label="Text color" value={override.textColor} onChange={(textColor) => setOverride(tab, (o) => ({ ...o, textColor }), "textColor")} />
              ) : null}
              {hidesShape ? (
                <p role="status" className="text-xs text-ink-2">
                  Nama sedang berupa {tabMode === "tab" ? "tab" : "selotip"} di luar kotak bubble, jadi bentuk Slant, Chamfer, dan gigitan tiket tidak dipakai di bubble {ROLE_LABEL[tab as RoleId]}. Ubah Blok nama ke Title bar atau Teks untuk memakainya.
                </p>
              ) : null}
              <SurfaceEditor scope={tab} surface={override.surface} onChange={(fn, key) => setOverride(tab, (o) => ({ ...o, surface: fn(o.surface) }), key)} />
            </>
          ) : (
            <p className="rounded-field bg-surface-2 px-3 py-2 text-sm text-ink-2">
              {ROLE_LABEL[tab]} saat ini memakai bubble Default{d.bubble.roleTint ? " dengan semburat warna peran" : ""}.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
