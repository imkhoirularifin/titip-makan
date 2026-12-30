"use client";

import { MinusIcon, PlusIcon } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { hasPrice, rp, type MenuItemDTO } from "@/lib/domain";
import { cn } from "@/lib/utils";

export function MenuRow({ m, n, onStep }: { m: MenuItemDTO; n: number; onStep: (d: 1 | -1) => void }) {
  const plus = useRef<HTMLButtonElement>(null);
  // The number rolls up when added and down when removed; 0 means "not touched yet", so nothing moves on load.
  const [dir, setDir] = useState<0 | 1 | -1>(0);
  const step = (d: 1 | -1) => {
    setDir(d);
    // The minus button disappears at zero; keep the keyboard focus in this row.
    if (d < 0 && n === 1) plus.current?.focus({ preventScroll: true });
    onStep(d);
  };
  return (
    <li
      className={cn(
        "relative flex flex-wrap items-center gap-x-2.5 gap-y-2 border-t border-border py-3 sm:gap-x-5",
        "before:absolute before:inset-x-[-0.6rem] before:inset-y-0 before:rounded-lg before:bg-mint before:transition-[opacity,scale] before:duration-200 before:ease-soft",
        n ? "before:opacity-100" : "before:scale-x-[0.97] before:opacity-0",
      )}
    >
      <span className="relative flex min-w-0 flex-[1_1_6.2rem] flex-col sm:flex-row sm:items-baseline sm:gap-2">
        <span className="min-w-0 leading-snug font-semibold">{m.nama}</span>
        <span aria-hidden className="hidden min-w-4 flex-1 -translate-y-1 border-b-2 border-dotted border-border sm:block" />
        {hasPrice(m) ? <span className="tabular">{rp(m.harga)}</span> : <span className="text-muted-foreground">Harga belum ada</span>}
      </span>
      <span className="relative ml-auto flex min-w-[7.7rem] items-center justify-end gap-0.5">
        {n > 0 && (
          <>
            <Button type="button" variant="outline" size="icon" aria-label={`Kurangi ${m.nama}`} onClick={() => step(-1)}>
              <MinusIcon aria-hidden />
            </Button>
            <output aria-label={`${n} Item ${m.nama}`} className="grid size-8 place-items-center overflow-hidden text-[1.1rem] font-bold tabular-nums">
              <span
                key={n}
                className={cn(dir !== 0 && "animate-[roll_.2s_var(--ease-soft)]")}
                style={{ "--roll-from": dir < 0 ? "-100%" : "100%" } as React.CSSProperties}
              >
                {n}
              </span>
            </output>
          </>
        )}
        <Button key="plus" ref={plus} type="button" variant="outline" size={n ? "icon" : "default"} aria-label={`Tambah ${m.nama}`} onClick={() => step(1)}>
          <PlusIcon aria-hidden />
          {!n && "Tambah"}
        </Button>
      </span>
    </li>
  );
}
