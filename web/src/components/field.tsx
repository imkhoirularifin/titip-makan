"use client";

import { CircleAlertIcon } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function FieldError({ id, children }: { id?: string; children?: React.ReactNode }) {
  return (
    <div role="alert">
      {children && (
        <p id={id} className="flex items-start gap-1.5 font-semibold text-destructive">
          <CircleAlertIcon aria-hidden className="mt-[0.12em] size-5 shrink-0" />
          <span>{children}</span>
        </p>
      )}
    </div>
  );
}

/** ids for the hint and error of a field, ready to spread on its input. */
export const describe = (id: string, { hint, error }: { hint?: boolean; error?: string }) => ({
  "aria-invalid": error ? true : undefined,
  "aria-describedby": [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
});

export function Field({
  id,
  label,
  hint,
  optional,
  error,
  className,
  children,
}: {
  id: string;
  label: React.ReactNode;
  hint?: React.ReactNode;
  optional?: boolean;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("mt-[1.1rem] grid grid-cols-[minmax(0,1fr)] gap-1.5", className)}>
      <Label htmlFor={id}>
        {label}
        {optional && <Optional />}
      </Label>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {children}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

export const Optional = () => <span className="font-normal text-muted-foreground"> (boleh kosong)</span>;

/** One numbered part of a form. */
export function Step({ no, title, intro, children }: { no: number; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section className="surface px-[1.1rem] pt-[1.1rem] pb-[1.3rem] not-first:mt-5 sm:px-7 sm:pt-6 sm:pb-7">
      <h2 className="flex items-baseline gap-3 text-[1.15rem]">
        <span className="min-w-[1.1ch] text-brand">{no}</span>
        {title}
      </h2>
      {intro && <p className="mt-1.5 text-muted-foreground">{intro}</p>}
      {children}
    </section>
  );
}

const digits = (v: string) => v.replace(/\D/g, "").replace(/^0+/, "");
const grouped = new Intl.NumberFormat("id-ID");

/** Rupiah input: value is plain digits, shown with thousand dots while typing. */
export function MoneyInput({ value, onValueChange, className, ...props }: Omit<React.ComponentProps<"input">, "value" | "onChange"> & { value: string; onValueChange: (digits: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  // Caret position counted from the right, because dots only ever appear to the left of it.
  const fromRight = useRef<number | null>(null);
  const shown = value ? grouped.format(Number(value)) : "";
  useLayoutEffect(() => {
    if (fromRight.current === null || !ref.current) return;
    const at = Math.max(0, shown.length - fromRight.current);
    ref.current.setSelectionRange(at, at);
    fromRight.current = null;
  }, [shown]);
  return (
    <Input
      ref={ref}
      inputMode="numeric"
      autoComplete="off"
      className={cn("tabular", className)}
      value={shown}
      onChange={(e) => {
        fromRight.current = e.target.value.length - (e.target.selectionEnd ?? e.target.value.length);
        onValueChange(digits(e.target.value).slice(0, 9));
      }}
      {...props}
    />
  );
}

/** Brings the first wrong field into view, focuses it, and shakes it once. */
export function pointTo(el: HTMLElement | null | undefined) {
  if (!el) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  if (!calm) {
    const box = el.closest<HTMLElement>("[data-shake]") ?? el;
    box.animate([0, -6, 6, -6, 6, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 320 });
  }
}
