import { hasPrice, type MenuItemDTO, type OrderDTO, type SessionDTO } from "@/lib/domain";

/** What the visitor is picking. Kept above the tabs so switching tabs never loses it. */
export type Cart = {
  qty: Record<string, number>;
  /** The order being changed, or null for a new one. */
  editingId: string | null;
  /** null until typed, so the form can suggest a name. */
  nama: string | null;
  catatan: string;
};

export const emptyCart: Cart = { qty: {}, editingId: null, nama: null, catatan: "" };

export const cartFrom = (o: OrderDTO): Cart => ({
  qty: Object.fromEntries(o.items.filter((i) => i.menuItemId).map((i) => [i.menuItemId!, i.qty])),
  editingId: o.id,
  nama: o.nama,
  catatan: o.catatan,
});

export type CartSummary = { lines: { m: MenuItemDTO; n: number }[]; count: number; fee: number; total: number; unpriced: boolean };

export function summarize(s: SessionDTO, cart: Cart): CartSummary {
  const lines = s.menu.filter((m) => (cart.qty[m.id] ?? 0) > 0).map((m) => ({ m, n: cart.qty[m.id] }));
  const count = lines.reduce((t, l) => t + l.n, 0);
  // The delivery fee is shared by everyone, so a new order counts itself in the estimate.
  const people = s.orders.length + (cart.editingId ? 0 : 1);
  const fee = s.biayaLain > 0 ? Math.ceil(s.biayaLain / people) : 0;
  const sub = lines.reduce((t, l) => t + (hasPrice(l.m) ? l.m.harga * l.n : 0), 0);
  return { lines, count, fee, total: count ? sub + fee : 0, unpriced: lines.some((l) => !hasPrice(l.m)) };
}
