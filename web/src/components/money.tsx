"use client";

import { useEffect, useRef, useState } from "react";
import { rp } from "@/lib/domain";
import { cn } from "@/lib/utils";

/** A total that counts to its new value, so the change is seen instead of just swapped. */
export function Money({ value, className }: { value: number; className?: string }) {
  const [shown, setShown] = useState(value);
  const current = useRef(value);
  useEffect(() => {
    const from = current.current;
    if (from === value) return;
    const show = (n: number) => {
      current.current = n;
      setShown(n);
    };
    if (document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = setTimeout(() => show(value));
      return () => clearTimeout(t);
    }
    let start = 0;
    let frame = requestAnimationFrame(function step(t) {
      start ||= t;
      const k = Math.min(1, (t - start) / 320);
      show(Math.round(from + (value - from) * (1 - (1 - k) ** 3)));
      if (k < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span className={cn("tabular", className)}>{rp(shown)}</span>;
}
