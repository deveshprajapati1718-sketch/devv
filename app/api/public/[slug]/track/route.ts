import { NextResponse } from "next/server";
import { withTenant } from "@/lib/db";
import { publicRestaurant } from "@/lib/public";
import { handle } from "@/lib/api";
export const GET = (req: Request, { params }: { params: { slug: string } }) => handle(async () => {
  const r = await publicRestaurant(req, params.slug, 120); if (r instanceof Response) return r;
  const token = new URL(req.url).searchParams.get("token") ?? ""; if (token.length !== 32) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const o = await withTenant(r.id, (tx) => tx.order.findFirst({ where: { publicToken: token }, select: { number: true, status: true, total: true, createdAt: true, estimatedDeliveryAt: true, items: { select: { name: true, qty: true } } } }));
  return o ? NextResponse.json({ ...o, restaurant: r.name, currency: r.currency }) : NextResponse.json({ error: "Not found" }, { status: 404 });
});
