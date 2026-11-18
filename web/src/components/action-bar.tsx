"use client";

import { useEffect, useRef } from "react";

// Sticky bottom action bar. A drag that starts on it must not scroll the page behind it.
// iOS Safari ignores `touch-action: none`, so touchmove is also cancelled with a non-passive listener;
// taps still fire because only movement is blocked.
export function ActionBar({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const block = (e: TouchEvent) => e.preventDefault();
    el.addEventListener("touchmove", block, { passive: false });
    return () => el.removeEventListener("touchmove", block);
  }, []);
  return (
    <div ref={ref} className="glass glass-bar fixed inset-x-0 bottom-0 z-40 touch-none overscroll-none border-x-0 border-b-0">
      {children}
    </div>
  );
}
