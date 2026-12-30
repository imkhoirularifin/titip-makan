import { ListIcon, PlusIcon, UtensilsIcon, WalletIcon } from "lucide-react";
import Link from "next/link";
import { Deadline } from "@/components/deadline";
import { Page } from "@/components/page";
import { PageTitle } from "@/components/page-frame";
import { buttonVariants } from "@/components/ui/button";
import { getMyName, isAdmin } from "@/lib/auth";
import { canOrder, day, hasUnpriced, isPayable, lunasCount, orderTotal, rp, sameName, sessionTotal, type OrderDTO, type SessionDTO } from "@/lib/domain";
import { listSessions, serverNow } from "@/lib/queries";
import { cn } from "@/lib/utils";

const orderOf = (s: SessionDTO, nama: string) => s.orders.find((o) => sameName(o.nama, nama)) ?? null;

export default async function HomePage() {
  const [admin, myName, sessions] = await Promise.all([isAdmin(), getMyName(), listSessions()]);
  const open = sessions.filter((s) => s.status === "buka");
  const closed = sessions.filter((s) => s.status === "tutup");
  const current = open[0];
  const bills = closed.flatMap((s) => {
    const o = orderOf(s, myName);
    return o && isPayable(s, o) ? [{ s, o }] : [];
  });
  const mine = current && orderOf(current, myName);

  const status = current
    ? mine
      ? "Titipanmu sudah tercatat."
      : canOrder(current)
        ? "Ada sesi yang sedang menerima titipan."
        : "Batas pesan sesi ini sudah lewat."
    : `Belum ada sesi yang dibuka. ${admin ? "Buka yang baru supaya teman bisa memilih." : "Tunggu link dari admin di grup."}`;

  const left = current && (
    <>
      <section aria-labelledby="open-title">
        <SectionHead title="Sedang dibuka" id="open-title">
          {admin && (
            <Link href="/sesi/baru" className={buttonVariants({ variant: "outline" })}>
              <PlusIcon aria-hidden />
              Buka sesi baru
            </Link>
          )}
        </SectionHead>
        <OpenSession s={current} mine={mine ?? null} now={serverNow()} />
      </section>
      {open.length > 1 && (
        <section>
          <SectionHead title="Sesi lain yang dibuka" />
          <SessionList sessions={open.slice(1)} />
        </section>
      )}
    </>
  );
  const right = (bills.length > 0 || closed.length > 0) && (
    <>
      {bills.length > 0 && (
        <section>
          <SectionHead title="Perlu kamu bayar" />
          <div className="grid gap-3">
            {bills.map(({ s, o }) => (
              <Bill key={s.id} s={s} o={o} />
            ))}
          </div>
        </section>
      )}
      {closed.length > 0 && (
        <section>
          <SectionHead title="Sudah ditutup" />
          <SessionList sessions={closed} />
        </section>
      )}
    </>
  );

  return (
    <Page
      header={
        <>
          <PageTitle sub={`${myName ? `Halo, ${myName}. ` : ""}${status}`}>Pesan bareng, bayar beres.</PageTitle>
          {!current && admin && (
            <Link href="/sesi/baru" className={buttonVariants({ className: "mt-4" })}>
              <PlusIcon aria-hidden />
              Buka sesi baru
            </Link>
          )}
        </>
      }
    >
      <div className={cn("grid items-start gap-8", left && right && "desk:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] desk:gap-10")}>
        {left && <div className="grid min-w-0 gap-8">{left}</div>}
        {right && <div className="grid min-w-0 gap-8">{right}</div>}
      </div>
    </Page>
  );
}

function SectionHead({ title, id, children }: { title: string; id?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 desk:min-h-11">
      <h2 id={id} className="text-[1.15rem]">
        {title}
      </h2>
      {children}
    </div>
  );
}

function OpenSession({ s, mine, now }: { s: SessionDTO; mine: OrderDTO | null; now: number }) {
  const about = [s.tempat, s.orders.length ? `${s.orders.length} orang sudah nitip` : "belum ada yang nitip"].filter(Boolean).join(", ");
  const canPick = !mine && canOrder(s);
  // Both buttons share one row even on the narrowest phones.
  const action = "flex-1 gap-1.5 px-1 sm:max-w-44";
  return (
    <div className="rounded-xl border border-mint-deep bg-mint p-[1.1rem]">
      <h3 className="text-[1.15rem]">{s.nama}</h3>
      <p className="text-muted-foreground">{about}</p>
      <Deadline opened={s.dibukaPada} until={s.batasPesan} now={now} />
      <div className="mt-[1.1rem] flex gap-2.5">
        {canPick && (
          <Link href={`/sesi/${s.id}?tab=menu`} className={buttonVariants({ className: action })}>
            <UtensilsIcon aria-hidden />
            Pilih makanan
          </Link>
        )}
        <Link href={`/sesi/${s.id}?tab=titipan`} className={buttonVariants({ variant: canPick ? "outline" : "default", className: action })}>
          <ListIcon aria-hidden />
          Lihat detail
        </Link>
      </div>
    </div>
  );
}

function Bill({ s, o }: { s: SessionDTO; o: OrderDTO }) {
  return (
    <div className="surface grid gap-3.5 p-[1.1rem]">
      <div>
        <p>
          {s.nama}
          <span className="text-muted-foreground">, ditutup {day(s.ditutupPada)}</span>
        </p>
        <p className="tabular mt-0.5 text-2xl leading-tight font-bold">{rp(orderTotal(s, o))}</p>
        {hasUnpriced(o) && <p className="text-sm text-muted-foreground">Belum termasuk menu tanpa harga</p>}
      </div>
      <Link href={`/sesi/${s.id}/bayar`} className={buttonVariants({ variant: "secondary" })}>
        <WalletIcon aria-hidden />
        Bayar sekarang
      </Link>
    </div>
  );
}

function SessionList({ sessions }: { sessions: SessionDTO[] }) {
  return (
    <ul className="surface divide-y divide-border overflow-clip">
      {sessions.map((s) => {
        const people = s.orders.length;
        const paid = lunasCount(s);
        const allPaid = people > 0 && paid === people;
        return (
          <li key={s.id}>
            <Link
              href={`/sesi/${s.id}`}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-[1.1rem] py-3.5 transition-colors hover:bg-mint focus-visible:-outline-offset-4"
            >
              <span className="min-w-0">
                <strong className="line-clamp-2">{s.nama}</strong>
                <span className="block text-sm text-muted-foreground">{day(s.dibukaPada)}</span>
              </span>
              <span className="text-right">
                <span className="tabular block">{rp(sessionTotal(s))}</span>
                <span className={cn("block text-sm font-semibold whitespace-nowrap", s.status === "tutup" && allPaid && "text-brand")}>
                  {s.status !== "tutup" || !people ? `${people} orang` : allPaid ? "Semua lunas" : `${paid} dari ${people} lunas`}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
