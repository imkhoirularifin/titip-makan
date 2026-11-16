"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Tersalin.");
  } catch {
    toast.error("Browser menolak menyalin. Salin manual dari teks di atas.");
  }
}

export function CopyButton({ text, label }: { text: string; label: string }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={() => copyText(text)}>
      {label}
    </Button>
  );
}
