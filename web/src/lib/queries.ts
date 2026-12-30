import "server-only";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { connection } from "next/server";
import { db, schema } from "@/db";
import type { SessionDTO } from "@/lib/domain";
import { fileUrl } from "@/lib/storage";

const iso = (d: Date | null) => (d ? d.toISOString() : null);

async function loadSessions(ids: string[]): Promise<SessionDTO[]> {
  // Session data is live and rendered against the current time (deadlines), so never prerender it.
  await connection();
  if (!ids.length) return [];
  const [rows, menu, orders, payments] = await Promise.all([
    db.select().from(schema.sessions).where(inArray(schema.sessions.id, ids)),
    db.select().from(schema.menuItems).where(inArray(schema.menuItems.sessionId, ids)).orderBy(asc(schema.menuItems.urutan)),
    db.select().from(schema.orders).where(inArray(schema.orders.sessionId, ids)).orderBy(asc(schema.orders.dibuatPada)),
    db.select().from(schema.payments).where(inArray(schema.payments.sessionId, ids)).orderBy(asc(schema.payments.dibuatPada)),
  ]);
  const orderIds = orders.map((o) => o.id);
  const paymentIds = payments.map((p) => p.id);
  const [items, links] = await Promise.all([
    orderIds.length ? db.select().from(schema.orderItems).where(inArray(schema.orderItems.orderId, orderIds)) : [],
    paymentIds.length ? db.select().from(schema.paymentOrders).where(inArray(schema.paymentOrders.paymentId, paymentIds)) : [],
  ]);

  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids
    .map((id) => byId.get(id))
    .filter((s) => !!s)
    .map((s) => ({
      id: s.id,
      nama: s.nama,
      tempat: s.tempat,
      deskripsi: s.deskripsi,
      batasPesan: iso(s.batasPesan),
      status: s.status,
      menuFotoUrl: fileUrl(s.menuFotoKey),
      qrisUrl: fileUrl(s.qrisKey),
      rekening:
        s.rekeningBank && s.rekeningNomor && s.rekeningAtasNama
          ? { bank: s.rekeningBank, nomor: s.rekeningNomor, atasNama: s.rekeningAtasNama }
          : null,
      biayaLain: s.biayaLain,
      dibukaPada: s.dibukaPada.toISOString(),
      ditutupPada: iso(s.ditutupPada),
      menu: menu
        .filter((m) => m.sessionId === s.id)
        .map((m) => ({ id: m.id, nama: m.nama, harga: m.harga, kategori: m.kategori })),
      orders: orders
        .filter((o) => o.sessionId === s.id)
        .map((o) => ({
          id: o.id,
          nama: o.nama,
          catatan: o.catatan,
          dibuatPada: o.dibuatPada.toISOString(),
          items: items
            .filter((i) => i.orderId === o.id)
            .map((i) => ({
              id: i.id,
              menuItemId: i.menuItemId,
              nama: i.nama,
              harga: i.harga,
              qty: i.qty,
              dariKemasan: !!i.hargaSumberPaymentId,
            })),
        })),
      payments: payments
        .filter((p) => p.sessionId === s.id)
        .map((p) => ({
          id: p.id,
          pembayar: p.pembayar,
          total: p.total,
          orderIds: links.filter((l) => l.paymentId === p.id).map((l) => l.orderId),
          jumlah: Object.fromEntries(links.filter((l) => l.paymentId === p.id).map((l) => [l.orderId, l.jumlah])),
          hargaDiisi: p.hargaDiisi,
          bukti: { url: fileUrl(p.buktiKey)!, type: p.buktiType, name: p.buktiName },
          dibuatPada: p.dibuatPada.toISOString(),
        })),
    }));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getSession(id: string) {
  await connection();
  if (!UUID.test(id)) return null;
  const [s] = await loadSessions([id]);
  return s ?? null;
}

export async function listSessions() {
  await connection();
  const rows = await db.select({ id: schema.sessions.id }).from(schema.sessions).orderBy(desc(schema.sessions.dibukaPada));
  return loadSessions(rows.map((r) => r.id));
}

export async function sessionFileKeys(id: string) {
  const [s] = await db.select().from(schema.sessions).where(eq(schema.sessions.id, id));
  const pays = await db.select({ key: schema.payments.buktiKey }).from(schema.payments).where(eq(schema.payments.sessionId, id));
  return [s?.menuFotoKey, s?.qrisKey, ...pays.map((p) => p.key)].filter((k): k is string => !!k);
}

/** The request's clock, passed to live countdowns. Call it only after session data has loaded. */
export const serverNow = () => Date.now();
