# Titip Makan: Detail Task

Dokumen ini memecah spesifikasi "titip makan" menjadi data, aturan, dan task per fitur beserta kriteria selesai. Tahap 0 adalah prototipe satu file `index.html` (tanpa framework). Tahap 1 baru memakai framework dan backend.

## 1. Peran

| Peran | Bisa apa |
|---|---|
| Admin | Membuka sesi (foto/teks menu), mengubah sesi selama masih dibuka, menutup sesi, membuka lagi sesi yang belum ada pembayarannya, melihat semua bukti bayar, menghapus sesi. |
| Penitip | Melihat sesi, memilih menu dan jumlah, mengubah/membatalkan titipannya selama sesi dibuka, membayar pesanannya sendiri dan/atau pesanan orang lain dengan bukti. |
| Siapa saja | Mengirim rekap sesi ke WhatsApp. |

## 2. Data

**Sesi**
- `id`
- `nama` (wajib), contoh: "Makan siang Jumat"
- `tempat` (opsional), nama warung/restoran
- `deskripsi` (opsional)
- `menuFoto` (opsional), foto menu asli supaya penitip bisa mengecek
- `menu[]`: daftar item hasil bacaan AI yang sudah diperiksa admin
- `qris` (foto/file) dan/atau `rekening` { bank, nomor, atasNama }; minimal salah satu wajib
- `biayaLain`: ongkir/biaya titip total, dibagi rata ke semua penitip (dibulatkan ke atas)
- `batasPesan` (opsional): setelah lewat, titipan baru ditolak walau sesi belum ditutup
- `status`: `buka` | `tutup`
- `dibukaPada`, `ditutupPada`
- `orders[]`, `payments[]`

**Item menu**: `id`, `nama`, `harga` (opsional, `null` bila belum diketahui), `kategori` (opsional, contoh "Minuman").

**Titipan (order)**: `id`, `nama` penitip (unik per sesi), `items[]` { menuId, nama, harga, qty } disalin saat pesan supaya perubahan menu tidak mengubah pesanan lama, `catatan`, `dibuatPada`, `diubahPada`.

**Pembayaran (payment)**: `id`, `pembayar`, `orderIds[]` (bisa lebih dari satu, untuk membayari orang lain), `total`, `hargaDiisi[]` { menuId, nama, harga } untuk harga dari kemasan, `bukti` { name, type, data } wajib, `dibuatPada`. Tidak ada status: bukti yang terkirim langsung dianggap lunas.

## 3. Aturan status

Status bayar per titipan diturunkan dari pembayaran yang mencakupnya:

| Status | Kondisi | Bisa dibayar? |
|---|---|---|
| Belum bayar | Belum ada pembayaran | Ya |
| Lunas | Ada pembayaran (bukti sudah dikirim) | Tidak |

Tidak ada pemeriksaan bukti oleh admin: begitu bukti dikirim, titipan terkait langsung Lunas.

Aturan lain:
- Titipan hanya bisa dibuat/diubah/dihapus saat sesi `buka` dan belum lewat `batasPesan`.
- Pembayaran hanya bisa dikirim saat sesi `tutup` (total sudah final karena pembagian ongkir tidak berubah lagi).
- Sesi yang sudah punya pembayaran tidak bisa dibuka lagi (supaya total yang sudah dibayar tidak berubah).
- Satu nama hanya punya satu titipan per sesi. Mau tambah pesanan: ubah titipan yang ada.
- Harga menu opsional. Menu tanpa harga tetap bisa dipesan, tetapi tidak masuk total; total titipan ditandai "sementara".
- Titipan yang berisi menu tanpa harga tetap bisa dibayar: saat membayar, pembayar wajib mengisi harga satuan dari kemasan/struk, dan total transfer dihitung ulang. Harga itu disimpan di titipan terkait (ditandai "harga dari kemasan") dan tampil di kartu bukti.
- Admin tetap bisa mengisi harga lebih dulu lewat "Lengkapi harga"; harga itu otomatis dipakai di titipan yang belum punya harga.

## 4. Task per fitur

### F1. Buka sesi titip (admin)
- [ ] Form: nama, tempat, deskripsi, batas pesan, foto menu, teks menu, QRIS, rekening, biaya lain.
- [ ] AI membaca menu dari foto/teks lalu menghasilkan daftar item (nama, harga, kategori).
- [ ] Hasil bacaan tampil sebagai daftar yang bisa diedit, dihapus, ditambah sebelum sesi dibuka (AI bisa salah baca).
- [ ] Baris tanpa harga tetap menjadi item (harga kosong), tidak dibuang diam-diam.
- [ ] Validasi: nama wajib, minimal 1 item menu, harga boleh kosong (jika diisi harus angka > 0), QRIS atau rekening lengkap, batas pesan tidak di masa lalu.
- [ ] Tombol "Lengkapi harga" untuk admin, muncul saat ada menu tanpa harga yang sudah dipesan, bisa dipakai baik sesi dibuka maupun ditutup.
- [ ] Gambar dikompres sebelum disimpan.
- Selesai bila: admin bisa membuka sesi dari teks menu dalam satu layar dan langsung masuk ke halaman sesi.

### F2. Nitip makan (penitip)
- [ ] Pilih menu per kategori, jumlah dengan tombol kurang/tambah, catatan.
- [ ] Subtotal berubah langsung saat jumlah diubah.
- [ ] Nama penitip diingat untuk sesi berikutnya.
- [ ] Ubah dan batalkan titipan sendiri selama sesi dibuka.
- [ ] Tolak nama ganda dengan pesan yang menunjukkan cara memperbaiki.
- [ ] Foto menu asli bisa dibuka untuk dicocokkan.
- Selesai bila: penitip bisa menambah, mengubah, dan membatalkan titipan, dan daftar titipan langsung ter-update.

### F3. Tutup sesi (admin)
- [ ] Konfirmasi sebelum menutup, sebutkan akibatnya dan jumlah titipan.
- [ ] Setelah tutup: form titipan hilang, info pembayaran (QRIS/rekening) muncul, `ditutupPada` tercatat.
- [ ] Buka lagi hanya bila belum ada pembayaran.
- Selesai bila: setelah tutup tidak ada jalan untuk menambah titipan.

### F4. Pembayaran (penitip)
- [ ] Tampilkan QRIS dan rekening, tombol salin nomor rekening.
- [ ] Pilih titipan yang dibayar: titipan sendiri tercentang otomatis, titipan orang lain bisa ditambah.
- [ ] Total transfer dihitung langsung dari titipan yang dipilih.
- [ ] Bukti wajib (foto atau PDF); kirim ditolak tanpa bukti.
- [ ] Menu tanpa harga di titipan yang dipilih memunculkan kolom "Harga dari kemasan" (satu per menu, jumlah porsi digabung); wajib diisi sebelum kirim.
- [ ] Setelah kirim, titipan terkait langsung "Lunas" dan tercatat siapa pembayarnya.
- Selesai bila: satu orang bisa membayari tiga titipan sekaligus dengan satu bukti.

### F5. Daftar bukti pembayaran
- [ ] Daftar bukti: pembayar, untuk siapa, total, waktu, tombol lihat bukti (gambar atau PDF).
- Tidak ada terima/tolak oleh admin (dihapus atas permintaan pemilik, 16 Nov 2026).

### F6. Kirim ke WhatsApp
- [ ] Rekap teks: nama sesi, tempat, tiap titipan (item, catatan, total, status Lunas/Belum bayar), total semua, jumlah lunas, tujuan bayar, link sesi.
- [ ] Pratinjau teks sebelum dikirim, tombol buka WhatsApp dan salin teks.
- [ ] Di HP yang mendukung Web Share: bagikan teks beserta file QRIS dan bukti pembayaran.
- Catatan: link `wa.me` hanya bisa membawa teks. Lampiran otomatis ke grup butuh WhatsApp Business API (Tahap 1).

### F7. Daftar sesi
- [ ] Dipisah "Sedang dibuka" dan "Sudah ditutup", terbaru di atas.
- [ ] Tiap sesi: nama, tempat, status, jumlah penitip, total, lunas x/y.

### Non-fungsional
- [ ] State kosong, memuat, dan error di setiap tampilan data.
- [ ] Mobile dulu: tanpa scroll horizontal, tombol minimal 44px.
- [ ] Bisa dipakai penuh dengan keyboard, fokus terlihat, dialog tutup dengan Escape.
- [ ] Tema terang dan gelap.

## 5. Tahapan

**Tahap 0: prototipe HTML (file `index.html`)**
- Satu file, tanpa framework, data di `localStorage` browser.
- Belum ada login: "Mode admin" berupa sakelar di header.
- Pembacaan menu dari teks memakai parser aturan sederhana sebagai pengganti AI. Pembacaan dari foto belum tersambung; foto tetap disimpan untuk dilihat penitip.
- Tujuan: menguji alur dan tampilan sebelum memilih framework.

**Tahap 1: aplikasi sungguhan (folder `web/`)**
- [x] Next.js 16 (App Router) untuk frontend dan backend (server actions), shadcn/ui.
- [x] Postgres 17 di Docker (port 5433) dengan Drizzle ORM; MinIO di Docker (port 9000, konsol 9001) untuk foto menu, QRIS, dan bukti.
- [x] Login admin dengan password di `.env.local`; penitip tanpa login (nama diingat di cookie).
- [x] Pembacaan menu dengan OpenAI (foto dan/atau teks, structured output). Tanpa `OPENAI_API_KEY` jatuh ke pembaca teks sederhana.
- [x] Link sesi yang bisa dibagikan, ikut di pesan WhatsApp.
- [x] Kirim ke WhatsApp via `wa.me`; di HP bisa melampirkan QRIS dan bukti lewat Web Share.
- [x] Uji pembacaan menu dengan API key asli (`gpt-5.4-mini`): teks 6 detik, foto 3 detik; varian harga dipisah, alamat/promo diabaikan, harga kosong tetap kosong.
- [x] Hapus file yang diunggah tapi tidak jadi dipakai: file yang diganti atau dihapus di form langsung dihapus (kecuali masih dipakai sesi/pembayaran tersimpan); file dari form yang ditinggalkan dihapus otomatis setelah `STORAGE_ORPHAN_HOURS` (default 24 jam), dicek paling sering sekali per jam setelah ada upload.
- [ ] Notifikasi ke penitip saat sesi ditutup.
- [ ] Deploy (server, domain, HTTPS, backup Postgres dan MinIO).

## 6. Hasil uji fungsional (16 Nov 2026, dev server lokal)

Lolos: buka sesi (validasi, AI baca teks dan foto, upload QRIS, file salah format ditolak), titip (tambah, ubah, batal ubah, batalkan, nama ganda ditolak, ongkir dihitung ulang), ubah sesi (ganti nama menu, isi harga yang kosong ke titipan lama, hapus dan tambah item, ubah ongkir), batas pesan (form hilang, server menolak), tutup dan buka lagi, bayar (PDF dan gambar, bayari teman, harga dari kemasan, bayar dobel ditolak), buka lagi ditolak setelah ada pembayaran, hak akses penitip vs admin (UI dan server action), halaman 404, fokus keyboard, tampilan 360px, hapus sesi beserta file di MinIO.

Diperbaiki saat uji: pesan error upload yang salah format, "Buka lagi" kini menghapus batas pesan yang sudah lewat, cek admin di upload dijalankan sebelum cek file, harga "5" dari AI dibaca Rp 5.000.

Sesudah uji: alur periksa bukti oleh admin (terima/tolak) dihapus; bukti yang dikirim langsung membuat titipan Lunas. Dites ulang: data lama ikut pindah (bukti yang menunggu jadi lunas), bayar baru langsung Lunas, teks WhatsApp ikut berubah.

## 7. Perlu diputuskan

1. Login pakai apa, dan apakah admin bisa lebih dari satu per sesi?
2. Apakah penitip boleh melihat pesanan orang lain? (Prototipe: boleh, karena dibutuhkan untuk membayari orang lain.)
3. Ongkir dibagi rata, atau proporsional terhadap nilai pesanan?
4. Bayar sebagian / kembalian: perlu dicatat?
5. Penyedia AI untuk membaca foto menu.
6. WhatsApp: cukup link teks, atau kirim otomatis lewat Business API?

## 8. Pemetaan ke 10 heuristik NN/g

| Heuristik | Penerapan |
|---|---|
| Visibility of system status | Label status sesi dan status bayar di setiap titipan; subtotal dan total transfer berubah langsung; pesan "Memproses file..." saat unggah. |
| Match between system and real world | Bahasa sehari-hari ("nitip", "ongkir", "a.n."), harga dalam Rupiah, rekap berbentuk struk. |
| User control and freedom | Ubah/batalkan titipan, buka lagi sesi, tombol Batal di setiap form dan dialog. |
| Consistency and standards | Satu gaya tombol per tingkat aksi; warna status sama di semua halaman. |
| Error prevention | Konfirmasi tutup/hapus, nama ganda ditolak, titipan yang sudah dibayar tidak bisa dipilih lagi. |
| Recognition rather than recall | Info pembayaran tampil di halaman bayar, titipan sendiri tercentang otomatis, nama diingat. |
| Flexibility and efficiency | Tempel teks menu langsung, bayar banyak titipan dengan satu bukti, salin nomor rekening sekali tekan. |
| Aesthetic and minimalist design | Satu kolom, satu warna aksen untuk aksi utama, tanpa dekorasi. |
| Help users recover from errors | Pesan error menyebut penyebab dan langkah perbaikan, harga yang belum ada bisa dilengkapi kapan saja. |
| Help and documentation | Petunjuk singkat di setiap bagian form (contoh format menu, cara bayar). |
