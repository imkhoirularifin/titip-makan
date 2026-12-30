"use client";

import { DownloadIcon } from "lucide-react";
import { toast } from "sonner";
import { CopyButton } from "@/components/copy-button";
import { buttonVariants } from "@/components/ui/button";
import type { SessionDTO } from "@/lib/domain";

const slug = (nama: string) => nama.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "sesi";

export function PayDestination({ s }: { s: SessionDTO }) {
  return (
    <>
      {s.qrisUrl && (
        <figure className="grid justify-items-center gap-2.5 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- served from our MinIO proxy route */}
          <img src={s.qrisUrl} alt={`Kode QRIS untuk sesi ${s.nama}`} className="mt-2 w-full max-w-56 rounded-lg bg-white" />
          <figcaption className="text-sm text-muted-foreground">Pindai QRIS dari aplikasi bank atau e-wallet.</figcaption>
          {/* Bank apps read a QRIS from the gallery, so paying on the same phone needs the picture saved. */}
          <a
            href={s.qrisUrl}
            download={`qris-${slug(s.nama)}.${s.qrisUrl.split(".").pop()}`}
            onClick={() => toast.success("Gambar QRIS diunduh.")}
            className={buttonVariants({ variant: "outline" })}
          >
            <DownloadIcon aria-hidden />
            Unduh QR
          </a>
        </figure>
      )}
      {s.rekening && (
        <div className="mt-3.5 rounded-[0.7rem] bg-mint px-4 py-3.5">
          <p className="text-muted-foreground">
            {s.rekening.bank}, atas nama {s.rekening.atasNama}
          </p>
          <p translate="no" className="text-[1.2rem] leading-snug font-bold tracking-[0.03em] tabular-nums [overflow-wrap:anywhere]">
            {s.rekening.nomor.replace(/(\d{4})(?=\d)/g, "$1 ")}
          </p>
          <CopyButton text={s.rekening.nomor} label="Salin nomor rekening" className="mt-2.5" />
        </div>
      )}
    </>
  );
}
