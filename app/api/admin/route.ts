import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { handle } from "@/lib/api";
export const GET = () => handle(async () => {
  await requireAdmin();
  const t0 = Date.now(); await prisma.$queryRaw`SELECT 1`; const dbMs = Date.now() - t0;
  const [restaurants, plans, tickets, payments, audit, paymentRequests] = await Promise.all([
    prisma.restaurant.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { subscription: { include: { plan: true } } } }), prisma.plan.findMany({ orderBy: { priceMonthly: "asc" } }),
    prisma.supportTicket.findMany({ orderBy: { createdAt: "desc" }, take: 30 }), prisma.platformPayment.findMany({ orderBy: { createdAt: "desc" }, take: 20 }), prisma.platformAudit.findMany({ orderBy: { createdAt: "desc" }, take: 20 }), prisma.manualPaymentRequest.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, take: 100 })]);
  const leads = await prisma.lead.findMany({ orderBy: { createdAt: "desc" }, take: 20 });
  const subs = restaurants.map((r) => r.subscription).filter(Boolean) as NonNullable<(typeof restaurants)[number]["subscription"]>[];
  const mrr = subs.filter((x) => x.status === "ACTIVE").reduce((a, x) => a + (x.interval === "YEARLY" ? Math.round(x.plan.priceYearly / 12) : x.plan.priceMonthly), 0); // estimate from plan prices, not from payments
  const stats = { restaurants: restaurants.length, suspended: restaurants.filter((r) => r.status === "SUSPENDED").length, trialing: subs.filter((x) => x.status === "TRIALING").length, active: subs.filter((x) => x.status === "ACTIVE").length, pastDue: subs.filter((x) => x.status === "PAST_DUE").length, inactive: subs.filter((x) => ["CANCELED", "EXPIRED"].includes(x.status)).length, mrrEstimate: mrr };
  return NextResponse.json({ leads, stats, restaurants, plans, tickets, payments, audit, paymentRequests, health: { dbMs, stripeConfigured: !!process.env.STRIPE_SECRET_KEY, webhookConfigured: !!process.env.STRIPE_WEBHOOK_SECRET } });
});
const body = z.discriminatedUnion("kind", [
  z.object({ kind: z.enum(["suspend", "reactivate"]), id: z.string() }),
  z.object({ kind: z.literal("plan"), id: z.string(), priceYearly: z.number().int().min(0), priceLifetime: z.number().int().min(0), maxBranches: z.number().int().min(1) }),
  z.object({ kind: z.literal("manualPayment"), id: z.string(), approve: z.boolean() }),
  z.object({ kind: z.literal("reply"), id: z.string(), reply: z.string().trim().min(1).max(2000), close: z.boolean() }),
  z.object({ kind: z.literal("access"), restaurantId: z.string(), reason: z.string().trim().min(10).max(300) }),
]);
export const POST = (req: Request) => handle(async () => {
  const s = await requireAdmin();
  const p = body.safeParse(await req.json().catch(() => null)); if (!p.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const d = p.data; let rid: string | undefined; let reason: string | undefined;
  if (d.kind === "suspend" || d.kind === "reactivate") {
    rid = d.id; const r = await prisma.restaurant.findUnique({ where: { id: d.id }, include: { subscription: true } }); if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
    await prisma.restaurant.update({ where: { id: d.id }, data: { status: d.kind === "suspend" ? "SUSPENDED" : r.subscription?.status === "ACTIVE" ? "ACTIVE" : "TRIAL" } });
  } else if (d.kind === "plan") await prisma.plan.update({ where: { id: d.id }, data: { priceYearly: d.priceYearly, priceLifetime: d.priceLifetime, maxBranches: d.maxBranches } });
  else if (d.kind === "manualPayment") {
    const request = await prisma.manualPaymentRequest.findUnique({ where: { id: d.id } });
    if (!request || request.status !== "PENDING") return NextResponse.json({ error: "Payment request not found or already reviewed" }, { status: 404 });
    await prisma.$transaction(async (tx) => {
      await tx.manualPaymentRequest.update({ where: { id: request.id }, data: { status: d.approve ? "APPROVED" : "REJECTED", reviewedBy: s.uid, reviewedAt: new Date() } });
      if (d.approve) {
        const currentEnd = request.interval === "YEARLY" ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) : null;
        await tx.subscription.update({ where: { restaurantId: request.restaurantId }, data: { planId: request.planId, interval: request.interval, status: "ACTIVE", provider: "manual", providerSubId: null, currentPeriodEnd: currentEnd, graceEndsAt: null } });
        await tx.restaurant.update({ where: { id: request.restaurantId }, data: { status: "ACTIVE" } });
        await tx.platformPayment.create({ data: { restaurantId: request.restaurantId, amount: request.amount, currency: request.currency, status: "PAID", providerRef: `manual:${request.id}` } });
      }
    });
    rid = request.restaurantId; reason = d.approve ? "manual_payment_approved" : "manual_payment_rejected";
  }
  else if (d.kind === "reply") await prisma.supportTicket.update({ where: { id: d.id }, data: { reply: d.reply, status: d.close ? "CLOSED" : "OPEN" } });
  else if (d.kind === "access") { rid = d.restaurantId; reason = d.reason; if (!(await prisma.restaurant.findUnique({ where: { id: rid } }))) return NextResponse.json({ error: "Not found" }, { status: 404 }); await prisma.supportAccess.create({ data: { restaurantId: rid, adminId: s.uid, reason: d.reason } }); }
  await prisma.platformAudit.create({ data: { actorId: s.uid, action: "admin." + d.kind, restaurantId: rid, meta: reason ? { reason } : undefined } });
  return NextResponse.json({ ok: true });
});
