import { cn } from "cn"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="skeleton" className={cn("animate-pulse rounded-lg bg-mint-deep", className)} {...props} />
}

export { Skeleton }
