import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle } from "@/lib/api";
const cell = (v: unknown) => {
  let value = String(v ?? "");
  // Prevent spreadsheet formula execution for text fields while preserving normal numeric values.
  if (typeof v === "string" && /^[\s]*[=+@\-]/.test(value)) value = "'" + value;
  return `"${value.replace(/"/g, '\"\"')}"`;
};
export const GET = (req: Request) => handle(async () => {
  const s = await requirePerm("staff:read"); const q = new URL(req.url).searchParams; const kind = q.get("kind") === "payroll" ? "payroll" : "attendance";
  const data = await withTenant(s.rid, async (tx) => {
    if (kind === "payroll") return tx.payrollRecord.findMany({ orderBy: { periodStart: "desc" }, take: 1000 });
    return tx.attendance.findMany({ orderBy: { clockIn: "desc" }, take: 2000 });
  });
  const userIds = [...new Set(data.map((x) => x.userId))];
  const users = await withTenant(s.rid, (tx) => tx.membership.findMany({ where: { restaurantId: s.rid, userId: { in: userIds } }, select: { userId: true, user: { select: { name: true, email: true } } } }));
  const byId = new Map(users.map((u) => [u.userId, u.user]));
  const rows = kind === "payroll"
    ? [["Staff", "Email", "Period Start", "Period End", "Gross Paise", "Deductions Paise", "Net Paise", "Paid At"], ...data.map((x: any) => [byId.get(x.userId)?.name ?? "Unknown", byId.get(x.userId)?.email ?? "", x.periodStart.toISOString(), x.periodEnd.toISOString(), x.grossAmount, x.deductions, x.grossAmount - x.deductions, x.paidAt?.toISOString() ?? "UNPAID"])]
    : [["Staff", "Email", "Clock In", "Clock Out", "Duration Minutes"], ...data.map((x: any) => [byId.get(x.userId)?.name ?? "Unknown", byId.get(x.userId)?.email ?? "", x.clockIn.toISOString(), x.clockOut?.toISOString() ?? "OPEN", x.clockOut ? Math.max(0, Math.round((x.clockOut.getTime() - x.clockIn.getTime()) / 60000)) : ""] )];
  const csv = rows.map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response("\uFEFF" + csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename=restaurantos-${kind}.csv`, "Cache-Control": "no-store" } });
});
