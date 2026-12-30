"use client";

import { useLayoutEffect, useRef } from "react";

// Bottom action bar for narrow screens; wide screens show the same action in the side panel.
// A drag that starts on it must not scroll the page behind it.
// iOS Safari ignores `touch-action: none`, so touchmove is also cancelled with a non-passive listener;
// taps still fire because only movement is blocked.
export function ActionBar({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const block = (e: TouchEvent) => e.preventDefault();
    el.addEventListener("touchmove", block, { passive: false });
    // Lets the footer and the toasts make room (globals.css). Cleanup also runs when Next hides this route.
    document.body.dataset.bar = "";
    return () => {
      el.removeEventListener("touchmove", block);
      delete document.body.dataset.bar;
    };
  }, []);
  return (
    <div
      ref={ref}
      className="fixed inset-x-0 bottom-0 z-20 animate-bar touch-none overscroll-none border-t border-border bg-card pt-3 pb-[max(0.7rem,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgb(39_47_50/0.14)] desk:hidden"
    >
      <div className="wrap flex items-center justify-between gap-3">{children}</div>
    </div>
  );
}
