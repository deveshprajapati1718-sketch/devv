import { NextResponse } from "next/server";
import { z } from "zod";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle } from "@/lib/api";
export const GET = () => handle(async () => {
  const s = await requirePerm("orders:read");
  return NextResponse.json({ customers: await withTenant(s.rid, (tx) => tx.customer.findMany({ orderBy: { name: "asc" }, take: 500, include: { _count: { select: { orders: true } } } })) });
});
export const POST = (req: Request) => handle(async () => {
  const s = await requirePerm("customers:write");
  const p = z.object({ name: z.string().trim().min(1).max(80), phone: z.string().trim().max(20).optional(), email: z.string().email().optional() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  try { await withTenant(s.rid, (tx) => tx.customer.create({ data: { ...p.data, phone: p.data.phone || null, restaurantId: s.rid } })); }
  catch { return NextResponse.json({ error: "A customer with this phone already exists" }, { status: 409 }); }
  return NextResponse.json({ ok: true }, { status: 201 });
});
