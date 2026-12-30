"use client";

import { ExternalLinkIcon, PaperclipIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CopyButton } from "@/components/copy-button";
import { WhatsAppIcon } from "@/components/icons";
import { Spinner } from "@/components/spinner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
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

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "application/pdf": "pdf" };

// Chrome refuses a share with more than 10 files or about 50 MB in total ("Share too large").
const MAX_FILES = 10;
const MAX_BYTES = 40 * 1024 * 1024;
const MAX_SIDE = 1600;

// Phone photos are often several MB; a smaller JPEG keeps the batch under the size cap and still reads fine in chat.
async function shrink(blob: Blob): Promise<Blob> {
  if (!blob.type.startsWith("image/") || blob.type === "image/gif" || blob.size < 500 * 1024) return blob;
  try {
    const img = await createImageBitmap(blob);
    const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    img.close();
    const out = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    return out && out.size < blob.size ? out : blob;
  } catch {
    return blob;
  }
}

// Browsers reject shared files whose extension does not match their type, so the name follows the real type.
async function loadFile(url: string, base: string, fallbackType: string) {
  const blob = await shrink(await (await fetch(url)).blob());
  const type = EXT[blob.type] ? blob.type : fallbackType;
  return new File([blob], `${base}.${EXT[type] ?? "jpg"}`, { type });
}

function toBatches(files: File[]) {
  const batches: File[][] = [];
  let cur: File[] = [];
  let bytes = 0;
  for (const f of files) {
    if (cur.length && (cur.length === MAX_FILES || bytes + f.size > MAX_BYTES)) {
      batches.push(cur);
      cur = [];
      bytes = 0;
    }
    cur.push(f);
    bytes += f.size;
  }
  if (cur.length) batches.push(cur);
  return batches;
}

export function ShareDialog({ s }: { s: SessionDTO }) {
  const [link, setLink] = useState("");
  const [filesOk, setFilesOk] = useState(false);
  const [batches, setBatches] = useState<File[][] | null>(null);
  const [next, setNext] = useState(0);
  const [prepError, setPrepError] = useState(false);
  const text = waText(s, link);
  const fileCount = s.payments.length + (s.qrisUrl ? 1 : 0);

  // Files are fetched when the dialog opens: share() must run right after the click, and a slow download in between
  // makes the browser treat it as not user-initiated ("Permission denied").
  function prepareFiles() {
    setBatches(null);
    setNext(0);
    setPrepError(false);
    Promise.all([
      ...(s.qrisUrl ? [loadFile(s.qrisUrl, "qris", "image/jpeg")] : []),
      ...s.payments.map((p, i) => loadFile(p.bukti.url, `bukti-${i + 1}`, p.bukti.type)),
    ])
      .then((files) => setBatches(toBatches(files)))
      .catch(() => setPrepError(true));
  }

  async function shareWithFiles() {
    if (!batches) return;
    const i = next < batches.length ? next : 0;
    // Too many files for one share go out in parts; the recap rides with the first part only.
    const data =
      i === 0
        ? { text: waText(s, link, true), files: batches[0] }
        : { text: `Lampiran ${s.nama} (bagian ${i + 1}/${batches.length})`, files: batches[i] };
    if (!navigator.canShare?.(data)) {
      toast.error("Browser ini menolak salah satu file. Pakai Salin teks atau Buka WhatsApp.");
      return;
    }
    try {
      await navigator.share(data);
      setNext(i + 1);
    } catch (err) {
      const name = (err as Error).name;
      if (name === "AbortError") return;
      toast.error(
        name === "NotAllowedError"
          ? "Browser menolak membagikan file. Coba sekali lagi, atau pakai Salin teks."
          : `Gagal membagikan: ${(err as Error).message}`,
      );
    }
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) {
          setLink(`${location.origin}/sesi/${s.id}`);
          const ok = canShareFiles();
          setFilesOk(ok);
          if (ok && fileCount > 0) prepareFiles();
        }
      }}
    >
      <DialogTrigger render={<Button variant="outline" size="icon-lg" className="tip" aria-label="Kirim ke WhatsApp" />}>
        <WhatsAppIcon />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Kirim ke WhatsApp</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <DialogDescription>Rekap titipan dan status bayar. Link di akhir pesan membuka halaman ini, termasuk foto bukti.</DialogDescription>
          <Label htmlFor="wa-text" className="mt-4 mb-1.5 block">
            Isi pesan
          </Label>
          <Textarea id="wa-text" readOnly value={text} className="h-[min(38dvh,20rem)] resize-none bg-mint" />
          {fileCount > 0 && (
            <p className="mt-2 text-sm text-muted-foreground">
              Link WhatsApp hanya membawa teks.{" "}
              {filesOk
                ? `Pakai “Bagikan dengan lampiran” untuk ikut mengirim ${fileCount} file (QRIS dan bukti).${
                    batches && batches.length > 1 ? ` File dikirim dalam ${batches.length} bagian karena batas browser; tekan tombolnya sekali per bagian.` : ""
                  }`
                : "Browser ini tidak bisa melampirkan file; gambar bukti bisa dibuka lewat link di pesan."}
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <CopyButton text={text} label="Salin teks" />
          {fileCount > 0 && filesOk && (
            <Button variant="outline" onClick={prepError ? prepareFiles : shareWithFiles} disabled={!batches && !prepError} focusableWhenDisabled>
              {!batches && !prepError ? <Spinner /> : <PaperclipIcon aria-hidden />}
              {prepError
                ? "Gagal memuat file, coba lagi"
                : !batches
                  ? "Menyiapkan file…"
                  : batches.length > 1
                    ? `Bagikan lampiran ${(next < batches.length ? next : 0) + 1}/${batches.length}`
                    : "Bagikan dengan lampiran"}
            </Button>
          )}
          <a className={buttonVariants()} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener">
            <ExternalLinkIcon aria-hidden />
            Buka WhatsApp
          </a>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
