"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { ChevronUpIcon } from "lucide-react";
import { toast } from "sonner";
import { deleteOrder, saveOrder } from "@/app/actions";
import { ActionBar } from "@/components/action-bar";
import { ConfirmButton } from "@/components/confirm-button";
import { PayStatus } from "@/components/status";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  canOrder,
  feeShare,
  groupMenu,
  hasPrice,
  hasUnpriced,
  orderTotal,
  PAY_LABEL,
  paidAmount,
  paymentFor,
  payStatus,
  rp,
  sameName,
  type MenuItemDTO,
  type OrderDTO,
  type OrderPayStatus,
  type SessionDTO,
} from "@/lib/domain";
import { cn } from "@/lib/utils";

type Tab = "pesan" | "titipan" | "bukti";

export function OrdersArea({
  s,
  myName,
  admin,
  proofs,
}: {
  s: SessionDTO;
  myName: string;
  admin: boolean;
  proofs: React.ReactNode;
}) {
  const open = canOrder(s);
  const closed = s.status === "tutup";
  const [tab, setTab] = useState<Tab>(open ? "pesan" : "titipan");
  const [editingId, setEditingId] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const editing = s.orders.find((o) => o.id === editingId) ?? null;
  const mine = s.orders.find((o) => sameName(o.nama, myName)) ?? null;
  // The viewer's own order goes first so they never have to scroll the whole list to find it.
  const ordered = mine ? [mine, ...s.orders.filter((o) => o.id !== mine.id)] : s.orders;
  const [payFilter, setPayFilter] = useState<OrderPayStatus | null>(null);
  const shown = payFilter ? ordered.filter((o) => payStatus(s, o) === payFilter) : ordered;

  const goTo = (next: Tab) => {
    setTab(next);
    requestAnimationFrame(() => {
      if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: "start" });
    });
  };
  const edit = (o: OrderDTO) => {
    setEditingId(o.id);
    goTo("pesan");
  };

  return (
    <div ref={top} className="mt-6 scroll-mt-2">
      <Tabs value={tab} onValueChange={(v) => goTo(v as Tab)}>
        <div className="sticky top-0 z-30 -mx-4 bg-background px-4 py-2">
          <TabsList className="h-12 w-full">
            {open && (
              <TabsTrigger value="pesan" className="h-full">
                Pesan menu
              </TabsTrigger>
            )}
            <TabsTrigger value="titipan" className="h-full">
              Titipan ({s.orders.length})
            </TabsTrigger>
            {closed && (
              <TabsTrigger value="bukti" className="h-full">
                Bukti bayar ({s.payments.length})
              </TabsTrigger>
            )}
          </TabsList>
        </div>

        {open && (
          <TabsContent value="pesan" className="mt-2">
            {mine && !editing && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ok p-4 text-ok-foreground">
                <p className="min-w-0 text-sm">
                  Kamu sudah nitip atas nama <strong>{mine.nama}</strong>: {mine.items.reduce((n, i) => n + i.qty, 0)} item
                  {hasUnpriced(mine) ? "" : `, ${rp(orderTotal(s, mine))}`}.
                </p>
                <Button size="sm" variant="outline" onClick={() => edit(mine)}>
                  Ubah titipanku
                </Button>
              </div>
            )}
            <OrderForm
              key={editingId ?? "new"}
              s={s}
              myName={mine && !editing ? "" : myName}
              editing={editing}
              onDone={() => {
                setEditingId(null);
                goTo("titipan");
              }}
              onCancel={() => setEditingId(null)}
            />
          </TabsContent>
        )}

        <TabsContent value="titipan" className="mt-2">
          {!s.orders.length ? (
            <EmptyState
              text={closed ? "Sesi ditutup tanpa titipan." : "Belum ada yang nitip. Kirim sesi ini ke grup WhatsApp supaya teman ikut memilih."}
              action={open ? <Button onClick={() => goTo("pesan")}>Pilih menu</Button> : null}
            />
          ) : (
            <>
              {closed && (
                <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="group" aria-label="Filter status bayar">
                  {([null, "belum", "lunas"] as const).map((k) => {
                    const count = k ? s.orders.filter((o) => payStatus(s, o) === k).length : s.orders.length;
                    return (
                      <button
                        key={k ?? "_all"}
                        type="button"
                        aria-pressed={payFilter === k}
                        onClick={() => setPayFilter(k)}
                        className={cn(
                          "min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                          payFilter === k ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-foreground/40",
                        )}
                      >
                        {k ? PAY_LABEL[k] : "Semua"} ({count})
                      </button>
                    );
                  })}
                </div>
              )}
              {!shown.length ? (
                <p className="rounded-2xl bg-card p-6 text-center text-sm text-muted-foreground">
                  {payFilter === "belum" ? "Semua titipan sudah lunas." : "Belum ada titipan yang lunas."}
                </p>
              ) : (
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {shown.map((o) => (
                    <OrderCard key={o.id} s={s} o={o} mine={o.id === mine?.id} canEdit={open && (admin || sameName(o.nama, myName))} onEdit={() => edit(o)} />
                  ))}
                </ul>
              )}
            </>
          )}
        </TabsContent>

        {closed && (
          <TabsContent value="bukti" className="mt-2">
            {proofs}
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

function EmptyState({ text, action }: { text: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-card p-6 text-center">
      <p className="text-sm text-muted-foreground">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

const normalize = (v: string) => v.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

function OrderForm({
  s,
  myName,
  editing,
  onDone,
  onCancel,
}: {
  s: SessionDTO;
  myName: string;
  editing: OrderDTO | null;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [nama, setNama] = useState(editing?.nama ?? myName);
  const [catatan, setCatatan] = useState(editing?.catatan ?? "");
  const [qty, setQty] = useState<Record<string, number>>(() =>
    Object.fromEntries((editing?.items ?? []).filter((i) => i.menuItemId).map((i) => [i.menuItemId!, i.qty])),
  );
  const [query, setQuery] = useState("");
  const [kategori, setKategori] = useState<string | null>(null);
  // "preview" lists the picked items; "checkout" adds name and note before saving.
  const [sheet, setSheet] = useState<null | "preview" | "checkout">(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const categories = useMemo(() => [...new Set(s.menu.map((m) => m.kategori).filter(Boolean))], [s.menu]);
  const q = normalize(query);
  const filtered = s.menu.filter(
    (m) => (!kategori || m.kategori === kategori) && (!q || normalize(m.nama).includes(q) || normalize(m.kategori).includes(q)),
  );
  const picked = s.menu.filter((m) => (qty[m.id] ?? 0) > 0);
  const itemCount = picked.reduce((n, m) => n + qty[m.id], 0);
  const subtotal = picked.reduce((t, m) => t + (hasPrice(m) ? qty[m.id] * m.harga : 0), 0);
  const pickedUnpriced = picked.some((m) => !hasPrice(m));
  const step = (id: string, d: number) => setQty((p) => ({ ...p, [id]: Math.min(99, Math.max(0, (p[id] ?? 0) + d)) }));

  function save(e: React.FormEvent) {
    e.preventDefault();
    const items = picked.map((m) => ({ menuItemId: m.id, qty: qty[m.id] }));
    if (!nama.trim()) return setError("Nama kamu wajib diisi.");
    if (!items.length) return setError("Pilih minimal satu menu.");
    start(async () => {
      const res = await saveOrder({ sessionId: s.id, orderId: editing?.id ?? null, nama, catatan, items });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setError("");
      setSheet(null);
      toast.success(editing ? `Titipan ${res.data} diperbarui.` : `Titipan ${res.data} tersimpan.`);
      if (!editing) {
        setQty({});
        setCatatan("");
      }
      onDone();
    });
  }

  return (
    <div>
      {editing && (
        <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-card px-4 py-3 ring-1 ring-primary/50">
          <p className="min-w-0 text-sm">
            Mengubah titipan <strong>{editing.nama}</strong>
          </p>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Batal ubah
          </Button>
        </div>
      )}

      {s.menuFotoUrl && (
        <details className="mb-3 rounded-2xl bg-card px-4 ring-1 ring-border">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">Lihat foto menu asli</summary>
          {/* eslint-disable-next-line @next/next/no-img-element -- served from our MinIO proxy route */}
          <img src={s.menuFotoUrl} alt={`Foto menu ${s.tempat || s.nama}`} className="mb-3 w-full rounded-lg" />
        </details>
      )}

      {/* Search stays visible under the tabs while scrolling a long menu. */}
      <div className="sticky top-16 z-20 -mx-4 bg-background px-4 pb-2">
        <div className="relative">
          <Label htmlFor="menu-search" className="sr-only">
            Cari menu
          </Label>
          <Input
            id="menu-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Cari di ${s.menu.length} menu`}
            autoComplete="off"
            enterKeyHint="search"
            className="pr-11"
          />
          {query && (
            <Button variant="ghost" size="icon" className="absolute top-0 right-0" aria-label="Hapus pencarian" onClick={() => setQuery("")}>
              ×
            </Button>
          )}
        </div>
        {categories.length > 1 && (
          <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="group" aria-label="Filter kategori">
            {[null, ...categories].map((k) => (
              <button
                key={k ?? "_all"}
                type="button"
                aria-pressed={kategori === k}
                onClick={() => setKategori(k)}
                className={cn(
                  "min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  kategori === k ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-foreground/40",
                )}
              >
                {k ?? "Semua"}
              </button>
            ))}
          </div>
        )}
      </div>

      {!filtered.length ? (
        <EmptyState
          text={query ? `Tidak ada menu yang cocok dengan "${query}".` : "Tidak ada menu di kategori ini."}
          action={
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                setKategori(null);
              }}
            >
              Tampilkan semua menu
            </Button>
          }
        />
      ) : (
        <div className="mt-2 grid grid-cols-1 gap-4">
          {(q ? [{ kategori: "", items: filtered }] : groupMenu(filtered)).map((g) => (
            <section key={g.kategori || "_"} aria-label={g.kategori || "Menu"}>
              {g.kategori && <h3 className="mb-2 text-sm font-semibold text-muted-foreground">{g.kategori}</h3>}
              <ul className="grid grid-cols-1 gap-2">
                {g.items.map((m) => (
                  <MenuRow key={m.id} m={m} n={qty[m.id] ?? 0} onStep={(d) => step(m.id, d)} showKategori={!!q} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* Tap the summary to preview the picked items without scrolling back through the menu. */}
      <ActionBar>
        <div className="mx-auto max-w-3xl px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={!itemCount}
              onClick={() => setSheet("preview")}
              className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default"
            >
              <span className="min-w-0" aria-live="polite">
                <span className="block text-xs text-muted-foreground">{itemCount ? `${itemCount} item dipilih, ketuk untuk lihat` : "Belum ada menu dipilih"}</span>
                <span className="tabular block text-xl font-semibold text-primary">
                  {rp(subtotal)}
                  {pickedUnpriced && <span className="text-xs font-normal text-muted-foreground"> + tanpa harga</span>}
                </span>
              </span>
              {itemCount > 0 && <ChevronUpIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />}
            </button>
            <Button size="lg" className="rounded-full" disabled={!itemCount} onClick={() => setSheet("checkout")}>
              {editing ? "Periksa perubahan" : "Lanjut"}
            </Button>
          </div>
        </div>
      </ActionBar>

      <Drawer open={sheet !== null} onOpenChange={(open) => {
          if (open) return;
          setSheet(null);
          setError("");
        }}>
        <DrawerContent className="mx-auto max-w-3xl">
          <form onSubmit={save} noValidate className="flex min-h-0 flex-1 flex-col">
            <DrawerHeader className="text-left">
              <DrawerTitle className="text-xl">
                {sheet === "preview" ? "Pesananmu" : editing ? `Ubah titipan ${editing.nama}` : "Periksa titipan"}
              </DrawerTitle>
              <DrawerDescription className="text-left">
                {sheet === "preview" ? "Ubah jumlah di sini, lalu lanjut isi nama." : "Cek pilihanmu, lalu simpan."}
              </DrawerDescription>
            </DrawerHeader>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
              {error && (
                <Alert variant="destructive" className="mb-3">
                  <AlertTitle>Periksa lagi</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <ul className="grid grid-cols-1 gap-2">
                {picked.map((m) => (
                  <MenuRow key={m.id} m={m} n={qty[m.id]} onStep={(d) => step(m.id, d)} />
                ))}
              </ul>
              {!picked.length && <p className="py-4 text-center text-sm text-muted-foreground">Semua menu sudah dikurangi. Tutup lalu pilih menu lagi.</p>}
              <div className="receipt-rule mt-3 flex justify-between pt-2 text-sm">
                <span>Subtotal{s.biayaLain ? ", belum termasuk ongkir" : ""}</span>
                <span className="tabular font-semibold">{rp(subtotal)}</span>
              </div>
              {pickedUnpriced && <p className="mt-1 text-xs text-muted-foreground">Menu tanpa harga dihitung nanti, oleh admin atau dari struk saat bayar.</p>}
              {sheet === "checkout" && (
                <>
                <div className="mt-4 grid grid-cols-1 gap-2">
                  <Label htmlFor="order-nama">
                    Nama kamu <span className="font-normal text-muted-foreground">(wajib)</span>
                  </Label>
                  <Input id="order-nama" value={nama} onChange={(e) => setNama(e.target.value)} autoComplete="name" />
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2">
                  <Label htmlFor="order-catatan">Catatan</Label>
                  <Input id="order-catatan" value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Contoh: pedas, tanpa bawang" autoComplete="off" />
                </div>
                </>
              )}
            </div>
            <DrawerFooter className="border-t border-border pt-3">
              {/* Separate keys: reusing one DOM button would let the "next" click submit the form. */}
              {sheet === "preview" ? (
                <Button key="next" type="button" size="lg" className="w-full rounded-full" disabled={!picked.length} onClick={() => setSheet("checkout")}>
                  Lanjut isi nama
                </Button>
              ) : (
                <Button key="save" type="submit" size="lg" className="w-full rounded-full" disabled={pending || !picked.length}>
                  {pending ? "Menyimpan..." : editing ? "Simpan perubahan" : "Simpan titipan"}
                </Button>
              )}
              <Button type="button" variant="ghost" onClick={() => { setSheet(null); setError(""); }}>
                Tambah menu lagi
              </Button>
            </DrawerFooter>
          </form>
        </DrawerContent>
      </Drawer>
    </div>
  );
}

function MenuRow({ m, n, onStep, showKategori }: { m: MenuItemDTO; n: number; onStep: (d: number) => void; showKategori?: boolean }) {
  return (
    <li className={cn("flex items-center justify-between gap-3 rounded-xl bg-card px-3 py-2 ring-1", n ? "ring-primary/60" : "ring-border")}>
      <span className="min-w-0 break-words">
        {m.nama}
        <span className="tabular block text-sm text-muted-foreground">
          {hasPrice(m) ? rp(m.harga) : "Harga belum ada"}
          {showKategori && m.kategori ? ` · ${m.kategori}` : ""}
        </span>
      </span>
      {n ? (
        <span className="flex shrink-0 items-center gap-1">
          <Button type="button" variant="outline" size="icon" aria-label={`Kurangi ${m.nama}`} onClick={() => onStep(-1)}>
            −
          </Button>
          <span className="tabular w-8 text-center font-semibold" aria-label={`Jumlah ${m.nama}`}>
            {n}
          </span>
          <Button type="button" variant="outline" size="icon" aria-label={`Tambah ${m.nama}`} onClick={() => onStep(1)}>
            +
          </Button>
        </span>
      ) : (
        <Button type="button" variant="outline" className="shrink-0" aria-label={`Tambah ${m.nama}`} onClick={() => onStep(1)}>
          + Tambah
        </Button>
      )}
    </li>
  );
}

function OrderCard({ s, o, mine, canEdit, onEdit }: { s: SessionDTO; o: OrderDTO; mine: boolean; canEdit: boolean; onEdit: () => void }) {
  const fee = feeShare(s);
  const unpriced = hasUnpriced(o);
  const paidBy = paymentFor(s, o);
  const paid = paidAmount(s, o);
  return (
    <li className={cn("rounded-2xl bg-card p-4 ring-1", mine ? "ring-primary/60" : "ring-border")}>
      <div className="flex items-start justify-between gap-2">
        <p className="font-heading text-lg font-semibold break-words">
          {o.nama}
          {mine && <span className="ml-2 align-middle font-sans text-xs font-medium text-primary">Titipanmu</span>}
        </p>
        {s.status === "tutup" && <PayStatus status={payStatus(s, o)} />}
      </div>
      <ul className="mt-2 grid grid-cols-1 gap-1 text-sm">
        {o.items.map((i) => (
          <li key={i.id} className="flex justify-between gap-3">
            <span className="min-w-0 break-words">
              {i.qty}× {i.nama}
              {i.dariKemasan && <span className="text-xs text-muted-foreground"> (harga dari kemasan)</span>}
            </span>
            <span className={cn("tabular shrink-0", !hasPrice(i) && "text-muted-foreground")}>{hasPrice(i) ? rp(i.harga * i.qty) : paidBy ? "Termasuk dibayar" : "Harga belum ada"}</span>
          </li>
        ))}
      </ul>
      {o.catatan && <p className="mt-2 text-sm text-muted-foreground">Catatan: {o.catatan}</p>}
      <div className="receipt-rule mt-3 grid grid-cols-1 gap-1 pt-2 text-sm">
        {fee > 0 && (
          <div className="flex justify-between text-muted-foreground">
            <span>Bagian ongkir</span>
            <span className="tabular">{rp(fee)}</span>
          </div>
        )}
        {!(unpriced && paidBy) && (
          <div className="flex justify-between font-semibold">
            <span>Total{unpriced ? " sementara" : ""}</span>
            <span className="tabular">{rp(orderTotal(s, o))}</span>
          </div>
        )}
        {unpriced && paidBy && (
          <div className="flex justify-between font-semibold text-primary">
            <span>Dibayar{paid === null ? ` (${paidBy.orderIds.length} titipan)` : ""}</span>
            <span className="tabular">{rp(paid ?? paidBy.total)}</span>
          </div>
        )}
        {unpriced && !paidBy && (
          <p className="text-xs text-muted-foreground">
            Belum termasuk menu tanpa harga.{s.status === "tutup" ? " Pembayar mengisi total dari struk saat membayar." : ""}
          </p>
        )}
      </div>
      {paidBy && !sameName(paidBy.pembayar, o.nama) && <p className="mt-2 text-xs text-muted-foreground">Dibayar oleh {paidBy.pembayar}</p>}
      {canEdit && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={onEdit}>
            Ubah
          </Button>
          <ConfirmButton
            trigger="Batalkan titipan"
            triggerVariant="destructive"
            triggerSize="sm"
            destructive
            title={`Batalkan titipan ${o.nama}?`}
            description="Titipan ini dihapus dari daftar. Bagian ongkir penitip lain ikut dihitung ulang."
            confirmLabel="Batalkan titipan"
            successMessage={`Titipan ${o.nama} dibatalkan.`}
            onConfirm={() => deleteOrder(s.id, o.id)}
          />
        </div>
      )}
    </li>
  );
}
