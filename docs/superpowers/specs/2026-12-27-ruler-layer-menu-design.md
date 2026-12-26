# Penggaris ala Canva dan menu layer: rancangan

Disetujui pemilik 2026-12-27.

## Tujuan
Saat mendesain live chat, pengguna bisa mengukur dan meluruskan dengan penggaris seperti di Canva, dan mengatur urutan layer lewat klik kanan serta seret di sidebar, tanpa bingung.

## Cakupan

### Penggaris
- Penggaris atas dan kiri berada di luar canvas (tidak menutupi chat), aktif sejak awal. Toggle "Penggaris dan koordinat" di panel Panduan tetap ada untuk mematikannya; pilihan itu diingat di browser.
- Menarik dari penggaris membuat garis panduan. Garis bisa digeser, dan dihapus dengan menariknya kembali ke penggaris.
- Gambar yang digeser menempel ke garis panduan dengan keenam tepi dan tengahnya (tepi kiri, tengah, tepi kanan; atas, tengah, bawah); saat diubah ukurannya hanya tepi kanan yang menempel. Garis panduan menang atas snap grid.
- Selama menggeser gambar, jarak px ke keempat tepi canvas tampil.
- Keyboard: penggaris bisa difokus dan Enter membuat garis di tengah; garis bisa difokus, digeser dengan panah (Shift = 10 px), dihapus dengan Delete.

### Menu layer
- Klik kanan gambar panel, di canvas atau di daftar sidebar: Ke depan panel, Ke belakang panel, Naik, Turun, Duplikat, Hapus. Aksi yang tidak bisa dilakukan tampil nonaktif (dua gambar per lapisan, batas total unggahan).
- Klik kanan bagian pesan (Nama, Badge, Waktu, Pesan): Naik, Turun, dan Sembunyikan atau Tampilkan untuk Waktu dan Badge.
- Sidebar Layers mendapat daftar "Gambar panel" berurutan dari paling depan. Baris bisa diseret (dengan mouse dari mana saja di baris, dengan sentuhan dari ikon titik), termasuk melewati pembatas "Pesan chat" untuk pindah depan atau belakang.
- Menu juga dibuka lewat tombol titik tiga di baris, Shift+F10, atau tekan lama di canvas pada layar sentuh.

## Batas dan keputusan
- Garis panduan dan toggle penggaris disimpan di localStorage browser. Tidak ikut desain, CSS OBS, atau link berbagi.
- Di layar lebar di bawah 768px penggaris dan garis disembunyikan; ruang sudah habis.
- Gambar tetap tidak bisa dibebaskan di luar model yang ada: posisi disimpan sebagai anchor dan offset, jadi presisi snap mengikuti pembulatan px desain.
- CSS ekspor tidak berubah. Golden CSS tidak boleh berubah.
- Tanpa dependensi baru.

## Pendekatan
1. Penggaris dan garis digambar sendiri di komponen React di sekitar iframe; snap dikirim ke gizmo di dalam iframe lewat postMessage (dipilih: menyambung dengan mekanisme yang sudah ada dan tetap benar di bawah skala canvas).
2. Library guides siap pakai: lebih cepat di awal, tetapi harus disesuaikan dengan skala canvas dan menambah dependensi (ditolak).
3. Semua digambar di dalam iframe: teks penggaris ikut mengecil dan tidak terbaca (ditolak).

## Belum bisa dibuktikan
Sentuhan di HP fisik dan iOS Safari; hanya emulasi di Edge.
