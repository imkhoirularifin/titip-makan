// Pure business rules shared by server code and client components.

export type MenuItemDTO = { id: string; nama: string; harga: number | null; kategori: string };
export type OrderItemDTO = {
  id: string;
  menuItemId: string | null;
  nama: string;
  harga: number | null;
  qty: number;
  dariKemasan: boolean;
};
export type OrderDTO = { id: string; nama: string; catatan: string; items: OrderItemDTO[]; dibuatPada: string };
export type PaymentDTO = {
  id: string;
  pembayar: string;
  total: number;
  orderIds: string[];
  // Each order's share of the total; null for payments made before shares were recorded.
  jumlah: Record<string, number | null>;
  hargaDiisi: { menuItemId: string | null; nama: string; harga: number }[];
  bukti: { url: string; type: string; name: string };
  dibuatPada: string;
};
export type SessionDTO = {
  id: string;
  nama: string;
  tempat: string;
  deskripsi: string;
  batasPesan: string | null;
  status: "buka" | "tutup";
  menuFotoUrl: string | null;
  qrisUrl: string | null;
  rekening: { bank: string; nomor: string; atasNama: string } | null;
  biayaLain: number;
  dibukaPada: string;
  ditutupPada: string | null;
  menu: MenuItemDTO[];
  orders: OrderDTO[];
  payments: PaymentDTO[];
};

export type OrderPayStatus = "belum" | "lunas";

export const PAY_LABEL: Record<OrderPayStatus, string> = {
  belum: "Belum bayar",
  lunas: "Lunas",
};

const rupiahFmt = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
// A fixed time zone keeps server and browser output identical (no hydration mismatch).
const timeFmt = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

export const rp = (n: number) => rupiahFmt.format(n || 0);
export const when = (iso: string | null) => (iso ? timeFmt.format(new Date(iso)) : "-");
export const sameName = (a?: string | null, b?: string | null) =>
  !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

export const hasPrice = (x: { harga: number | null }): x is { harga: number } =>
  typeof x.harga === "number" && Number.isFinite(x.harga) && x.harga > 0;
export const itemsTotal = (o: OrderDTO) => o.items.reduce((t, i) => t + (hasPrice(i) ? i.harga * i.qty : 0), 0);
export const hasUnpriced = (o: OrderDTO) => o.items.some((i) => !hasPrice(i));
// Shared fee is split evenly and rounded up so the organiser never ends up short.
export const feeShare = (s: Pick<SessionDTO, "biayaLain" | "orders">) =>
  s.biayaLain > 0 && s.orders.length ? Math.ceil(s.biayaLain / s.orders.length) : 0;
export const orderTotal = (s: SessionDTO, o: OrderDTO) => itemsTotal(o) + feeShare(s);
export const isPastDeadline = (s: Pick<SessionDTO, "batasPesan">, now = Date.now()) =>
  !!s.batasPesan && new Date(s.batasPesan).getTime() < now;
export const canOrder = (s: SessionDTO, now = Date.now()) => s.status === "buka" && !isPastDeadline(s, now);

// A submitted proof counts as paid straight away; there is no admin review step.
export const paymentFor = (s: SessionDTO, o: OrderDTO) => s.payments.find((p) => p.orderIds.includes(o.id)) ?? null;
export const payStatus = (s: SessionDTO, o: OrderDTO): OrderPayStatus => (paymentFor(s, o) ? "lunas" : "belum");
// Orders with unpriced items stay payable: the payer fills in the price printed on the packaging.
// What this order cost its payer, or null when an old multi-order payment never split its total.
export function paidAmount(s: SessionDTO, o: OrderDTO) {
  const p = paymentFor(s, o);
  if (!p) return null;
  const share = p.jumlah[o.id];
  if (typeof share === "number") return share;
  return p.orderIds.length === 1 ? p.total : null;
}
export const isPayable = (s: SessionDTO, o: OrderDTO) => payStatus(s, o) === "belum";
// Paid orders count at what was actually transferred, which covers items paid with one receipt total.
export const sessionTotal = (s: SessionDTO) =>
  s.payments.reduce((t, p) => t + p.total, 0) + s.orders.filter((o) => isPayable(s, o)).reduce((t, o) => t + orderTotal(s, o), 0);
// An unpriced item stops mattering once its order is paid: the payer's total already includes it.
export const needsPrice = (s: SessionDTO, o: OrderDTO) => hasUnpriced(o) && isPayable(s, o);
export const lunasCount = (s: SessionDTO) => s.orders.filter((o) => payStatus(s, o) === "lunas").length;

export const unpricedOrderedMenu = (s: SessionDTO) =>
  s.menu.filter(
    (m) => !hasPrice(m) && s.orders.some((o) => isPayable(s, o) && o.items.some((i) => i.menuItemId === m.id && !hasPrice(i))),
  );

export type UnpricedLine = { key: string; menuItemId: string | null; nama: string; qty: number; owners: string[] };

// One price input per unpriced item, merged across every selected order that has it.
export function unpricedLines(orders: OrderDTO[]): UnpricedLine[] {
  const lines = new Map<string, UnpricedLine>();
  for (const o of orders) {
    for (const it of o.items) {
      if (hasPrice(it)) continue;
      const key = it.menuItemId ?? `nama:${it.nama.toLowerCase()}`;
      const line = lines.get(key) ?? { key, menuItemId: it.menuItemId, nama: it.nama, qty: 0, owners: [] };
      line.qty += it.qty;
      if (!line.owners.includes(o.nama)) line.owners.push(o.nama);
      lines.set(key, line);
    }
  }
  return [...lines.values()];
}

export function groupMenu(menu: MenuItemDTO[]) {
  const groups: { kategori: string; items: MenuItemDTO[] }[] = [];
  for (const item of menu) {
    let g = groups.find((x) => x.kategori === item.kategori);
    if (!g) {
      g = { kategori: item.kategori, items: [] };
      groups.push(g);
    }
    g.items.push(item);
  }
  return groups;
}

export function waText(s: SessionDTO, link: string, withFiles = false) {
  const L: string[] = [];
  const closed = s.status === "tutup";
  L.push(`*Titip makan: ${s.nama}*`);
  if (s.tempat) L.push(s.tempat);
  if (closed && s.ditutupPada) L.push(`Ditutup: ${when(s.ditutupPada)}`);
  // Once the session is closed the deadline no longer matters to anyone reading the recap.
  if (!closed && s.batasPesan) L.push(`Batas pesan: ${when(s.batasPesan)}${isPastDeadline(s) ? " (sudah lewat)" : ""}`);
  L.push("");
  if (!s.orders.length) L.push("Belum ada titipan.");
  // A total that leaves out unpriced items would mislead the group, so amounts appear only once every price is known.
  s.orders.forEach((o, i) => {
    // A blank line between orders keeps a long list readable in the chat.
    if (i > 0) L.push("");
    const amount = hasUnpriced(o) ? "" : `: ${rp(orderTotal(s, o))}`;
    L.push(`${i + 1}. *${o.nama}*${amount}${closed ? ` (${PAY_LABEL[payStatus(s, o)]})` : ""}`);
    o.items.forEach((it) => L.push(`   - ${it.qty}x ${it.nama}`));
    if (o.catatan) L.push(`   Catatan: ${o.catatan}`);
  });
  const summary: string[] = [];
  if (s.orders.length && !s.orders.some((o) => needsPrice(s, o))) summary.push(`*Total semua: ${rp(sessionTotal(s))}*`);
  if (closed) summary.push(`Lunas: ${lunasCount(s)}/${s.orders.length} orang`);
  if (summary.length) L.push("", ...summary);
  if (closed && (s.rekening || s.qrisUrl)) {
    L.push("", "*Bayar ke*");
    if (s.rekening) L.push(`${s.rekening.bank} ${s.rekening.nomor} a.n. ${s.rekening.atasNama}`);
    if (s.qrisUrl) L.push(withFiles ? "QRIS: lihat gambar terlampir" : "QRIS: buka link di bawah");
  }
  L.push("", `Detail dan bukti: ${link}`);
  return L.join("\n");
}

const clockFmt = new Intl.DateTimeFormat("id-ID", { timeStyle: "short", timeZone: "Asia/Jakarta" });
const dayFmt = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Jakarta" });
export const clock = (iso: string) => clockFmt.format(new Date(iso));
export const day = (iso: string | null) => (iso ? dayFmt.format(new Date(iso)) : "-");
export const itemCount = (o: OrderDTO) => o.items.reduce((n, i) => n + i.qty, 0);

/** The countdown's parts, e.g. [["00","jam"],["41","menit"],["07","detik"]]; days only appear when there are any. */
export function countdown(ms: number): [value: string, unit: string][] {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(total / 86400);
  const two = (n: number) => String(n).padStart(2, "0");
  return [
    ...(days ? [[String(days), "hari"] as [string, string]] : []),
    [two(Math.floor(total / 3600) % 24), "jam"],
    [two(Math.floor(total / 60) % 60), "menit"],
    [two(total % 60), "detik"],
  ];
}

/** "42 menit lagi", "2 jam 5 menit lagi", "3 hari lagi". */
export function timeLeft(ms: number) {
  const m = Math.max(0, Math.ceil(ms / 60000));
  if (m < 60) return `${m} menit lagi`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} jam ${m % 60 ? `${m % 60} menit ` : ""}lagi` : `${Math.round(h / 24)} hari lagi`;
}
