import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { createSession } from "@/lib/session";
import { limited } from "@/lib/ratelimit";

const DUMMY = "$2a$12$C6UzMDM.H6dfI/f/IKcEeO5pQ1zKq5mYb9y3kQ9v0cV1uWl9bY5zK";
export async function POST(req: Request) {
  const p = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(128) }).safeParse(await req.json().catch(() => null));
  const fail = () => NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  if (!p.success) return fail();
  if (limited("login:" + p.data.email)) return NextResponse.json({ error: "Too many attempts, try again shortly" }, { status: 429 });
  const user = await prisma.user.findUnique({ where: { email: p.data.email }, include: { memberships: { include: { restaurant: true } } } });
  const ok = await bcrypt.compare(p.data.password, user?.passwordHash ?? DUMMY);
  if (!user || !ok) return fail();
  const m = user.memberships.find((x) => x.restaurant.status !== "SUSPENDED");
  if (!m && !user.isSuperAdmin) return NextResponse.json({ error: "Account suspended. Contact support." }, { status: 403 });
  await createSession({ uid: user.id, rid: m?.restaurantId ?? "", role: m?.role ?? "OWNER", sa: user.isSuperAdmin });
  const destination = user.isSuperAdmin ? "/admin" : m?.role === "CHEF" ? "/kitchen" : m?.role === "DELIVERY" ? "/driver" : "/dashboard";
  return NextResponse.json({ ok: true, sa: user.isSuperAdmin, role: m?.role ?? null, destination });
}
