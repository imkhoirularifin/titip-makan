import Link from "next/link";
import { EmptyState, PageFrame, PageTitle } from "@/components/page-frame";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PageFrame header={<PageTitle>Halaman tidak ditemukan</PageTitle>}>
      <EmptyState
        className="max-w-[44rem]"
        action={
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            Lihat semua sesi
          </Link>
        }
      >
        Sesi ini mungkin sudah dihapus admin, atau link-nya salah ketik.
      </EmptyState>
    </PageFrame>
  );
}
