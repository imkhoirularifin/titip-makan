"use client";

import { LockIcon, LockOpenIcon, PencilIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { closeSession, deleteSession, reopenSession } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { isPastDeadline, rp, sessionTotal, unpricedOrderedMenu, type SessionDTO } from "@/lib/domain";
import { PriceDialog } from "./price-dialog";
import { ShareDialog } from "./share-dialog";

/** Icon-only row in the session header. Each icon is named by its aria-label, shown as a tooltip. */
export function AdminActions({ s }: { s: SessionDTO }) {
  const missing = unpricedOrderedMenu(s);
  const closeBody = s.orders.length
    ? `Ada ${s.orders.length} titipan dengan total ${rp(sessionTotal(s))}. Setelah ditutup, tidak ada yang bisa menambah atau mengubah titipan, dan penitip mulai bisa membayar.`
    : "Belum ada titipan sama sekali. Setelah ditutup, tidak ada yang bisa menitip lagi.";

  return (
    <div className="tip-group mt-5 flex flex-wrap items-center gap-2.5">
      <ShareDialog s={s} />
      {missing.length > 0 && <PriceDialog sessionId={s.id} missing={missing} />}
      {s.status === "buka" ? (
        <>
          <Link href={`/sesi/${s.id}/ubah`} aria-label="Ubah sesi" className={buttonVariants({ variant: "outline", size: "icon-lg", className: "tip" })}>
            <PencilIcon aria-hidden />
          </Link>
          <ConfirmButton
            trigger={
              <Button variant="secondary" size="icon-lg" className="tip" aria-label="Tutup sesi">
                <LockIcon aria-hidden />
              </Button>
            }
            icon={<LockIcon aria-hidden />}
            title="Tutup sesi?"
            description={
              closeBody +
              (missing.length ? ` Catatan: ${missing.length} menu yang dipesan belum punya harga; pembayar akan diminta mengisi total dari struk.` : "")
            }
            confirmLabel="Tutup sesi"
            successMessage="Sesi ditutup. Penitip sekarang bisa mengirim bukti pembayaran."
            onConfirm={() => closeSession(s.id)}
          />
        </>
      ) : (
        !s.payments.length && (
          <ConfirmButton
            trigger={
              <Button variant="outline" size="icon-lg" className="tip" aria-label="Buka lagi">
                <LockOpenIcon aria-hidden />
              </Button>
            }
            icon={<LockOpenIcon aria-hidden />}
            title="Buka lagi sesi ini?"
            description={`Penitip bisa menambah dan mengubah titipan lagi. Pembayaran ditahan sampai sesi ditutup kembali.${isPastDeadline(s) ? " Batas pesan yang sudah lewat ikut dihapus." : ""}`}
            confirmLabel="Buka lagi"
            successMessage="Sesi dibuka lagi."
            onConfirm={() => reopenSession(s.id)}
          />
        )
      )}
      <ConfirmButton
        trigger={
          <Button variant="destructive" size="icon-lg" className="tip" aria-label="Hapus sesi">
            <Trash2Icon aria-hidden />
          </Button>
        }
        icon={<Trash2Icon aria-hidden />}
        destructive
        title={`Hapus sesi ${s.nama}?`}
        description={`Semua titipan (${s.orders.length}) dan bukti pembayaran (${s.payments.length}) di sesi ini ikut terhapus permanen dan tidak bisa dikembalikan.`}
        confirmLabel="Hapus permanen"
        onConfirm={() => deleteSession(s.id)}
      />
    </div>
  );
}
