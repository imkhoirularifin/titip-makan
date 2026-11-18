import "server-only";
import { headers } from "next/headers";

// Brute-force guard for the admin login. Counts live in process memory, which fits a single
// server; running several instances would need this moved to Postgres.
const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const FAIL_DELAY_MS = 500;

type Entry = { fails: number; firstAt: number; lockedUntil: number };
const attempts = new Map<string, Entry>();

export async function clientKey() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
}

// Milliseconds left on a lockout, or 0 when this client may try again.
export function lockedFor(key: string, now = Date.now()) {
  const e = attempts.get(key);
  if (!e) return 0;
  if (e.lockedUntil > now) return e.lockedUntil - now;
  if (now - e.firstAt > WINDOW_MS) attempts.delete(key);
  return 0;
}

export async function recordFailure(key: string, now = Date.now()) {
  // Drop stale entries so many distinct addresses cannot grow the map without bound.
  if (attempts.size > 5000) {
    for (const [k, v] of attempts) if (v.lockedUntil <= now && now - v.firstAt > WINDOW_MS) attempts.delete(k);
  }
  const prev = attempts.get(key);
  const e = prev && now - prev.firstAt <= WINDOW_MS ? prev : { fails: 0, firstAt: now, lockedUntil: 0 };
  e.fails += 1;
  if (e.fails >= MAX_FAILS) e.lockedUntil = now + WINDOW_MS;
  attempts.set(key, e);
  // Slows scripted guessing without bothering someone who mistyped once.
  await new Promise((r) => setTimeout(r, FAIL_DELAY_MS));
  return MAX_FAILS - e.fails;
}

export function recordSuccess(key: string) {
  attempts.delete(key);
}
