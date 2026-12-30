import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Deadline } from "@/components/deadline";
import { Page } from "@/components/page";
import { BackLink, PageTitle } from "@/components/page-frame";
import { getMyName, isAdmin } from "@/lib/auth";
import { lunasCount, when } from "@/lib/domain";
import { getSession, serverNow } from "@/lib/queries";
import { AdminActions } from "./admin-actions";
import { OrdersArea } from "./orders-area";

export async function generateMetadata(props: PageProps<"/sesi/[id]">): Promise<Metadata> {
  const s = await getSession((await props.params).id);
  return { title: s?.nama ?? "Sesi tidak ditemukan" };
}

export default async function SessionPage(props: PageProps<"/sesi/[id]">) {
  const { id } = await props.params;
  const [s, admin, myName] = await Promise.all([getSession(id), isAdmin(), getMyName()]);
  if (!s) notFound();

  return (
    <Page
      header={
        <>
          <BackLink href="/">Semua sesi</BackLink>
          <PageTitle>{s.nama}</PageTitle>
          {s.tempat && <p className="mt-0.5">{s.tempat}</p>}
          {s.deskripsi && <p className="max-w-xl whitespace-pre-line text-muted-foreground">{s.deskripsi}</p>}
          {s.status === "tutup" ? (
            <p className="mt-3 flex flex-wrap gap-x-6 gap-y-0.5">
              <span>Ditutup {when(s.ditutupPada)}</span>
              {s.orders.length > 0 && (
                <span>
                  <strong>
                    {lunasCount(s)} dari {s.orders.length}
                  </strong>{" "}
                  sudah lunas
                </span>
              )}
            </p>
          ) : (
            <Deadline opened={s.dibukaPada} until={s.batasPesan} now={serverNow()} seconds />
          )}
          {admin && <AdminActions s={s} />}
        </>
      }
    >
      <OrdersArea s={s} myName={myName} admin={admin} />
    </Page>
  );
}
