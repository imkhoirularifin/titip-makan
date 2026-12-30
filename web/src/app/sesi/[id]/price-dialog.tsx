"use client";

import { CheckIcon, TagIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { fillPrices } from "@/app/actions";
import { Field, FieldError, MoneyInput } from "@/components/field";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { MenuItemDTO } from "@/lib/domain";

export function PriceDialog({ sessionId, missing }: { sessionId: string; missing: MenuItemDTO[] }) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function save(e: React.FormEvent) {
    e.preventDefault();
    const prices = missing.map((m) => ({ menuItemId: m.id, harga: Number(values[m.id] || 0) })).filter((p) => p.harga > 0);
    if (!prices.length) {
      setError("Isi minimal satu harga.");
      return;
    }
    start(async () => {
      const res = await fillPrices({ sessionId, prices });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setOpen(false);
      setValues({});
      setError("");
      toast.success(`${res.data} harga tersimpan. Total titipan sudah dihitung ulang.`);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="icon-lg" className="tip" aria-label="Lengkapi harga" />}>
        <TagIcon aria-hidden />
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={save} className="flex min-h-0 flex-auto flex-col" noValidate>
          <DialogHeader>
            <DialogTitle>Lengkapi harga</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <DialogDescription>Harga yang diisi langsung dipakai di semua titipan yang memesan menu ini. Boleh diisi sebagian dulu.</DialogDescription>
            {missing.map((m) => (
              <Field key={m.id} id={`p-${m.id}`} label={m.nama}>
                <MoneyInput
                  id={`p-${m.id}`}
                  placeholder="Contoh: 12.000…"
                  value={values[m.id] ?? ""}
                  onValueChange={(v) => {
                    setError("");
                    setValues((old) => ({ ...old, [m.id]: v }));
                  }}
                />
              </Field>
            ))}
            <div className="mt-3">
              <FieldError>{error}</FieldError>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button type="submit" disabled={pending} focusableWhenDisabled>
              {pending ? <Spinner /> : <CheckIcon aria-hidden />}
              {pending ? "Menyimpan…" : "Simpan harga"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
