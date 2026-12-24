import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { can } from "@/lib/permissions";
import { handle, bad } from "@/lib/api";
import { completionEffects } from "@/lib/orders";
export const GET = () => handle(async () => {
  const s = await requirePerm("delivery:read");
  const managerView = s.role === "OWNER" || s.role === "MANAGER";
  const d = await withTenant(s.rid, async (tx) => ({
    zones: managerView ? await tx.deliveryZone.findMany({ orderBy: { name: "asc" } }) : [],
    orders: await tx.order.findMany({
      where: { type: "DELIVERY", status: { not: "CANCELLED" }, deliveryStatus: { in: ["UNASSIGNED", "ASSIGNED", "OUT_FOR_DELIVERY", "FAILED"] }, ...(managerView ? {} : { driverId: s.uid }) },
      orderBy: { createdAt: "asc" }, take: 100,
      select: {
        id: true, number: true, status: true, deliveryStatus: true, deliveryAddress: true,
        createdAt: true, note: true, estimatedDeliveryAt: true,
        ...(managerView ? { deliveryFee: true, total: true, driverId: true } : {}),
        deliveryAttempts: { orderBy: { createdAt: "desc" }, take: 12, select: { id: true, status: true, note: true, createdAt: true } },
      },
    }),
  }));
  const drivers = managerView
    ? await prisma.membership.findMany({ where: { restaurantId: s.rid, role: "DELIVERY" }, include: { user: { select: { name: true } } } })
    : [];
  return NextResponse.json({ ...d, drivers: drivers.map((x) => ({ id: x.userId, name: x.user.name })) });
});
const body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("zone"), name: z.string().trim().min(1).max(60), fee: z.number().int().min(0).max(1_000_000) }),
  z.object({ kind: z.literal("assign"), orderId: z.string(), driverId: z.string(), note: z.string().trim().max(300).optional() }),
  z.object({ kind: z.literal("advance"), orderId: z.string(), status: z.enum(["OUT_FOR_DELIVERY", "DELIVERED", "FAILED"]), note: z.string().trim().max(300).optional() }),
  z.object({ kind: z.literal("eta"), orderId: z.string(), estimatedDeliveryAt: z.string().datetime() }),
]);
export const POST = (req: Request) => handle(async () => {
  const p = body.safeParse(await req.json().catch(() => null)); if (!p.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const d = p.data;
  if (d.kind === "zone") {
    const s = await requirePerm("orders:write");
    try { await withTenant(s.rid, (tx) => tx.deliveryZone.create({ data: { restaurantId: s.rid, name: d.name, fee: d.fee } })); } catch { return NextResponse.json({ error: "Zone name already exists" }, { status: 409 }); }
    return NextResponse.json({ ok: true }, { status: 201 });
  }
  if (d.kind === "eta") {
    const s = await requirePerm("orders:write");
    const result = await withTenant(s.rid, (tx) => tx.order.updateMany({ where: { id: d.orderId, type: "DELIVERY", status: { notIn: ["CANCELLED", "COMPLETED"] } }, data: { estimatedDeliveryAt: new Date(d.estimatedDeliveryAt) } }));
    return result.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Delivery order not found" }, { status: 404 });
  }
  if (d.kind === "assign") {
    const s = await requirePerm("orders:write");
    if (!(await prisma.membership.findFirst({ where: { userId: d.driverId, restaurantId: s.rid, role: "DELIVERY" } }))) return NextResponse.json({ error: "Driver not found" }, { status: 404 });
    const n = await withTenant(s.rid, async (tx) => {
      const updated = await tx.order.updateMany({ where: { id: d.orderId, type: "DELIVERY", deliveryStatus: { in: ["UNASSIGNED", "ASSIGNED", "FAILED"] }, status: { notIn: ["CANCELLED", "COMPLETED"] } }, data: { driverId: d.driverId, deliveryStatus: "ASSIGNED" } });
      if (updated.count) {
        await tx.deliveryAttempt.create({ data: { restaurantId: s.rid, orderId: d.orderId, driverId: d.driverId, actorId: s.uid, status: "ASSIGNED", source: "STAFF", note: d.note || null } });
        await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "delivery.assigned", entity: d.orderId, meta: { driverId: d.driverId } } });
      }
      return updated.count;
    });
    return n ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Order cannot be assigned" }, { status: 409 });
  }
  const s = await requirePerm("delivery:write"); const manager = can(s.role, "orders:write");
  const rule = { OUT_FOR_DELIVERY: { from: "ASSIGNED", order: "READY" }, DELIVERED: { from: "OUT_FOR_DELIVERY", order: "READY" }, FAILED: { from: "OUT_FOR_DELIVERY", order: "READY" } }[d.status];
  const ok = await withTenant(s.rid, async (tx) => {
    const existing = await tx.order.findFirst({ where: { id: d.orderId, type: "DELIVERY", deliveryStatus: rule.from as never, status: rule.order as never, ...(manager ? {} : { driverId: s.uid }) }, select: { driverId: true } });
    if (!existing) return false;
    const u = await tx.order.updateMany({ where: { id: d.orderId, type: "DELIVERY", deliveryStatus: rule.from as never, status: rule.order as never, ...(manager ? {} : { driverId: s.uid }) }, data: { deliveryStatus: d.status, ...(d.status === "DELIVERED" ? { status: "COMPLETED" as const } : {}) } });
    if (!u.count) return false;
    await tx.deliveryAttempt.create({ data: { restaurantId: s.rid, orderId: d.orderId, driverId: existing.driverId, actorId: s.uid, status: d.status, source: "STAFF", note: d.note || null } });
    await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "delivery." + d.status.toLowerCase(), entity: d.orderId } });
    if (d.status === "DELIVERED") await completionEffects(tx, s.rid, d.orderId); // stock + loyalty, exactly once
    return true;
  });
  if (!ok) throw bad("This order cannot move to that step (is it ready, assigned and yours?)");
  return NextResponse.json({ ok: true });
});
