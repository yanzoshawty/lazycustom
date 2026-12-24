# Redesign home page Lazycustom Livechat (2026-12-18)

Status: Disetujui pemilik 2026-12-18; diimplementasikan di branch redesign-landing.

## Maksud
Home page sekarang dinilai pemilik "jelek dan slop": tata letak, warna, dan gambar kurang. Tujuan: halaman perkenalan yang
terasa dirancang, bukan template, dengan gaya editorial seperti Shopify Editions Winter '26
(https://www.shopify.com/editions/winter2026), tanpa menyalin aset atau font berlisensinya. Pengunjung harus paham dalam
satu layar: ini generator CSS chat YouTube untuk OBS, gratis, tanpa akun.

## Keputusan pemilik (2026-12-18)
- Arah: editorial ala Editions (opsi 1). Hot pink diganti **crystal blue**.
- Gambar produk: render dari template asli. Lukisan latar dan tiga tokoh (keputusan pemilik 2026-12-24) dibuat pemilik dengan Gemini dari prompt cat minyak; itu gambar buatan AI, bukan karya tangan. Dibuat sendiri oleh pemilik, bukan dari aset pihak lain.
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
- Tidak menyalin teks, gambar, atau font Editions. Gambar AI hanya yang dibuat pemilik dengan Gemini (lukisan latar dan tiga tokoh, lihat Keputusan pemilik); tidak ada generator gambar berbayar di build.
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
  ilustrasi SVG bergerak buatan sendiri (tokoh bergaya abad pertengahan) di hero, bab Peran, bab Template, bab Pasang dan
  penutup. Tidak ada latar foto: `backdrop-gameplay.webp` tidak dipakai di tampilan (berkas tetap ada, milik pemilik). Panggung editor dan bingkai OBS memakai PNG papan catur transparan (`public/checker-tile.png`, kelas `.obs-grid`, dasar gelap tetap) sebagai penanda latar chat transparan; CSS keluaran OBS tidak memuatnya.
  Pembuatan tangkapan lewat skrip tunggal yang bisa dijalankan ulang (`npm run shots`, e2e Playwright di repo).
- Loading: tiga bubble masuk, nama produk, garis crystal blue yang maju sesuai pemuatan nyata (`document.fonts.ready` dan
  event `load`, bukan hitungan palsu), lalu tirai naik. Maksimal 2 detik. Kunci sesi `INTRO_KEY` dan pengaman 6 detik dipertahankan.

## Arah desain dan antislop (ditambahkan 2026-12-18 atas permintaan pemilik: "tulisan dan desain jangan slop")
Mode antislop: selama pengerjaan, ditambah Delivery Gate dengan laporan PASS/FAIL di Task 8.
Design Read: halaman perkenalan alat streamer, untuk streamer dan VTuber Indonesia, bahasa visual editorial hangat,
dial **ENERGY 3 / RHYTHM 3 / MOTION 3** (MOTION semula 2, naik atas permintaan pemilik).
- Motif identitas (satu, diulang): sudut bubble chat (kiri bawah kecil) pada gambar produk, tombol utama, dan nomor bab. Bukan klon Editions:
  yang dipinjam hanya struktur bab dan kecepatan baca, bukan font, aset, atau layout persisnya (R-30).
- Satu aksen: crystal blue hanya di tombol utama, penanda bab aktif, garis loading, dan satu kata di judul. Selebihnya gading dan zaitun (R-29).
- Tanpa: bento grid, blok "3 langkah" bulat, pil di atas H1, glow, glass, panah dekoratif di tombol, emoji, statistik atau testimoni karangan,
  FAQ, bar "Trusted by", nav ke halaman yang tidak ada (R-05, R-08, R-09, R-10, R-13, R-17, R-18, R-24, R-28).
- Irama bab sengaja berbeda: hero tipografi penuh, bab Peran dua kolom dengan preview menempel, bab Template dikelompokkan per keluarga gaya
  (bukan deretan kartu kembar; 9 template, ukuran kartu beda per keluarga), bab Pasang berupa daftar bernomor besar dengan gambar yang ukurannya berbeda, penutup satu kalimat.
- Teks: Bahasa Indonesia, konkret, subjek manusia ("kamu", "kami"), tanpa kata sakti (revolusioner, mulus, canggih), tanpa em dash,
  tanpa pola "bukan cuma X, tapi Y", CTA spesifik ("Buka editor", "Pakai template ini").

## Alasan keputusan (R-31)
| Keputusan | Alasan satu baris |
|---|---|
| Gading hangat + zaitun | Terbaca nyaman lama, dan tidak sama dengan pesaing yang pastel atau neon |
| Crystal blue sebagai aksen tunggal | Pilihan pemilik; dingin dan kontras terhadap gading, sekaligus tetap terbaca di gelap |
| Hanken Grotesk + Instrument Serif miring | Grotesk rapat untuk judul besar; serif miring memberi satu suara manusia pada satu kata |
| Bab bernomor | Pengunjung memindai: tiga hal yang perlu diketahui sebelum membuka editor |
| Render produk asli, ditambah ilustrasi buatan sendiri | Render menjadi bukti tampilan chat; ilustrasi bergerak hanya mengisi irama bab (diputuskan di Tugas 9, lihat di bawah) |
| Template per keluarga gaya | Memilih gaya adalah keputusan pertama pengguna; 9 kartu sama rata menyembunyikannya (R-14) |
| Garis loading sesuai pemuatan nyata | Penghitung persen palsu berbohong soal kemajuan (R-17, R-38) |
- Aksesibilitas: `prefers-reduced-motion` mematikan intro dan reveal; fokus terlihat; target sentuh 44px.

## Perubahan setelah persetujuan
Dibuat atas permintaan pemilik setelah rancangan di atas disetujui.
- **Tugas 9**: latar foto orang dihapus dari tampilan; gambar bergerak ala referensi Shopify (muncul dan bergeser saat masuk
  layar); lima ilustrasi SVG asli bergerak (hero, Peran, Template, Pasang, penutup) menggantikan ilustrasi statis.
- **Tugas 10**: 16 template lama diganti 9 template berstruktur beda (Tab Nama, Jendela, Terminal Log, Jam Besar, Maskot,
  Kertas Tempel, Tiket, Komik, Polos), palet 2 sampai 3 warna dan satu aksen dijaga tes. Hanya `?template=` yang memetakan
  id lama ke template terdekat; desain tersimpan dan tautan Share lama tetap terbuka dengan gaya lamanya sebagai desain custom.
- **Tugas 11**: lima art memakai tokoh bergaya abad pertengahan buatan sendiri, dan geraknya mengikuti scroll (scrub, hanya
  transform, mundur saat scroll naik) selain gerak sekali jalan di hero. Tanpa animasi atau tanpa JS, DOM adalah keadaan akhir utuh.
- **Tugas 12**: panggung editor dan bingkai OBS memakai papan catur transparan sebagai tanda latar chat transparan (pilihan
  Backdrop dihapus); di template Jendela, `#1` duduk di title bar tepat di samping nama.
- **Tugas 13**: art menjadi ilustrasi SVG berlapis dengan palet situs (crystal blue), tokoh digerakkan rig (diam, ikut pointer,
  ikut scroll) hanya saat terlihat; landing dijaga tetap tanpa zod oleh tes.
- **Tugas 15**: art Maskot menjadi empat keluarga (kucing, merpati pos, kepiting pertapa, tokek), masing-masing empat peran.
- **Tugas 25 (2026-12-24)**: semua maskot dan karakter dihapus (herald 3D, tokoh 2D landing, 16 maskot editor; `three` dilepas).
  Dekorasi `art` lama tetap terbaca tetapi tidak digambar; template `mascot` menjadi "Kartu Krem". Ikon baru, dan lima slot
  lukisan latar opsional (public/landing/painted).
- **Tugas 23**: kerangka YouTube (banner, pin, poll, toast, pesan sistem) selalu disembunyikan di CSS ekspor, tanpa tombol.
- **Tugas 26 (2026-12-24)**: lima lukisan latar bab dan tiga tokoh (yeet, moderator, owner), semuanya buatan pemilik dengan Gemini
  dari prompt cat minyak. Sumber PNG di art-source/painted (tidak ikut git), `scripts/painted.mjs` menghasilkan WebP di
  public/landing/painted. Scrim gradien di lg ke atas, diukur pada piksel lukisan nyata (tests/landing-painted.test.tsx).
- **Tugas 19**: lencana peran bergaya YouTube di preview, jarak lencana ke nama paling jauh 0.3em, dan di kerangka grid
  lencana ikut nama bila kolomnya bersebelahan.
- Karena Tugas 10, 12, 15 dan 19, non-tujuan "Editor tidak disentuh" tidak lagi berlaku penuh: template, panggung, dan
  lencana di editor ikut berubah. Alur dan fitur editor tetap sama.

## Diserahkan ke pembangun
Ukuran render, jumlah bab bernomor tepat, detail easing, nama berkas gambar, dan penyesuaian token di editor agar tidak rusak.

## Yang perlu dicek setelah dibangun
`npm run check` (typecheck, lint, test, build), tangkapan layar 360/768/1440 terang dan gelap, Lighthouse, kontras, dan
kunjungan kedua tanpa intro.
