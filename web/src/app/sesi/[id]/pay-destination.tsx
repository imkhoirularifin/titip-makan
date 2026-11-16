import { CopyButton } from "@/components/copy-button";
import type { SessionDTO } from "@/lib/domain";

export function PayDestination({ s }: { s: SessionDTO }) {
  return (
    <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start">
      {s.qrisUrl && (
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element -- served from our MinIO proxy route */}
          <img src={s.qrisUrl} alt={`Kode QRIS untuk membayar sesi ${s.nama}`} className="w-full max-w-64 rounded-xl bg-white" />
          <figcaption className="mt-1 text-xs text-muted-foreground">Pindai dari aplikasi bank atau e-wallet.</figcaption>
        </figure>
      )}
      {s.rekening && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">
              {s.rekening.bank} a.n. {s.rekening.atasNama}
            </p>
            <p className="tabular text-xl font-semibold break-all">{s.rekening.nomor}</p>
          </div>
          <CopyButton text={s.rekening.nomor} label="Salin nomor" />
        </div>
      )}
    </div>
  );
}
