import { Skeleton } from "@/components/ui/skeleton";

export function PageSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="grid grid-cols-1 gap-4">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-40 rounded-3xl bg-card" />
      <Skeleton className="h-24 rounded-2xl bg-card" />
      <Skeleton className="h-24 rounded-2xl bg-card" />
    </div>
  );
}
