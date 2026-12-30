"use client";

// Earlier routes stay in the DOM while hidden, so the target is found from this link instead of by a page-wide id.
export function SkipLink() {
  return (
    <button
      type="button"
      onClick={(e) => e.currentTarget.parentElement?.querySelector("main")?.focus()}
      className="absolute -top-24 left-4 z-60 rounded-lg bg-foreground px-5 py-3 font-semibold text-white focus:top-4"
    >
      Langsung ke isi
    </button>
  );
}
