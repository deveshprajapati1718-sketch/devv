import { NextResponse } from "next/server";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle, fmt } from "@/lib/api";
const FOOD_COST_ALERT = 0.4; // flag dishes whose estimated ingredient cost exceeds 40% of price (rule of thumb)
type Insight = { kind: string; severity: "info" | "warn"; text: string; basis: string; estimate: boolean };
// Rule-based insights computed from this restaurant's own recorded data. No external AI service is called.
export const GET = () => handle(async () => {
  const s = await requirePerm("reports:read");
  const since = new Date(Date.now() - 14 * 864e5), since7 = new Date(Date.now() - 7 * 864e5);
  const d = await withTenant(s.rid, async (tx) => ({
    rest: await tx.restaurant.findUniqueOrThrow({ where: { id: s.rid } }),
    orders: await tx.order.findMany({ where: { status: "COMPLETED", createdAt: { gte: since7 } }, select: { createdAt: true } }),
    sold: await tx.orderItem.groupBy({ by: ["menuItemId"], where: { order: { status: "COMPLETED", createdAt: { gte: since } } }, _sum: { qty: true } }),
    menu: await tx.menuItem.findMany({ where: { available: true }, select: { id: true, name: true, price: true } }),
    recipes: await tx.recipeLine.findMany(),
    ings: await tx.ingredient.findMany(),
    bought: await tx.purchaseOrderLine.groupBy({ by: ["ingredientId"], where: { purchaseOrder: { status: "RECEIVED" } }, _sum: { qty: true, lineTotal: true } }),
    used: await tx.stockMovement.groupBy({ by: ["ingredientId"], where: { reason: "SALE", createdAt: { gte: since7 } }, _sum: { delta: true } }) }));
  const out: Insight[] = [];
  const days = new Set(d.orders.map((o) => o.createdAt.toDateString())).size;
  if (days >= 3) out.push({ kind: "demand", severity: "info", text: `Expect about ${Math.round(d.orders.length / 7)} completed orders per day next week.`, basis: `Average of ${d.orders.length} completed orders over the last 7 days (${days} active days).`, estimate: true });
  else out.push({ kind: "demand", severity: "info", text: "Not enough sales history for a demand estimate yet.", basis: "Needs completed orders on at least 3 different days.", estimate: false });
  const soldIds = new Set(d.sold.filter((x) => (x._sum.qty ?? 0) > 0).map((x) => x.menuItemId));
  const dead = d.menu.filter((m) => !soldIds.has(m.id));
  if (d.sold.length && dead.length) out.push({ kind: "menu", severity: "info", text: `No sales in 14 days: ${dead.slice(0, 6).map((m) => m.name).join(", ")}. Consider promoting, repricing or removing them.`, basis: "Available dishes with zero completed-order quantity in the last 14 days.", estimate: false });
  const avg = new Map<string, number>(d.bought.map((b) => [b.ingredientId, Number(b._sum.lineTotal ?? 0) / Math.max(Number(b._sum.qty ?? 0), 1)]));
  for (const m of d.menu) {
    const lines = d.recipes.filter((r) => r.menuItemId === m.id); if (!lines.length || lines.some((l) => !avg.has(l.ingredientId))) continue;
    const cost = lines.reduce((a, l) => a + Number(l.qty) * (avg.get(l.ingredientId) ?? 0), 0);
    if (Number(m.price) > 0 && cost / Number(m.price) > FOOD_COST_ALERT) out.push({ kind: "margin", severity: "warn", text: `${m.name}: ingredients cost about ${Math.round((cost / Number(m.price)) * 100)}% of its ${fmt(m.price, d.rest.currency)} price.`, basis: "Recipe quantities × average purchase cost from received purchase orders.", estimate: true });
  }
  const use = new Map<string, number>(d.used.map((u) => [u.ingredientId, -Number(u._sum.delta ?? 0) / 7]));
  for (const i of d.ings) {
    const daily = use.get(i.id) ?? 0; if (daily <= 0) continue; const left = Number(i.stock) / daily;
    if (left < 3) out.push({ kind: "reorder", severity: "warn", text: `${i.name} may run out in about ${Math.max(left, 0).toFixed(1)} days. Order roughly ${Math.max(Math.ceil(daily * 7 - Number(i.stock)), 1)} ${i.unit} to cover a week.`, basis: `Stock ${i.stock} ${i.unit} vs average daily use ${Math.round(daily)} ${i.unit} over the last 7 days.`, estimate: true });
  }
  return NextResponse.json({ insights: out });
});
