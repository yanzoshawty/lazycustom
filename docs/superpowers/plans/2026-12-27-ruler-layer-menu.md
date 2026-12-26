# Penggaris dan Menu Layer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Penggaris ala Canva dengan garis panduan yang bisa ditarik, dan menu klik kanan serta seret untuk urutan layer.

**Architecture:** Logika murni di `lib/design/` (urutan gambar panel, geometri). UI React di sekitar iframe preview; iframe hanya menerima garis panduan dan melaporkan klik kanan serta kotak gizmo lewat postMessage.

**Tech Stack:** Next.js 16, React 19, TypeScript, zod, framer-motion `Reorder` (sudah dipakai), vitest, playwright-core. Tanpa dependensi baru.

**Spec:** `docs/superpowers/specs/2026-12-27-ruler-layer-menu-design.md`

## Global Constraints
- CSS ekspor tidak berubah; `tests/__golden__/css-default.json` byte-identik.
- Skema desain tidak berubah. Garis panduan hanya di localStorage.
- Dua gambar panel per lapisan; hasil duplikat harus lolos `designSchema`.
- Teks UI Bahasa Indonesia; tanpa em dash, en dash, atau emoji di `app/ components/ lib/`.
- Skrip iframe: ES5, tanpa backtick dan `${`.
- Penggaris dan garis hanya pada lebar layar >= 768px; blok sticky di HP tetap <= 45% tinggi layar.
- Semua aksi bisa dengan keyboard; target tombol minimal 36px.
- File atau kode yang jadi tak terpakai dihapus. Jangan sentuh `art-source/`, `public/backdrop-gameplay.webp`, `public/checker-tile.png`.
- Commit: `Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>`. Tanpa push atau deploy.

## Review Focus
1. Dua gambar di lapisan yang sama: "Naik" harus benar-benar menaikkan di layar. Urutan CSS belakang dan depan berlawanan.
2. localStorage rusak, penuh, atau tidak ada: editor tetap jalan tanpa garis.
3. Garis panduan di luar canvas setelah preset diganti (mis. x=1500 lalu Potret 1080): disembunyikan, tidak menempel, tidak hilang.
4. Klik kanan di tempat tanpa target: menu bawaan browser tetap muncul.
5. Menu terbuka lalu layer hilang (undo, hapus, ganti desain): menu tertutup, tidak mengubah layer lain.

---

### Task 1: Urutan gambar panel (logika murni)

**Files:** Create `lib/design/panel-stack.ts`, `tests/design-panel-stack.test.ts`

**Interfaces:**
- Consumes: `PanelImage`, `Design`, `designSchema` (`lib/design/model.ts`); aturan slot di `lib/design/css.ts` `PANEL_SLOTS`/`SLOT_Z`: depan, elemen kedua dalam array ada di atas; belakang, elemen pertama ada di atas.
- Produces:
  - `type StackOp = "front" | "back" | "up" | "down" | "duplicate" | "remove"`
  - `stackOrder(images: PanelImage[]): { front: PanelImage[]; behind: PanelImage[] }` (tiap daftar dari atas ke bawah)
  - `fromStackOrder(order): PanelImage[]` (kebalikannya)
  - `canApply(design: Design, id: string, op: StackOp): boolean`
  - `applyOp(design: Design, id: string, op: StackOp, newId: () => string): Design` (referensi sama bila tidak bisa)
  - `panelRect(img, canvas: {width:number;height:number}, scale: number): {x,y,w,h}` dalam px canvas
  - `hitPanelImage(images, canvas, scale, x, y): string | null` (yang paling atas)

"front"/"back" = pindah ke lapisan depan/belakang (di posisi teratas lapisan tujuan). "up"/"down" = tukar dalam lapisan.

- [ ] Tes gagal: `stackOrder(fromStackOrder(o))` setara; `up` pada gambar bawah lapisan depan membuat CSS `body::after` memuat URL-nya (periksa keluaran `generateCss` atau fungsi ekspor yang ada), dan hal yang sama untuk belakang; `canApply` false untuk `front` saat lapisan depan penuh, `duplicate` saat lapisan penuh atau saat hasilnya gagal `designSchema`; `panelRect` sama dengan `G.toBox` dari `GEOMETRY_JS` untuk 9 anchor (pola muat di `tests/gizmo-geometry.test.ts`; jangan `new Function` di kode produksi, CSP melarang eval); `hitPanelImage` memilih yang teratas dan `null` di ruang kosong, gambar `url === ""` diabaikan.
- [ ] Jalankan `npx.cmd vitest run tests/design-panel-stack.test.ts`, pastikan gagal.
- [ ] Implementasi.
- [ ] Jalankan `npx.cmd vitest run`, hijau.
- [ ] Commit `Urutan gambar panel: naik, turun, pindah lapisan, duplikat`.

### Task 2: Snap ke garis panduan dan laporan kotak gizmo

**Files:** Modify `lib/design/gizmo-script.ts`, `lib/design/preview-doc.ts`; Test `tests/gizmo-geometry.test.ts`, `tests/preview-doc.test.ts`

**Interfaces:**
- Produces:
  - `G.snapAxis(start: number, size: number, lines: number[], tol: number): number | null` (awal baru supaya tepi awal, tengah, atau akhir pas di garis terdekat dalam `tol`)
  - Pesan masuk `{type:"guides", x:number[], y:number[]}` dalam px canvas (= px iframe). Toleransi `8 * ZOOM`.
  - Pesan keluar `{type:"lc-gzbox", box:{x,y,w,h} | null}` selama seret atau ubah ukuran, `null` saat selesai.

Garis panduan diterapkan pada `gzMovePatch` (kedua sumbu) dan `gzResizePatch` (tepi kanan); sumbu yang menempel ke garis tidak dibulatkan lagi oleh `snapTo`. Hanya untuk seret pointer, bukan nudge keyboard.

- [ ] Tes gagal: `snapAxis` (tepi kiri, tengah, kanan; di luar toleransi `null`; garis kosong `null`; dua garis pilih terdekat); seret di preview-doc dengan garis mengirim `lc-image-set` yang menempatkan tepi pada garis dan `lc-gzbox`; garis di luar canvas tidak menempel.
- [ ] Jalankan, gagal. Implementasi. `npx.cmd vitest run` hijau.
- [ ] Commit `Gizmo menempel ke garis panduan dan melaporkan kotaknya`.

### Task 3: Penggaris di luar canvas dan garis panduan

**Files:** Create `components/Rulers.tsx`, `lib/guides-store.ts`, `tests/guides-store.test.ts`, `tests/components-rulers.test.tsx`; Modify `components/CanvasFrame.tsx`, `components/CanvasGuides.tsx`, `components/Stage.tsx`

**Interfaces:**
- Consumes: pesan `guides` dan `lc-gzbox` (Task 2), `scale` dari `CanvasFrame`.
- Produces:
  - `interface Guides { x: number[]; y: number[] }`; `parseGuides(raw: string | null): { guides: Guides; rulers: boolean }` (rusak atau bukan angka hingga: kosong, rulers true); paling banyak 20 garis per sumbu, dibulatkan, `0..3840`. Kunci `lc-guides`.
  - `NO_GUIDES.rulers` diganti default `true` (ganti nama menjadi `DEFAULT_GUIDES`).

Penggaris 20px di atas dan kiri canvas, mengikuti skala dan gulir; `availableHeight` dan lebar dikurangi 20px hanya bila penggaris tampil. Angka lama di dalam canvas (`GuideOverlay` bagian `rulers`) dihapus. Garis: hit area 8px, `role="separator"` dengan `aria-label` dan `aria-valuenow`, keyboard sesuai spec. Jarak ke tepi: empat label px dari `lc-gzbox`.

- [ ] Tes gagal: `parseGuides` (null, JSON rusak, NaN, >20, desimal); komponen: tarik dari penggaris atas membuat garis y, tarik kembali menghapus, Enter membuat garis di tengah, panah dan Delete bekerja; `localStorage.setItem` yang melempar tidak membuat crash.
- [ ] Jalankan, gagal. Implementasi. `npx.cmd vitest run`, `tsc --noEmit`, `eslint components lib app` hijau.
- [ ] Commit `Penggaris di luar canvas dan garis panduan yang bisa ditarik`.

### Task 4: Menu layer di canvas

**Files:** Create `components/LayerMenu.tsx`, `tests/components-layer-menu.test.tsx`; Modify `lib/design/preview-doc.ts`, `components/Stage.tsx`, `components/Editor.tsx`

**Interfaces:**
- Consumes: `canApply`, `applyOp`, `hitPanelImage` (Task 1); `layerOf`, `roleOf` di iframe.
- Produces:
  - Pesan keluar `{type:"lc-menu", x, y, layer}` (px canvas) dari `contextmenu` atau tekan lama 500ms (batal bila bergerak > 10px).
  - `type MenuItem = { label: string; disabled?: boolean; run: () => void }`; `LayerMenu({ x, y, items, onClose })` dengan `role="menu"`, panah, Enter, Escape, klik luar, fokus kembali.

Target: gambar panel lewat `hitPanelImage` (menang), lalu bagian pesan `name|badges|timestamp|text`. Tanpa target, menu bawaan browser tidak dicegah (iframe hanya `preventDefault` bila parent sudah memberi tahu ada gambar atau `layer` adalah bagian pesan: kirim daftar kotak gambar ke iframe lewat `{type:"hits", rects:[{x,y,w,h}]}`).

- [ ] Tes gagal: komponen menu (keyboard, disabled, Escape); klik kanan di kotak gambar mengirim `lc-menu` dan `preventDefault`, di ruang kosong tidak; memilih "Hapus" menghapus gambar itu saja dan bisa di-undo; menu tertutup bila gambar hilang.
- [ ] Jalankan, gagal. Implementasi. Semua hijau.
- [ ] Commit `Menu klik kanan dan tekan lama di canvas`.

### Task 5: Sidebar Layers: daftar gambar, seret baris, menu

**Files:** Modify `components/LayersPanel.tsx`, `components/Editor.tsx`; Test `tests/components-layers-inspector.test.tsx`

**Interfaces:** Consumes `stackOrder`, `fromStackOrder`, `canApply`, `applyOp`, `LayerMenu`.

Daftar "Gambar panel": kelompok depan, pembatas "Pesan chat", kelompok belakang; satu `Reorder.Group`, pembatas tidak bisa diseret; urutan yang melanggar dua per lapisan ditolak. Tiap baris: thumbnail, nama "Gambar 1", tombol titik tiga, klik kanan, Shift+F10. Baris bagian pesan: seret dari mana saja dengan mouse (sentuhan tetap lewat ikon titik), klik tetap memilih, dan menu yang sama.

- [ ] Tes gagal: urutan daftar sesuai `stackOrder`; "Ke belakang panel" memindahkan baris; lapisan penuh menonaktifkan aksi; klik kanan baris Badge lalu "Sembunyikan" mengubah `badges.show`; klik biasa tetap memilih layer.
- [ ] Jalankan, gagal. Implementasi. Semua hijau.
- [ ] Commit `Sidebar Layers: gambar panel, seret baris, menu`.

### Task 6: e2e, catatan

**Files:** Modify `e2e/canvas.js`, `e2e/mobile.js`, `README.md`, `BIBLE.md` (tidak di-commit)

- [ ] e2e canvas: tarik garis dari penggaris, seret gambar dekat garis, tepi gambar pada garis (selisih <= 2 px canvas); klik kanan gambar lalu "Ke belakang panel" mengubah CSS tersalin. mobile: penggaris tidak ada di 375x812, blok sticky <= 45%, tekan lama membuka menu.
- [ ] Build produksi, jalankan `core images more tools mobile security canvas render-landing` (baca log).
- [ ] README: satu paragraf penggaris dan menu layer. BIBLE: ringkasan per tugas, skill, bug.
- [ ] Commit `e2e dan catatan untuk penggaris dan menu layer`.
