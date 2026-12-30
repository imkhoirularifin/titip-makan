"use client";

import { SendIcon } from "lucide-react";
import Link from "next/link";
import { Money } from "@/components/money";
import { Button, buttonVariants } from "@/components/ui/button";
import { hasPrice, hasUnpriced, isPayable, itemsTotal, orderTotal, rp, sessionTotal, type OrderDTO, type SessionDTO } from "@/lib/domain";
import { cn } from "@/lib/utils";
import type { CartSummary } from "./cart";
import { PayDestination } from "./pay-destination";

export const Rule = () => <hr className="my-3 border-border" />;

export function Line({ label, children, className }: { label: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex justify-between gap-4 py-0.5", className)}>
      <span className="min-w-0">{label}</span>
      <span className="tabular">{children}</span>
    </div>
  );
}

export function TotalLine({ label = "Total", children }: { label?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-0.5 font-bold">
      <span className="min-w-0">{label}</span>
      <span className="tabular text-[1.3rem] leading-tight">{children}</span>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="surface p-[1.1rem]">
      <h2 className="mb-2.5 text-[1.15rem]">{title}</h2>
      {children}
    </div>
  );
}

export function CartPanel({ cart, onNext }: { cart: CartSummary; onNext: () => void }) {
  return (
    <Panel title="Pesananmu">
      {!cart.count ? (
        <p className="text-muted-foreground">Belum ada yang dipilih. Tekan “Tambah” di samping menu, nanti muncul di sini.</p>
      ) : (
        <>
          <ul>
            {cart.lines.map(({ m, n }) => (
              <li key={m.id} className="animate-enter">
                <Line label={`${n}× ${m.nama}`}>{hasPrice(m) ? rp(m.harga * n) : "belum ada"}</Line>
              </li>
            ))}
          </ul>
          <Rule />
          <CartTotal cart={cart} />
          <Button className="mt-[1.1rem] w-full" onClick={onNext}>
            Lanjut
          </Button>
        </>
      )}
    </Panel>
  );
}

export function CartTotal({ cart }: { cart: CartSummary }) {
  return (
    <>
      {cart.fee > 0 && (
        <Line label="Bagian ongkir, perkiraan" className="text-muted-foreground">
          {rp(cart.fee)}
        </Line>
      )}
      <TotalLine>
        <Money value={cart.total} />
      </TotalLine>
      {cart.unpriced && <p className="text-sm text-muted-foreground">Menu tanpa harga dihitung nanti, dari struk atau kemasan.</p>}
    </>
  );
}

export function RecapPanel({ s }: { s: SessionDTO }) {
  return (
    <Panel title="Rekap sementara">
      <Line label="Penitip">{s.orders.length} orang</Line>
      <Line label="Makanan">{rp(s.orders.reduce((t, o) => t + itemsTotal(o), 0))}</Line>
      {s.biayaLain > 0 && <Line label="Ongkir, dibagi rata">{rp(s.biayaLain)}</Line>}
      <Rule />
      <TotalLine>{rp(sessionTotal(s))}</TotalLine>
      {s.orders.some(hasUnpriced) && <p className="text-sm text-muted-foreground">Belum termasuk menu tanpa harga.</p>}
      <p className="mt-2 text-sm text-muted-foreground">Pembayaran dibuka setelah admin menutup sesi.</p>
    </Panel>
  );
}

export function PayPanel({ s, mine }: { s: SessionDTO; mine: OrderDTO | null }) {
  if (!s.orders.some((o) => isPayable(s, o))) {
    return (
      <Panel title={s.orders.length ? "Semua sudah lunas" : "Tidak ada tagihan"}>
        <TotalLine>{rp(sessionTotal(s))}</TotalLine>
      </Panel>
    );
  }
  const myBill = mine && isPayable(s, mine) ? mine : null;
  return (
    <Panel title={myBill ? "Bagianmu" : "Bayar ke"}>
      {myBill && (
        <>
          <p className="tabular text-2xl leading-tight font-bold">{rp(orderTotal(s, myBill))}</p>
          {hasUnpriced(myBill) && <p className="text-sm text-muted-foreground">Belum termasuk menu tanpa harga</p>}
          <Rule />
        </>
      )}
      <PayDestination s={s} />
      <Link href={`/sesi/${s.id}/bayar`} className={buttonVariants({ className: "mt-[1.1rem] hidden w-full desk:flex" })}>
        <SendIcon aria-hidden />
        Kirim bukti bayar
      </Link>
      <p className="mt-3.5 text-sm text-muted-foreground">Bisa sekalian membayar titipan teman, cukup satu bukti.</p>
    </Panel>
  );
}
