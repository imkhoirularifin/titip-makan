import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { env } from "@/lib/env";

const ADMIN_COOKIE = "tm_admin";
const NAME_COOKIE = "tm_nama";
const ADMIN_TTL_SECONDS = 60 * 60 * 24 * 30;

const sign = (value: string) => createHmac("sha256", env.SESSION_SECRET).update(value).digest("base64url");

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function passwordMatches(input: string) {
  return safeEqual(sign(input), sign(env.ADMIN_PASSWORD));
}

export async function setAdminCookie() {
  const expires = Date.now() + ADMIN_TTL_SECONDS * 1000;
  const payload = `admin.${expires}`;
  (await cookies()).set(ADMIN_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_TTL_SECONDS,
  });
}

export async function clearAdminCookie() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function isAdmin() {
  const raw = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!raw) return false;
  // The expiry check reads the clock, which Cache Components only allows at request time.
  await connection();
  const i = raw.lastIndexOf(".");
  const payload = raw.slice(0, i);
  const expires = Number(payload.split(".")[1]);
  return safeEqual(raw.slice(i + 1), sign(payload)) && expires > Date.now();
}

export async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("Khusus admin. Masuk sebagai admin dulu.");
}

// Participants do not sign in; the name they last used is remembered to prefill forms.
export async function getMyName() {
  return (await cookies()).get(NAME_COOKIE)?.value ?? "";
}

export async function setMyName(nama: string) {
  (await cookies()).set(NAME_COOKIE, nama, { sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
}
