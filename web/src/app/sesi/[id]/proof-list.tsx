"use client";

import { SendIcon } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/page-frame";
import { buttonVariants } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { isPayable, rp, when, type PaymentDTO, type SessionDTO } from "@/lib/domain";

export function ProofList({ s }: { s: SessionDTO }) {
  if (!s.payments.length) {
    return (
      <EmptyState
        title="Belum ada bukti"
        action={
          s.orders.some((o) => isPayable(s, o)) && (
            <Link href={`/sesi/${s.id}/bayar`} className={buttonVariants({ variant: "outline" })}>
              <SendIcon aria-hidden />
              Kirim bukti bayar
            </Link>
          )
        }
      >
        Bukti bayar yang dikirim akan tampil di sini.
      </EmptyState>
    );
  }
  return (
    <ul className="grid gap-3">
      {[...s.payments].reverse().map((p) => (
        <ProofCard key={p.id} s={s} p={p} />
      ))}
    </ul>
  );
}

const thumb =
  "group w-20 cursor-pointer overflow-hidden rounded-[0.5rem] border-[1.5px] border-input bg-card text-center text-sm font-bold focus-visible:rounded-[0.5rem] [&>span]:grid [&>span]:min-h-11 [&>span]:place-items-center";

function ProofCard({ s, p }: { s: SessionDTO; p: PaymentDTO }) {
  const names = p.orderIds
    .map((id) => {
      const nama = s.orders.find((o) => o.id === id)?.nama;
      const share = p.jumlah[id];
      // A split payment lists each person's share so the group can check it against the receipt.
      return nama && p.orderIds.length > 1 && typeof share === "number" ? `${nama} (${rp(share)})` : nama;
    })
    .filter(Boolean)
    .join(", ");
  return (
    <li className="surface grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 p-4">
      {p.bukti.type.startsWith("image/") ? (
        <Dialog>
          <DialogTrigger className={thumb} aria-label={`Lihat bukti dari ${p.pembayar}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- served from our MinIO proxy route */}
            <img
              src={p.bukti.url}
              alt=""
              width={80}
              height={90}
              loading="lazy"
              className="h-[5.6rem] w-full object-cover object-top transition-transform duration-200 ease-soft group-hover:scale-[1.07]"
            />
            <span className="relative border-t-[1.5px] border-input bg-card">Lihat</span>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Bukti dari {p.pembayar}</DialogTitle>
              <DialogDescription>
                {rp(p.total)} untuk {names}
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              {/* eslint-disable-next-line @next/next/no-img-element -- served from our MinIO proxy route */}
              <img src={p.bukti.url} alt={`Bukti pembayaran dari ${p.pembayar}`} className="mx-auto max-h-[65dvh] rounded-lg bg-white object-contain" />
            </DialogBody>
          </DialogContent>
        </Dialog>
      ) : (
        <a href={p.bukti.url} target="_blank" rel="noopener" className={thumb} aria-label={`Buka PDF bukti dari ${p.pembayar} di tab baru`}>
          <span>PDF</span>
        </a>
      )}
      <div className="min-w-0">
        <p>
          <strong>{p.pembayar}</strong> membayar <strong className="tabular">{rp(p.total)}</strong>
        </p>
        <p className="text-muted-foreground">Untuk {names}</p>
        {p.hargaDiisi.length > 0 && (
          <p className="text-sm">Harga dari kemasan, diisi pembayar: {p.hargaDiisi.map((h) => `${h.nama} ${rp(h.harga)}`).join(", ")}</p>
        )}
        <p className="text-sm text-muted-foreground">{when(p.dibuatPada)}</p>
      </div>
    </li>
  );
}
