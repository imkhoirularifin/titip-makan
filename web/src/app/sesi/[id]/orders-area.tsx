"use client";

import { SendIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ActionBar } from "@/components/action-bar";
import { Money } from "@/components/money";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { canOrder, isPayable, rp, sameName, type OrderDTO, type SessionDTO } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { cartFrom, emptyCart, summarize, type Cart } from "./cart";
import { MenuTab } from "./menu-tab";
import { OrderDialog } from "./order-dialog";
import { OrderList } from "./order-list";
import { ProofList } from "./proof-list";
import { CartPanel, PayPanel, RecapPanel } from "./side-panels";

export function OrdersArea({ s, myName, admin }: { s: SessionDTO; myName: string; admin: boolean }) {
  const params = useSearchParams();
  const open = canOrder(s);
  const closed = s.status === "tutup";
  const tabs = [
    ...(open ? [{ id: "menu", label: "Pilih menu" }] : []),
    { id: "titipan", label: `Titipan (${s.orders.length})` },
    ...(closed ? [{ id: "bukti", label: `Bukti bayar (${s.payments.length})` }] : []),
  ];
  // The tab lives in the URL, so links can point at one and a reload keeps it.
  const active = Math.max(0, tabs.findIndex((t) => t.id === params.get("tab")));
  const tab = tabs[active].id;

  const [cart, setCart] = useState<Cart>(emptyCart);
  const [checking, setChecking] = useState(false);
  const [justSaved, setJustSaved] = useState<string | null>(null);
  const [spoken, setSpoken] = useState("");
  const top = useRef<HTMLDivElement>(null);

  const mine = s.orders.find((o) => sameName(o.nama, myName)) ?? null;
  const editing = s.orders.find((o) => o.id === cart.editingId) ?? null;
  const summary = summarize(s, cart);

  const goTo = (next: string) => {
    window.history.replaceState(null, "", `?tab=${next}`);
    if (next !== "titipan") setJustSaved(null);
    requestAnimationFrame(() => {
      if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: "start" });
    });
  };

  const edit = (o: OrderDTO) => {
    setCart(cartFrom(o));
    goTo("menu");
  };

  const step = (id: string, d: 1 | -1) => {
    const stepped = (c: Cart): Cart => ({ ...c, qty: { ...c.qty, [id]: Math.min(99, Math.max(0, (c.qty[id] ?? 0) + d)) } });
    const after = summarize(s, stepped(cart));
    setCart(stepped);
    setSpoken(`${s.menu.find((m) => m.id === id)?.nama}: ${stepped(cart).qty[id]} Item. Total ${rp(after.total)}.`);
    if (checking && !after.count) {
      setChecking(false);
      toast("Semua menu sudah dikurangi. Pilih menu lagi, ya.");
    }
  };

  const payable = closed && s.orders.some((o) => isPayable(s, o));

  return (
    <div
      className={cn(
        "grid items-start gap-7 *:min-w-0 desk:grid-cols-[minmax(0,1fr)_minmax(18rem,21.5rem)] desk:gap-10",
        // On phones a closed session shows how to pay first; an open one shows the list first.
        closed ? "max-desk:[&>aside]:order-first" : "",
      )}
    >
      <div ref={top} className="scroll-mt-2">
        {!open && !closed && (
          <p className="surface mb-5 px-[1.1rem] py-4">
            Titipan baru tidak bisa dibuat lagi. {admin ? "Tutup sesi untuk memulai pembayaran." : "Tunggu admin menutup sesi, lalu pembayaran dibuka."}
          </p>
        )}
        <Tabs value={tab} onValueChange={(v) => goTo(v as string)}>
          {tabs.length > 1 && (
            <TabsList aria-label="Bagian sesi" count={tabs.length} active={active} className="mb-[1.1rem]">
              {tabs.map((t) => (
                <TabsTrigger key={t.id} value={t.id}>
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          )}
          {open && (
            <TabsContent value="menu">
              <MenuTab s={s} qty={cart.qty} mine={mine} editing={editing} onStep={step} onEditMine={edit} onCancelEdit={() => setCart(emptyCart)} />
            </TabsContent>
          )}
          <TabsContent value="titipan">
            <OrderList s={s} mine={mine} admin={admin} justSaved={justSaved} onEdit={edit} onPick={() => goTo("menu")} />
          </TabsContent>
          {closed && (
            <TabsContent value="bukti">
              <ProofList s={s} />
            </TabsContent>
          )}
        </Tabs>
      </div>

      {closed ? (
        <aside aria-label="Pembayaran">
          <PayPanel s={s} mine={mine} />
        </aside>
      ) : tab === "menu" ? (
        <aside aria-label="Pesanan yang sedang dipilih" className="sticky top-4 hidden desk:block">
          <CartPanel cart={summary} onNext={() => setChecking(true)} />
        </aside>
      ) : (
        <aside aria-label="Rekap sesi" className="desk:sticky desk:top-4">
          <RecapPanel s={s} />
        </aside>
      )}

      {tab === "menu" && summary.count > 0 && (
        <ActionBar>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block text-sm">
              {summary.count} Item{summary.fee > 0 && " + ongkir"}
            </span>
            <Money value={summary.total} className="text-[1.2rem] font-bold" />
          </span>
          <Button className="px-7" onClick={() => setChecking(true)}>
            Lanjut
          </Button>
        </ActionBar>
      )}
      {payable && (
        <ActionBar>
          <Link href={`/sesi/${s.id}/bayar`} className={buttonVariants({ className: "flex-1" })}>
            <SendIcon aria-hidden />
            Kirim bukti bayar
          </Link>
        </ActionBar>
      )}

      {open && (
        <OrderDialog
          s={s}
          cart={cart}
          summary={summary}
          editing={editing}
          suggestedName={mine ? "" : myName}
          open={checking}
          onOpenChange={setChecking}
          onStep={step}
          onCart={(patch) => setCart((c) => ({ ...c, ...patch }))}
          onSaved={(nama) => {
            setChecking(false);
            setCart(emptyCart);
            setJustSaved(nama);
            goTo("titipan");
          }}
        />
      )}
      <p aria-live="polite" className="sr-only">
        {spoken}
      </p>
    </div>
  );
}
