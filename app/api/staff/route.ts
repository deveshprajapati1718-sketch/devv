import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma, withTenant } from "@/lib/db";
import { getSession, requirePerm } from "@/lib/session";
import { can } from "@/lib/permissions";
import { handle } from "@/lib/api";
export const GET = () => handle(async () => {
  const s = await getSession(); if (!s?.rid) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const all = can(s.role, "staff:read");
  const d = await withTenant(s.rid, async (tx) => ({
    members: all ? await tx.membership.findMany({ where: { restaurantId: s.rid }, include: { user: { select: { name: true, email: true } } } }) : [],
    attendance: await tx.attendance.findMany({ where: all ? {} : { userId: s.uid }, orderBy: { clockIn: "desc" }, take: 30 }),
    leaves: all ? await tx.employeeLeave.findMany({ orderBy: { createdAt: "desc" }, take: 50 }) : await tx.employeeLeave.findMany({ where: { userId: s.uid }, orderBy: { createdAt: "desc" }, take: 30 }),
    payroll: all ? await tx.payrollRecord.findMany({ orderBy: { periodStart: "desc" }, take: 50 }) : [] }));
  return NextResponse.json({ ...d, me: s.uid });
});
const body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("add"), name: z.string().trim().min(2).max(80), email: z.string().trim().toLowerCase().email(), password: z.string().min(10).max(128), role: z.enum(["MANAGER", "CASHIER", "WAITER", "CHEF", "INVENTORY", "DELIVERY"]) }),
  z.object({ kind: z.literal("clockin") }), z.object({ kind: z.literal("clockout") }),
  z.object({ kind: z.literal("leave"), startsAt: z.string().datetime(), endsAt: z.string().datetime(), reason: z.string().max(250).optional() }),
  z.object({ kind: z.literal("leaveDecision"), leaveId: z.string(), status: z.enum(["APPROVED", "REJECTED"]) }),
  z.object({ kind: z.literal("payroll"), userId: z.string(), periodStart: z.string().datetime(), periodEnd: z.string().datetime(), grossAmount: z.number().int().min(0), deductions: z.number().int().min(0).default(0), note: z.string().max(250).optional() }),
  z.object({ kind: z.literal("payrollPaid"), payrollId: z.string() }),
]);
export const POST = (req: Request) => handle(async () => {
  const p = body.safeParse(await req.json().catch(() => null)); if (!p.success) return NextResponse.json({ error: "Invalid input (password needs 10+ characters)" }, { status: 400 });
  const d = p.data;
  if (d.kind === "add") {
    const s = await requirePerm("staff:write");
    if (await prisma.user.findUnique({ where: { email: d.email } })) return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    const passwordHash = await bcrypt.hash(d.password, 12);
    await withTenant(s.rid, async (tx) => {
      const u = await tx.user.create({ data: { email: d.email, name: d.name, passwordHash } });
      await tx.membership.create({ data: { userId: u.id, restaurantId: s.rid, role: d.role } });
      await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "staff.added", entity: u.id } });
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  }
  const s = await getSession(); if (!s?.rid) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  if (d.kind === "leave") { if (new Date(d.endsAt) <= new Date(d.startsAt)) return NextResponse.json({ error: "End date must be after start date" }, { status: 400 }); await withTenant(s.rid, (tx) => tx.employeeLeave.create({ data: { restaurantId: s.rid, userId: s.uid, startsAt: new Date(d.startsAt), endsAt: new Date(d.endsAt), reason: d.reason } })); return NextResponse.json({ ok: true }, { status: 201 }); }
  if (d.kind === "leaveDecision") {
    const manager = await requirePerm("staff:write");
    await withTenant(s.rid, (tx) => tx.employeeLeave.updateMany({ where: { id: d.leaveId, status: "PENDING" }, data: { status: d.status, reviewedBy: manager.uid } }));
    return NextResponse.json({ ok: true });
  }
  if (d.kind === "payroll") {
    await requirePerm("staff:write");
    const member = await prisma.membership.findFirst({ where: { restaurantId: s.rid, userId: d.userId } });
    if (!member) return NextResponse.json({ error: "Staff member not found in this restaurant" }, { status: 404 });
    if (new Date(d.periodEnd) <= new Date(d.periodStart)) return NextResponse.json({ error: "Invalid payroll period" }, { status: 400 });
    await withTenant(s.rid, (tx) => tx.payrollRecord.create({ data: { restaurantId: s.rid, userId: d.userId, periodStart: new Date(d.periodStart), periodEnd: new Date(d.periodEnd), grossAmount: d.grossAmount, deductions: d.deductions, note: d.note } }));
    return NextResponse.json({ ok: true }, { status: 201 });
  }
  if (d.kind === "payrollPaid") {
    await requirePerm("staff:write");
    await withTenant(s.rid, (tx) => tx.payrollRecord.updateMany({ where: { id: d.payrollId, paidAt: null }, data: { paidAt: new Date() } }));
    return NextResponse.json({ ok: true });
  }
  const msg = await withTenant(s.rid, async (tx) => {
    const open = await tx.attendance.findFirst({ where: { userId: s.uid, clockOut: null } });
    if (d.kind === "clockin") { if (open) return "Already clocked in"; await tx.attendance.create({ data: { restaurantId: s.rid, userId: s.uid } }); }
    else { if (!open) return "Not clocked in"; await tx.attendance.update({ where: { id: open.id }, data: { clockOut: new Date() } }); }
    return null;
  });
  return msg ? NextResponse.json({ error: msg }, { status: 409 }) : NextResponse.json({ ok: true });
});
