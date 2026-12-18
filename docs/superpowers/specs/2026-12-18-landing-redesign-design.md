# Redesign home page Lazycustom Livechat (2026-12-18)

Status: menunggu persetujuan pemilik. Belum ada kode yang diubah.

## Maksud
Home page sekarang dinilai pemilik "jelek dan slop": tata letak, warna, dan gambar kurang. Tujuan: halaman perkenalan yang
terasa dirancang, bukan template, dengan gaya editorial seperti Shopify Editions Winter '26
(https://www.shopify.com/editions/winter2026), tanpa menyalin aset atau font berlisensinya. Pengunjung harus paham dalam
satu layar: ini generator CSS chat YouTube untuk OBS, gratis, tanpa akun.

## Keputusan pemilik (2026-12-18)
- Arah: editorial ala Editions (opsi 1). Hot pink diganti **crystal blue**.
- Gambar: render produk sendiri dari template asli, bukan gambar AI.
- Rust: "backend Rust bila bisa". Lihat Non-tujuan.
- Skill/alat yang diminta: GSAP, Lenis, graphify, referensi desain via agent-reach.

## Hasil riset referensi (dibaca dari HTML/CSS Editions, bukan ditebak)
- Palet: latar `#f7f7ee`, teks `#292919`, garis `#dcdcd0`, teks redup `#909083`; aksen hemat.
- Font Editions (Neue Montreal, HW Cigars, Imperial Script) berlisensi: **tidak dipakai**.
- Struktur: tanpa hero banner generik; bab bernomor, nav kategori menempel, kartu berpola sama (media, judul, 2 kalimat, tautan).
- Lenis dipakai. Detail animasi loading/ScrollTrigger tidak terbaca dari sumber.
- Pesaing live chat CSS (ChatTheme Studio, StreamChat Studio, OverlayCast) bergaya pastel kawaii/HUD/glass dan semuanya
  terlihat sama: ruang untuk tampil beda lewat gaya editorial.

## Tujuan
1. Palet baru: gading hangat + hitam zaitun + satu aksen crystal blue (mode terang dan gelap).
2. Tipografi besar bergaya editorial, bab bernomor (01 Peran, 02 Template, 03 Pasang), nav menempel dengan penanda bab aktif.
3. Setiap bab punya gambar kuat: render produk besar (mockup OBS di atas latar gameplay/tekstur), bukan satu kotak simulasi di mana-mana.
4. Loading animasi baru (GSAP) dengan identitas yang sama; tetap sekali per sesi, bisa dilewati, mati untuk gerak minimal.
5. Lenis + ScrollTrigger tetap satu ticker; reveal per bab, satu bagian dipin (template digulir horizontal).
6. Isi dan fungsi tidak berubah: tautan ke `/editor`, templat, langkah pasang OBS.

## Non-tujuan dan anti-tujuan
- Editor (`/editor`) tidak disentuh, selain token warna bersama (aksen berubah di sana juga karena satu set token).
- Tidak menyalin teks, gambar, atau font Editions. Tidak ada gambar AI (tanpa biaya kredit).
- Tidak menambah dependensi animasi baru (GSAP, Lenis, ScrollTrigger sudah ada).
- **Rust: tidak dipakai di fase ini.** Produk ini murni klien (README: tanpa server, tanpa akun) dan landing tidak butuh
  backend; Rust yang dipaksakan hanya tempelan. Kandidat yang masuk akal nanti (proyek terpisah, minta persetujuan):
  layanan axum untuk tautan desain yang bisa dibagikan.
- Gagal bila: terlihat generik lagi, kontras teks di bawah 4.5:1, intro menghalangi kunjungan kedua, atau layout bergeser saat font dimuat.

## Pendekatan yang dipertimbangkan
- A. Editorial ala Editions, aksen tunggal (dipilih pemilik, dengan aksen crystal blue). Beda dari pesaing, paling banyak kerja.
- B. Struktur Editions, palet ungu-pink lama: ditolak, masih terasa generik.
- C. Gelap sinematik: ditolak, menjauh dari referensi.

## Desain (pilihan saya, bisa dikoreksi)
- Token (`app/globals.css`): terang `bg #f7f7ee`, `surface #fffffa`, `text #292919`, `line #dcdcd0`, `accent #0a6ea8` (teks/tautan,
  kontras ~4.8:1) dan `accent-fill #57c1f0` (isian, teks di atasnya hitam zaitun). Gelap: `bg #14140d`, `text #f7f7ee`, `accent #7fd6ff`.
  `themeColor` di layout ikut diubah.
- Font (gratis): Hanken Grotesk variabel untuk teks dan judul (rapat, besar), Instrument Serif miring untuk kata aksen di judul.
  Menggantikan Outfit di landing; lewat `next/font/local` supaya tanpa pergeseran layout.
- Struktur halaman: Nav menempel dengan tautan bab bernomor, Hero bertipografi besar (judul + satu render produk lebar),
  bab 01 Peran (render per peran, preview menempel seperti sekarang), pernyataan "Kenapa", bab 02 Template (pin horizontal,
  kartu seragam: render, nama, dua kalimat, tautan), bab 03 Pasang (4 langkah dengan gambar kecil), penutup, footer.
- Gambar: tangkapan dari komponen `LivePreview` dengan template asli, disimpan WebP di `public/landing/`, ditambah
  latar `backdrop-gameplay.webp` yang sudah ada dan ilustrasi SVG sederhana untuk langkah pasang. Pembuatannya lewat skrip
  tunggal yang bisa dijalankan ulang (e2e Playwright yang sudah ada di repo).
- Loading: penghitung 000 sampai 100 + tiga bubble masuk, lalu tirai naik. Kunci sesi `INTRO_KEY` dan pengaman 6 detik dipertahankan.
- Aksesibilitas: `prefers-reduced-motion` mematikan intro dan reveal; fokus terlihat; target sentuh 44px.

## Diserahkan ke pembangun
Ukuran render, jumlah bab bernomor tepat, detail easing, nama berkas gambar, dan penyesuaian token di editor agar tidak rusak.

## Yang perlu dicek setelah dibangun
`npm run check` (typecheck, lint, test, build), tangkapan layar 360/768/1440 terang dan gelap, Lighthouse, kontras, dan
kunjungan kedua tanpa intro.
