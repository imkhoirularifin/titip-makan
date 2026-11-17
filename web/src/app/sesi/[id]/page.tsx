import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Backdrop } from "@/components/backdrop";
import { SessionStatus } from "@/components/status";
import { buttonVariants } from "@/components/ui/button";
import { getMyName, isAdmin } from "@/lib/auth";
import { isPastDeadline, isPayable, lunasCount, rp, sessionTotal, unpricedOrderedMenu, when, type SessionDTO } from "@/lib/domain";
import { getSession } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { AdminActions } from "./admin-actions";
import { OrdersArea } from "./orders-area";
import { PriceDialog } from "./price-dialog";
import { ProofCard } from "./proof-card";
import { SentToast } from "./sent-toast";
import { PayDestination } from "./pay-destination";
import { ShareDialog } from "./share-dialog";

export async function generateMetadata(props: PageProps<"/sesi/[id]">): Promise<Metadata> {
  const s = await getSession((await props.params).id);
  return { title: s?.nama ?? "Sesi tidak ditemukan" };
}

export default async function SessionPage(props: PageProps<"/sesi/[id]">) {
  const [{ id }, query] = await Promise.all([props.params, props.searchParams]);
  const [s, admin, myName] = await Promise.all([getSession(id), isAdmin(), getMyName()]);
  if (!s) notFound();
  const closed = s.status === "tutup";

  return (
    <>
      <Backdrop photo="leavesDark" />
      {query.bayar === "terkirim" && <SentToast />}
      <Link href="/" className="mb-3 inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground">
        Semua sesi
      </Link>

      <section className="glass rounded-3xl p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <h1 className="min-w-0 text-3xl font-semibold break-words sm:text-4xl">{s.nama}</h1>
          <SessionStatus s={s} />
        </div>
        {s.tempat && <p className="mt-1 text-primary">{s.tempat}</p>}
        {s.deskripsi && <p className="mt-3 max-w-prose text-sm">{s.deskripsi}</p>}
        <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Dibuka</dt>
          <dd>{when(s.dibukaPada)}</dd>
          {s.batasPesan && (
            <>
              <dt className="text-muted-foreground">Batas pesan</dt>
              <dd>{when(s.batasPesan)}</dd>
            </>
          )}
          <dt className="text-muted-foreground">Ditutup</dt>
          <dd>{closed ? when(s.ditutupPada) : "Belum"}</dd>
          {s.biayaLain > 0 && (
            <>
              <dt className="text-muted-foreground">Ongkir</dt>
              <dd>
                <span className="tabular">{rp(s.biayaLain)}</span>, dibagi rata
              </dd>
            </>
          )}
        </dl>
        <div className="receipt-rule mt-4 flex flex-wrap gap-x-6 gap-y-1 pt-3 text-sm">
          <span>
            <strong className="tabular text-base">{s.orders.length}</strong> penitip
          </span>
          <span>
            Total <strong className="tabular text-base text-primary">{rp(sessionTotal(s))}</strong>
          </span>
          {closed && (
            <span>
              <strong className="tabular text-base">
                {lunasCount(s)}/{s.orders.length}
              </strong>{" "}
              lunas
            </span>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <ShareDialog s={s} />
          {admin && <AdminActions s={s} />}
        </div>
      </section>

      <div className="mt-5 grid grid-cols-1 gap-5">
        <PriceAlert s={s} admin={admin} />
        {s.status === "buka" && isPastDeadline(s) && (
          <div className="rounded-2xl bg-warn p-4 text-sm text-warn-foreground">
            Batas pesan sudah lewat ({when(s.batasPesan)}), jadi titipan baru tidak bisa dibuat.{" "}
            {admin ? "Tutup sesi untuk memulai pembayaran." : "Tunggu admin menutup sesi untuk mulai bayar."}
          </div>
        )}
        {closed && <PaySection s={s} />}
      </div>

      <OrdersArea
        s={s}
        myName={myName}
        admin={admin}
        proofs={
          !s.payments.length ? (
            <p className="rounded-2xl bg-card p-6 text-center text-sm text-muted-foreground">Belum ada bukti pembayaran masuk.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-3">
              {[...s.payments].reverse().map((p) => (
                <ProofCard
                  key={p.id}
                  p={p}
                  names={p.orderIds.map((oid) => s.orders.find((o) => o.id === oid)?.nama).filter((n): n is string => !!n)}
                />
              ))}
            </ul>
          )
        }
      />
    </>
  );
}

function PriceAlert({ s, admin }: { s: SessionDTO; admin: boolean }) {
  const missing = unpricedOrderedMenu(s);
  if (!missing.length) return null;
  return (
    <div className="rounded-2xl bg-warn p-4 text-sm text-warn-foreground">
      <p>
        <strong>{missing.length} menu yang dipesan belum punya harga</strong> ({missing.map((m) => m.nama).join(", ")}). Total titipan terkait masih sementara.{" "}
        {s.status === "tutup" ? "Pembayar cukup mengisi total keseluruhan dari struk saat mengirim bukti." : "Setelah sesi ditutup, pembayar cukup mengisi total keseluruhan dari struk."}
      </p>
      {admin && (
        <div className="mt-3">
          <PriceDialog sessionId={s.id} missing={missing} />
        </div>
      )}
    </div>
  );
}

function PaySection({ s }: { s: SessionDTO }) {
  const payableLeft = s.orders.some((o) => isPayable(s, o));
  return (
    <section aria-labelledby="pay-title" className="rounded-2xl bg-card p-5 ring-1 ring-border">
      <h2 id="pay-title" className="text-xl font-semibold">
        Bayar ke
      </h2>
      <PayDestination s={s} />
      {payableLeft ? (
        <>
          <p className="mt-3 text-sm text-muted-foreground">Bisa sekaligus membayar titipan teman, cukup satu bukti.</p>
          <div className="glass fixed inset-x-0 bottom-0 z-40 border-x-0 border-b-0">
            <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
              <p className="text-sm text-muted-foreground">Sudah transfer?</p>
              <Link href={`/sesi/${s.id}/bayar`} className={cn(buttonVariants({ size: "lg" }), "rounded-full")}>
                Kirim bukti pembayaran
              </Link>
            </div>
          </div>
        </>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          {s.orders.length ? "Semua titipan sudah lunas." : "Tidak ada titipan yang perlu dibayar."}
        </p>
      )}
    </section>
  );
}
