import { NextResponse } from "next/server";
import { z } from "zod";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle, bad } from "@/lib/api";
export const GET = () => handle(async () => {
  const s = await requirePerm("orders:read");
  const d = await withTenant(s.rid, async (tx) => ({ slug: (await tx.restaurant.findUniqueOrThrow({ where: { id: s.rid } })).slug, tables: await tx.diningTable.findMany({ orderBy: { label: "asc" } }),
    reservations: await tx.reservation.findMany({ where: { status: "BOOKED", startsAt: { gte: new Date(Date.now() - 36e5) } }, orderBy: { startsAt: "asc" }, take: 50 }) }));
  return NextResponse.json(d);
});
const body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("table"), label: z.string().trim().min(1).max(20), seats: z.number().int().min(1).max(50) }),
  z.object({ kind: z.literal("reservation"), guestName: z.string().trim().min(1).max(80), phone: z.string().max(20).optional(), partySize: z.number().int().min(1).max(100), startsAt: z.string().datetime(), tableId: z.string().optional() }),
  z.object({ kind: z.literal("status"), id: z.string(), status: z.enum(["FREE", "OCCUPIED", "RESERVED"]) }),
  z.object({ kind: z.literal("cancel"), id: z.string() }),
]);
export const POST = (req: Request) => handle(async () => {
  const s = await requirePerm("tables:write");
  const p = body.safeParse(await req.json().catch(() => null)); if (!p.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const d = p.data;
  await withTenant(s.rid, async (tx) => {
    if (d.kind === "table") { const b = await tx.branch.findFirst(); if (!b) throw bad("No branch"); await tx.diningTable.create({ data: { restaurantId: s.rid, branchId: b.id, label: d.label, seats: d.seats } }); }
    else if (d.kind === "reservation") {
      if (new Date(d.startsAt).getTime() < Date.now() - 6e4) throw bad("Reservation time is in the past");
      if (d.tableId) { const t = await tx.diningTable.findFirst({ where: { id: d.tableId } }); if (!t) throw bad("Table not found"); if (t.seats < d.partySize) throw bad("Party is larger than the table's seats"); }
      await tx.reservation.create({ data: { restaurantId: s.rid, guestName: d.guestName, phone: d.phone, partySize: d.partySize, startsAt: new Date(d.startsAt), tableId: d.tableId } });
    } else if (d.kind === "status") { if (!(await tx.diningTable.updateMany({ where: { id: d.id }, data: { status: d.status } })).count) throw bad("Table not found"); }
    else await tx.reservation.updateMany({ where: { id: d.id, status: "BOOKED" }, data: { status: "CANCELLED" } });
  });
  return NextResponse.json({ ok: true });
});
