import { NextResponse } from "next/server";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle } from "@/lib/api";

const dateOnly = (v: string | null, fallback: Date) => {
  if (!v) return fallback;
  const d = new Date(`${v}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? fallback : d;
};

export const GET = (req: Request) => handle(async () => {
  const s = await requirePerm("reports:read");
  const q = new URL(req.url).searchParams;
  const now = new Date();
  const end = dateOnly(q.get("to"), now);
  end.setUTCHours(23, 59, 59, 999);
  const start = dateOnly(q.get("from"), new Date(end.getTime() - 29 * 86400000));
  start.setUTCHours(0, 0, 0, 0);
  if (start > end) return NextResponse.json({ error: "Start date must be on or before end date" }, { status: 400 });
  if (end.getTime() - start.getTime() > 366 * 86400000) return NextResponse.json({ error: "Date range cannot exceed 366 days" }, { status: 400 });
  const d = await withTenant(s.rid, async (tx) => {
    const orders = await tx.order.findMany({ where: { status: "COMPLETED", createdAt: { gte: start, lte: end } }, select: { id: true, total: true, subtotal: true, tax: true, discount: true, createdAt: true, type: true, items: { select: { name: true, qty: true, unitPrice: true } } }, orderBy: { createdAt: "asc" } });
    const refunds = await tx.refund.aggregate({ where: { createdAt: { gte: start, lte: end } }, _sum: { amount: true }, _count: true });
    const expenses = await tx.expense.groupBy({ by: ["category"], where: { spentAt: { gte: start, lte: end } }, _sum: { amount: true } });
    const payments = await tx.payment.groupBy({ by: ["method"], where: { status: "PAID", createdAt: { gte: start, lte: end } }, _sum: { amount: true } });
    const restaurant = await tx.restaurant.findUniqueOrThrow({ where: { id: s.rid }, select: { currency: true } });
    return { orders, refunds: refunds._sum.amount ?? 0, refundCount: refunds._count, expenses, payments, currency: restaurant.currency };
  });
  const daily = new Map<string, { date: string; orders: number; sales: number }>();
  const items = new Map<string, { name: string; quantity: number; sales: number }>();
  const types = new Map<string, { type: string; orders: number; sales: number }>();
  for (const o of d.orders) {
    const date = o.createdAt.toISOString().slice(0, 10);
    const day = daily.get(date) ?? { date, orders: 0, sales: 0 }; day.orders++; day.sales += o.total; daily.set(date, day);
    const type = types.get(o.type) ?? { type: o.type, orders: 0, sales: 0 }; type.orders++; type.sales += o.total; types.set(o.type, type);
    for (const line of o.items) { const item = items.get(line.name) ?? { name: line.name, quantity: 0, sales: 0 }; item.quantity += line.qty; item.sales += line.qty * line.unitPrice; items.set(line.name, item); }
  }
  const sales = d.orders.reduce((n, o) => n + o.total, 0);
  return NextResponse.json({ from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10), currency: d.currency,
    summary: { orders: d.orders.length, grossSales: sales, refunds: d.refunds, netSales: sales - d.refunds, averageOrder: d.orders.length ? Math.round(sales / d.orders.length) : 0, refundCount: d.refundCount },
    daily: [...daily.values()].sort((a, b) => a.date.localeCompare(b.date)), topItems: [...items.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 20), orderTypes: [...types.values()],
    payments: d.payments.map((p) => ({ method: p.method, amount: p._sum.amount ?? 0 })), expenses: d.expenses.map((e) => ({ category: e.category, amount: e._sum.amount ?? 0 })) });
});
