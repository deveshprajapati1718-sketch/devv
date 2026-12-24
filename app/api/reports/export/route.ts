import { NextResponse } from "next/server";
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
  const s = await requirePerm("reports:read"); const q = new URL(req.url).searchParams;
  const end = q.get("to") ? new Date(`${q.get("to")}T23:59:59.999Z`) : new Date();
  const start = q.get("from") ? new Date(`${q.get("from")}T00:00:00.000Z`) : new Date(end.getTime() - 29 * 86400000);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end || end.getTime() - start.getTime() > 366 * 86400000) return NextResponse.json({ error: "Invalid date range (maximum 366 days)" }, { status: 400 });
  const rows = await withTenant(s.rid, (tx) => tx.order.findMany({ where: { status: "COMPLETED", createdAt: { gte: start, lte: end } }, select: { id: true, createdAt: true, type: true, subtotal: true, discount: true, tax: true, total: true }, orderBy: { createdAt: "asc" } }));
  const csv = [ ["Order ID", "Created At", "Type", "Subtotal paise", "Discount paise", "Tax paise", "Total paise"], ...rows.map((r) => [r.id, r.createdAt.toISOString(), r.type, r.subtotal, r.discount, r.tax, r.total]) ].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response("\uFEFF" + csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename=restaurantos-sales-${start.toISOString().slice(0,10)}-${end.toISOString().slice(0,10)}.csv`, "Cache-Control": "no-store" } });
});
