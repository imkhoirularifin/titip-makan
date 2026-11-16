"use client";

import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { rp, when, type PaymentDTO } from "@/lib/domain";

export function ProofCard({ p, names }: { p: PaymentDTO; names: string[] }) {
  const isImage = p.bukti.type.startsWith("image/");
  return (
    <li className="rounded-2xl bg-card p-4 ring-1 ring-border">
      <p>
        <span className="font-semibold">{p.pembayar}</span> membayar <span className="tabular font-semibold text-primary">{rp(p.total)}</span>
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Untuk: {names.join(", ")}. Dikirim {when(p.dibuatPada)}.
      </p>
      {p.hargaDiisi.length > 0 && (
        <p className="mt-1 text-sm">Harga dari kemasan, diisi pembayar: {p.hargaDiisi.map((h) => `${h.nama} ${rp(h.harga)}`).join(", ")}</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {isImage ? (
          <Dialog>
            <DialogTrigger render={<Button variant="outline" size="sm" />}>Lihat bukti</DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Bukti dari {p.pembayar}</DialogTitle>
                <DialogDescription>
                  {rp(p.total)} untuk {names.join(", ")}.
                </DialogDescription>
              </DialogHeader>
              {/* eslint-disable-next-line @next/next/no-img-element -- served from our MinIO proxy route */}
              <img src={p.bukti.url} alt={`Bukti pembayaran dari ${p.pembayar}`} className="max-h-[65vh] w-full rounded-lg bg-white object-contain" />
            </DialogContent>
          </Dialog>
        ) : (
          <a href={p.bukti.url} target="_blank" rel="noopener" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Buka PDF bukti
          </a>
        )}
      </div>
    </li>
  );
}
