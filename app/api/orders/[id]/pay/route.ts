import { NextResponse } from "next/server";
import { z } from "zod";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle, bad } from "@/lib/api";
// Records a payment taken by staff (cash/card terminal/UPI). Online gateway payments arrive in Phase 6.
export const POST = (req: Request, { params }: { params: { id: string } }) => handle(async () => {
  const s = await requirePerm("payments:write");
  const p = z.object({ method: z.enum(["CASH", "CARD", "UPI"]), amount: z.number().int().min(1) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid payment" }, { status: 400 });
  const out = await withTenant(s.rid, async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${params.id} FOR UPDATE`; // serialise concurrent money operations on one order
    const o = await tx.order.findFirst({ where: { id: params.id }, include: { payments: { where: { status: "PAID" } } } });
    if (!o || o.status === "CANCELLED") throw bad("Order not found or cancelled");
    const remaining = o.total - o.payments.reduce((a, x) => a + x.amount, 0);
    if (p.data.amount > remaining) throw bad("Amount exceeds balance due");
    await tx.payment.create({ data: { restaurantId: s.rid, orderId: o.id, method: p.data.method, amount: p.data.amount, status: "PAID" } });
    await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "payment.recorded", entity: o.id, meta: { method: p.data.method, amount: p.data.amount } } });
    return remaining - p.data.amount;
  });
  return NextResponse.json({ remaining: out });
});
