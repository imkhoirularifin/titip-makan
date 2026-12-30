"use server";

import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { db, schema } from "@/db";
import { clearAdminCookie, getMyName, isAdmin, passwordMatches, requireAdmin, setAdminCookie, setMyName } from "@/lib/auth";
import { canOrder, hasUnpriced, isPayable, orderTotal, rp, sameName } from "@/lib/domain";
import { clientKey, lockedFor, recordFailure, recordSuccess } from "@/lib/login-guard";
import { readMenu, type ReadMenuResult } from "@/lib/menu-reader";
import { getSession, sessionFileKeys } from "@/lib/queries";
import { fail, UserError } from "@/lib/errors";
import { discardUpload, maybeSweepOrphans } from "@/lib/orphans";
import { deleteFiles, fileUrl, getFileBuffer } from "@/lib/storage";
import { storeUpload, type UploadKind } from "@/lib/uploads";

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    if (err instanceof z.ZodError) return { ok: false, error: err.issues[0]?.message ?? "Data tidak valid." };
    if (err instanceof UserError) return { ok: false, error: err.message };
    if (err instanceof Error && err.message.startsWith("Khusus admin")) return { ok: false, error: err.message };
    console.error(err);
    return { ok: false, error: "Terjadi kesalahan di server. Coba lagi sebentar lagi." };
  }
}


const refreshSession = (id: string) => {
  revalidatePath(`/sesi/${id}`);
  revalidatePath("/");
};

// Drizzle wraps the driver error, so the Postgres code sits on `cause`.
const isUniqueViolation = (err: unknown): boolean => {
  if (typeof err !== "object" || err === null) return false;
  if ((err as { code?: string }).code === "23505") return true;
  return isUniqueViolation((err as { cause?: unknown }).cause);
};

/* Admin sign-in */

export async function login(_prev: { error: string } | null, formData: FormData) {
  const key = await clientKey();
  const wait = lockedFor(key);
  if (wait) return { error: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(wait / 60000)} menit.` };
  const password = String(formData.get("password") ?? "");
  if (!passwordMatches(password)) {
    const left = await recordFailure(key);
    if (left <= 0) return { error: "Terlalu banyak percobaan. Login dikunci 15 menit." };
    return { error: left <= 2 ? `Password salah. Sisa ${left} percobaan.` : "Password salah." };
  }
  recordSuccess(key);
  await setAdminCookie();
  const next = String(formData.get("next") ?? "/");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
}

export async function logout() {
  await clearAdminCookie();
  revalidatePath("/", "layout");
}

/* Files and AI menu reading */

export async function uploadFile(formData: FormData) {
  return run(async () => {
    const file = formData.get("file");
    const kind = String(formData.get("kind")) as UploadKind;
    if (!["menu", "qris", "bukti"].includes(kind)) fail("Jenis file tidak dikenal.");
    if (kind !== "bukti") await requireAdmin();
    if (!(file instanceof File) || !file.size) fail("Pilih file dulu.");
    const stored = await storeUpload(file as File, kind);
    after(maybeSweepOrphans);
    return { ...stored, url: fileUrl(stored.key)! };
  });
}

const UPLOAD_KEY = /^(menu|qris|bukti)\/[0-9a-f-]{36}\.(jpg|pdf)$/;

export async function discardUploadAction(key: string) {
  return run(async () => {
    if (!UPLOAD_KEY.test(key)) fail("File tidak dikenal.");
    if (!key.startsWith("bukti/")) await requireAdmin();
    return discardUpload(key);
  });
}

export async function readMenuAction(input: { text: string; menuFotoKey: string | null }) {
  return run<ReadMenuResult>(async () => {
    await requireAdmin();
    if (!input.text.trim() && !input.menuFotoKey) fail("Kirim foto menu atau tempel teks menu dulu.");
    const image = input.menuFotoKey?.startsWith("menu/") ? await getFileBuffer(input.menuFotoKey) : undefined;
    return readMenu({ text: input.text, image });
  });
}

/* Sessions */

const sessionInput = z
  .object({
    id: z.string().uuid().nullable(),
    nama: z.string().trim().min(1, "Nama sesi wajib diisi."),
    tempat: z.string().trim(),
    deskripsi: z.string().trim(),
    batasPesan: z.string().datetime().nullable(),
    menuFotoKey: z.string().startsWith("menu/").nullable(),
    qrisKey: z.string().startsWith("qris/").nullable(),
    rekening: z.object({ bank: z.string().trim(), nomor: z.string().trim(), atasNama: z.string().trim() }),
    biayaLain: z.number().int().min(0, "Ongkir tidak boleh negatif."),
    menu: z
      .array(
        z.object({
          id: z.string().uuid().nullable(),
          nama: z.string().trim().min(1, "Ada item menu tanpa nama."),
          harga: z.number().int().positive("Harga harus lebih dari 0, atau kosongkan.").nullable(),
          kategori: z.string().trim(),
        }),
      )
      .min(1, "Daftar menu masih kosong."),
  })
  .superRefine((v, ctx) => {
    const filled = [v.rekening.bank, v.rekening.nomor, v.rekening.atasNama].filter(Boolean).length;
    if (filled > 0 && filled < 3) ctx.addIssue({ code: "custom", message: "Rekening belum lengkap: isi bank, nomor, dan atas nama." });
    if (!v.qrisKey && filled < 3) ctx.addIssue({ code: "custom", message: "Isi tujuan pembayaran: unggah QRIS atau lengkapi rekening." });
  });

export type SessionInput = z.infer<typeof sessionInput>;

export async function saveSession(raw: SessionInput) {
  const result = await run(async () => {
    await requireAdmin();
    const v = sessionInput.parse(raw);
    const rekeningFilled = !!(v.rekening.bank && v.rekening.nomor && v.rekening.atasNama);
    const fields = {
      nama: v.nama,
      tempat: v.tempat,
      deskripsi: v.deskripsi,
      batasPesan: v.batasPesan ? new Date(v.batasPesan) : null,
      menuFotoKey: v.menuFotoKey,
      qrisKey: v.qrisKey,
      rekeningBank: rekeningFilled ? v.rekening.bank : null,
      rekeningNomor: rekeningFilled ? v.rekening.nomor : null,
      rekeningAtasNama: rekeningFilled ? v.rekening.atasNama : null,
      biayaLain: v.biayaLain,
    };

    let replacedFiles: string[] = [];
    const id = await db.transaction(async (tx) => {
      if (!v.id) {
        if (fields.batasPesan && fields.batasPesan.getTime() < Date.now()) fail("Batas pesan sudah lewat. Pilih waktu yang akan datang.");
        const [created] = await tx.insert(schema.sessions).values(fields).returning({ id: schema.sessions.id });
        await tx.insert(schema.menuItems).values(v.menu.map((m, i) => ({ sessionId: created.id, nama: m.nama, harga: m.harga, kategori: m.kategori, urutan: i })));
        return created.id;
      }

      const [current] = await tx.select().from(schema.sessions).where(eq(schema.sessions.id, v.id));
      if (!current) fail("Sesi tidak ditemukan.");
      if (current.status !== "buka") fail("Sesi sudah ditutup, jadi tidak bisa diubah.");
      replacedFiles = [
        current.menuFotoKey !== fields.menuFotoKey ? current.menuFotoKey : null,
        current.qrisKey !== fields.qrisKey ? current.qrisKey : null,
      ].filter((k): k is string => !!k);
      await tx.update(schema.sessions).set(fields).where(eq(schema.sessions.id, v.id));

      const existing = await tx.select({ id: schema.menuItems.id }).from(schema.menuItems).where(eq(schema.menuItems.sessionId, v.id));
      const keep = new Set(v.menu.map((m) => m.id).filter(Boolean));
      const removed = existing.map((e) => e.id).filter((eid) => !keep.has(eid));
      if (removed.length) await tx.delete(schema.menuItems).where(inArray(schema.menuItems.id, removed));
      for (const [i, m] of v.menu.entries()) {
        const values = { nama: m.nama, harga: m.harga, kategori: m.kategori, urutan: i };
        if (m.id && existing.some((e) => e.id === m.id)) {
          await tx.update(schema.menuItems).set(values).where(eq(schema.menuItems.id, m.id));
          if (m.harga) {
            await tx
              .update(schema.orderItems)
              .set({ harga: m.harga })
              .where(and(eq(schema.orderItems.menuItemId, m.id), isNull(schema.orderItems.harga)));
          }
        } else {
          await tx.insert(schema.menuItems).values({ sessionId: v.id, ...values });
        }
      }
      return v.id;
    });
    await deleteFiles(replacedFiles).catch((err) => console.error("delete replaced files", err));
    refreshSession(id);
    return id;
  });
  if (result.ok) redirect(`/sesi/${result.data}`);
  return result;
}

export async function closeSession(id: string) {
  return run(async () => {
    await requireAdmin();
    await db.update(schema.sessions).set({ status: "tutup", ditutupPada: new Date() }).where(eq(schema.sessions.id, id));
    refreshSession(id);
  });
}

export async function reopenSession(id: string) {
  return run(async () => {
    await requireAdmin();
    const [p] = await db.select({ id: schema.payments.id }).from(schema.payments).where(eq(schema.payments.sessionId, id)).limit(1);
    if (p) fail("Sudah ada pembayaran, jadi sesi tidak bisa dibuka lagi.");
    // A deadline already in the past would make the reopened session useless, so clear it.
    await db
      .update(schema.sessions)
      .set({ status: "buka", ditutupPada: null, batasPesan: sql`case when ${schema.sessions.batasPesan} < now() then null else ${schema.sessions.batasPesan} end` })
      .where(eq(schema.sessions.id, id));
    refreshSession(id);
  });
}

export async function deleteSession(id: string) {
  const result = await run(async () => {
    await requireAdmin();
    const keys = await sessionFileKeys(id);
    await db.delete(schema.sessions).where(eq(schema.sessions.id, id));
    await deleteFiles(keys).catch((err) => console.error("delete session files", err));
    revalidatePath("/");
  });
  if (result.ok) redirect("/");
  return result;
}

export async function fillPrices(input: { sessionId: string; prices: { menuItemId: string; harga: number }[] }) {
  return run(async () => {
    await requireAdmin();
    const prices = z.array(z.object({ menuItemId: z.string().uuid(), harga: z.number().int().positive("Harga harus lebih dari 0.") })).min(1, "Isi minimal satu harga.").parse(input.prices);
    await db.transaction(async (tx) => {
      for (const p of prices) {
        await tx.update(schema.menuItems).set({ harga: p.harga }).where(and(eq(schema.menuItems.id, p.menuItemId), eq(schema.menuItems.sessionId, input.sessionId)));
        await tx.update(schema.orderItems).set({ harga: p.harga }).where(and(eq(schema.orderItems.menuItemId, p.menuItemId), isNull(schema.orderItems.harga)));
      }
    });
    refreshSession(input.sessionId);
    return prices.length;
  });
}

/* Orders */

const orderInput = z.object({
  sessionId: z.string().uuid(),
  orderId: z.string().uuid().nullable(),
  nama: z.string().trim().min(1, "Nama kamu wajib diisi.").max(60, "Nama terlalu panjang."),
  catatan: z.string().trim().max(300, "Catatan terlalu panjang."),
  items: z.array(z.object({ menuItemId: z.string().uuid(), qty: z.number().int().min(1).max(99, "Jumlah maksimal 99.") })).min(1, "Pilih minimal satu menu dengan tombol +."),
});

async function canEditOrder(orderNama: string) {
  return (await isAdmin()) || sameName(orderNama, await getMyName());
}

export async function saveOrder(raw: z.infer<typeof orderInput>) {
  return run(async () => {
    const v = orderInput.parse(raw);
    const s = await getSession(v.sessionId);
    if (!s) fail("Sesi tidak ditemukan.");
    if (!canOrder(s!)) fail("Sesi sudah tidak menerima titipan.");
    const menu = new Map(s!.menu.map((m) => [m.id, m]));
    const items = v.items.map((i) => {
      const m = menu.get(i.menuItemId) ?? fail("Ada menu yang sudah dihapus admin. Muat ulang halaman.");
      return { menuItemId: m.id, nama: m.nama, harga: m.harga, qty: i.qty };
    });

    try {
      await db.transaction(async (tx) => {
        let orderId = v.orderId;
        if (orderId) {
          const existing = s!.orders.find((o) => o.id === orderId) ?? fail("Titipan tidak ditemukan.");
          if (!(await canEditOrder(existing.nama))) fail("Kamu hanya bisa mengubah titipanmu sendiri.");
          await tx.update(schema.orders).set({ nama: v.nama, catatan: v.catatan, diubahPada: new Date() }).where(eq(schema.orders.id, orderId));
          await tx.delete(schema.orderItems).where(eq(schema.orderItems.orderId, orderId));
        } else {
          const [created] = await tx.insert(schema.orders).values({ sessionId: v.sessionId, nama: v.nama, catatan: v.catatan }).returning({ id: schema.orders.id });
          orderId = created.id;
        }
        await tx.insert(schema.orderItems).values(items.map((i) => ({ ...i, orderId: orderId! })));
      });
    } catch (err) {
      if (isUniqueViolation(err)) fail(`Sudah ada titipan atas nama ${v.nama}. Pakai nama lain, atau tekan Ubah di kartu titipan itu.`);
      throw err;
    }
    await setMyName(v.nama);
    refreshSession(v.sessionId);
    return v.nama;
  });
}

export async function deleteOrder(sessionId: string, orderId: string) {
  return run(async () => {
    const s = (await getSession(sessionId)) ?? fail("Sesi tidak ditemukan.");
    if (!canOrder(s)) fail("Sesi sudah tidak menerima perubahan titipan.");
    const o = s.orders.find((x) => x.id === orderId) ?? fail("Titipan tidak ditemukan.");
    if (!(await canEditOrder(o.nama))) fail("Kamu hanya bisa membatalkan titipanmu sendiri.");
    await db.delete(schema.orders).where(eq(schema.orders.id, orderId));
    refreshSession(sessionId);
    return o.nama;
  });
}

/* Payments */

const paymentInput = z.object({
  sessionId: z.string().uuid(),
  orderIds: z.array(z.string().uuid()).min(1, "Centang minimal satu titipan yang dibayar."),
  pembayar: z.string().trim().min(1, "Nama pembayar wajib diisi.").max(60),
  bukti: z.object({ key: z.string().regex(/^bukti\//, "Bukti pembayaran wajib dilampirkan."), type: z.string(), name: z.string() }),
  // Amount per order id, required for orders with unpriced items: the payer reads each one from the receipt.
  jumlah: z.record(z.string(), z.number().int().positive().max(100_000_000)).default({}),
});

export async function submitPayment(raw: z.infer<typeof paymentInput>) {
  const result = await run(async () => {
    const v = paymentInput.parse(raw);
    const s = (await getSession(v.sessionId)) ?? fail("Sesi tidak ditemukan.");
    if (s.status !== "tutup") fail("Pembayaran dibuka setelah admin menutup sesi.");
    const chosen = s.orders.filter((o) => v.orderIds.includes(o.id));
    if (chosen.length !== v.orderIds.length) fail("Ada titipan yang sudah dihapus. Muat ulang halaman.");
    if (chosen.some((o) => !isPayable(s, o))) fail("Ada titipan yang baru saja dibayar orang lain. Muat ulang halaman.");

    const shares = chosen.map((o) => {
      const known = orderTotal(s, o);
      if (!hasUnpriced(o)) return { orderId: o.id, jumlah: known };
      const typed = v.jumlah[o.id];
      if (!typed) fail(`Isi jumlah bayar untuk ${o.nama} sesuai struk atau kemasan.`);
      if (typed! < known) fail(`Jumlah untuk ${o.nama} tidak boleh kurang dari harga yang sudah diketahui (${rp(known)}).`);
      return { orderId: o.id, jumlah: typed! };
    });
    const total = shares.reduce((t, x) => t + x.jumlah, 0);

    const paymentId = await db.transaction(async (tx) => {
      // Lock the chosen orders so two people cannot pay the same order at once.
      await tx.execute(sql`select id from ${schema.orders} where id in ${v.orderIds} for update`);
      const taken = await tx
        .select({ orderId: schema.paymentOrders.orderId })
        .from(schema.paymentOrders)
        .where(inArray(schema.paymentOrders.orderId, v.orderIds));
      if (taken.length) fail("Ada titipan yang baru saja dibayar orang lain. Muat ulang halaman.");

      const [payment] = await tx
        .insert(schema.payments)
        .values({
          sessionId: v.sessionId,
          pembayar: v.pembayar,
          total,
          buktiKey: v.bukti.key,
          buktiType: v.bukti.type,
          buktiName: v.bukti.name,
        })
        .returning({ id: schema.payments.id });
      await tx.insert(schema.paymentOrders).values(shares.map((x) => ({ paymentId: payment.id, ...x })));
      return payment.id;
    });
    if (!(await getMyName())) await setMyName(v.pembayar);
    refreshSession(v.sessionId);
    return paymentId;
  });
  if (result.ok) redirect(`/sesi/${raw.sessionId}/lunas/${result.data}`);
  return result;
}
