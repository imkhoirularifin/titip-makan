import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { isAdmin } from "@/lib/auth";

export function SiteFooter() {
  return (
    <footer className="site-footer border-t border-border pt-4 pb-6">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <p className="text-muted-foreground">Kumpulkan titipan makan dan cek pembayarannya di satu tempat.</p>
        <Suspense fallback={<div className="h-11" />}>
          <AdminAccess />
        </Suspense>
      </div>
    </footer>
  );
}

async function AdminAccess() {
  if (!(await isAdmin())) {
    return (
      <Link href="/masuk" className={buttonVariants({ variant: "ghost", className: "-ml-2 px-2 sm:-mr-2 sm:ml-0" })}>
        Masuk sebagai admin
      </Link>
    );
  }
  return (
    <form action={logout}>
      <Button type="submit" variant="ghost" className="-ml-2 px-2 sm:-mr-2 sm:ml-0">
        Keluar dari admin
      </Button>
    </form>
  );
}
