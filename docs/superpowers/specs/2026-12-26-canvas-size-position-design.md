# Canvas: ukuran Browser Source, posisi chat, edit satu pesan

Tanggal: 2026-12-26. Status: menunggu persetujuan pemilik. Cabang: `polish-round2`.

## Maksud dan alasan

Tata letak yang diatur streamer di canvas hanya benar kalau Browser Source di OBS berukuran sama dengan canvas. Sekarang canvas selalu potret, pilihan lebar S/M/L (320/400/520) tidak terhubung ke `row.refWidth`, tinggi tidak ada di mana pun, dan simulasi chat yang terus berjalan mengganggu saat mengedit satu bubble.

## Tujuan

- Ukuran canvas (lebar x tinggi) tersimpan di desain, ikut link Share, ekspor JSON, dan penyimpanan lokal.
- Pilihan ukuran: Potret 1080x1920, Persegi 1080x1080, Lanskap 1920x1080, dan Kustom.
- Preview memakai bentuk persis itu. Grid, snap, dan penggaris memakai piksel canvas.
- Langkah "Tambah Browser Source" menulis ukurannya.
- Posisi chat di dalam canvas: horizontal (kiri, tengah, kanan) dan vertikal (atas, tengah, bawah), tercermin di CSS ekspor.
- Saat mengedit satu segmen, canvas hanya menampilkan satu pesan peran itu. Tidak ada simulasi berjalan.

## Bukan tujuan

- Tidak mengubah cara chat berskala: semua px tetap dikonversi ke `vw` terhadap `row.refWidth`, jadi tampilan proporsional sama di lebar berapa pun.
- Tidak ada beberapa chat atau beberapa kolom, tidak ada desain berbeda per ukuran, tidak ada rotasi canvas, tidak ada template baru.

## Anti-tujuan (dianggap gagal walau teknisnya jalan)

- Desain atau link Share lama gagal dibuka, atau tampilannya berubah.
- Desain dengan posisi bawaan (kiri, bawah) menghasilkan CSS ekspor yang berbeda dari sekarang.
- Kontrol posisi vertikal tampil tetapi tidak bekerja di OBS sungguhan.

## Batasan

- `DESIGN_VERSION` tetap 2. Field baru memakai nilai bawaan skema, jadi desain lama terbaca dan tampil sama.
- Link Share tetap di bawah batas 12.000 karakter terkode (field baru menambah puluhan byte).
- Tidak ada tanda pisah panjang atau emoji di `app/ components/ lib/`.
- Selektor CSS ekspor hanya dari `SEL`.

## Pendekatan yang dipertimbangkan

- **A:** tambah `canvas` lebar x tinggi di desain. Memberi ukuran dan petunjuk pasang yang tepat, tidak ada migrasi karena `refWidth` tidak diubah.
- **A + B (dipilih pemilik):** A ditambah kontrol posisi chat di dalam canvas. Berguna untuk Lanskap, tetapi CSS ekspor ikut berubah dan harus dites di OBS.
- **C:** ukuran hanya untuk area edit, tidak tersimpan. Ditolak pemilik.

## Rancangan

**Model** (`lib/design/model.ts`, bawaan di skema, sehingga desain lama terbaca):
- `canvas: { preset: "portrait" | "square" | "landscape" | "custom", width: int 200..3840, height: int 100..3840 }`, bawaan Potret 1080x1920.
- `position: { h: "left" | "center" | "right", v: "top" | "center" | "bottom" }`, bawaan `{ h: "left", v: "bottom" }`, yaitu perilaku sekarang.
- `row.align` dan `row.maxWidth` tidak berubah. `position.h` menempatkan kolom chat di canvas saat `maxWidth` di bawah 100.
- Ganti preset ke Lanskap: bila `row.maxWidth` masih 100, ubah ke 40. Ganti ke Potret atau Persegi: bila 40, kembalikan ke 100. Nilai lain tidak disentuh.

**Preview** (`components/Stage.tsx`, `lib/design/preview-doc.ts`):
- Iframe dirender pada ukuran canvas yang sebenarnya, lalu diperkecil dengan transform agar muat. Karena itu `vw` di dalam iframe sama dengan di OBS.
- Pilihan S/M/L dan kontrol simulasi (Play, Pause, kecepatan, Restart, Clear) dihapus.
- Pesan baru `show` (jenis peran) mengosongkan daftar dan menampilkan satu pesan contoh peran itu, tanpa timer. Tombol "Ulangi masuk" menampilkan ulang pesan agar animasi masuk terlihat.
- Mode simulasi `live` dihapus dari `preview-doc.ts` bila tidak ada pemakai lain (LivePreview di landing memakai mode lain).
- Panel "Canvas" baru (seperti panel Panduan): pilihan ukuran, dua kolom angka untuk Kustom (ditahan ke batas di atas), dan pemilih posisi 3x3.

**CSS ekspor** (`lib/design/css.ts`): bila posisi bawaan, tidak ada yang ditambahkan. Horizontal tengah atau kanan: margin otomatis pada baris chat. Vertikal atas atau tengah: perataan daftar item YouTube. Selektor vertikal bergantung pada struktur DOM YouTube yang belum diverifikasi.

**Petunjuk pasang** (`components/ExportPanel.tsx`): langkah 3 menyebut "Lebar 1080, Tinggi 1920" sesuai canvas. Hint `refWidth` di Inspector ditulis ulang: angka px dihitung pada lebar itu, chat mengikuti lebar canvas.

**Tes:** model (bawaan, batas, desain lama), CSS (posisi bawaan identik dengan sekarang, tiap posisi menghasilkan aturan yang diharapkan), Share (putar balik dan ukuran), Stage (ganti preset, batas kustom, satu pesan tanpa timer), dan e2e `canvas`, `core`, `more` yang masih memakai S/M/L serta kontrol simulasi diperbarui.

## Keputusan yang saya ambil sendiri (periksa)

1. Bawaan desain lama dan baru: Potret 1080x1920.
2. Lanskap otomatis menyarankan lebar baris 40%, hanya bila nilainya masih 100.
3. Simulasi dihapus seluruhnya, bukan disembunyikan. Tombol "Ulangi masuk" menggantikan Restart.
4. Batas Kustom: lebar 200 sampai 3840, tinggi 100 sampai 3840.
5. Pemilih posisi berbentuk kisi 3x3.
6. Angka grid, penggaris, dan koordinat memakai piksel canvas, bukan piksel layar.

## Risiko dan yang belum diverifikasi

- Posisi vertikal di OBS: belum dites. Bila tidak bekerja di Browser Source sungguhan, kontrol vertikal dibuang dan yang dikirim hanya horizontal dan bawah.
- Memperkecil iframe dengan transform: pemetaan koordinat gizmo (geser dan ubah ukuran gambar) belum dites. Bila meleset, ukuran preview dibatasi agar tanpa skala di layar besar.
- Lebar selain 400 di OBS: perilaku `vw` di OBS belum dites langsung.

## Diserahkan ke pembangun

Ukuran dan tampilan kontrol, teks label, tampilan kisi posisi, urutan tugas, dan nama berkas tes.

## Perubahan setelah persetujuan (2026-12-26)

1. **Posisi horizontal tidak jadi field baru.** `row.align` sudah mengatur kolom chat kiri atau kanan, jadi diperluas dengan `center`. Dua field untuk hal yang sama akan saling bertentangan dan membuat CSS desain lama berubah. Posisi vertikal disimpan di `canvas.vertical`. Bagi pemilik tidak ada bedanya: tetap kisi 3x3.
2. **Simulasi chat tidak dihapus, dipindah.** Permintaan pemilik: bila OBS bisa dipakai untuk simulasi live chat, tambahkan fiturnya. Mode simulator di `preview-doc.ts` menjadi mode `sim` dan disajikan di `/simulasi`. Halaman itu dipasang sebagai URL Browser Source di OBS, lalu CSS ekspor ditempel di Custom CSS, sehingga CSS bisa diuji di OBS tanpa menunggu sedang live. Editor tetap satu pesan.
3. **Batas halaman simulasi:** halaman memakai DOM tiruan chat YouTube (sama dengan preview), jadi ia menguji ukuran Browser Source, skala, dan posisi horizontal, tetapi tidak membuktikan posisi vertikal di chat YouTube asli. Itu tetap perlu tes di live sungguhan.
4. Mengganti ukuran canvas tidak mengubah `templateId` menjadi `custom`, kecuali preset ikut mengubah `row.maxWidth`.
5. **Batas bawah `row.maxWidth` di skema dan slider kini 40** (dulu 50), karena preset Lanskap menulis 40. Sebelum ini desain lanskap yang disimpan gagal dibaca saat halaman dimuat ulang.
6. **Lanskap juga mengganti `row.refWidth`** 400 menjadi 1000 (dan sebaliknya), dengan aturan pasangan yang sama seperti `maxWidth`. Tanpa ini huruf menjadi 96 px di canvas 1920. Mengetik 1920x1080 di Kustom memakai aturan yang sama.
7. **Kartu Super Chat, Membership, dan Sticker mengikuti `maxWidth` dan `align`** hanya bila canvas bukan potret, posisi vertikal bukan bawah, atau rata tengah, supaya CSS desain lama tidak berubah.
8. **Di bawah 1280px preview di-zoom ke pesan**, bisa digeser, dengan tombol "Lihat semua".
