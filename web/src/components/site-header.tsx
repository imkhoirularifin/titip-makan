import Link from "next/link";
import { logout } from "@/app/actions";
import { buttonVariants } from "@/components/ui/button";
import { isAdmin } from "@/lib/auth";

export async function SiteHeaderActions() {
  if (!(await isAdmin())) {
    return (
      <Link href="/masuk" className={buttonVariants({ variant: "ghost", size: "sm" })}>
        Masuk admin
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <span className="rounded-full bg-ok px-3 py-1 text-xs font-medium text-ok-foreground">Admin</span>
      <form action={logout}>
        <button type="submit" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          Keluar
        </button>
      </form>
    </div>
  );
}
