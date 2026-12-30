"use client";

import { RotateCwIcon } from "lucide-react";
import { PageFrame, PageTitle } from "@/components/page-frame";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = typeof error === "object" && error && "digest" in error ? String(error.digest) : null;
  return (
    <PageFrame header={<PageTitle>Halaman gagal dimuat</PageTitle>}>
      <div role="alert" className="surface max-w-[44rem] px-5 py-6">
        <p>Server tidak bisa mengambil data. Pastikan container Postgres dan MinIO sedang jalan (docker compose up -d), lalu coba lagi.</p>
        {digest && <p className="mt-2 text-sm text-muted-foreground">Kode: {digest}</p>}
        <Button className="mt-4" onClick={() => retry()}>
          <RotateCwIcon aria-hidden />
          Coba lagi
        </Button>
      </div>
    </PageFrame>
  );
}
