"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyButton({ text, label, className }: { text: string; label: string; className?: string }) {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      toast.error("Browser menolak menyalin. Tekan lama teksnya, lalu pilih Salin.");
      return;
    }
    setDone(true);
    toast.success("Sudah disalin. Tinggal ditempel.");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 2500);
  }

  return (
    <Button type="button" variant="outline" className={className} onClick={copy}>
      {done ? <CheckIcon aria-hidden className="check-draw" /> : <CopyIcon aria-hidden />}
      {done ? "Tersalin" : label}
    </Button>
  );
}
