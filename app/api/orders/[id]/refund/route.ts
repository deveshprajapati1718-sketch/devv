import { NextResponse } from "next/server";
import { z } from "zod";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle, bad } from "@/lib/api";
// Records money returned to a customer. Does not restore stock (the food was made) or claw back loyalty points.
export const POST = (req: Request, { params }: { params: { id: string } }) => handle(async () => {
  const s = await requirePerm("refunds:write");
  const p = z.object({ method: z.enum(["CASH", "CARD", "UPI"]).default("CASH"), amount: z.number().int().min(1), reason: z.string().trim().min(3).max(200) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid refund (amount and a reason are required)" }, { status: 400 });
  const left = await withTenant(s.rid, async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${params.id} FOR UPDATE`; // prevents two simultaneous refunds both passing the check
    const o = await tx.order.findFirst({ where: { id: params.id }, include: { payments: { where: { status: "PAID" } } } });
    if (!o) throw bad("Order not found");
    const paid = o.payments.reduce((a, x) => a + x.amount, 0);
    const refunded = Number((await tx.refund.aggregate({ where: { orderId: o.id }, _sum: { amount: true } }))._sum.amount ?? 0);
    if (p.data.amount > paid - refunded) throw bad("Refund exceeds the amount paid and not yet refunded");
    await tx.refund.create({ data: { restaurantId: s.rid, orderId: o.id, amount: p.data.amount, method: p.data.method, reason: p.data.reason, createdBy: s.uid } });
    await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "refund.issued", entity: o.id, meta: { amount: p.data.amount, reason: p.data.reason } } });
    return paid - refunded - p.data.amount;
  });
  return NextResponse.json({ refundableLeft: left }, { status: 201 });
});
