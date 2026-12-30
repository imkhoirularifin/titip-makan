import { cn } from "@/lib/utils";

export function FilterChip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "min-h-11 min-w-11 shrink-0 cursor-pointer rounded-lg border-[1.5px] px-2.5 py-1 text-sm font-semibold transition-[background-color,color,scale] duration-150 focus-visible:rounded-lg active:scale-95",
        pressed ? "border-brand bg-brand text-white" : "border-line bg-card hover:bg-mint",
      )}
    >
      {children}
    </button>
  );
}
