"use client";

import { CheckIcon, Trash2Icon, UploadIcon } from "lucide-react";
import { useId, useRef, useState } from "react";
import { discardUploadAction, uploadFile } from "@/app/actions";
import { FieldError, Optional } from "@/components/field";
import { Spinner } from "@/components/spinner";
import { Button, buttonVariants } from "@/components/ui/button";
import type { UploadKind } from "@/lib/uploads";
import { cn } from "@/lib/utils";

export type Uploaded = { key: string; url: string; type: string; name: string };

// Uploads as soon as a file is picked, so the form submit only carries the stored key.
export function FilePick({
  id,
  kind,
  label,
  hint,
  accept,
  value,
  onChange,
  onBusyChange,
  optional,
  error: formError,
}: {
  id: string;
  kind: UploadKind;
  label: string;
  hint: string;
  accept: string;
  value: Uploaded | null;
  onChange: (file: Uploaded | null) => void;
  onBusyChange?: (busy: boolean) => void;
  optional?: boolean;
  error?: string;
}) {
  const labelId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<{ busy: boolean; error: string }>({ busy: false, error: "" });
  const error = status.error || (value ? "" : formError);

  // The server keeps any file a saved session or payment still uses, so this only removes fresh uploads.
  function discard(file: Uploaded | null) {
    if (file) discardUploadAction(file.key).catch(() => {});
  }

  async function pick(file: File | undefined) {
    if (!file) return;
    setStatus({ busy: true, error: "" });
    onBusyChange?.(true);
    const fd = new FormData();
    fd.set("file", file);
    fd.set("kind", kind);
    try {
      const res = await uploadFile(fd);
      if (res.ok) {
        discard(value);
        onChange(res.data);
        setStatus({ busy: false, error: "" });
      } else {
        setStatus({ busy: false, error: res.error });
      }
    } catch {
      setStatus({ busy: false, error: "Upload gagal. File mungkin lebih dari 12 MB, atau koneksi terputus." });
    } finally {
      onBusyChange?.(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="mt-[1.1rem] grid gap-1.5">
      <span id={labelId} className="font-bold">
        {label}
        {optional && <Optional />}
      </span>
      <div
        data-shake
        onDragEnter={() => setDragging(true)}
        onDragLeave={() => setDragging(false)}
        onDrop={() => setDragging(false)}
        className={cn(
          "relative flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[0.8rem] border-2 border-dashed border-input p-4 transition-colors hover:border-foreground hover:bg-mint",
          dragging && "border-foreground bg-mint",
          error && "border-destructive bg-destructive-soft",
        )}
      >
        {/* The file input covers the whole box, so clicking or dropping anywhere on it works. */}
        <input
          ref={input}
          id={id}
          type="file"
          accept={accept}
          aria-labelledby={labelId}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
          disabled={status.busy}
          onChange={(e) => pick(e.target.files?.[0])}
          className="peer absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-progress"
        />
        {status.busy ? (
          <p aria-live="polite" className="flex min-h-11 items-center gap-2.5 font-semibold">
            <Spinner />
            Mengunggah dan mengompres file…
          </p>
        ) : value ? (
          <>
            {value.type.startsWith("image/") && (
              // eslint-disable-next-line @next/next/no-img-element -- served from our own MinIO proxy route
              <img src={value.url} alt={`Pratinjau ${label.toLowerCase()}`} width={88} height={88} className="size-22 animate-enter rounded-[0.5rem] border-2 border-foreground bg-white object-cover" />
            )}
            <p id={`${id}-hint`} className="min-w-0 flex-[1_1_11rem]">
              <strong className="flex items-start gap-1.5">
                <CheckIcon aria-hidden className="check-draw mt-0.5 size-5 shrink-0 text-brand" />
                <span className="line-clamp-2 min-w-0 [overflow-wrap:anywhere]">{value.name}</span>
              </strong>
              <span className="text-sm text-muted-foreground">Tekan untuk mengganti file.</span>
            </p>
            <Button
              type="button"
              variant="outline"
              className="relative z-1"
              onClick={() => {
                discard(value);
                onChange(null);
                input.current?.focus();
              }}
            >
              <Trash2Icon aria-hidden />
              Hapus file
            </Button>
          </>
        ) : (
          <>
            <p id={`${id}-hint`} className="flex-[1_1_11rem] text-muted-foreground">
              {hint}
            </p>
            <span aria-hidden className={cn(buttonVariants({ variant: "outline" }), "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ring")}>
              <UploadIcon />
              Pilih file
            </span>
          </>
        )}
      </div>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}
