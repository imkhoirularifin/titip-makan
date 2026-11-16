"use client";

import Link from "next/link";
import { closeSession, deleteSession, reopenSession } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { buttonVariants } from "@/components/ui/button";
import { isPastDeadline, rp, sessionTotal, unpricedOrderedMenu, type SessionDTO } from "@/lib/domain";

export function AdminActions({ s }: { s: SessionDTO }) {
  const missing = unpricedOrderedMenu(s).length;
  const closeBody = s.orders.length
    ? `Ada ${s.orders.length} titipan dengan total ${rp(sessionTotal(s))}. Setelah ditutup, tidak ada yang bisa menambah atau mengubah titipan, dan penitip mulai bisa membayar.`
    : "Belum ada titipan sama sekali. Setelah ditutup, tidak ada yang bisa menitip lagi.";

  return (
    <div className="flex flex-wrap gap-2">
      {s.status === "buka" ? (
        <>
          <ConfirmButton
            trigger="Tutup sesi"
            triggerVariant="default"
            title="Tutup sesi?"
            description={closeBody + (missing ? ` Catatan: ${missing} menu yang dipesan belum punya harga; pembayar akan diminta mengisi harga dari kemasan.` : "")}
            confirmLabel="Tutup sesi"
            successMessage="Sesi ditutup. Penitip sekarang bisa mengirim bukti pembayaran."
            onConfirm={() => closeSession(s.id)}
          />
          <Link href={`/sesi/${s.id}/ubah`} className={buttonVariants({ variant: "outline" })}>
            Ubah sesi
          </Link>
        </>
      ) : (
        !s.payments.length && (
          <ConfirmButton
            trigger="Buka lagi"
            title="Buka lagi sesi ini?"
            description={`Penitip bisa menambah dan mengubah titipan lagi. Pembayaran ditahan sampai sesi ditutup kembali.${isPastDeadline(s) ? " Batas pesan yang sudah lewat ikut dihapus." : ""}`}
            confirmLabel="Buka lagi"
            successMessage="Sesi dibuka lagi."
            onConfirm={() => reopenSession(s.id)}
          />
        )
      )}
      <ConfirmButton
        trigger="Hapus sesi"
        triggerVariant="destructive"
        destructive
        title={`Hapus sesi ${s.nama}?`}
        description={`Semua titipan (${s.orders.length}) dan bukti pembayaran (${s.payments.length}) di sesi ini ikut terhapus permanen dan tidak bisa dikembalikan.`}
        confirmLabel="Hapus permanen"
        onConfirm={() => deleteSession(s.id)}
      />
    </div>
  );
}
