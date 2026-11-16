"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = typeof error === "object" && error && "digest" in error ? String(error.digest) : null;
  return (
    <div role="alert" className="rounded-2xl bg-card p-6">
      <h1 className="text-2xl font-semibold">Halaman gagal dimuat</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Server tidak bisa mengambil data. Pastikan container Postgres dan MinIO sedang jalan (docker compose up -d), lalu coba lagi.
      </p>
      {digest && <p className="mt-2 text-xs text-muted-foreground">Kode: {digest}</p>}
      <Button className="mt-4" onClick={() => retry()}>
        Coba lagi
      </Button>
    </div>
  );
}
