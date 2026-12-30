import { ListIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/page";
import { PageTitle } from "@/components/page-frame";
import { buttonVariants } from "@/components/ui/button";
import { rp, when } from "@/lib/domain";
import { getSession } from "@/lib/queries";
import { Line, TotalLine } from "../../side-panels";

export const metadata: Metadata = { title: "Bukti terkirim" };

/** Receipt shown right after a proof is sent. */
export default async function PaidPage(props: PageProps<"/sesi/[id]/lunas/[bayar]">) {
  const { id, bayar } = await props.params;
  const s = await getSession(id);
  const p = s?.payments.find((x) => x.id === bayar);
  if (!s || !p) notFound();

  return (
    <Page header={<PageTitle sub="Bukti sudah tersimpan dan bisa dilihat semua orang di sesi ini.">Beres, sudah lunas!</PageTitle>}>
      <div className="mx-auto max-w-[27rem]">
        {/* The receipt slides out of a printer slot, then gets stamped. */}
        <div aria-hidden className="relative z-2 mt-1.5 h-3 rounded-[0.5rem] bg-title" />
        <div className="-mt-2 overflow-hidden px-3.5">
          <div className="receipt-paper relative animate-print bg-card px-5 pt-8 pb-8">
            <h2 className="mb-2.5 text-[1.15rem]">{s.nama}</h2>
            {p.orderIds.map((oid) => {
              const jumlah = p.jumlah[oid];
              return (
                <Line key={oid} label={s.orders.find((o) => o.id === oid)?.nama}>
                  {typeof jumlah === "number" ? rp(jumlah) : ""}
                </Line>
              );
            })}
            <hr className="my-3 border-t-2 border-dashed border-input" />
            <TotalLine label={`Dibayar ${p.pembayar}`}>{rp(p.total)}</TotalLine>
            <p className="text-sm text-muted-foreground">{when(p.dibuatPada)}</p>
            <p className="mt-4 text-center">
              <span className="inline-block -rotate-[7deg]">
                <span className="inline-block animate-stamp rounded-[0.4rem] border-[3px] border-brand px-4.5 py-1 text-2xl leading-tight font-bold text-brand">
                  Lunas
                </span>
              </span>
            </p>
          </div>
        </div>
        <div className="mt-6 flex justify-center">
          <Link href={`/sesi/${s.id}?tab=titipan`} className={buttonVariants({ variant: "secondary" })}>
            <ListIcon aria-hidden />
            Lihat titipan
          </Link>
        </div>
      </div>
    </Page>
  );
}
