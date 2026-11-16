import "server-only";
import { eq, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { env } from "@/lib/env";
import { deleteFiles, listFiles } from "@/lib/storage";

async function referencedKeys(keys?: string[]) {
  const s = schema.sessions;
  const p = schema.payments;
  if (keys && keys.length === 1) {
    const [k] = keys;
    const [a, b] = await Promise.all([
      db.select({ id: s.id }).from(s).where(or(eq(s.menuFotoKey, k), eq(s.qrisKey, k))).limit(1),
      db.select({ id: p.id }).from(p).where(eq(p.buktiKey, k)).limit(1),
    ]);
    return new Set(a.length || b.length ? [k] : []);
  }
  const [sessions, payments] = await Promise.all([
    db.select({ menu: s.menuFotoKey, qris: s.qrisKey }).from(s),
    db.select({ bukti: p.buktiKey }).from(p),
  ]);
  return new Set([...sessions.flatMap((r) => [r.menu, r.qris]), ...payments.map((r) => r.bukti)].filter((k): k is string => !!k));
}

// Deletes a just-uploaded file the user replaced or removed, unless a saved session or payment already uses it.
export async function discardUpload(key: string) {
  if ((await referencedKeys([key])).has(key)) return false;
  await deleteFiles([key]);
  return true;
}

/*
 * Files uploaded from a form that was never submitted are not referenced anywhere.
 * The grace period keeps files of forms that are still being filled in.
 */
export async function sweepOrphans(olderThanMs = env.STORAGE_ORPHAN_HOURS * 3600_000) {
  const cutoff = Date.now() - olderThanMs;
  const [files, used] = await Promise.all([listFiles(), referencedKeys()]);
  const orphans = files.filter((f) => f.lastModified.getTime() < cutoff && !used.has(f.key)).map((f) => f.key);
  await deleteFiles(orphans);
  return orphans.length;
}

let lastSweep = 0;

// Runs at most once an hour per server process; called after uploads so cleanup needs no separate cron.
export async function maybeSweepOrphans() {
  if (Date.now() - lastSweep < 3600_000) return;
  lastSweep = Date.now();
  try {
    const n = await sweepOrphans();
    if (n) console.info(`sweepOrphans: deleted ${n} unused file(s)`);
  } catch (err) {
    lastSweep = 0;
    console.error("sweepOrphans failed", err);
  }
}
