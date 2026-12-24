import { NextResponse } from "next/server";
import { z } from "zod";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle } from "@/lib/api";
export const GET = () => handle(async () => { const s = await requirePerm("orders:read"); return NextResponse.json({ coupons: await withTenant(s.rid, (tx) => tx.coupon.findMany({ orderBy: { code: "asc" } })) }); });
const body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("create"), code: z.string().trim().regex(/^[A-Za-z0-9_-]{3,20}$/), type: z.enum(["PERCENT", "FIXED"]), value: z.number().int().min(1), minSubtotal: z.number().int().min(0).default(0) }),
  z.object({ kind: z.literal("toggle"), id: z.string(), active: z.boolean() }),
]);
export const POST = (req: Request) => handle(async () => {
  const s = await requirePerm("menu:write");
  const p = body.safeParse(await req.json().catch(() => null)); if (!p.success) return NextResponse.json({ error: "Invalid coupon" }, { status: 400 });
  const d = p.data;
  if (d.kind === "create" && d.type === "PERCENT" && d.value > 100) return NextResponse.json({ error: "A percentage coupon cannot exceed 100%" }, { status: 400 });
  try { await withTenant(s.rid, async (tx) => { if (d.kind === "create") await tx.coupon.create({ data: { restaurantId: s.rid, code: d.code.toUpperCase(), kind: d.type, value: d.value, minSubtotal: d.minSubtotal } }); else await tx.coupon.updateMany({ where: { id: d.id }, data: { active: d.active } }); }); }
  catch { return NextResponse.json({ error: "That coupon code already exists" }, { status: 409 }); }
  return NextResponse.json({ ok: true }, { status: 201 });
});
