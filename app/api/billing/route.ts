import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { handle } from "@/lib/api";
export const GET = () => handle(async () => {
  const s = await getSession(); if (!s?.rid) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const [r, plans, payments, tickets, access] = await Promise.all([
    prisma.restaurant.findUnique({ where: { id: s.rid }, include: { subscription: { include: { plan: true } } } }), prisma.plan.findMany({ orderBy: { priceMonthly: "asc" } }),
    prisma.platformPayment.findMany({ where: { restaurantId: s.rid }, orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.supportTicket.findMany({ where: { restaurantId: s.rid }, orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.supportAccess.findMany({ where: { restaurantId: s.rid }, orderBy: { createdAt: "desc" }, take: 10 })]);
  return NextResponse.json({ restaurant: r, plans, payments, tickets, access, role: s.role });
});
const body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("ticket"), subject: z.string().trim().min(3).max(120), body: z.string().trim().min(5).max(2000) }),
  z.object({ kind: z.literal("access"), id: z.string(), approve: z.boolean() }),
]);
export const POST = (req: Request) => handle(async () => {
  const s = await getSession(); if (!s?.rid) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const p = body.safeParse(await req.json().catch(() => null)); if (!p.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  if (p.data.kind === "ticket") { await prisma.supportTicket.create({ data: { restaurantId: s.rid, userId: s.uid, subject: p.data.subject, body: p.data.body } }); return NextResponse.json({ ok: true }, { status: 201 }); }
  if (s.role !== "OWNER") return NextResponse.json({ error: "Only the owner can decide on support access" }, { status: 403 });
  const u = await prisma.supportAccess.updateMany({ where: { id: p.data.id, restaurantId: s.rid, status: "REQUESTED" }, data: p.data.approve ? { status: "APPROVED", expiresAt: new Date(Date.now() + 36e5) } : { status: "DENIED" } });
  return u.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Request not found" }, { status: 404 });
});
