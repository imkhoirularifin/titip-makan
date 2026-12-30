"use client";

import { CheckIcon, ChevronDownIcon, PencilIcon, Trash2Icon, UtensilsIcon } from "lucide-react";
import { useId, useState } from "react";
import { deleteOrder } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { EmptyState } from "@/components/page-frame";
import { Button } from "@/components/ui/button";
import {
  canOrder,
  feeShare,
  hasPrice,
  hasUnpriced,
  itemCount,
  orderTotal,
  PAY_LABEL,
  paidAmount,
  paymentFor,
  payStatus,
  rp,
  sameName,
  type OrderDTO,
  type OrderPayStatus,
  type SessionDTO,
} from "@/lib/domain";
import { cn } from "@/lib/utils";
import { FilterChip } from "./filter-chip";

export function OrderList({
  s,
  mine,
  admin,
  justSaved,
  onEdit,
  onPick,
}: {
  s: SessionDTO;
  mine: OrderDTO | null;
  admin: boolean;
  justSaved: string | null;
  onEdit: (o: OrderDTO) => void;
  onPick: () => void;
}) {
  const [filter, setFilter] = useState<OrderPayStatus | null>(null);
  // Rows the visitor opened or closed by hand; until then only their own (or just-saved) order is open.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const closed = s.status === "tutup";
  const open = canOrder(s);

  if (!s.orders.length) {
    return (
      <EmptyState
        title="Belum ada titipan"
        action={
          open && (
            <Button variant="outline" onClick={onPick}>
              <UtensilsIcon aria-hidden />
              Pilih menu
            </Button>
          )
        }
      >
        {closed
          ? "Sesi ini ditutup tanpa titipan."
          : !open
            ? "Batas pesan lewat sebelum ada yang menitip."
            : admin
              ? "Kirim sesi ini ke grup WhatsApp supaya teman ikut memilih."
              : "Jadilah yang pertama memilih makanan."}
      </EmptyState>
    );
  }

  const isNew = (o: OrderDTO) => sameName(o.nama, justSaved);
  // The just-saved order first, then the viewer's own, then newest first, so nobody has to scroll to find theirs.
  const rank = (o: OrderDTO) => (isNew(o) ? 2 : o.id === mine?.id ? 1 : 0);
  const shown = [...s.orders]
    .reverse()
    .sort((a, b) => rank(b) - rank(a))
    .filter((o) => !closed || !filter || payStatus(s, o) === filter);

  return (
    <>
      {closed && (
        <div role="group" aria-label="Pilih status bayar" className="mb-4 flex flex-wrap gap-1.5">
          {([null, "belum", "lunas"] as const).map((k) => (
            <FilterChip key={k ?? "_all"} pressed={filter === k} onClick={() => setFilter(k)}>
              {k ? PAY_LABEL[k] : "Semua"} ({k ? s.orders.filter((o) => payStatus(s, o) === k).length : s.orders.length})
            </FilterChip>
          ))}
        </div>
      )}
      {!shown.length ? (
        <EmptyState title={filter === "belum" ? "Semua sudah lunas" : "Belum ada yang lunas"}>
          {filter === "belum" ? "Tidak ada titipan yang perlu ditagih lagi." : "Status berubah begitu bukti bayar dikirim."}
        </EmptyState>
      ) : (
        <ul className="surface divide-y divide-border overflow-clip">
          {shown.map((o) => {
            const own = o.id === mine?.id;
            const expanded = toggled[o.id] ?? (own || isNew(o));
            return (
              <OrderRow
                key={o.id}
                s={s}
                o={o}
                own={own}
                isNew={isNew(o)}
                expanded={expanded}
                canEdit={open && (admin || own)}
                onToggle={() => setToggled((t) => ({ ...t, [o.id]: !expanded }))}
                onEdit={() => onEdit(o)}
              />
            );
          })}
        </ul>
      )}
    </>
  );
}

function OrderRow({
  s,
  o,
  own,
  isNew,
  expanded,
  canEdit,
  onToggle,
  onEdit,
}: {
  s: SessionDTO;
  o: OrderDTO;
  own: boolean;
  isNew: boolean;
  expanded: boolean;
  canEdit: boolean;
  onToggle: () => void;
  onEdit: () => void;
}) {
  const bodyId = useId();
  const fee = feeShare(s);
  const unpriced = hasUnpriced(o);
  const payment = paymentFor(s, o);
  const paid = paidAmount(s, o);
  // An old payment for several people never recorded each share, so its unpriced orders have no total of their own.
  const sharedTotal = !!payment && paid === null && unpriced;
  return (
    <li className={cn(isNew && "just-saved")}>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={bodyId}
        onClick={onToggle}
        className="grid min-h-14 w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-[1.1rem] py-2.5 text-left transition-colors hover:bg-mint focus-visible:-outline-offset-4"
      >
        <span className="min-w-0">
          <span className="font-semibold">
            {o.nama}
            {own && " (kamu)"}
          </span>
          {s.status !== "tutup" ? (
            <span className="block text-sm text-muted-foreground">{itemCount(o)} Item</span>
          ) : payment ? (
            <span className="block text-sm font-bold text-brand">
              <CheckIcon aria-hidden className="mr-1 inline size-4 -translate-y-px stroke-3" />
              Lunas{!sameName(payment.pembayar, o.nama) && `, dibayar ${payment.pembayar}`}
            </span>
          ) : (
            <span className="block text-sm text-muted-foreground">{PAY_LABEL.belum}</span>
          )}
        </span>
        <strong className="tabular">{sharedTotal ? "" : rp(paid ?? orderTotal(s, o))}</strong>
        <ChevronDownIcon aria-hidden className={cn("size-5 transition-transform duration-300 ease-soft", expanded && "rotate-180")} />
      </button>
      <div id={bodyId} hidden={!expanded} className="animate-enter px-[1.1rem] pt-0.5 pb-[1.1rem]">
        <ul>
          {o.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 py-0.5">
              <span className="min-w-0">
                {i.qty}× {i.nama}
                {i.dariKemasan && <span className="text-sm text-muted-foreground"> (harga dari kemasan)</span>}
              </span>
              {hasPrice(i) ? (
                <span className="tabular">{rp(i.harga * i.qty)}</span>
              ) : (
                <span className="text-right text-muted-foreground">{payment ? "Termasuk dibayar" : "Harga belum ada"}</span>
              )}
            </li>
          ))}
          {fee > 0 && (
            <li className="flex justify-between gap-4 py-0.5 text-muted-foreground">
              <span>Bagian ongkir</span>
              <span className="tabular">{rp(fee)}</span>
            </li>
          )}
        </ul>
        {o.catatan && (
          <p className="mt-1.5">
            <span className="text-muted-foreground">Catatan:</span> {o.catatan}
          </p>
        )}
        {sharedTotal && (
          <p className="mt-1.5 text-sm text-muted-foreground">
            Dibayar bersama {payment.orderIds.length} titipan, total {rp(payment.total)}.
          </p>
        )}
        {unpriced && !payment && (
          <p className="mt-1.5 text-sm text-muted-foreground">
            Total sementara, belum termasuk menu tanpa harga.{s.status === "tutup" && " Pembayar mengisi total dari struk saat membayar."}
          </p>
        )}
        {canEdit && (
          <div className="mt-3.5 flex flex-wrap gap-2.5">
            <Button variant="outline" onClick={onEdit}>
              <PencilIcon aria-hidden />
              Ubah pesanan
            </Button>
            <ConfirmButton
              trigger={
                <Button variant="destructive">
                  <Trash2Icon aria-hidden />
                  Batalkan
                </Button>
              }
              icon={<Trash2Icon aria-hidden />}
              destructive
              title={`Batalkan titipan ${o.nama}?`}
              description="Titipan ini dihapus dari daftar. Bagian ongkir penitip lain ikut dihitung ulang."
              confirmLabel="Batalkan titipan"
              successMessage={`Titipan ${o.nama} dibatalkan.`}
              onConfirm={() => deleteOrder(s.id, o.id)}
            />
          </div>
        )}
      </div>
    </li>
  );
}
