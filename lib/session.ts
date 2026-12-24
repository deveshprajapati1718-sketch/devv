import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { can, type Role } from "./permissions";
import { prisma } from "./db";
export type Session = { uid: string; rid: string; role: Role; sa: boolean };
const key = () => { const s = process.env.AUTH_SECRET; if (!s || s.length < 16) throw new Error("AUTH_SECRET missing"); return new TextEncoder().encode(s); };
export const COOKIE = "ros_session";
export async function createSession(s: Session) {
  const token = await new SignJWT({ ...s }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("7d").sign(key());
  cookies().set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 604800 });
}
export async function getSession(): Promise<Session | null> {
  const t = cookies().get(COOKIE)?.value; if (!t) return null;
  try { return (await jwtVerify(t, key())).payload as unknown as Session; } catch { return null; }
}
/** Server-side gate for every sensitive operation: role permission + live account/subscription state (checked in the DB, so suspension takes effect immediately). */
export async function requirePerm(perm: string) {
  const s = await getSession();
  if (!s || !s.rid || !can(s.role, perm)) throw new Response("Forbidden", { status: s ? 403 : 401 });
  const r = await prisma.restaurant.findUnique({ where: { id: s.rid }, include: { subscription: true } });
  if (!r || r.status === "SUSPENDED") throw new Response("Forbidden", { status: 403, statusText: "Suspended" });
  const sub = r.subscription;
  const lapsed = !sub || sub.status === "EXPIRED" || sub.status === "CANCELED" || (sub.status === "TRIALING" && !!sub.trialEndsAt && sub.trialEndsAt < new Date());
  if (lapsed) throw new Response("Payment required", { status: 402 });
  return s;
}
export async function requireAdmin() {
  const s = await getSession();
  if (!s?.sa) throw new Response("Forbidden", { status: s ? 403 : 401 });
  return s;
}
