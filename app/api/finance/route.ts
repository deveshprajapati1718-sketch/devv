import { NextResponse } from "next/server";
import { z } from "zod";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle } from "@/lib/api";
export const GET = (req: Request) => handle(async () => {
  const s = await requirePerm("reports:read");
  const days = Math.min(Math.max(Number(new URL(req.url).searchParams.get("days")) || 30, 1), 366);
  const since = new Date(Date.now() - days * 864e5);
  const d = await withTenant(s.rid, async (tx) => {
    const sales = await tx.order.aggregate({ where: { status: "COMPLETED", createdAt: { gte: since } }, _sum: { subtotal: true, tax: true, discount: true, total: true }, _count: true });
    const pay = await tx.payment.groupBy({ by: ["method"], where: { status: "PAID", createdAt: { gte: since } }, _sum: { amount: true } });
    const exp = await tx.expense.groupBy({ by: ["category"], where: { spentAt: { gte: since } }, _sum: { amount: true } });
    const bought = await tx.purchaseOrderLine.groupBy({ by: ["ingredientId"], where: { purchaseOrder: { status: "RECEIVED" } }, _sum: { qty: true, lineTotal: true } });
    const used = await tx.stockMovement.groupBy({ by: ["ingredientId"], where: { reason: "SALE", createdAt: { gte: since } }, _sum: { delta: true } });
    const refunds = await tx.refund.aggregate({ where: { createdAt: { gte: since } }, _sum: { amount: true } });
    const recent = await tx.expense.findMany({ orderBy: { spentAt: "desc" }, take: 15 });
    const rest = await tx.restaurant.findUniqueOrThrow({ where: { id: s.rid } });
    // COGS is an ESTIMATE: units sold x average purchase cost per unit from received purchase orders.
    const avg = new Map(bought.map((b) => [b.ingredientId, (b._sum.lineTotal ?? 0) / Math.max(b._sum.qty ?? 0, 1)]));
    const cogs = Math.round(used.reduce((a, u) => a + Number(-(u._sum.delta ?? 0)) * Number(avg.get(u.ingredientId) ?? 0), 0));
    return { days, currency: rest.currency, completedOrders: sales._count, subtotal: (sales._sum.subtotal ?? 0) - (sales._sum.discount ?? 0), tax: sales._sum.tax ?? 0, total: sales._sum.total ?? 0,
      payments: pay.map((p) => ({ method: p.method, amount: p._sum.amount ?? 0 })), expenses: exp.map((e) => ({ category: e.category, amount: e._sum.amount ?? 0 })), cogsEstimate: cogs, refundsTotal: Number(refunds._sum.amount ?? 0), recent };
  });
  return NextResponse.json(d);
});
export const POST = (req: Request) => handle(async () => {
  const s = await requirePerm("reports:read"); // owners/managers record expenses
  const p = z.object({ category: z.string().trim().min(1).max(40), amount: z.number().int().min(1), note: z.string().max(200).optional(), spentAt: z.string().datetime() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  await withTenant(s.rid, async (tx) => { await tx.expense.create({ data: { ...p.data, spentAt: new Date(p.data.spentAt), restaurantId: s.rid } }); await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "expense.recorded" } }); });
  return NextResponse.json({ ok: true }, { status: 201 });
});
