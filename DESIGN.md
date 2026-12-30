# DESIGN.md

Rancangan lengkap (satu file HTML yang bisa diklik): `design/redesign-titip-makan.html`.

## Arahan pemilik produk

Ditranskrip dari permintaan pemilik:

- Sederhana saja. UI jelas dan mudah digunakan.
- Panduan UX: 10 Usability Heuristics dari Nielsen Norman Group (https://www.nngroup.com/articles/ten-usability-heuristics).
- Cocok untuk semua usia, termasuk lansia dan anak muda, dengan micro interaction.
- Tema terang dengan identitas baru. Warna dari gambar contoh pemilik, kuningnya tetap, tanpa ungu.
- Tanpa motif rantang; biasa saja. Beranda tidak menampilkan daftar orang yang menitip.
- Satu ukuran huruf yang kecil, tanpa pilihan ukuran.
- Satuan ditulis "x Item", bukan "x porsi".
- Tombol aksi memakai ikon. Tombol admin di kepala sesi hanya ikon.
- "Kirim ke WhatsApp" hanya untuk admin, dan tidak ada di halaman tanda terima.
- Kepala halaman tidak boleh polos.
- Form login di tengah.
- Pencarian dan pilihan jenis menu menempel di atas saat digulir.
- Halaman detail sesi menampilkan hitung mundur ke batas pesan.
- Kalau ada QRIS, sediakan tombol "Unduh QR".

Dial: ENERGY 2 / RHYTHM 1 / MOTION 2.

## Keputusan desain dan alasannya

| Keputusan | Alasan |
|---|---|
| Tema terang saja, tanpa tombol ganti tema | Pilihan pemilik; kontras teks gelap di latar terang paling mudah dibaca lansia. |
| Palet: latar `#f4f6f3`, mint, hijau tua, dan kuning | Dari gambar contoh pemilik. Nilai lengkapnya ada di `web/src/app/globals.css`. |
| Kuning hanya untuk satu aksi utama per layar | Orang langsung tahu tombol mana yang ditekan berikutnya. |
| Merah hanya untuk kesalahan dan aksi yang menghapus | Warna status harus berarti; selalu disertai ikon atau teks. |
| Hanken Grotesk untuk judul dan teks, dasar 16px, teks kecil 14,4px | Satu keluarga huruf cukup; bentuk hurufnya jelas di ukuran kecil. |
| Blok mint di kepala halaman dengan piring samar | Memberi identitas tanpa menyaingi isi. |
| Ikon Lucide, selalu bersama teks | Ikon mempercepat pengenalan. Pengecualian: tombol admin di kepala sesi, yang punya tooltip dan nama untuk pembaca layar. |
| Dialog muncul dari bawah di HP, di tengah pada layar lebar | Tombolnya dekat jempol. |
| Bar bawah di HP, panel samping mulai 960px | Total selalu terlihat saat memilih menu atau membayar. |
| Pesan kesalahan di kolom yang salah, lalu layar menuju ke sana | Tidak perlu mencari apa yang kurang. |
| Tanda terima seperti struk dengan cap "Lunas" | Titipan makan berujung pada tagihan; ini tanda jelas bahwa urusannya selesai. |
| Semua tombol dan input minimal 44px | Target sentuh di HP (R-03). |
| Animasi singkat hanya sebagai tanggapan aksi; mati bila perangkat meminta gerak dikurangi | Angka bergulir, baris baru disorot, struk tercetak. Tidak ada animasi yang berputar terus (R-19), kecuali penanda sedang memuat. Angka hitung mundur berganti tanpa animasi supaya tidak mengganggu. |
| Ikon aplikasi: alat makan putih di atas kotak hijau (`web/src/app/icon.svg`) | Sama dengan logo di kepala halaman. |
