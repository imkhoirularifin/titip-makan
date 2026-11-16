"use client";

import { useId, useRef, useState } from "react";
import { discardUploadAction, uploadFile } from "@/app/actions";
import { Button } from "@/components/ui/button";
import type { UploadKind } from "@/lib/uploads";

export type Uploaded = { key: string; url: string; type: string; name: string };

// Uploads as soon as a file is picked, so the form submit only carries the stored key.
export function FilePick({
  kind,
  label,
  hint,
  accept,
  value,
  onChange,
  onBusyChange,
  invalid,
}: {
  kind: UploadKind;
  label: string;
  hint?: string;
  accept: string;
  value: Uploaded | null;
  onChange: (file: Uploaded | null) => void;
  onBusyChange?: (busy: boolean) => void;
  invalid?: boolean;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ busy: boolean; error: string }>({ busy: false, error: "" });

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
    <div className="grid grid-cols-1 gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <input
        ref={input}
        id={id}
        type="file"
        accept={accept}
        aria-invalid={invalid || !!status.error}
        className="min-h-11 w-full rounded-xl border border-input bg-input/30 px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-secondary-foreground aria-invalid:border-destructive"
        onChange={(e) => pick(e.target.files?.[0])}
        disabled={status.busy}
      />
      <p aria-live="polite" className="text-xs text-muted-foreground">
        {status.busy ? "Mengunggah dan mengompres file..." : ""}
      </p>
      {status.error && (
        <p role="alert" className="text-sm text-destructive">
          {status.error}
        </p>
      )}
      {value && (
        <div className="flex flex-wrap items-end gap-3">
          {value.type.startsWith("image/") ? (
            // eslint-disable-next-line @next/next/no-img-element -- served from our own MinIO proxy route
            <img src={value.url} alt={`Pratinjau ${label.toLowerCase()}`} className="max-h-56 rounded-xl border border-border bg-white object-contain" />
          ) : (
            <a href={value.url} target="_blank" rel="noopener" className="text-sm underline underline-offset-4">
              {value.name}
            </a>
          )}
          <Button type="button" variant="ghost" size="sm" onClick={() => {
              discard(value);
              onChange(null);
            }}
          >
            Hapus {label.toLowerCase()}
          </Button>
        </div>
      )}
    </div>
  );
}
