import { NextResponse } from "next/server";
import { z } from "zod";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle, bad } from "@/lib/api";
// Kitchen staff receive only the fields needed to prepare orders. Never expose
// customer records, payment details, totals, discounts, or inventory valuation.
export const GET = () => handle(async () => {
  const s = await requirePerm("kitchen:read");
  const orders = await withTenant(s.rid, (tx) => tx.order.findMany({
    where: { status: { in: ["NEW", "PREPARING", "READY"] } },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: {
      id: true, number: true, type: true, status: true, createdAt: true, note: true,
      items: { select: { id: true, name: true, qty: true } },
    },
  }));
  return NextResponse.json({ orders });
});
const body = z.discriminatedUnion("kind", [
 z.object({ kind: z.literal("station"), name: z.string().trim().min(1).max(50), branchId: z.string().optional(), color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#D97757") }),
 z.object({ kind: z.literal("route"), menuItemId: z.string(), stationId: z.string() }),
 z.object({ kind: z.literal("dispatch"), orderId: z.string(), dueMinutes: z.number().int().min(1).max(240).default(20) }),
 z.object({ kind: z.literal("ticket"), ticketId: z.string(), status: z.enum(["NEW", "PREPARING", "DONE"]), priority: z.number().int().min(0).max(5).optional() }),
]);
export const POST = (req: Request) => handle(async () => {
 const p = body.safeParse(await req.json().catch(() => null)); if (!p.success) return NextResponse.json({ error: "Invalid kitchen action" }, { status: 400 }); const d=p.data;
 // Chefs may update the progress of existing tickets only. Kitchen configuration
 // and dispatching remain manager/owner operations.
 const s = await requirePerm(d.kind === "ticket" ? "kitchen:write" : "orders:write");
 const result = await withTenant(s.rid, async tx => {
  if (d.kind === "station") { if (d.branchId && !await tx.branch.findFirst({ where: { id: d.branchId } })) throw bad("Branch not found"); return tx.kitchenStation.create({ data: { restaurantId: s.rid, name: d.name, color: d.color, branchId: d.branchId } }); }
  if (d.kind === "route") { if (!await tx.menuItem.findFirst({ where: { id: d.menuItemId } }) || !await tx.kitchenStation.findFirst({ where: { id: d.stationId, active: true } })) throw bad("Menu item or station not found"); return tx.kitchenRoute.upsert({ where: { restaurantId_menuItemId: { restaurantId: s.rid, menuItemId: d.menuItemId } }, create: { restaurantId: s.rid, menuItemId: d.menuItemId, stationId: d.stationId }, update: { stationId: d.stationId } }); }
  if (d.kind === "dispatch") {
   const order = await tx.order.findFirst({ where: { id: d.orderId }, include: { items: true } }); if (!order) throw bad("Order not found");
   const routes = await tx.kitchenRoute.findMany({ where: { menuItemId: { in: order.items.map(i => i.menuItemId) } } }); const map = new Map(routes.map(r => [r.menuItemId,r.stationId]));
   const tickets = [] as { orderItemId: string; stationId: string | null }[];
   for (const item of order.items) tickets.push({ orderItemId: item.id, stationId: map.get(item.menuItemId) ?? null });
   for (const t of tickets) await tx.kitchenTicket.upsert({ where: { restaurantId_orderItemId: { restaurantId: s.rid, orderItemId: t.orderItemId } }, create: { restaurantId: s.rid, orderId: order.id, orderItemId: t.orderItemId, stationId: t.stationId, dueAt: new Date(Date.now()+d.dueMinutes*60000) }, update: {} });
   return { dispatched: tickets.length };
  }
  const update: { status: string; priority?: number; startedAt?: Date; completedAt?: Date } = { status: d.status }; if (d.priority !== undefined) update.priority=d.priority; if (d.status === "PREPARING") update.startedAt=new Date(); if (d.status === "DONE") update.completedAt=new Date();
  const changed = await tx.kitchenTicket.updateMany({ where: { id: d.ticketId }, data: update }); if (!changed.count) throw bad("Ticket not found"); return { ok: true };
 });
 return NextResponse.json(result,{status:201});
});
