import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle, bad } from "@/lib/api";
type Shift = { openedAt: Date; openingCash: number };
/** Cash expected in the drawer = opening float + CASH payments - CASH refunds since the shift opened. Card/UPI are listed but not in the drawer. */
async function summary(tx: Prisma.TransactionClient, sh: Shift) {
  const pay = await tx.payment.groupBy({ by: ["method"], where: { status: "PAID", createdAt: { gte: sh.openedAt } }, _sum: { amount: true } });
  const ref = await tx.refund.groupBy({ by: ["method"], where: { createdAt: { gte: sh.openedAt } }, _sum: { amount: true } });
  const sum = (a: { method: string; _sum: { amount: number | null } }[]) => Object.fromEntries(a.map((x) => [x.method, Number(x._sum.amount ?? 0)]));
  const byMethod = sum(pay), refunds = sum(ref);
  return { byMethod, refunds, expectedCash: sh.openingCash + (byMethod.CASH ?? 0) - (refunds.CASH ?? 0) };
}
export const GET = () => handle(async () => {
  const s = await requirePerm("register:write");
  const d = await withTenant(s.rid, async (tx) => {
    const open = await tx.registerShift.findFirst({ where: { closedAt: null } });
    return { open: open ? { ...open, ...(await summary(tx, open)) } : null, history: await tx.registerShift.findMany({ where: { closedAt: { not: null } }, orderBy: { closedAt: "desc" }, take: 10 }) };
  });
  return NextResponse.json(d);
});
const body = z.discriminatedUnion("kind", [z.object({ kind: z.literal("open"), openingCash: z.number().int().min(0).max(100_000_000) }), z.object({ kind: z.literal("close"), countedCash: z.number().int().min(0).max(1_000_000_000) })]);
export const POST = (req: Request) => handle(async () => {
  const s = await requirePerm("register:write");
  const p = body.safeParse(await req.json().catch(() => null)); if (!p.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const d = p.data;
  const out = await withTenant(s.rid, async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${s.rid}))`; // one open/close at a time per restaurant
    const open = await tx.registerShift.findFirst({ where: { closedAt: null } });
    if (d.kind === "open") {
      if (open) throw bad("A shift is already open. Close it first.");
      await tx.registerShift.create({ data: { restaurantId: s.rid, openedBy: s.uid, openingCash: d.openingCash } });
      await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "register.opened" } });
      return { ok: true };
    }
    if (!open) throw bad("No open shift to close");
    const sm = await summary(tx, open);
    await tx.registerShift.update({ where: { id: open.id }, data: { closedAt: new Date(), closedBy: s.uid, countedCash: d.countedCash, expectedCash: sm.expectedCash } });
    await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "register.closed", meta: { expected: sm.expectedCash, counted: d.countedCash } } });
    return { ...sm, countedCash: d.countedCash, variance: d.countedCash - sm.expectedCash };
  });
  return NextResponse.json(out);
});
