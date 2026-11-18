import { sql } from "drizzle-orm";
import {
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const sessionStatus = pgEnum("session_status", ["buka", "tutup"]);

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  nama: text("nama").notNull(),
  tempat: text("tempat").notNull().default(""),
  deskripsi: text("deskripsi").notNull().default(""),
  batasPesan: timestamp("batas_pesan", { withTimezone: true }),
  status: sessionStatus("status").notNull().default("buka"),
  menuFotoKey: text("menu_foto_key"),
  qrisKey: text("qris_key"),
  rekeningBank: text("rekening_bank"),
  rekeningNomor: text("rekening_nomor"),
  rekeningAtasNama: text("rekening_atas_nama"),
  biayaLain: integer("biaya_lain").notNull().default(0),
  dibukaPada: timestamp("dibuka_pada", { withTimezone: true }).notNull().defaultNow(),
  ditutupPada: timestamp("ditutup_pada", { withTimezone: true }),
  createdAt: createdAt(),
});

export const menuItems = pgTable("menu_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id")
    .notNull()
    .references(() => sessions.id, { onDelete: "cascade" }),
  nama: text("nama").notNull(),
  // Null means the price is unknown (often printed on the packaging only).
  harga: integer("harga"),
  kategori: text("kategori").notNull().default(""),
  urutan: integer("urutan").notNull().default(0),
});

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    nama: text("nama").notNull(),
    catatan: text("catatan").notNull().default(""),
    dibuatPada: timestamp("dibuat_pada", { withTimezone: true }).notNull().defaultNow(),
    diubahPada: timestamp("diubah_pada", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("orders_session_nama_unique").on(t.sessionId, sql`lower(${t.nama})`)],
);

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  menuItemId: uuid("menu_item_id").references(() => menuItems.id, { onDelete: "set null" }),
  // Name and price are copied at order time so later menu edits do not rewrite past orders.
  nama: text("nama").notNull(),
  harga: integer("harga"),
  qty: integer("qty").notNull(),
  // Set when the price came from a payer reading the packaging; cleared if that payment is rejected.
  hargaSumberPaymentId: uuid("harga_sumber_payment_id"),
});

export type HargaDiisi = { menuItemId: string | null; nama: string; harga: number };

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id")
    .notNull()
    .references(() => sessions.id, { onDelete: "cascade" }),
  pembayar: text("pembayar").notNull(),
  total: integer("total").notNull(),
  hargaDiisi: jsonb("harga_diisi").$type<HargaDiisi[]>().notNull().default([]),
  buktiKey: text("bukti_key").notNull(),
  buktiType: text("bukti_type").notNull(),
  buktiName: text("bukti_name").notNull(),
  dibuatPada: timestamp("dibuat_pada", { withTimezone: true }).notNull().defaultNow(),
});

export const paymentOrders = pgTable(
  "payment_orders",
  {
    paymentId: uuid("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "cascade" }),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    // This order's share of the payment total. Null on payments made before shares were recorded.
    jumlah: integer("jumlah"),
  },
  (t) => [primaryKey({ columns: [t.paymentId, t.orderId] })],
);
