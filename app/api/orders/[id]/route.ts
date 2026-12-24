import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle } from "@/lib/api";
import { completionEffects } from "@/lib/orders";
const FROM: Record<string, string[]> = { PREPARING: ["NEW"], READY: ["PREPARING"], COMPLETED: ["READY"], CANCELLED: ["NEW", "PREPARING"] };
export const GET = (_req: Request, { params }: { params: { id: string } }) => handle(async () => {
  const s = await requirePerm("orders:read");
  const d = await withTenant(s.rid, async (tx) => {
    const o = await tx.order.findFirst({ where: { id: params.id }, include: { items: true, comboLines: true, payments: { where: { status: "PAID" }, orderBy: { createdAt: "asc" } } } });
    if (!o) return null;
    return { ...o, refunds: await tx.refund.findMany({ where: { orderId: o.id }, select: { amount: true, method: true, createdAt: true } }) };
  });
  if (!d) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const r = await prisma.restaurant.findUniqueOrThrow({ where: { id: s.rid }, select: { name: true, currency: true } });
  return NextResponse.json({ ...d, restaurant: r.name, currency: r.currency });
});
export const PATCH = (req: Request, { params }: { params: { id: string } }) => handle(async () => {
  const p = z.object({ status: z.enum(["PREPARING", "READY", "COMPLETED", "CANCELLED"]) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  const s = await requirePerm(["PREPARING", "READY"].includes(p.data.status) ? "kitchen:write" : "orders:write");
  const done = p.data.status === "COMPLETED";
  const r = await withTenant(s.rid, async (tx) => {
    // guarded transition; delivery orders are completed by the delivery workflow, not by hand-over
    const u = await tx.order.updateMany({ where: { id: params.id, status: { in: FROM[p.data.status] as never[] }, ...(done ? { type: { not: "DELIVERY" as const } } : {}) }, data: { status: p.data.status } });
    if (u.count) {
      await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "order." + p.data.status.toLowerCase(), entity: params.id } });
      if (done) await completionEffects(tx, s.rid, params.id);
      if (done || p.data.status === "CANCELLED") {
        const linked = await tx.order.findFirst({ where: { id: params.id }, select: { diningTableId: true } });
        if (linked?.diningTableId) {
          const remaining = await tx.order.count({ where: { diningTableId: linked.diningTableId, status: { in: ["NEW", "PREPARING", "READY"] } } });
          if (remaining === 0) await tx.diningTable.updateMany({ where: { id: linked.diningTableId }, data: { status: "FREE" } });
        }
      }
    }
    return u.count;
  });
  return r ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Order not found or status change not allowed" }, { status: 409 });
});
