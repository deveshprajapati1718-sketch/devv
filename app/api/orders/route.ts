import { NextResponse } from "next/server";
import { z } from "zod";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle } from "@/lib/api";
import { createOrderTx } from "@/lib/orders";
const body = z.object({ type: z.enum(["DINE_IN", "TAKEAWAY", "DELIVERY"]), branchId: z.string().optional(), diningTableId: z.string().optional(), customerId: z.string().optional(), deliveryAddress: z.string().trim().max(300).optional(), zoneId: z.string().optional(), couponCode: z.string().trim().max(20).optional(), items: z.array(z.object({ menuItemId: z.string(), qty: z.number().int().min(1).max(50), modifierOptionIds: z.array(z.string()).max(30).optional() })).max(50).default([]), combos: z.array(z.object({ comboId: z.string(), qty: z.number().int().min(1).max(20) })).max(30).default([]) }).refine((v) => v.items.length > 0 || v.combos.length > 0, { message: "Add at least one item or combo" });
export const POST = (req: Request) => handle(async () => {
  const s = await requirePerm("orders:write");
  const p = body.safeParse(await req.json().catch(() => null)); if (!p.success) return NextResponse.json({ error: "Invalid order" }, { status: 400 });
  return NextResponse.json(await withTenant(s.rid, (tx) => createOrderTx(tx, s.rid, s.uid, p.data)), { status: 201 });
});
export const GET = () => handle(async () => {
  const s = await requirePerm("orders:read");
  const orders = await withTenant(s.rid, (tx) => tx.order.findMany({ where: { status: { in: ["NEW", "PREPARING", "READY"] } }, orderBy: { createdAt: "asc" }, include: { items: true } }));
  return NextResponse.json({ orders });
});
