import { NextResponse } from "next/server";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle } from "@/lib/api";
// Note: day buckets use the server's timezone and order creation time (no per-restaurant timezone or completion timestamp yet).
export const GET = () => handle(async () => {
  const s = await requirePerm("reports:read");
  const start = new Date(); start.setHours(0, 0, 0, 0); const since = new Date(start.getTime() - 6 * 864e5);
  const d = await withTenant(s.rid, async (tx) => {
    const orders = await tx.order.findMany({ where: { status: "COMPLETED", createdAt: { gte: since } }, select: { total: true, createdAt: true } });
    const active = await tx.order.count({ where: { status: { in: ["NEW", "PREPARING", "READY"] } } });
    const ings = await tx.ingredient.findMany({ select: { stock: true, reorderLevel: true } });
    const pending = await tx.reservation.count({ where: { status: "BOOKED", startsAt: { gte: new Date() } } });
    const top = await tx.orderItem.groupBy({ by: ["name"], where: { order: { status: "COMPLETED", createdAt: { gte: since } } }, _sum: { qty: true }, orderBy: { _sum: { qty: "desc" } }, take: 5 });
    const rest = await tx.restaurant.findUniqueOrThrow({ where: { id: s.rid } });
    return { orders, active, low: ings.filter((i) => i.stock <= i.reorderLevel).length, pending, top, currency: rest.currency };
  });
  const day = (x: Date) => x.toLocaleDateString("en-CA");
  const series = Array.from({ length: 7 }, (_, i) => { const x = new Date(since.getTime() + i * 864e5); return { day: x.toLocaleDateString("en-US", { weekday: "short" }), key: day(x), revenue: 0 }; });
  const hours = Array<number>(24).fill(0);
  for (const o of d.orders) { const r = series.find((x) => x.key === day(o.createdAt)); if (r) r.revenue += o.total; hours[o.createdAt.getHours()]++; }
  const today = d.orders.filter((o) => o.createdAt >= start); const rev = today.reduce((a, o) => a + o.total, 0);
  return NextResponse.json({ currency: d.currency, revenueToday: rev, ordersToday: today.length, avgOrder: today.length ? Math.round(rev / today.length) : 0, active: d.active, low: d.low, pending: d.pending,
    series: series.map(({ day, revenue }) => ({ day, revenue: revenue / 100 })), top: d.top.map((t) => ({ name: t.name, qty: t._sum.qty ?? 0 })), hours, hasData: d.orders.length > 0 });
});
