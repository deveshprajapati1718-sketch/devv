import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle } from "@/lib/api";
import { toCsv } from "@/lib/csv";
export const GET = () => handle(async () => {
  const s = await requirePerm("orders:read");
  const cats = await withTenant(s.rid, (tx) => tx.menuCategory.findMany({ orderBy: { sort: "asc" }, include: { items: { orderBy: { name: "asc" } } } }));
  const rows: (string | number | boolean)[][] = [["category", "name", "price", "veg", "description", "available"]];
  for (const c of cats) for (const i of c.items) rows.push([c.name, i.name, (i.price / 100).toFixed(2), i.isVeg ? "yes" : "no", i.description ?? "", i.available ? "yes" : "no"]);
  return new Response(toCsv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="menu.csv"' } });
});
