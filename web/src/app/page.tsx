import Link from "next/link";
import { Backdrop } from "@/components/backdrop";
import { SessionStatus } from "@/components/status";
import { buttonVariants } from "@/components/ui/button";
import { isAdmin } from "@/lib/auth";
import {
  lunasCount,
  rp,
  sessionTotal,
  when,
  type SessionDTO,
} from "@/lib/domain";
import { listSessions } from "@/lib/queries";
import { cn } from "@/lib/utils";

export default async function HomePage() {
  const [admin, sessions] = await Promise.all([isAdmin(), listSessions()]);
  const open = sessions.filter((s) => s.status === "buka");
  const closed = sessions.filter((s) => s.status === "tutup");

  return (
    <>
      <Backdrop photo="monstera" />
      <section className="glass rounded-3xl px-5 py-8 sm:px-8 sm:py-10">
        <h1 className="text-4xl font-semibold sm:text-5xl">
          Pesan bareng, bayar beres. :)
        </h1>
        <p className="mt-3 max-w-md text-base text-muted-foreground">
          Admin membuka sesi dari foto menu, teman memilih pesanan, lalu semua
          membayar dengan bukti di satu tempat.
        </p>
        {admin ? (
          <Link
            href="/sesi/baru"
            className={cn(buttonVariants({ size: "lg" }), "mt-6 rounded-full")}
          >
            Buka sesi titip
          </Link>
        ) : (
          <p className="mt-6 text-sm text-muted-foreground">
            Mau membuka sesi?{" "}
            <Link
              href="/masuk"
              className="font-medium text-foreground underline underline-offset-4"
            >
              Masuk sebagai admin
            </Link>
            .
          </p>
        )}
      </section>

      {!sessions.length ? (
        <div className="mt-6 rounded-2xl bg-card px-5 py-10 text-center">
          <h2 className="text-xl font-semibold">Belum ada sesi titip</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {admin
              ? "Buka sesi pertama dengan foto atau teks menu dari warung."
              : "Tunggu admin membuka sesi, lalu buka link yang dibagikan di grup."}
          </p>
        </div>
      ) : (
        <>
          <SessionList
            title="Sedang dibuka"
            sessions={open}
            empty="Tidak ada sesi yang sedang dibuka."
          />
          {closed.length > 0 && (
            <SessionList title="Sudah ditutup" sessions={closed} />
          )}
        </>
      )}
    </>
  );
}

function SessionList({
  title,
  sessions,
  empty,
}: {
  title: string;
  sessions: SessionDTO[];
  empty?: string;
}) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-semibold">
        {title}{" "}
        <span className="text-muted-foreground">({sessions.length})</span>
      </h2>
      {!sessions.length ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3">
          {sessions.map((s) => (
            <li key={s.id}>
              <Link
                href={`/sesi/${s.id}`}
                className="block rounded-2xl bg-card p-4 ring-1 ring-border transition-colors outline-none hover:ring-foreground/30 focus-visible:ring-3 focus-visible:ring-ring"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="line-clamp-2 font-heading text-lg leading-snug font-semibold break-words">
                      {s.nama}
                    </p>
                    {s.tempat && (
                      <p className="truncate text-sm text-muted-foreground">
                        {s.tempat}
                      </p>
                    )}
                  </div>
                  <SessionStatus s={s} />
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  {s.orders.length} penitip, total{" "}
                  <span className="tabular text-foreground">
                    {rp(sessionTotal(s))}
                  </span>
                  {s.status === "tutup" &&
                    `, ${lunasCount(s)}/${s.orders.length} lunas`}
                </p>
                <p className="text-xs text-muted-foreground">
                  Dibuka {when(s.dibukaPada)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
