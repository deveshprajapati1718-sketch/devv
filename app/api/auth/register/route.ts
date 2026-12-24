import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { prisma, withTenant } from "@/lib/db";
import { createSession } from "@/lib/session";
import { limited } from "@/lib/ratelimit";

const schema = z.object({ restaurantName: z.string().trim().min(2).max(80), name: z.string().trim().min(2).max(80), email: z.string().trim().toLowerCase().email(), password: z.string().min(10).max(128) });

export async function POST(req: Request) {
  if (limited("reg:" + (req.headers.get("x-forwarded-for") ?? "local"), 5)) return NextResponse.json({ error: "Too many attempts" }, { status: 429 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Check your details (password needs 10+ characters)." }, { status: 400 });
  const { restaurantName, name, email, password } = p.data;
  if (await prisma.user.findUnique({ where: { email } })) return NextResponse.json({ error: "Email already registered" }, { status: 409 });
  const plan = await prisma.plan.findUnique({ where: { name: "Starter" } });
  if (!plan) return NextResponse.json({ error: "Platform not seeded" }, { status: 500 });
  const rid = randomUUID();
  const slug = restaurantName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + rid.slice(0, 6);
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await withTenant(rid, async (tx) => {
    const u = await tx.user.create({ data: { email, name, passwordHash } });
    await tx.restaurant.create({ data: { id: rid, name: restaurantName, slug } });
    await tx.membership.create({ data: { userId: u.id, restaurantId: rid, role: "OWNER" } });
    await tx.subscription.create({ data: { restaurantId: rid, planId: plan.id, trialEndsAt: new Date(Date.now() + 14 * 864e5) } });
    await tx.branch.create({ data: { restaurantId: rid, name: "Main branch" } });
    await tx.auditLog.create({ data: { restaurantId: rid, actorId: u.id, action: "restaurant.registered" } });
    return u;
  });
  await createSession({ uid: user.id, rid, role: "OWNER", sa: false });
  return NextResponse.json({ ok: true });
}
