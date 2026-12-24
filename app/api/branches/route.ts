import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { can } from "@/lib/permissions";
import { handle, bad } from "@/lib/api";
export const GET = () => handle(async () => {
  const s = await requirePerm("orders:read"); const reports = can(s.role, "reports:read"); const since = new Date(Date.now() - 30 * 864e5);
  const d = await withTenant(s.rid, async (tx) => ({
    branches: await tx.branch.findMany({ orderBy: { name: "asc" } }),
    stats: reports ? await tx.order.groupBy({ by: ["branchId"], where: { status: "COMPLETED", createdAt: { gte: since } }, _sum: { total: true }, _count: true }) : [], // revenue only for roles with report access
    overrides: reports ? await tx.branchMenuItem.findMany({ include: { menuItem: { select: { name: true } } } }) : [], dishes: await tx.menuItem.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }) }));
  const sub = await prisma.subscription.findUnique({ where: { restaurantId: s.rid }, include: { plan: true } });
  return NextResponse.json({ ...d, stats: d.stats.map((x) => ({ branchId: x.branchId, revenue: Number(x._sum.total ?? 0), orders: x._count })), limit: sub?.plan.maxBranches ?? 1 });
});
const body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("branch"), name: z.string().trim().min(1).max(60), address: z.string().trim().max(200).optional() }),
  z.object({ kind: z.literal("override"), branchId: z.string(), menuItemId: z.string(), price: z.number().int().min(0).nullable(), available: z.boolean().nullable() }),
]);
export const POST = (req: Request) => handle(async () => {
  const s = await requirePerm("branches:write"); // owner only
  const p = body.safeParse(await req.json().catch(() => null)); if (!p.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const d = p.data;
  const sub = await prisma.subscription.findUnique({ where: { restaurantId: s.rid }, include: { plan: true } });
  await withTenant(s.rid, async (tx) => {
    if (d.kind === "branch") {
      if ((await tx.branch.count()) >= (sub?.plan.maxBranches ?? 1)) throw bad(`Your plan allows ${sub?.plan.maxBranches ?? 1} branch(es). Upgrade in Billing to add more.`);
      await tx.branch.create({ data: { restaurantId: s.rid, name: d.name, address: d.address } });
    } else {
      if (!(await tx.branch.findFirst({ where: { id: d.branchId } })) || !(await tx.menuItem.findFirst({ where: { id: d.menuItemId } }))) throw bad("Branch or dish not found");
      await tx.branchMenuItem.upsert({ where: { branchId_menuItemId: { branchId: d.branchId, menuItemId: d.menuItemId } }, update: { price: d.price, available: d.available }, create: { restaurantId: s.rid, branchId: d.branchId, menuItemId: d.menuItemId, price: d.price, available: d.available } });
    }
    await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "branch." + d.kind } });
  });
  return NextResponse.json({ ok: true }, { status: 201 });
});
