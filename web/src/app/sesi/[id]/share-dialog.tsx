"use client";

import { useState } from "react";
import { toast } from "sonner";
import { copyText } from "@/components/copy-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { waText, type SessionDTO } from "@/lib/domain";

function canShareFiles() {
  try {
    return typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [new File(["x"], "x.txt", { type: "text/plain" })] });
  } catch {
    return false;
  }
}

export function ShareDialog({ s }: { s: SessionDTO }) {
  const [link, setLink] = useState("");
  const [filesOk, setFilesOk] = useState(false);
  const [sharing, setSharing] = useState(false);
  const text = waText(s, link);
  const fileCount = s.payments.length + (s.qrisUrl ? 1 : 0);

  async function shareWithFiles() {
    setSharing(true);
    try {
      const sources = [
        ...(s.qrisUrl ? [{ url: s.qrisUrl, name: "qris.jpg" }] : []),
        ...s.payments.map((p, i) => ({ url: p.bukti.url, name: `bukti-${i + 1}.${p.bukti.type === "application/pdf" ? "pdf" : "jpg"}` })),
      ];
      const files = await Promise.all(
        sources.map(async (f) => {
          const blob = await (await fetch(f.url)).blob();
          return new File([blob], f.name, { type: blob.type });
        }),
      );
      await navigator.share({ text: waText(s, link, true), files });
    } catch (err) {
      if ((err as Error).name !== "AbortError") toast.error(`Gagal membagikan: ${(err as Error).message}`);
    } finally {
      setSharing(false);
    }
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) {
          setLink(`${location.origin}/sesi/${s.id}`);
          setFilesOk(canShareFiles());
        }
      }}
    >
      <DialogTrigger render={<Button variant="outline" />}>Kirim ke WhatsApp</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Kirim ke WhatsApp</DialogTitle>
          <DialogDescription>Rekap titipan dan status bayar. Link di akhir pesan membuka halaman ini, termasuk foto bukti.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-2">
          <Label htmlFor="wa-text">Pratinjau pesan</Label>
          <Textarea id="wa-text" readOnly value={text} className="field-sizing-fixed h-[min(40dvh,22rem)] min-h-40 resize-none overflow-y-auto text-xs" />
          {fileCount > 0 && (
            <p className="text-xs text-muted-foreground">
              Link WhatsApp hanya membawa teks.{" "}
              {filesOk
                ? `Pakai "Bagikan dengan lampiran" untuk ikut mengirim ${fileCount} file (QRIS dan bukti).`
                : "Browser ini tidak bisa melampirkan file; gambar bukti bisa dibuka lewat link di pesan."}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => copyText(text)}>
            Salin teks
          </Button>
          {fileCount > 0 && filesOk && (
            <Button variant="outline" onClick={shareWithFiles} disabled={sharing}>
              {sharing ? "Menyiapkan file..." : "Bagikan dengan lampiran"}
            </Button>
          )}
          <a className={buttonVariants()} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener">
            Buka WhatsApp
          </a>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
