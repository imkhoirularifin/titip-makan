import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Backdrop } from "@/components/backdrop";
import { buttonVariants } from "@/components/ui/button";
import { getMyName } from "@/lib/auth";
import { isPayable } from "@/lib/domain";
import { getSession } from "@/lib/queries";
import { PayDestination } from "../pay-destination";
import { PayForm } from "./pay-form";

export const metadata: Metadata = { title: "Kirim bukti pembayaran" };

export default async function PayPage(props: PageProps<"/sesi/[id]/bayar">) {
  const { id } = await props.params;
  const [s, myName] = await Promise.all([getSession(id), getMyName()]);
  if (!s) notFound();
  const back = `/sesi/${s.id}`;

  const blocked =
    s.status !== "tutup"
      ? { title: "Belum bisa bayar", body: "Pembayaran dibuka setelah admin menutup sesi, supaya total dan pembagian ongkir sudah final." }
      : !s.orders.some((o) => isPayable(s, o))
        ? { title: "Tidak ada yang perlu dibayar", body: "Semua titipan sudah lunas." }
        : null;

  return (
    <>
      <Backdrop photo="leafDrops" />
      <Link href={back} className="mb-3 inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground">
        Kembali ke {s.nama}
      </Link>
      <h1 className="mb-5 text-3xl font-semibold">Kirim bukti pembayaran</h1>
      {blocked ? (
        <div className="rounded-2xl bg-card p-6">
          <h2 className="text-xl font-semibold">{blocked.title}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{blocked.body}</p>
          <Link href={back} className={buttonVariants({ variant: "outline", className: "mt-4" })}>
            Kembali ke sesi
          </Link>
        </div>
      ) : (
        <PayForm s={s} myName={myName} destination={<PayDestination s={s} />} />
      )}
    </>
  );
}
