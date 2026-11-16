"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { fillPrices } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MenuItemDTO } from "@/lib/domain";

export function PriceDialog({ sessionId, missing }: { sessionId: string; missing: MenuItemDTO[] }) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function save(e: React.FormEvent) {
    e.preventDefault();
    const prices = missing
      .map((m) => ({ menuItemId: m.id, harga: Number(values[m.id] || 0) }))
      .filter((p) => p.harga > 0);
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
      toast.success(`${res.data} harga tersimpan. Total titipan sudah dihitung ulang.`);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>Lengkapi harga sekarang</DialogTrigger>
      <DialogContent>
        <form onSubmit={save} className="grid grid-cols-1 gap-4" noValidate>
          <DialogHeader>
            <DialogTitle>Lengkapi harga</DialogTitle>
            <DialogDescription>Harga yang diisi langsung dipakai di semua titipan yang memesan menu ini. Boleh diisi sebagian dulu.</DialogDescription>
          </DialogHeader>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {missing.map((m) => (
            <div key={m.id} className="grid grid-cols-1 gap-2">
              <Label htmlFor={`p-${m.id}`}>{m.nama}</Label>
              <Input
                id={`p-${m.id}`}
                inputMode="numeric"
                placeholder="Harga dalam rupiah"
                className="tabular"
                value={values[m.id] ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, [m.id]: e.target.value.replace(/[^\d]/g, "") }))}
              />
            </div>
          ))}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Menyimpan..." : "Simpan harga"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
