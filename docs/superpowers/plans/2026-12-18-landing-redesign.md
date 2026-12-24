# Redesign Home Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ganti tampilan home page Lazycustom Livechat menjadi editorial gading + hitam zaitun + aksen crystal blue, dengan gambar render produk dan loading animasi GSAP baru.

**Architecture:** `Landing.tsx` (311 baris) dipecah jadi satu berkas per bab di `components/landing/`, dirakit ulang oleh `Landing.tsx`. Token warna/font di `app/globals.css` dan `app/layout.tsx`. Gambar WebP statis dibuat skrip Playwright dari halaman yang sudah ada (editor dan landing), dibaca lewat manifes `lib/landing-shots.ts`. GSAP + Lenis tetap satu ticker (`SmoothScroll.tsx`, tidak diubah).

**Tech Stack:** Next.js 16, React 19, Tailwind 4, GSAP 3.15 + ScrollTrigger + `@gsap/react`, Lenis 1.3, vitest + jsdom, playwright-core (e2e), `next/font/local`.

**Spec:** `docs/superpowers/specs/2026-12-18-landing-redesign-design.md`

## Global Constraints

- Node 22.x. Versi dependensi dipasang eksak (tanpa `^`), seperti `package.json` sekarang.
- Dilarang em-dash dan en-dash di `app/`, `components/`, `lib/` (diuji `tests/no-dash.test.ts`).
- Kontras token wajib lolos `tests/contrast.test.ts` (teks 4.5:1, batas isian 3:1) di mode terang dan gelap.
- Palet terang: `bg #f7f7ee`, `text #292919`, `line #dcdcd0`. Aksen teks/tombol `#0a6ea8`; isian dekoratif `crystal #57c1f0`. Gelap: `bg #14140d`, `text #f7f7ee`, `accent #7fd6ff`. Nilai turunan (surface, text-2, line-strong, dst.) disetel pembangun sampai tes kontras lulus.
- Font gratis saja: Hanken Grotesk (teks/judul), Instrument Serif miring (kata aksen). Tidak ada font atau aset Editions.
- Editor `/editor` tidak diubah selain token bersama; font editor tetap Outfit.
- Tanpa gambar AI. Tanpa dependensi animasi baru. Tanpa Rust di rencana ini.
- Intro: sekali per sesi (`INTRO_KEY`), bisa dilewati (tombol, Escape), mati untuk `prefers-reduced-motion`, pengaman 6 detik tetap.
- Semua teks tampil dalam Bahasa Indonesia, nada seperti teks sekarang.
- Antislop (permintaan pemilik, aturan lengkap di spec bagian "Arah desain dan antislop"): dial ENERGY 3 / RHYTHM 3 / MOTION 2; satu aksen crystal blue; tanpa bento, pil di atas H1, glow, glass, panah dekoratif di tombol, emoji, statistik/testimoni/FAQ karangan, penghitung persen palsu; irama tiap bab berbeda; teks konkret tanpa kata sakti, tanpa pola "bukan cuma X, tapi Y", tanpa em dash; tiap keputusan visual baru punya alasan satu baris di komentar kode atau laporan.

## Review Focus

1. Gerak minimal (`prefers-reduced-motion: reduce`): tanpa intro, tanpa pin/reveal, semua teks langsung terlihat.
2. `sessionStorage` diblokir (mode privat ketat): halaman tetap terbuka, intro tidak mengunci scroll.
3. Lebar 360px: tidak ada scroll horizontal di halaman, nav tidak meluber, kartu template tetap bisa digeser.
4. Gambar gagal dimuat atau lambat: `alt` bermakna, `width`/`height` eksplisit, tidak ada layout shift.
5. Keyboard: Tab mencapai "Lewati intro" lebih dulu; tautan nav bab mendarat di bab yang benar (offset Lenis) dan penanda bab aktif ikut.

---

### Task 0: Persiapan, baseline, graf kode

**Files:** (tidak ada berkas produk)

- [ ] **Step 1:** Di `d:\yeet project\lazycustom`: `git switch -c redesign-landing`, `npm.cmd ci`.
- [ ] **Step 2:** Jalankan `npm.cmd run check`. Expected: lulus. Catat bila ada yang sudah gagal sebelum perubahan (jangan diperbaiki di luar lingkup).
- [ ] **Step 3:** Jalankan `/graphify` pada folder repo; pakai grafnya untuk memastikan pemakai token `accent`, `font-display`, dan `Thumb`/`LivePreview` sebelum mengubahnya.
- [ ] **Step 4:** Cek `playwright-core` bisa meluncurkan browser (`node -e "require('playwright-core').chromium.launch({channel:'msedge'}).then(b=>b.close())"`). Bila gagal, catat channel/`executablePath` yang bekerja untuk Task 4.

### Task 1: Token warna dan font

**Files:**
- Modify: `app/globals.css` (`:root`, `.dark`, `@theme inline`), `app/layout.tsx` (font, `viewport.themeColor`), `package.json`
- Test: `tests/contrast.test.ts` (sudah ada), `tests/landing-tokens.test.ts` (baru)

**Interfaces:**
- Produces: token CSS `--crystal` (+ `--color-crystal` di `@theme inline`); kelas Tailwind `font-head` (Hanken Grotesk) dan `font-serif-accent` (Instrument Serif miring); variabel `--font-head`, `--font-accent` di `<html>`.

- [ ] **Step 1:** Tulis `tests/landing-tokens.test.ts`: `it("crystal ada di terang dan gelap")` membaca `app/globals.css` dan menegaskan `:root` dan `.dark` masing-masing punya `--crystal:` berformat `#rrggbb`; `it("tema browser mengikuti bg")` menegaskan `themeColor` di `app/layout.tsx` memuat `#f7f7ee` dan `#14140d`.
- [ ] **Step 2:** Jalankan `npx vitest run tests/landing-tokens.test.ts`. Expected: FAIL.
- [ ] **Step 3:** `npm.cmd i -E @fontsource-variable/hanken-grotesk @fontsource/instrument-serif`; muat lewat `next/font/local` seperti Outfit (subset latin, `display: "swap"`, italic untuk serif). Ganti nilai token di `:root`/`.dark` sesuai Global Constraints, tambah `--crystal`, daftarkan `--font-head`, `--font-accent`. Biarkan `--font-display` (Outfit) untuk editor.
- [ ] **Step 4:** Jalankan `npx vitest run tests/contrast.test.ts tests/landing-tokens.test.ts`. Expected: PASS. Bila kontras gagal, setel token turunan (bukan tesnya).
- [ ] **Step 5:** Buka `/editor` dan `/` di dev server; pastikan editor terbaca di kedua tema (aksen kini biru). Commit: `feat(landing): token editorial gading dan crystal blue, font Hanken Grotesk`.

### Task 2: Pecah Landing jadi bab + isi bersama

**Files:**
- Create: `components/landing/content.ts`, `components/landing/Chapter.tsx`, `components/landing/Nav.tsx`, `components/landing/Footer.tsx`
- Modify: `components/landing/Landing.tsx` (hanya merakit)
- Test: `tests/landing-structure.test.tsx`

**Interfaces:**
- Produces: `content.ts` mengekspor `REPO`, `CTA_LABEL`, `STEPS`, `INSTALL` (dipindah apa adanya dari `Landing.tsx`) dan `CHAPTERS: ReadonlyArray<{ id: "peran" | "template" | "pasang"; no: "01" | "02" | "03"; title: string }>`; `Chapter({ id, no, title, children }): JSX.Element` merender `<section id aria-labelledby>` dengan nomor besar dan `<h2>`; `Nav()` (tanpa props) merender tautan `#id` untuk tiap `CHAPTERS` dan menandai bab aktif dengan `aria-current="true"` lewat ScrollTrigger.

- [ ] **Step 1:** Tes (mock `./Intro`, `./SmoothScroll`, `./LivePreview`, `../BubbleField` menjadi `null`): `it("nav punya tiga tautan bab bernomor")` mencari `link` ke `#peran`, `#template`, `#pasang`; `it("tiap bab punya h2 dan nomor")` mengecek `01`, `02`, `03` dan tiga heading level 2; `it("satu h1")`.
- [ ] **Step 2:** Jalankan; Expected: FAIL.
- [ ] **Step 3:** Pindahkan Nav, Footer, konstanta ke berkas baru; `Landing.tsx` hanya `<Intro/><SmoothScroll/><Nav/><main>...</main><Footer/>`. Bab lain tetap dulu berupa komponen lama dibungkus `Chapter` (diganti di Task 5-7). Judul bab: "Per peran", "Template", "Cara pasang".
- [ ] **Step 4:** `npx vitest run tests/landing-structure.test.tsx tests/no-dash.test.ts`. Expected: PASS.
- [ ] **Step 5:** Commit: `refactor(landing): pecah Landing jadi bab bernomor`.

### Task 3: Loading animasi baru

**Files:**
- Modify: `components/landing/Intro.tsx`, `app/globals.css` (hanya blok intro bila perlu)
- Test: `tests/landing-intro.test.tsx`

**Interfaces:**
- Consumes: `INTRO_KEY` dari `intro-boot.ts` (tidak berubah).
- Produces: `Intro()` tetap tanpa props, tetap mengekspor nama yang sama.

- [ ] **Step 1:** Tes dengan `document.documentElement.classList.add("intro-pending")`: `it("Escape melepas intro-pending dan menyimpan kunci sesi")`; `it("tombol Lewati intro bisa difokus dan menyelesaikan intro")`; `it("tanpa sessionStorage tidak melempar")` (stub `Storage.prototype.setItem` melempar, intro tetap melepas kelas). Mock `gsap` timeline hanya bila perlu agar `onComplete` bisa dipanggil sinkron.
- [ ] **Step 2:** Jalankan; Expected: FAIL pada tes yang belum cocok dengan perilaku baru (bila semua sudah lulus karena kode lama, lanjut ke Step 3 untuk perubahan visual saja).
- [ ] **Step 3:** Desain baru dalam satu timeline berlabel: tiga bubble masuk bergantian, nama produk dengan kata "Livechat" di Instrument Serif miring, garis crystal blue di bawahnya yang maju sesuai pemuatan NYATA (maju pelan sampai 85%, selesai ke 100% hanya setelah `document.fonts.ready` dan event `window load` keduanya terjadi; tanpa angka persen), lalu tirai naik (`yPercent: -100`). Total maksimal 2 detik; bila pemuatan nyata lebih lambat, garis tetap di 85% dan pengaman 6 detik berlaku. Tes tambahan: `it("garis tidak penuh sebelum load")`. Warna dari token baru (`bg`, `text`, `crystal` untuk bubble kanan). `Lewati intro` tetap tombol pertama di urutan fokus (DOM pertama).
- [ ] **Step 4:** `npx vitest run tests/landing-intro.test.tsx`; Expected: PASS. Lalu uji manual di dev server: kunjungan pertama memutar, reload di sesi sama tidak.
- [ ] **Step 5:** Commit: `feat(landing): loading animasi hitung 000-100 dan tirai`.

### Task 4: Render produk (gambar)

**Files:**
- Create: `e2e/render-landing.js`, `lib/landing-shots.ts`, `public/landing/*.webp` (keluaran), `components/landing/ProductShot.tsx`
- Modify: `package.json` (skrip `shots`)
- Test: `tests/landing-shots.test.ts`

**Interfaces:**
- Produces: `lib/landing-shots.ts`: `type ShotName = "hero" | \`tpl-${string}\``; `SHOTS: Record<string, { src: string; width: number; height: number }>` berisi `hero` dan satu `tpl-<id>` untuk tiap `TEMPLATES`; `ProductShot({ name, alt, className, priority }: { name: string; alt: string; className?: string; priority?: boolean }): JSX.Element` memakai `next/image` dengan `width`/`height` dari `SHOTS`.

- [ ] **Step 1:** Tes `tests/landing-shots.test.ts`: `it("tiap template punya shot")` (`TEMPLATES.map(t => "tpl-" + t.id)` semuanya ada di `SHOTS`); `it("berkas ada dan di bawah 120 KB")` (`fs.statSync(public + src)`); `it("dimensi manifes cocok sufiks")` hanya memeriksa `width > 0 && height > 0`.
- [ ] **Step 2:** Jalankan; Expected: FAIL (manifes belum ada).
- [ ] **Step 3:** `e2e/render-landing.js` (gaya `e2e/core.js`, `BASE_URL`): untuk tiap template buka `/editor?template=<id>`, jeda dan kirim pesan contoh (viewer, member, moderator, owner, Super Chat) lewat kontrol preview yang sudah ada, ambil gambar elemen iframe preview; untuk `hero` ambil `.hero-preview` dari `/` setelah intro lewat. Simpan WebP (kualitas 80, lebar maks 1280) ke `public/landing/` dan tulis ulang `lib/landing-shots.ts` hasil pengukuran. Skrip npm `"shots": "node e2e/render-landing.js"`.
- [ ] **Step 4:** Jalankan dev server (`npm.cmd run dev`) lalu `npm.cmd run shots`; lihat beberapa WebP hasilnya. Jalankan `npx vitest run tests/landing-shots.test.ts`; Expected: PASS.
- [ ] **Step 5:** Commit: `feat(landing): render produk WebP dan ProductShot`.

### Task 5: Hero + bab 01 Per peran

**Files:**
- Create: `components/landing/Hero.tsx`, `components/landing/RolesChapter.tsx`, `components/landing/ObsFrame.tsx`
- Modify: `components/landing/Landing.tsx`
- Test: `tests/landing-hero-roles.test.tsx`

**Interfaces:**
- Consumes: `ProductShot`, `Chapter`, `STEPS`, `LivePreview` (props tidak berubah), `SplitText`.
- Produces: `ObsFrame({ children, label }: { children: ReactNode; label: string }): JSX.Element` (bingkai bergaya jendela OBS: bar judul, titik, latar `backdrop-gameplay.webp`); `Hero()` dan `RolesChapter()` tanpa props.

- [ ] **Step 1:** Tes (mock LivePreview/Intro/SmoothScroll): `it("hero: h1 memuat 'chat live YouTube' dan satu CTA ke /editor")`; `it("hero: gambar produk punya alt dan width/height")`; `it("peran: enam langkah, aria-current berpindah saat state berubah")` bila bisa diuji, jika tidak cukup uji enam `li` dan teks `STEPS`.
- [ ] **Step 2:** Jalankan; Expected: FAIL.
- [ ] **Step 3:** Hero: judul sangat besar (Hanken Grotesk, `clamp`), satu kata aksen dalam Instrument Serif miring berwarna `accent`, satu render `hero` di dalam `ObsFrame`, satu baris "Gratis, tanpa akun" sebagai teks biasa (bukan pil/badge), tombol utama tanpa ikon panah, tanpa pil di atas judul. Judul tidak lagi dua kolom; render lebar di bawah judul. Masuk lewat timeline GSAP di dalam `gsap.matchMedia()` (hanya `no-preference`). RolesChapter: pertahankan logika preview menempel + ScrollTrigger `onToggle` yang sekarang, bungkus preview di `ObsFrame`, ganti kelas warna ke token baru.
- [ ] **Step 4:** `npx vitest run tests/landing-hero-roles.test.tsx`; Expected: PASS. Cek manual 1440 dan 360 di dua tema (Review Focus 3).
- [ ] **Step 5:** Commit: `feat(landing): hero editorial dan bab per peran`.

### Task 6: Bab 02 Template (pin horizontal)

**Files:**
- Create: `components/landing/TemplatesChapter.tsx`
- Modify: `components/landing/Landing.tsx`
- Test: `tests/landing-templates.test.tsx`

**Interfaces:**
- Consumes: `TEMPLATES`, `ProductShot`, `Chapter`.
- Produces: `TemplatesChapter()` tanpa props.

- [ ] **Step 1:** Tes: `it("satu kartu per template dengan tautan /editor?template=<id>")`; `it("kartu berisi gambar, nama, tagline")`; `it("tanpa gerak minimal tidak ada pin: kontainer tetap overflow-x-auto")` dengan `matchMedia` distub `prefers-reduced-motion: reduce`.
- [ ] **Step 2:** Jalankan; Expected: FAIL.
- [ ] **Step 3:** Kelompokkan per keluarga gaya (Glass, VTuber/pastel, Editorial/retro, Esports/gaming, Netral; pemetaan id ke keluarga disimpan di `components/landing/content.ts` sebagai `TEMPLATE_FAMILIES`, dari daftar di README), tiap kelompok dengan label dan satu baris deskripsi, ukuran kartu berbeda antar kelompok (bukan 16 kartu kembar). Kartu: gambar `tpl-<id>`, nama, tagline dua baris, tautan teks "Pakai template ini", tanpa panah dekoratif. Di dalam `gsap.matchMedia()`: `(min-width: 1024px) and (prefers-reduced-motion: no-preference)` mem-pin bab dan menggeser daftar horizontal dengan `ScrollTrigger` (`scrub: 0.6`, `end` dihitung dari `scrollWidth - clientWidth`, `invalidateOnRefresh: true`); selain itu daftar tetap `overflow-x-auto snap-x` native. Revert otomatis oleh `matchMedia`.
- [ ] **Step 4:** `npx vitest run tests/landing-templates.test.tsx`; Expected: PASS. Manual: gulir penuh di 1440; geser jari di 360.
- [ ] **Step 5:** Commit: `feat(landing): bab template dengan pin horizontal`.

### Task 7: Bab 03 Pasang, Kenapa, penutup

**Files:**
- Create: `components/landing/InstallChapter.tsx`, `components/landing/Why.tsx`, `components/landing/Closing.tsx`, `components/landing/InstallArt.tsx`
- Modify: `components/landing/Landing.tsx` (hapus sisa komponen lama)
- Test: `tests/landing-install.test.tsx`

**Interfaces:**
- Produces: `InstallArt({ step }: { step: 0 | 1 | 2 | 3 }): JSX.Element` (SVG sederhana per langkah, `aria-hidden`, warna dari token); `InstallChapter()`, `Why()`, `Closing()` tanpa props.

- [ ] **Step 1:** Tes: `it("empat langkah pasang berurutan dengan judul dari INSTALL")`; `it("ilustrasi aria-hidden")`; `it("penutup punya satu CTA ke /editor")`.
- [ ] **Step 2:** Jalankan; Expected: FAIL.
- [ ] **Step 3:** Empat langkah sebagai daftar bernomor besar (bukan kartu kembar, bukan bulatan berikon): angka berukuran tipografi besar, `InstallArt` berukuran berbeda per langkah sesuai bobotnya (langkah 3 dan 4 paling besar karena paling sering salah); `Why` tetap memakai `ScrollReveal` dengan teks yang sama, tipografi baru; `Closing` judul besar + CTA. Hapus kode mati dari `Landing.tsx` dan `BubbleField` bila tidak dipakai lagi di landing (jangan hapus berkasnya jika editor memakainya).
- [ ] **Step 4:** `npx vitest run tests/landing-install.test.tsx`; Expected: PASS.
- [ ] **Step 5:** Commit: `feat(landing): bab pasang, pernyataan, penutup`.

### Task 8: Verifikasi akhir

**Files:** perbaikan sesuai temuan.

- [ ] **Step 1:** `npm.cmd run check` (typecheck, lint, test, build). Expected: lulus semua.
- [ ] **Step 2:** `npm.cmd run build && npm.cmd run start`; tangkapan layar `/` di 360, 768, 1440 terang dan gelap dengan Playwright; lihat hasilnya satu per satu (kontras, luapan, bubble berpotongan).
- [ ] **Step 3:** Tes manual Review Focus 1, 2, 5 (reduced motion lewat emulasi, `sessionStorage` diblokir lewat devtools, Tab + klik nav). Jalankan `e2e/core.js` dan `e2e/mobile.js`; Expected: lulus (editor tidak rusak).
- [ ] **Step 4:** Lighthouse mobile pada `/`: catat skor kinerja/aksesibilitas dan CLS; CLS target di bawah 0.1.
- [ ] **Step 4b: Delivery Gate antislop.** Tulis `.superpowers/sdd/2026-12-18-landing-redesign/delivery-gate.md`: laporan PASS/FAIL per butir Blok 1 sampai 4 skill antislop (path `C:\Users\yeet\.claude\skills\antislop\SKILL.md`) plus `antislop-copywriting` dan `antislop-ui` checklist, tiap PASS dengan bukti (berkas:baris atau hasil klik per elemen sesuai R-35). Ada FAIL berarti perbaiki dulu, jangan lanjut.
- [ ] **Step 5:** Perbarui `README.md` (bagian demo/fitur bila teksnya berubah) dan commit: `chore(landing): verifikasi akhir redesign`. Jangan push atau deploy tanpa persetujuan pemilik.

---

Self-review: tiap bagian spec punya tugas (token T1, struktur T2, loading T3, gambar T4, hero/peran T5, template/pin T6, pasang/penutup T7, aksesibilitas dan cek T8; Lenis tidak diubah). Nama `ProductShot`, `ObsFrame`, `Chapter`, `CHAPTERS`, `SHOTS` konsisten antar tugas.
