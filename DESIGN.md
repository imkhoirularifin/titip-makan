# DESIGN.md

## Arahan pemilik produk

Ditranskrip dari jawaban pemilik:

- Sederhana saja. UI jelas dan mudah digunakan.
- Panduan UX: 10 Usability Heuristics dari Nielsen Norman Group (https://www.nngroup.com/articles/ten-usability-heuristics).
- Matangkan desain dengan referensi visual yang dikirim pemilik: aplikasi tanaman "Leafora", poster "About Nature", dan story "Enjoy Nature". Ketiganya memakai hijau hutan gelap, foto daun sebagai latar, panel kaca buram, judul serif, dan tombol sage pucat berbentuk pil.
- Efek kaca: dibatasi di 1-2 elemen (pilihan pemilik saat ditanya).
- Foto latar: diambil dari Unsplash (disetujui pemilik): Alex Dukhanov, Bart Zimny, Robert Nelson.

Dial: ENERGY 2 / RHYTHM 1 / MOTION 1.

## Keputusan desain dan alasannya

| Keputusan | Alasan |
|---|---|
| Tema gelap saja, tanpa tombol ganti tema | Semua referensi berwarna hijau hutan gelap di atas foto daun; tema gelap adalah identitas, bukan default. |
| Palet: latar `#0c1611`, kartu `#142219`, aksen sage `#b9d6a2` | Diambil dari referensi. Satu aksen saja: sage untuk aksi utama dan angka uang. |
| Warna status (hijau, kuning, merah, abu) dalam versi redup | Status bayar perlu dibedakan cepat (heuristik visibility of system status); diredupkan supaya tidak bersaing dengan aksen. |
| Kaca buram hanya di panel kepala halaman dan bar aksi bawah | Pilihan pemilik (R-10); kartu lain solid supaya teks tetap terbaca di atas foto. |
| Judul: Fraunces | Serif lembut bernuansa botani, paling dekat dengan judul "Leafora". |
| Teks: Plus Jakarta Sans | Didesain di Indonesia, tetap terbaca di ukuran kecil di HP. |
| Tombol utama berbentuk pil, tombol lain sudut membulat biasa | Mengikuti referensi untuk aksi utama saja, supaya hierarki aksi tetap jelas (R-11). |
| Motif identitas: garis putus-putus seperti struk di atas total | Titipan makan berujung pada tagihan; garis struk memisahkan pesanan dari total. |
| Bar aksi bawah yang menempel (subtotal + tombol) | Seperti keranjang di referensi; total selalu terlihat saat memilih menu atau membayar. |
| Semua tombol dan input minimal 44px | Target sentuh di HP (R-03). |
| Ikon aplikasi: daun sage di atas kotak hijau tua (`web/src/app/icon.svg`) | Pemilik menyerahkan pilihan favicon; daun mengulang motif foto latar dan warna aksen. |
