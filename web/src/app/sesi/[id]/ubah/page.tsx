import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Backdrop } from "@/components/backdrop";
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

  if (s.status !== "buka") {
    return (
      <div className="rounded-2xl bg-card p-6">
        <h1 className="text-2xl font-semibold">Sesi sudah ditutup</h1>
        <p className="mt-2 text-sm text-muted-foreground">Sesi yang sudah ditutup tidak bisa diubah. Untuk harga yang belum ada, pakai tombol Lengkapi harga di halaman sesi.</p>
        <Link href={`/sesi/${s.id}`} className={buttonVariants({ variant: "outline", className: "mt-4" })}>
          Kembali ke sesi
        </Link>
      </div>
    );
  }

  return (
    <>
      <Backdrop photo="leavesDark" />
      <h1 className="mb-5 text-3xl font-semibold">Ubah sesi</h1>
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
    </>
  );
}
