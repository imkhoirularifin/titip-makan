import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/page";
import { BackLink, EmptyState, PageTitle } from "@/components/page-frame";
import { buttonVariants } from "@/components/ui/button";
import { getMyName } from "@/lib/auth";
import { isPayable } from "@/lib/domain";
import { getSession } from "@/lib/queries";
import { PayForm } from "./pay-form";

export const metadata: Metadata = { title: "Kirim bukti bayar" };

export default async function PayPage(props: PageProps<"/sesi/[id]/bayar">) {
  const { id } = await props.params;
  const [s, myName] = await Promise.all([getSession(id), getMyName()]);
  if (!s) notFound();
  const back = `/sesi/${s.id}`;

  const blocked =
    s.status !== "tutup"
      ? { title: "Belum bisa bayar", body: "Pembayaran dibuka setelah admin menutup sesi, supaya total dan ongkirnya sudah pasti." }
      : !s.orders.some((o) => isPayable(s, o))
        ? { title: s.orders.length ? "Semua sudah lunas" : "Tidak ada tagihan", body: "Tidak ada titipan yang perlu dibayar lagi." }
        : null;

  return (
    <Page
      header={
        <>
          <BackLink href={back}>Kembali ke {s.nama}</BackLink>
          <PageTitle sub={blocked ? undefined : "Pilih nama, transfer, lalu lampirkan buktinya."}>{blocked?.title ?? "Kirim bukti bayar"}</PageTitle>
        </>
      }
    >
      {blocked ? (
        <EmptyState
          className="max-w-[44rem]"
          action={
            <Link href={back} className={buttonVariants({ variant: "outline" })}>
              Kembali ke sesi
            </Link>
          }
        >
          {blocked.body}
        </EmptyState>
      ) : (
        <PayForm s={s} myName={myName} />
      )}
    </Page>
  );
}
