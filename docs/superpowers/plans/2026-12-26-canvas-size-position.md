# Canvas: ukuran Browser Source, posisi chat, edit satu pesan, halaman simulasi OBS

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ukuran canvas (potret, persegi, lanskap, kustom) dan posisi chat tersimpan di desain; canvas menampilkan satu pesan per segmen tanpa simulasi; simulasi chat pindah ke halaman `/simulasi` yang dipakai sebagai URL Browser Source di OBS untuk menguji CSS ekspor.

**Architecture:** Dua field baru di skema desain (`canvas`, dan `row.align` diperluas dengan `center`), semua dengan nilai bawaan sehingga desain dan link Share lama terbaca sama. Preview merender iframe pada piksel canvas sebenarnya lalu diperkecil dengan CSS transform. `preview-doc.ts` mendapat mode `sim` (simulator berjalan, tanpa alat edit) dan mode `live` berubah menjadi satu pesan statis.

**Tech Stack:** Next.js 16, React 19, zod, vitest + jsdom, playwright-core (e2e), Tailwind 4.

**Spec:** `docs/superpowers/specs/2026-12-26-canvas-size-position-design.md` (termasuk bagian "Perubahan setelah persetujuan" di akhirnya).

## Global Constraints

- `DESIGN_VERSION` tetap `2`; field baru memakai `.default(...)` di zod. Desain lama dan link Share lama harus terbaca dan menghasilkan CSS yang identik byte demi byte (diuji dengan golden di Task 1).
- Link Share tetap di bawah `MAX_ENCODED = 12_000`.
- Tidak ada em dash, en dash, atau emoji di `app/ components/ lib/` (tests/no-dash.test.ts).
- Selektor CSS ekspor hanya dari `SEL` di `lib/design/css.ts`.
- Windows: `npm.cmd`, `npx.cmd`. Jalankan `npx.cmd tsc --noEmit`, `npx.cmd eslint components lib app`, dan `npx.cmd vitest run` sebelum tiap commit.
- Trailer commit: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Jangan commit `BIBLE.md`, `AGENTS.md`, `.superpowers/`, `art-source/`. Jangan push dan jangan deploy.
- Batas: lebar canvas 200..3840, tinggi 100..3840. Preset: potret 1080x1920, persegi 1080x1080, lanskap 1920x1080.

## Review Focus

Masing-masing butuh tes yang menguncinya, di task yang disebut:

1. Desain lama tanpa `canvas` dibaca tanpa galat dan `generateCss` identik dengan sebelum perubahan, untuk semua template galeri (Task 1 golden, Task 2).
2. Kolom ukuran Kustom diisi kosong, `0`, negatif, `abc`, atau lebih dari batas: nilai di desain tetap bilangan bulat dalam batas, tidak pernah `NaN` (Task 1 `setCanvasSize`, Task 4 kolom angka).
3. Ganti preset hanya mengubah `row.maxWidth` bila nilainya tepat pasangan bawaan (100 atau 40); nilai buatan user seperti 70 tidak disentuh (Task 1).
4. `fitScale` tidak pernah `0`, `NaN`, atau lebih dari 1 saat kontainer berlebar 0 (render pertama dan jsdom) (Task 1, Task 4).
5. Ganti segmen saat gambar sedang diatur di canvas (`imgsel` aktif): gizmo tetap menempel di pesan baru dan tidak ada timer yang jalan di mode `live` (Task 3).
6. `/simulasi?speed=` dengan nilai asing jatuh ke `normal`, dan halaman tidak memuat alat edit (gizmo, hover, listener `message` dari induk) (Task 6).

---

### Task 1: Model canvas, helper, dan golden CSS

**Files:**
- Create: `tests/__golden__/css-default.json` (dihasilkan dari kode SEBELUM perubahan model, langkah 1), `tests/design-golden.test.ts`, `lib/design/canvas.ts`, `tests/design-canvas.test.ts`
- Modify: `lib/design/model.ts` (skema `designSchema`: field `canvas`, `row.align`), `lib/design/templates.ts` (`BASE`), `tests/design-model.test.ts`

**Interfaces:**
- Consumes: `Design`, `TEMPLATES`, `generateCss` (`lib/design/css.ts`).
- Produces (`lib/design/canvas.ts`):
  - `export const CANVAS_PRESETS: { portrait: {width:1080;height:1920}; square: {width:1080;height:1080}; landscape: {width:1920;height:1080} }`
  - `export type CanvasPreset = "portrait" | "square" | "landscape" | "custom"`
  - `export const CANVAS_LIMITS: { minW:200; maxW:3840; minH:100; maxH:3840 }`
  - `export function applyCanvasPreset(d: Design, preset: Exclude<CanvasPreset,"custom">): Design` (pasang ukuran preset; aturan `maxWidth`: ke `landscape` dan `d.row.maxWidth===100` jadi 40; ke `portrait` atau `square` dan `d.row.maxWidth===40` jadi 100; selain itu tidak diubah)
  - `export function setCanvasSize(d: Design, width: number, height: number): Design` (bulatkan, tahan ke batas, `NaN` atau bukan angka jatuh ke nilai sebelumnya; `preset` menjadi nama preset bila cocok persis, selain itu `custom`)
  - `export function fitScale(avail: {w:number;h:number}, size: {w:number;h:number}): number` (`min(avail.w/size.w, avail.h/size.h)`, dibatasi 0.05..1; bila `avail.w` atau `avail.h` <= 0 atau bukan angka kembalikan 1)
- Skema: `canvas: z.object({ preset: z.enum(["portrait","square","landscape","custom"]), width: int 200..3840, height: int 100..3840, vertical: z.enum(["top","center","bottom"]) }).default({ preset:"portrait", width:1080, height:1920, vertical:"bottom" })` dan `row.align: z.enum(["left","center","right"])`.

- [ ] **Step 1: Buat golden SEBELUM mengubah model.** Dari commit sekarang, tulis skrip sekali pakai yang memanggil `generateCss(t.design)` untuk tiap `TEMPLATES` dan `LEGACY_TEMPLATES` lalu menyimpan `{ [id]: sha256 }` ke `tests/__golden__/css-default.json`. Tulis `tests/design-golden.test.ts` yang menghitung ulang hash yang sama dan membandingkan dengan berkas itu. Jalankan: PASS.
- [ ] **Step 2: Tes gagal.** `tests/design-canvas.test.ts`: `applyCanvasPreset(landscape)` pada desain `maxWidth` 100 menghasilkan 1920x1080 dan `maxWidth` 40; `maxWidth` 70 tidak berubah; kembali ke `portrait` dari 40 menghasilkan 100; `setCanvasSize(d, 1080, 1920).canvas.preset === "portrait"`, `(d, 900, 900)` menjadi `custom`; `setCanvasSize(d, Number.NaN, -5)` menghasilkan ukuran valid dalam batas; `fitScale({w:0,h:0},{w:1080,h:1920}) === 1`, `fitScale({w:540,h:2000},{w:1080,h:1920}) === 0.5`, hasil tidak pernah di luar 0.05..1. Di `tests/design-model.test.ts`: desain tanpa `canvas` lolos `parseDesign` dan mendapat bawaan potret; `canvas.width = 199` ditolak; `row.align = "center"` diterima.
- [ ] **Step 3: Jalankan, pastikan gagal** (`npx.cmd vitest run tests/design-canvas.test.ts tests/design-model.test.ts`).
- [ ] **Step 4: Implementasi** skema dan `lib/design/canvas.ts` sesuai Interfaces; tambahkan `canvas` bawaan ke `BASE` di `templates.ts`.
- [ ] **Step 5: Jalankan** `npx.cmd tsc --noEmit` dan `npx.cmd vitest run`. Expected: semua lolos, termasuk golden (CSS belum berubah).
- [ ] **Step 6: Commit** `Model: canvas, align center, helper ukuran`.

### Task 2: CSS ekspor: rata tengah dan posisi vertikal

**Files:**
- Modify: `lib/design/css.ts` (`rowDirection`, `contentBase` sekitar baris 795 dan 806, `SEL`, akhir `generateCss`), `tests/design-css.test.ts`
- Test: `tests/design-golden.test.ts` (harus tetap lolos tanpa mengubah berkas golden)

**Interfaces:**
- Consumes: `d.row.align` (kini `left|center|right`), `d.canvas.vertical`.
- Produces: tidak ada fungsi baru. Perilaku: `align === "center"` memberi `justify-content: center` pada baris dan pada `#content`, `align-items: center` bila avatar di atas, dan `text-align: center`. `vertical === "top"` menambah aturan `yt-live-chat-item-list-renderer { justify-content: flex-start !important }`; `"center"` memakai `center`; `"bottom"` tidak menambah apa pun. Tambahkan `list: "yt-live-chat-item-list-renderer"` ke `SEL`. Beri komentar kode `shortcut: belum diverifikasi terhadap DOM YouTube asli, jika tidak jalan di OBS buang kontrol vertikal`.

- [ ] **Step 1: Tes gagal** di `tests/design-css.test.ts`: untuk desain dengan `align:"center"` CSS memuat `justify-content: center` pada selektor baris dan `text-align: center`; `vertical:"top"` memuat aturan `flex-start` pada `SEL.list`; `"center"` memuat `center`; `"bottom"` tidak memuat `SEL.list` sama sekali; `autoScale` tetap mengubah px ke vw pada aturan baru (tidak ada px mentah tersisa).
- [ ] **Step 2: Jalankan, pastikan gagal.**
- [ ] **Step 3: Implementasi** sesuai Interfaces. Aturan vertikal dikeluarkan sebelum `scaleLengths` agar ikut pipeline yang sama.
- [ ] **Step 4: Jalankan** `npx.cmd vitest run tests/design-css.test.ts tests/design-golden.test.ts tests/obs-css-fuzz.test.ts tests/design-scale.test.ts`. Expected: lolos, golden tidak berubah.
- [ ] **Step 5: Commit** `CSS ekspor: rata tengah dan posisi vertikal`.

### Task 3: Preview doc: satu pesan di editor, mode simulasi untuk OBS

**Files:**
- Modify: `lib/design/preview-doc.ts` (`PreviewMode`, `SCRIPT`, `buildPreviewDoc`), `lib/design/gizmo-script.ts` (hanya bila `setFocus` perlu dipanggil ulang), `tests/preview-doc.test.ts`

**Interfaces:**
- Consumes: `SEND_KINDS`, `SPEEDS`, `SpeedId`.
- Produces:
  - `export type PreviewMode = "live" | "thumb" | "sim"`
  - `export function buildPreviewDoc(css: string, mode?: PreviewMode, opts?: { speed?: SpeedId }): string`
  - Pesan induk ke iframe: tambah `{ type: "show"; kind: SendKind }` (kosongkan daftar, tampilkan tepat satu pesan jenis itu, lalu panggil ulang `imgsel` yang aktif). Pesan `play`, `pause`, `speed`, `clear`, `restart`, `send` tetap diterima.
- Perilaku: di `live`, `playing=false` dan `schedule()` tidak pernah memasang timer; `seed()` menampilkan satu pesan `focusKind || "viewer"`; `restart` menampilkan ulang pesan itu; `focus` memanggil `show`. Di `sim`, `playing=true`, `gap` dari `opts.speed`, simulator berjalan seperti `live` lama (urutan `SEQ`), dan tidak ada `lc-hover`, `lc-gzcss`, listener pointer, gizmo, maupun listener `message` dari induk. Di `thumb` tidak berubah.

- [ ] **Step 1: Tes gagal** (JSDOM, pola yang sudah ada di berkas tes): di `live` setelah 5 detik dengan fake timer `__lc.count() === 1`; `show` dengan `moderator` meninggalkan satu elemen `[author-type="moderator"]`; `show` berurutan tidak menumpuk; `imgsel` aktif tetap terpasang setelah `show`; di `sim` jumlah pesan naik seiring waktu dan `document.getElementById("lc-gzcss") === null`; `opts.speed` `"fast"` memakai jeda lebih pendek dari `"slow"`; dokumen `sim` tidak memuat string `lc-select`.
- [ ] **Step 2: Jalankan, pastikan gagal.**
- [ ] **Step 3: Implementasi.** Tambahkan `sim` dan `edit` ke objek `cfg`; bungkus blok `if(live){...}` (pointer, tap, drag) dengan `C.edit`; `schedule()` kembali bila `!C.sim`. Perbarui tes lama yang mengandalkan simulasi di `live` agar memakai mode `sim`.
- [ ] **Step 4: Jalankan** `npx.cmd vitest run tests/preview-doc.test.ts tests/gizmo-geometry.test.ts`. Expected: lolos.
- [ ] **Step 5: Commit** `Preview: satu pesan di editor, mode sim untuk OBS`.

### Task 4: Stage: kanvas berukuran asli, panel Canvas, kontrol simulasi dihapus

**Files:**
- Create: `components/CanvasFrame.tsx`, `components/CanvasPanel.tsx`, `tests/components-canvas.test.tsx`
- Modify: `components/Stage.tsx`, `components/CanvasGuides.tsx` (hanya bila `GuideOverlay` perlu menerima lebar piksel canvas), `components/Editor.tsx`, `components/Inspector.tsx` (opsi `Center` pada "Message align")

**Interfaces:**
- Consumes: `Canvas`, `applyCanvasPreset`, `setCanvasSize`, `fitScale`, `CANVAS_LIMITS`; `Edit` dan `designStore.update` di Editor.
- Produces:
  - `CanvasFrame({ width, height, children })`: mengukur kontainer dengan `ResizeObserver` (dijaga `typeof ResizeObserver === "undefined"`), tinggi tersedia `window.innerHeight - 300` (minimum 240), menaruh `children` pada kotak `width x height` piksel dengan `transform: scale(fitScale(...))` dan `transform-origin: top left`, dibungkus kotak berukuran hasil skala.
  - `CanvasPanel({ design, onSize, onPosition })`: `onSize(next: (d: Design) => Design)` dipakai untuk preset dan kolom angka; `onPosition(next: (d: Design) => Design)` untuk kisi 3x3. Preset lewat `Segmented` (Potret, Persegi, Lanskap, Kustom); kolom lebar dan tinggi hanya tampil saat `preset === "custom"`, memakai `type="number"`, dikomit saat blur atau Enter lewat `setCanvasSize`; kisi 3x3 berisi sembilan `button` `aria-pressed` dengan label "Kiri atas" dst., klik mengatur `row.align` dan `canvas.vertical`.
  - `Stage` Props baru (`onCanvas` diteruskan ke `CanvasPanel.onSize`): `canvas: Canvas`, `onCanvas: (next: (d: Design) => Design) => void`, `onPosition: (next: (d: Design) => Design) => void`, `align: "left"|"center"|"right"`. Props lama `scaleRef`, `focusKind`, `segment`, `onSegment`, dst. tetap.
  - Di `Editor`: `editCanvas` memakai `designStore.update` langsung dan hanya mengubah `templateId` menjadi `"custom"` bila `next.row !== d.row`; `onPosition` memakai `edit` biasa.
- Perilaku Stage: hapus state `width`, `speed`, `playing` dan tombol Play, Pause, kecepatan, Restart, Clear. Tombol baru "Ulangi masuk" mengirim `{type:"show", kind: segment}`. Tombol "Canvas" (pola `aria-expanded` seperti "Panduan") membuka `CanvasPanel`. Klik segmen mengirim `show`. `buildPreviewDoc(css, "live")` tetap dipakai. Iframe diberi `width/height` piksel canvas di dalam `CanvasFrame`; `GuideOverlay` berada di kotak yang sama.

- [ ] **Step 1: Tes gagal** `tests/components-canvas.test.tsx` (pola render dari `tests/editor.test.tsx`): tombol Play, Pause, Restart, Clear, dan grup "Kecepatan chat" tidak ada; "Ulangi masuk" ada; memilih Lanskap mengubah `design.canvas` ke 1920x1080; mengisi kolom Kustom dengan `""`, `"0"`, `"abc"`, `"99999"` meninggalkan angka valid dalam batas; kisi: klik "Kanan bawah" mengatur `row.align="right"` dan `canvas.vertical="bottom"`; memilih preset tidak mengubah `templateId`, memilih Lanskap pada desain `maxWidth:100` mengubah `templateId` menjadi `custom`; iframe memiliki `width` dan `height` sama dengan ukuran canvas; di jsdom (kontainer berlebar 0) skala 1 dan tidak `NaN`.
- [ ] **Step 2: Jalankan, pastikan gagal.**
- [ ] **Step 3: Implementasi** `CanvasFrame`, `CanvasPanel`, ubah `Stage`, `Editor`, `Inspector`.
- [ ] **Step 4: Jalankan** `npx.cmd tsc --noEmit`, `npx.cmd eslint components lib`, dan `npx.cmd vitest run`. Perbaiki tes lama yang memuat kontrol yang dihapus (`tests/editor.test.tsx`, `tests/components-tools.test.tsx` bila ada).
- [ ] **Step 5: Commit** `Stage: canvas berukuran asli, panel Canvas, tanpa simulasi`.

### Task 5: Petunjuk pasang menyebut ukuran, teks Inspector

**Files:**
- Modify: `components/ExportPanel.tsx` (langkah 3), `components/Inspector.tsx` (hint "Reference width"), `components/landing/content.ts` bila teks serupa ada
- Test: `tests/components-layers-inspector.test.tsx` atau berkas tes ExportPanel yang sudah ada

**Interfaces:**
- Consumes: `design.canvas`. `ExportPanel` sudah menerima `design`; bila belum, tambahkan prop `canvas: { width: number; height: number }`.
- Produces: teks langkah 3: `Atur Width ke {width} dan Height ke {height} di properti Browser Source.` Hint refWidth: `Angka px di desain dihitung pada lebar ini. Chat ikut membesar atau mengecil mengikuti lebar Browser Source.`

- [ ] **Step 1: Tes gagal:** render ExportPanel dengan canvas 1920x1080 memuat "Width ke 1920" dan "Height ke 1080".
- [ ] **Step 2: Jalankan, pastikan gagal.**
- [ ] **Step 3: Implementasi** dan buang kalimat lama "Isi lebar Browser Source di OBS dengan angka ini".
- [ ] **Step 4: Jalankan** `npx.cmd vitest run` dan `tests/no-dash.test.ts`.
- [ ] **Step 5: Commit** `Petunjuk pasang menyebut ukuran canvas`.

### Task 6: Halaman simulasi `/simulasi` untuk OBS

**Files:**
- Create: `app/simulasi/route.ts`, `tests/simulasi-route.test.ts`
- Modify: `components/ExportPanel.tsx` (satu paragraf di langkah 3), `tests/security-headers.test.ts` bila ia menghitung rute

**Interfaces:**
- Consumes: `buildPreviewDoc(css, "sim", { speed })`, `SPEEDS`.
- Produces: `export function GET(request: Request): Response`: HTML dari `buildPreviewDoc("", "sim", { speed })`, `speed` dari query `speed` (`slow|normal|fast`, selain itu `normal`), header `Content-Type: text/html; charset=utf-8`, `Cache-Control: no-store`, `X-Robots-Tag: noindex`.
- Teks di ExportPanel: `Belum sedang live? Pakai {origin}/simulasi sebagai URL Browser Source untuk menguji CSS ini dengan chat contoh. Tambahkan ?speed=fast untuk pesan lebih cepat.` `origin` dari `window.location.origin` setelah mount (hindari mismatch hidrasi).

- [ ] **Step 1: Tes gagal:** GET menghasilkan 200, `text/html`, memuat `yt-live-chat-text-message-renderer`, tidak memuat `lc-gzcss`; `?speed=bogus` sama dengan `normal`; header `no-store` dan `noindex` ada.
- [ ] **Step 2: Jalankan, pastikan gagal.**
- [ ] **Step 3: Implementasi** rute dan paragraf di ExportPanel.
- [ ] **Step 4: Jalankan** `npx.cmd vitest run` dan `npm.cmd run build`; pastikan rute muncul sebagai dinamis atau statis tanpa galat.
- [ ] **Step 5: Commit** `Halaman simulasi OBS`.

### Task 7: e2e, catatan, dan gerbang pemilik

**Files:**
- Modify: `e2e/core.js`, `e2e/images.js`, `e2e/mobile.js`, `e2e/tools.js`, `e2e/render-landing.js` (hanya bagian yang memakai kontrol simulasi atau S/M/L), `BIBLE.md` (tidak di-commit), `docs/superpowers/specs/2026-12-26-canvas-size-position-design.md` (bagian akhir)

**Interfaces:** tidak ada baru.

- [ ] **Step 1: Perbarui e2e** agar tidak lagi mencari Play, Pause, kecepatan, Restart, Clear, S/M/L; tambah satu kasus di `core.js`: pilih Lanskap lalu pastikan `iframe` berukuran 1920x1080 dan CSS tersalin memuat `max-width: 40%`.
- [ ] **Step 2: Build produksi dan jalankan** `core`, `images`, `more`, `tools`, `mobile`, `security`, `canvas` (perintah di BIBLE). Expected: semua hijau.
- [ ] **Step 3: Tambah di spec** bagian "Perubahan setelah persetujuan": (a) posisi horizontal memakai `row.align` yang diperluas dengan `center`, tidak ada field `position.h`; vertikal di `canvas.vertical`; (b) mode simulasi tidak dihapus tetapi dipindah ke `/simulasi`.
- [ ] **Step 4: Tulis di BIBLE** ringkasan tugas dan hasil e2e.
- [ ] **Step 5: Gerbang pemilik (tidak bisa saya buktikan).** Berikan checklist: (1) di OBS tambah Browser Source ke `{origin}/simulasi`, ukuran 1080x1920, tempel CSS ekspor, cek tampilan sama dengan canvas; (2) ulangi 1920x1080 dengan posisi kanan bawah dan tengah; (3) di chat YouTube asli, uji posisi vertikal atas dan tengah. Jika (3) gagal, buang kontrol vertikal (kolom `canvas.vertical`, aturan CSS Task 2, kisi baris atas dan tengah) dalam satu commit terpisah.
- [ ] **Step 6: Commit** `e2e dan catatan untuk canvas`.
