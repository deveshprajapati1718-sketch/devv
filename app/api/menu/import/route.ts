import { NextResponse } from "next/server";
import { z } from "zod";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle } from "@/lib/api";
import { parseCsv, toMinor } from "@/lib/csv";
const yes = (v: string | undefined, d: boolean) => { const x = (v ?? "").trim().toLowerCase(); return x === "" ? d : ["yes", "true", "1", "y"].includes(x) ? true : ["no", "false", "0", "n"].includes(x) ? false : null; };
export const POST = (req: Request) => handle(async () => {
  const s = await requirePerm("menu:write");
  const p = z.object({ csv: z.string().max(200_000) }).safeParse(await req.json().catch(() => null)); if (!p.success) return NextResponse.json({ error: "Invalid upload (max 200 KB)" }, { status: 400 });
  const [head, ...rows] = parseCsv(p.data.csv); if (!head) return NextResponse.json({ error: "The file is empty" }, { status: 400 });
  const col = (n: string) => head.map((h) => h.trim().toLowerCase()).indexOf(n);
  const [ic, iname, ip, iv, id, ia] = ["category", "name", "price", "veg", "description", "available"].map(col);
  if (ic < 0 || iname < 0 || ip < 0) return NextResponse.json({ error: "Header must include category, name and price" }, { status: 400 });
  if (rows.length > 500) return NextResponse.json({ error: "Maximum 500 rows per import" }, { status: 400 });
  const errors: { line: number; error: string }[] = []; const items: { cat: string; name: string; price: number; veg: boolean; desc: string | null; avail: boolean }[] = [];
  rows.forEach((r, k) => {
    const line = k + 2, cat = (r[ic] ?? "").trim(), name = (r[iname] ?? "").trim(), price = toMinor(r[ip] ?? ""), veg = yes(r[iv], true), avail = yes(r[ia], true);
    if (!cat || cat.length > 60) errors.push({ line, error: "category is required (max 60 chars)" });
    else if (!name || name.length > 80) errors.push({ line, error: "name is required (max 80 chars)" });
    else if (price === null) errors.push({ line, error: "price must be a number like 12 or 12.50" });
    else if (veg === null || avail === null) errors.push({ line, error: "veg/available must be yes or no" });
    else items.push({ cat, name, price, veg, desc: id >= 0 ? ((r[id] ?? "").trim().slice(0, 300) || null) : null, avail });
  });
  if (errors.length) return NextResponse.json({ error: "Nothing imported. Fix these rows and try again.", errors }, { status: 400 });
  const out = await withTenant(s.rid, async (tx) => {
    let created = 0, updated = 0; const cats = new Map<string, string>();
    for (const c of await tx.menuCategory.findMany()) cats.set(c.name, c.id);
    for (const i of items) {
      let cid = cats.get(i.cat); if (!cid) { cid = (await tx.menuCategory.create({ data: { restaurantId: s.rid, name: i.cat } })).id; cats.set(i.cat, cid); }
      const ex = await tx.menuItem.findFirst({ where: { categoryId: cid, name: i.name } });
      if (ex) { await tx.menuItem.update({ where: { id: ex.id }, data: { price: i.price, isVeg: i.veg, description: i.desc, available: i.avail } }); updated++; }
      else { await tx.menuItem.create({ data: { restaurantId: s.rid, categoryId: cid, name: i.name, price: i.price, isVeg: i.veg, description: i.desc, available: i.avail } }); created++; }
    }
    await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "menu.imported", meta: { created, updated } } });
    return { created, updated };
  });
  return NextResponse.json(out);
});
