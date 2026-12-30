import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Page } from "@/components/page";
import { BackLink, EmptyState, PageTitle } from "@/components/page-frame";
import { buttonVariants } from "@/components/ui/button";
import { isAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { getSession } from "@/lib/queries";
import { SessionForm } from "../../session-form";

export const metadata: Metadata = { title: "Ubah sesi" };

const keyOf = (url: string | null) => (url ? url.replace(/^\/api\/files\//, "") : null);

export default async function EditSessionPage(props: PageProps<"/sesi/[id]/ubah">) {
  const { id } = await props.params;
  if (!(await isAdmin())) redirect(`/masuk?next=/sesi/${id}/ubah`);
  const s = await getSession(id);
  if (!s) notFound();

  const back = <BackLink href={`/sesi/${s.id}`}>Kembali ke {s.nama}</BackLink>;

  if (s.status !== "buka") {
    return (
      <Page
        header={
          <>
            {back}
            <PageTitle>Sesi sudah ditutup</PageTitle>
          </>
        }
      >
        <EmptyState
          className="max-w-[44rem]"
          action={
            <Link href={`/sesi/${s.id}`} className={buttonVariants({ variant: "outline" })}>
              Kembali ke sesi
            </Link>
          }
        >
          Sesi yang sudah ditutup tidak bisa diubah. Untuk harga yang belum ada, pakai tombol Lengkapi harga di halaman sesi.
        </EmptyState>
      </Page>
    );
  }

  return (
    <Page
      header={
        <>
          {back}
          <PageTitle>Ubah sesi</PageTitle>
        </>
      }
    >
      <SessionForm
        aiReady={!!env.OPENAI_API_KEY}
        initial={{
          id: s.id,
          nama: s.nama,
          tempat: s.tempat,
          deskripsi: s.deskripsi,
          batasPesan: s.batasPesan,
          menuFoto: s.menuFotoUrl ? { key: keyOf(s.menuFotoUrl)!, url: s.menuFotoUrl, type: "image/jpeg", name: "Foto menu" } : null,
          qris: s.qrisUrl ? { key: keyOf(s.qrisUrl)!, url: s.qrisUrl, type: "image/jpeg", name: "QRIS" } : null,
          rekening: s.rekening,
          biayaLain: s.biayaLain,
          menu: s.menu,
        }}
      />
    </Page>
  );
}
