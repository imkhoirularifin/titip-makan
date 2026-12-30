import { ChevronLeftIcon, UtensilsIcon } from "lucide-react";
import Link from "next/link";
import { SkipLink } from "@/components/skip-link";
import { cn } from "@/lib/utils";

/** Mint title block plus content. Client-safe, so the error page can use it too; server pages use `Page`. */
export function PageFrame({ header, role, children }: { header?: React.ReactNode; role?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <SkipLink />
      <header className="relative z-2 rounded-b-3xl bg-mint pt-[env(safe-area-inset-top)]">
        <Plate />
        <div className="wrap flex min-h-18 items-center justify-between gap-4 py-3">
          <Link href="/" translate="no" className="inline-flex min-h-12 items-center gap-2.5 text-[1.15rem] leading-none font-bold text-title">
            <span className="grid size-[2.2rem] place-items-center rounded-[0.65rem] bg-brand text-white">
              <UtensilsIcon aria-hidden className="size-[1.2rem]" />
            </span>
            Titip Makan
          </Link>
          {role}
        </div>
        <div className="wrap min-h-6 pt-1.5 pb-6">{header}</div>
      </header>
      <main tabIndex={-1} className="wrap flex-1 pt-6 pb-14">
        {children}
      </main>
    </div>
  );
}

/** A faint plate in the corner of the title block: the only picture in the header. */
function Plate() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-1 overflow-hidden rounded-[inherit]">
      <svg viewBox="0 0 240 240" className="absolute -top-[3.6rem] -right-[3.4rem] size-60">
        <circle cx="120" cy="120" r="118" fill="#D4EFE8" />
        <circle cx="120" cy="120" r="82" fill="#E0F3EE" stroke="#C9E9E1" strokeWidth="3" />
      </svg>
    </div>
  );
}

export function PageTitle({ children, sub, className }: { children: React.ReactNode; sub?: React.ReactNode; className?: string }) {
  return (
    <>
      <h1 className={cn("text-[clamp(1.6rem,1.45rem+0.7vw,2rem)] tracking-[-0.01em] text-title", className)}>{children}</h1>
      {sub && <p className="mt-1 max-w-xl text-muted-foreground">{sub}</p>}
    </>
  );
}

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group mb-3 inline-flex min-h-12 items-center gap-2.5 font-semibold decoration-2 underline-offset-[0.2em] hover:underline"
    >
      <ChevronLeftIcon
        aria-hidden
        className="size-11 shrink-0 rounded-[0.8rem] border border-mint-deep bg-card p-3 transition-transform duration-200 ease-soft group-hover:-translate-x-[3px]"
      />
      <span className="line-clamp-2 min-w-0">{children}</span>
    </Link>
  );
}

/** Centred message for "nothing here", "not found" and similar states. */
export function EmptyState({ title, children, action, className }: { title?: string; children?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("surface px-5 py-8 text-center", className)}>
      {title && <h2 className="mb-1.5 text-[1.15rem]">{title}</h2>}
      {children && <p>{children}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
