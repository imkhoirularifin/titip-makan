"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { submitPayment } from "@/app/actions";
import { FilePick, type Uploaded } from "@/components/file-pick";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { hasUnpriced, isPayable, orderTotal, rp, sameName, unpricedLines, type SessionDTO } from "@/lib/domain";

export function PayForm({ s, myName, destination }: { s: SessionDTO; myName: string; destination: React.ReactNode }) {
  const payable = s.orders.filter((o) => isPayable(s, o));
  const [picked, setPicked] = useState<string[]>(() => payable.filter((o) => sameName(o.nama, myName)).map((o) => o.id));
  const [totalDiisi, setTotalDiisi] = useState("");
  const [pembayar, setPembayar] = useState(myName);
  const [bukti, setBukti] = useState<Uploaded | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const errorBox = useRef<HTMLDivElement>(null);

  const chosen = payable.filter((o) => picked.includes(o.id));
  const lines = unpricedLines(chosen);
  const known = chosen.reduce((t, o) => t + orderTotal(s, o), 0);
  // With unpriced items the payer types one amount from the receipt; item prices stay empty.
  const needsTotal = lines.length > 0;
  const total = needsTotal ? Number(totalDiisi) || 0 : known;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: string[] = [];
    if (uploading) errs.push("Tunggu file bukti selesai diunggah.");
    if (!chosen.length) errs.push("Centang minimal satu titipan yang dibayar.");
    if (needsTotal && !(total > 0)) errs.push("Isi total yang kamu bayar sesuai struk atau kemasan.");
    else if (needsTotal && total < known) errs.push(`Total tidak boleh kurang dari harga yang sudah diketahui (${rp(known)}).`);
    if (!pembayar.trim()) errs.push("Nama pembayar wajib diisi.");
    if (!bukti) errs.push("Bukti pembayaran wajib dilampirkan (foto atau PDF).");
    setErrors(errs);
    if (errs.length) {
      requestAnimationFrame(() => errorBox.current?.focus());
      return;
    }
    start(async () => {
      const res = await submitPayment({
        sessionId: s.id,
        orderIds: chosen.map((o) => o.id),
        pembayar,
        bukti: { key: bukti!.key, type: bukti!.type, name: bukti!.name },
        totalDiisi: needsTotal ? total : undefined,
      });
      if (res && !res.ok) {
        setErrors([res.error]);
        requestAnimationFrame(() => errorBox.current?.focus());
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5">
      {errors.length > 0 && (
        <Alert variant="destructive" ref={errorBox} tabIndex={-1} className="outline-none">
          <AlertTitle>Periksa lagi</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-5">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Titipan yang kamu bayar</CardTitle>
          <CardDescription>Titipanmu sudah tercentang. Centang titipan teman jika kamu membayarinya.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul>
            {payable.map((o) => (
              <li key={o.id} className="border-b border-border">
                <Label className="flex min-h-14 cursor-pointer items-center gap-3 py-2 font-normal">
                  <Checkbox
                    checked={picked.includes(o.id)}
                    onCheckedChange={(on) => setPicked((p) => (on ? [...p, o.id] : p.filter((x) => x !== o.id)))}
                    className="size-5"
                  />
                  <span className="min-w-0 flex-1 break-words">
                    {o.nama}
                  </span>
                  <span className="tabular text-right">
                    {rp(orderTotal(s, o))}
                    {hasUnpriced(o) && <span className="block text-xs text-muted-foreground">+ menu tanpa harga</span>}
                  </span>
                </Label>
              </li>
            ))}
          </ul>

          {needsTotal && (
            <div className="mt-4 grid grid-cols-1 gap-2">
              <Label htmlFor="total-diisi" className="text-base font-semibold">
                Total yang kamu bayar
              </Label>
              <p className="text-sm text-muted-foreground">
                Ada menu tanpa harga: {lines.map((l) => `${l.qty}x ${l.nama}`).join(", ")}. Isi total keseluruhan sesuai struk atau
                kemasan, tidak perlu harga per menu.
                {known > 0 && ` Harga yang sudah diketahui: ${rp(known)}.`}
              </p>
              <Input
                id="total-diisi"
                inputMode="numeric"
                placeholder="Total dalam rupiah"
                className="tabular"
                value={totalDiisi}
                onChange={(e) => setTotalDiisi(e.target.value.replace(/[^\d]/g, ""))}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Transfer ke</CardTitle>
        </CardHeader>
        <CardContent>{destination}</CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Bukti</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4">
          <div className="grid grid-cols-1 gap-2">
            <Label htmlFor="pembayar">
              Nama pembayar <span className="font-normal text-muted-foreground">(wajib)</span>
            </Label>
            <Input id="pembayar" value={pembayar} onChange={(e) => setPembayar(e.target.value)} autoComplete="name" />
          </div>
          <FilePick
            kind="bukti"
            label="Foto atau file bukti"
            hint="Tangkapan layar transfer, foto struk, atau PDF (maksimal 5 MB)."
            accept="image/*,application/pdf"
            value={bukti}
            onChange={setBukti}
            onBusyChange={setUploading}
          />
        </CardContent>
      </Card>

      <div className="glass glass-bar fixed inset-x-0 bottom-0 z-40 border-x-0 border-b-0">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div aria-live="polite">
            <p className="text-xs text-muted-foreground">Total yang ditransfer</p>
            <p className="tabular text-2xl font-semibold text-primary">{rp(total)}</p>
          </div>
          <div className="flex gap-2">
            <Link href={`/sesi/${s.id}`} className={buttonVariants({ variant: "ghost" })}>
              Batal
            </Link>
            <Button type="submit" size="lg" className="rounded-full" disabled={pending || uploading}>
              {pending ? "Mengirim..." : "Kirim bukti"}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
