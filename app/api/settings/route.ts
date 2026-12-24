import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle } from "@/lib/api";
export const GET = () => handle(async () => {
  const s = await requirePerm("orders:read");
  const r = await prisma.restaurant.findUniqueOrThrow({ where: { id: s.rid }, select: { name: true, currency: true, taxRateBp: true, serviceChargeBp: true, pointsPer: true, timezone: true, slug: true } });
  return NextResponse.json(r);
});
export const POST = (req: Request) => handle(async () => {
  const s = await requirePerm("settings:write"); // owner only
  const p = z.object({ taxRateBp: z.number().int().min(0).max(10000), serviceChargeBp: z.number().int().min(0).max(5000), pointsPer: z.number().int().min(1).max(100_000_000), timezone: z.string().min(1).max(80).default("Asia/Kolkata") }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid settings" }, { status: 400 });
  try { new Intl.DateTimeFormat("en-US", { timeZone: p.data.timezone }); } catch { return NextResponse.json({ error: "Timezone must be a valid IANA timezone, e.g. Asia/Kolkata" }, { status: 400 }); }
  await prisma.restaurant.update({ where: { id: s.rid }, data: p.data });
  await prisma.platformAudit.create({ data: { actorId: s.uid, action: "settings.updated", restaurantId: s.rid } });
  return NextResponse.json({ ok: true });
});
