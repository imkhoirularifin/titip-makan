"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { submitPayment } from "@/app/actions";
import { ActionBar } from "@/components/action-bar";
import { FilePick, type Uploaded } from "@/components/file-pick";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { hasUnpriced, isPayable, orderTotal, rp, sameName, unpricedLines, type OrderDTO, type SessionDTO } from "@/lib/domain";

export function PayForm({ s, myName, destination }: { s: SessionDTO; myName: string; destination: React.ReactNode }) {
  const payable = s.orders.filter((o) => isPayable(s, o));
  const [picked, setPicked] = useState<string[]>(() => payable.filter((o) => sameName(o.nama, myName)).map((o) => o.id));
  const [jumlah, setJumlah] = useState<Record<string, string>>({});
  const [pembayar, setPembayar] = useState(myName);
  const [bukti, setBukti] = useState<Uploaded | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const errorBox = useRef<HTMLDivElement>(null);

  const chosen = payable.filter((o) => picked.includes(o.id));
  // Orders with unpriced items get their own amount from the receipt, so a payer covering friends can split it fairly.
  const typedOrders = chosen.filter(hasUnpriced);
  const share = (o: OrderDTO) => (hasUnpriced(o) ? Number(jumlah[o.id]) || 0 : orderTotal(s, o));
  const total = chosen.reduce((t, o) => t + share(o), 0);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: string[] = [];
    if (uploading) errs.push("Tunggu file bukti selesai diunggah.");
    if (!chosen.length) errs.push("Centang minimal satu titipan yang dibayar.");
    for (const o of typedOrders) {
      const known = orderTotal(s, o);
      if (!(share(o) > 0)) errs.push(`Isi jumlah bayar untuk ${o.nama} sesuai struk atau kemasan.`);
      else if (share(o) < known) errs.push(`Jumlah untuk ${o.nama} tidak boleh kurang dari harga yang sudah diketahui (${rp(known)}).`);
    }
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
        jumlah: Object.fromEntries(typedOrders.map((o) => [o.id, share(o)])),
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

          {typedOrders.length > 0 && (
            <div className="mt-4 grid grid-cols-1 gap-3">
              <div>
                <p className="text-base font-semibold">Jumlah bayar per titipan</p>
                <p className="text-sm text-muted-foreground">
                  Ada menu tanpa harga. Isi jumlah tiap orang sesuai struk atau kemasan, tidak perlu harga per menu.
                </p>
              </div>
              {typedOrders.map((o) => {
                const lines = unpricedLines([o]);
                const known = orderTotal(s, o);
                return (
                  <div key={o.id} className="grid grid-cols-1 gap-1.5">
                    <Label htmlFor={`jumlah-${o.id}`}>{o.nama}</Label>
                    <Input
                      id={`jumlah-${o.id}`}
                      inputMode="numeric"
                      placeholder="Jumlah dalam rupiah"
                      className="tabular"
                      value={jumlah[o.id] ?? ""}
                      onChange={(e) => setJumlah((j) => ({ ...j, [o.id]: e.target.value.replace(/[^\d]/g, "") }))}
                    />
                    <p className="text-xs text-muted-foreground">
                      Tanpa harga: {lines.map((l) => `${l.qty}x ${l.nama}`).join(", ")}
                      {known > 0 && `. Sudah diketahui ${rp(known)}.`}
                    </p>
                  </div>
                );
              })}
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

      <ActionBar>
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
      </ActionBar>
    </form>
  );
}
