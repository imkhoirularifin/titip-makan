import { LockIcon } from "lucide-react";
import { Suspense } from "react";
import { PageFrame } from "@/components/page-frame";
import { isAdmin } from "@/lib/auth";

export function Page({ header, children }: { header?: React.ReactNode; children: React.ReactNode }) {
  return (
    <PageFrame
      header={header}
      role={
        <Suspense fallback={null}>
          <AdminChip />
        </Suspense>
      }
    >
      {children}
    </PageFrame>
  );
}

async function AdminChip() {
  if (!(await isAdmin())) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg bg-card px-3 py-1 text-sm font-semibold text-brand">
      <LockIcon aria-hidden className="size-4" />
      Admin
    </span>
  );
}
