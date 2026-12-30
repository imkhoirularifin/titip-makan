import { PageFrame } from "@/components/page-frame";
import { Skeleton } from "@/components/ui/skeleton";

export function PageSkeleton({ label }: { label: string }) {
  return (
    <PageFrame
      header={
        <div className="grid gap-2.5 pt-1">
          <Skeleton className="h-8 w-60 max-w-full" />
          <Skeleton className="h-5 w-72 max-w-full" />
        </div>
      }
    >
      <div role="status" aria-live="polite" className="grid gap-4">
        <span className="sr-only">{label}</span>
        <Skeleton className="surface h-40" />
        <Skeleton className="surface h-24" />
      </div>
    </PageFrame>
  );
}
