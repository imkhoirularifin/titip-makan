import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="rounded-2xl bg-card p-6 text-center">
      <h1 className="text-2xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-sm text-muted-foreground">Sesi ini mungkin sudah dihapus admin, atau link-nya salah ketik.</p>
      <Link href="/" className={buttonVariants({ variant: "outline", className: "mt-4" })}>
        Lihat semua sesi
      </Link>
    </div>
  );
}
