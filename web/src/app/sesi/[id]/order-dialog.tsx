"use client";

import { CheckIcon, PlusIcon } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveOrder } from "@/app/actions";
import { describe, Field, pointTo } from "@/components/field";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { sameName, type OrderDTO, type SessionDTO } from "@/lib/domain";
import type { Cart, CartSummary } from "./cart";
import { MenuRow } from "./menu-row";
import { CartTotal, Rule } from "./side-panels";

/** Last check before saving: the picked menu, then name and note. */
export function OrderDialog({
  s,
  cart,
  summary,
  editing,
  suggestedName,
  open,
  onOpenChange,
  onStep,
  onCart,
  onSaved,
}: {
  s: SessionDTO;
  cart: Cart;
  summary: CartSummary;
  editing: OrderDTO | null;
  suggestedName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStep: (id: string, d: 1 | -1) => void;
  onCart: (patch: Partial<Cart>) => void;
  onSaved: (nama: string) => void;
}) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const nameInput = useRef<HTMLInputElement>(null);
  const nama = cart.nama ?? suggestedName;

  function reject(text: string) {
    setError(text);
    requestAnimationFrame(() => pointTo(nameInput.current));
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    const name = nama.trim();
    if (!name) return reject("Isi nama dulu supaya makananmu tidak tertukar.");
    const twin = s.orders.find((o) => sameName(o.nama, name) && o.id !== editing?.id);
    if (twin) return reject(`Nama ${twin.nama} sudah dipakai. Tambahkan pembeda, misalnya “${twin.nama} 2”.`);
    start(async () => {
      const res = await saveOrder({
        sessionId: s.id,
        orderId: editing?.id ?? null,
        nama: name,
        catatan: cart.catatan,
        items: summary.lines.map(({ m, n }) => ({ menuItemId: m.id, qty: n })),
      });
      if (!res.ok) return reject(res.error);
      toast.success(editing ? `Titipan ${res.data} sudah diperbarui.` : `Titipan ${res.data} sudah tercatat.`);
      onSaved(res.data);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setError("");
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <form onSubmit={save} noValidate className="flex min-h-0 flex-auto flex-col">
          <DialogHeader>
            <DialogTitle>{editing ? `Ubah titipan ${editing.nama}` : "Periksa titipanmu"}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <ul className="px-2.5">
              {summary.lines.map(({ m, n }) => (
                <MenuRow key={m.id} m={m} n={n} onStep={(d) => onStep(m.id, d)} />
              ))}
            </ul>
            <Rule />
            <CartTotal cart={summary} />
            <Field id="order-nama" label="Nama kamu" error={error}>
              <Input
                ref={nameInput}
                id="order-nama"
                name="nama"
                autoComplete="name"
                maxLength={60}
                placeholder="Contoh: Bu Sri…"
                value={nama}
                onChange={(e) => {
                  setError("");
                  onCart({ nama: e.target.value });
                }}
                {...describe("order-nama", { error })}
              />
            </Field>
            <Field id="order-catatan" label="Catatan" optional>
              <Input
                id="order-catatan"
                name="catatan"
                autoComplete="off"
                maxLength={300}
                placeholder="Contoh: tanpa bawang…"
                value={cart.catatan}
                onChange={(e) => onCart({ catatan: e.target.value })}
              />
            </Field>
          </DialogBody>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              <PlusIcon aria-hidden />
              Tambah lagi
            </DialogClose>
            <Button type="submit" disabled={pending} focusableWhenDisabled>
              {pending ? <Spinner /> : <CheckIcon aria-hidden />}
              {pending ? "Menyimpan…" : editing ? "Simpan perubahan" : "Simpan titipan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
