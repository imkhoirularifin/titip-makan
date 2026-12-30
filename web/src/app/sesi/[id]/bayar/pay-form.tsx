"use client";

import { SendIcon } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { submitPayment } from "@/app/actions";
import { ActionBar } from "@/components/action-bar";
import { describe, Field, FieldError, MoneyInput, pointTo, Step } from "@/components/field";
import { FilePick, type Uploaded } from "@/components/file-pick";
import { Money } from "@/components/money";
import { Spinner } from "@/components/spinner";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { hasUnpriced, isPayable, orderTotal, rp, sameName, unpricedLines, type OrderDTO, type SessionDTO } from "@/lib/domain";
import { PayDestination } from "../pay-destination";
import { Line, Rule, TotalLine } from "../side-panels";

const example = new Intl.NumberFormat("id-ID");

export function PayForm({ s, myName }: { s: SessionDTO; myName: string }) {
  const payable = s.orders.filter((o) => isPayable(s, o));
  const [picked, setPicked] = useState<string[]>(() => payable.filter((o) => sameName(o.nama, myName)).map((o) => o.id));
  const [jumlah, setJumlah] = useState<Record<string, string>>({});
  const [pembayar, setPembayar] = useState(myName);
  const [bukti, setBukti] = useState<Uploaded | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  const chosen = payable.filter((o) => picked.includes(o.id));
  // Orders with unpriced items get their own amount from the receipt, so a payer covering friends can split it fairly.
  const typedOrders = chosen.filter(hasUnpriced);
  const share = (o: OrderDTO) => (hasUnpriced(o) ? Number(jumlah[o.id]) || 0 : orderTotal(s, o));
  const total = chosen.reduce((t, o) => t + share(o), 0);
  const clear = (key: string) => setErrors((old) => Object.fromEntries(Object.entries(old).filter(([k]) => k !== key)));

  function showErrors(errs: Record<string, string>) {
    setErrors(errs);
    requestAnimationFrame(() => pointTo(form.current?.querySelector<HTMLElement>("[data-form-error], [aria-invalid=true]")));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    const errs: Record<string, string> = {};
    if (!chosen.length) errs.titipan = "Centang minimal satu nama yang kamu bayar.";
    for (const o of typedOrders) {
      const known = orderTotal(s, o);
      if (!(share(o) > 0)) errs[o.id] = `Isi total untuk ${o.nama} sesuai struk atau kemasan.`;
      else if (share(o) < known) errs[o.id] = `Terlalu kecil. Harga yang sudah diketahui ${rp(known)}.`;
    }
    if (!bukti) errs.bukti = uploading ? "Tunggu file bukti selesai diunggah." : "Lampirkan foto atau PDF bukti transfer dulu.";
    if (!pembayar.trim()) errs.pembayar = "Isi nama yang membayar.";
    if (Object.keys(errs).length || !bukti) return showErrors(errs);
    setErrors({});
    start(async () => {
      const res = await submitPayment({
        sessionId: s.id,
        orderIds: chosen.map((o) => o.id),
        pembayar,
        bukti: { key: bukti.key, type: bukti.type, name: bukti.name },
        jumlah: Object.fromEntries(typedOrders.map((o) => [o.id, share(o)])),
      });
      if (res && !res.ok) showErrors({ form: res.error });
    });
  }

  const send = (className: string) => (
    <Button type="submit" className={className} disabled={pending || uploading} focusableWhenDisabled>
      {pending ? <Spinner /> : <SendIcon aria-hidden />}
      {pending ? "Mengirim…" : "Kirim bukti"}
    </Button>
  );

  return (
    <form ref={form} onSubmit={submit} noValidate className="grid items-start gap-7 *:min-w-0 desk:grid-cols-[minmax(0,1fr)_minmax(18rem,21.5rem)] desk:gap-10">
      <div>
        {errors.form && (
          <Alert variant="destructive" data-form-error tabIndex={-1} className="mb-5">
            <AlertTitle>Bukti belum terkirim</AlertTitle>
            {errors.form}
          </Alert>
        )}
        <Step no={1} title="Bayar untuk siapa?" intro="Centang juga nama teman kalau kamu membayarinya.">
          <ul className="mt-3 divide-y divide-border">
            {payable.map((o, i) => (
              <li key={o.id}>
                <label
                  data-shake
                  className="-mx-2 grid min-h-[3.4rem] cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3.5 rounded-lg px-2 py-2 transition-colors hover:bg-mint"
                >
                  <Checkbox
                    checked={picked.includes(o.id)}
                    aria-invalid={i === 0 && errors.titipan ? true : undefined}
                    aria-describedby={errors.titipan ? "titipan-error" : undefined}
                    onCheckedChange={(on) => {
                      clear("titipan");
                      setPicked((p) => (on ? [...p, o.id] : p.filter((x) => x !== o.id)));
                    }}
                  />
                  <span className="min-w-0">
                    <strong>{o.nama}</strong>
                    {sameName(o.nama, myName) && " (kamu)"}
                    <span className="block text-sm text-muted-foreground">{o.items.map((it) => it.nama).join(", ")}</span>
                  </span>
                  <span className="text-right">
                    <span className="tabular">{rp(orderTotal(s, o))}</span>
                    {hasUnpriced(o) && <span className="block text-sm text-muted-foreground">+ tanpa harga</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <FieldError id="titipan-error">{errors.titipan}</FieldError>
          {typedOrders.map((o) => {
            const known = orderTotal(s, o);
            const id = `jumlah-${o.id}`;
            return (
              <Field
                key={o.id}
                id={id}
                className="animate-enter"
                label={`Total untuk ${o.nama}`}
                error={errors[o.id]}
                hint={
                  <>
                    {unpricedLines([o])
                      .map((l) => `${l.qty}× ${l.nama}`)
                      .join(", ")}{" "}
                    belum ada harganya. Lihat struk atau kemasan, lalu isi total untuk {o.nama}
                    {known > 0 && ` (paling sedikit ${rp(known)})`}.
                  </>
                }
              >
                <MoneyInput
                  id={id}
                  placeholder={`Contoh: ${example.format(known + 3000)}…`}
                  value={jumlah[o.id] ?? ""}
                  onValueChange={(v) => {
                    clear(o.id);
                    setJumlah((j) => ({ ...j, [o.id]: v }));
                  }}
                  {...describe(id, { hint: true, error: errors[o.id] })}
                />
              </Field>
            );
          })}
        </Step>

        <Step no={2} title="Transfer ke sini">
          <div className="mt-3.5">
            <PayDestination s={s} />
          </div>
        </Step>

        <Step no={3} title="Lampirkan bukti">
          <FilePick
            id="bukti"
            kind="bukti"
            label="Foto atau PDF bukti transfer"
            hint="Tangkapan layar transfer, foto struk, atau PDF. Paling besar 5 MB."
            accept="image/*,application/pdf"
            value={bukti}
            onChange={(f) => {
              clear("bukti");
              setBukti(f);
            }}
            onBusyChange={setUploading}
            error={errors.bukti}
          />
          <Field id="pembayar" label="Nama yang membayar" error={errors.pembayar}>
            <Input
              id="pembayar"
              name="pembayar"
              autoComplete="name"
              maxLength={60}
              value={pembayar}
              onChange={(e) => {
                clear("pembayar");
                setPembayar(e.target.value);
              }}
              {...describe("pembayar", { error: errors.pembayar })}
            />
          </Field>
        </Step>
      </div>

      <aside aria-label="Rincian transfer" className="sticky top-4 hidden desk:block">
        <div className="surface p-[1.1rem]">
          <h2 className="mb-2.5 text-[1.15rem]">Yang ditransfer</h2>
          {chosen.length ? (
            chosen.map((o) => (
              <Line key={o.id} label={o.nama} className="animate-enter">
                {share(o) ? rp(share(o)) : "isi totalnya"}
              </Line>
            ))
          ) : (
            <p className="text-muted-foreground">Centang minimal satu nama.</p>
          )}
          <Rule />
          <TotalLine>
            <Money value={total} />
          </TotalLine>
          {send("mt-[1.1rem] w-full")}
        </div>
      </aside>

      <ActionBar>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block text-sm">Yang ditransfer</span>
          <Money value={total} className="text-[1.2rem] font-bold" />
        </span>
        {send("")}
      </ActionBar>
    </form>
  );
}
