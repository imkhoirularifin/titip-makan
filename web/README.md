# Titip Makan (web)

Next.js 16 (App Router) + shadcn/ui, Postgres dan MinIO di Docker, OpenAI untuk membaca menu.

## Menjalankan

Butuh Node 20.9 atau lebih baru (proyek ini memakai Node 24, lihat `.nvmrc`).

1. Jalankan Postgres dan MinIO dari folder induk:

   ```bash
   docker compose up -d
   ```

2. Isi `web/.env.local` (dibuat dari `.env.example`). `OPENAI_API_KEY` boleh kosong; menu lalu dibaca dengan pembaca teks sederhana.

3. Pasang dependensi, jalankan migrasi, lalu dev server:

   ```bash
   npm install
   npm run db:migrate
   npm run dev
   ```

Buka http://localhost:3000, lalu masuk admin dengan nilai `ADMIN_PASSWORD`.

## Layanan lokal

| Layanan | Alamat |
|---|---|
| Postgres | `127.0.0.1:5433` (5432 dipakai Postgres lain di mesin ini) |
| MinIO API | `http://127.0.0.1:9000` |
| MinIO konsol | `http://127.0.0.1:9001` (login dengan `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` di `../.env`) |

File yang diunggah tapi tidak pernah dipakai sesi atau pembayaran dihapus otomatis setelah `STORAGE_ORPHAN_HOURS` jam (default 24). Pengecekan berjalan paling sering sekali per jam, setelah ada upload.

Image MinIO memakai `pgsty/minio` (build komunitas), karena image resmi `minio/minio` tidak lagi tersedia.

## Struktur

- `src/app/actions.ts`: semua server action (sesi, titipan, pembayaran, upload, baca menu).
- `src/lib/domain.ts`: aturan bisnis bersama (total, ongkir, status bayar, teks WhatsApp).
- `src/lib/menu-reader.ts`: pembacaan menu dengan OpenAI dan pembaca teks cadangan.
- `src/db/schema.ts`: skema Drizzle; migrasi di `drizzle/`.
- `src/app/api/files/[...key]`: menyajikan file dari MinIO.
