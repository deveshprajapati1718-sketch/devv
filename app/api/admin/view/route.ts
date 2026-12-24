import { NextResponse } from "next/server";
import { prisma, withTenant } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { handle } from "@/lib/api";
// Support view: only with an owner-approved, unexpired grant made by THIS admin. Read-only summary; each view is logged on both sides.
export const GET = (req: Request) => handle(async () => {
  const s = await requireAdmin(); const rid = new URL(req.url).searchParams.get("restaurantId") ?? "";
  const grant = await prisma.supportAccess.findFirst({ where: { restaurantId: rid, adminId: s.uid, status: "APPROVED", expiresAt: { gt: new Date() } } });
  if (!grant) return NextResponse.json({ error: "No active owner-approved access for this restaurant. Request access first." }, { status: 403 });
  const d = await withTenant(rid, async (tx) => {
    await tx.auditLog.create({ data: { restaurantId: rid, actorId: s.uid, action: "support.viewed", meta: { grant: grant.id } } });
    return { orders: await tx.order.count(), customers: await tx.customer.count(), latest: await tx.order.findMany({ orderBy: { createdAt: "desc" }, take: 10, select: { number: true, status: true, total: true, createdAt: true } }) };
  });
  await prisma.platformAudit.create({ data: { actorId: s.uid, action: "admin.view", restaurantId: rid, meta: { grant: grant.id } } });
  return NextResponse.json({ ...d, expiresAt: grant.expiresAt });
});
