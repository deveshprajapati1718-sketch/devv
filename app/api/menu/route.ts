import { NextResponse } from "next/server";
import { z } from "zod";
import { withTenant } from "@/lib/db";
import { getSession, requirePerm } from "@/lib/session";
import { handle } from "@/lib/api";
import { isMenuItemAvailableAt } from "@/lib/menu-schedule";

export const GET = (req: Request) => handle(async () => {
  const s = await getSession(); if (!s?.rid) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const branchId = new URL(req.url).searchParams.get("branchId");
  const cats = await withTenant(s.rid, async (tx) => {
    const c = await tx.menuCategory.findMany({ orderBy: { sort: "asc" }, include: { items: { orderBy: { name: "asc" } } } });
    const restaurant = await tx.restaurant.findUniqueOrThrow({ where: { id: s.rid }, select: { timezone: true } });
    const ids = c.flatMap(k => k.items.map(i => i.id));
    const groups = await tx.menuModifierGroup.findMany({ where: { menuItemId: { in: ids } } });
    const options = groups.length ? await tx.menuModifierOption.findMany({ where: { groupId: { in: groups.map(g => g.id) }, available: true } }) : [];
    const schedules = await tx.menuItemSchedule.findMany({ where: { menuItemId: { in: ids } } });
    const now = new Date();
    const ov = branchId ? new Map<string, { price: number | null; available: boolean | null }>((await tx.branchMenuItem.findMany({ where: { branchId } })).map((x) => [x.menuItemId, { price: x.price, available: x.available }])) : new Map();
    const categories = c.map((k) => ({ ...k, items: k.items.filter((i) => (ov.get(i.id)?.available ?? i.available) && isMenuItemAvailableAt(schedules.filter((w) => w.menuItemId === i.id), now, restaurant.timezone || "Asia/Kolkata")).map((i) => ({ ...i, price: Number(ov.get(i.id)?.price ?? i.price), available: ov.get(i.id)?.available ?? i.available, modifierGroups: groups.filter(g => g.menuItemId === i.id).map(g => ({ ...g, options: options.filter(o => o.groupId === g.id) })) })) }));
    const combos = await tx.menuCombo.findMany({ where: { active: true }, include: { items: true }, orderBy: { name: "asc" } });
    const visible = new Set(categories.flatMap(category => category.items.map(item => item.id)));
    return { categories, combos: combos.filter(combo => combo.items.length > 0 && combo.items.every(item => visible.has(item.menuItemId))) };
  });
  return NextResponse.json(cats);
});

const body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("category"), name: z.string().trim().min(1).max(60) }),
  z.object({ kind: z.literal("item"), categoryId: z.string().min(1), name: z.string().trim().min(1).max(80), description: z.string().max(300).optional(), price: z.number().int().min(0).max(10_000_000), isVeg: z.boolean(), imageUrl: z.string().url().max(1000).optional().or(z.literal("")), allergens: z.array(z.string().trim().max(40)).max(20).default([]), spiceLevel: z.enum(["MILD", "MEDIUM", "HOT"]).optional() }),
]);
export const POST = (req: Request) => handle(async () => {
  const s = await requirePerm("menu:write");
  const p = body.safeParse(await req.json().catch(() => null)); if (!p.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const d = p.data;
  const out = await withTenant(s.rid, async (tx) => {
    if (d.kind === "category") return tx.menuCategory.create({ data: { restaurantId: s.rid, name: d.name } });
    if (!(await tx.menuCategory.findFirst({ where: { id: d.categoryId } }))) return null; // RLS scopes this to the tenant
    const { kind, ...rest } = d; void kind;
    return tx.menuItem.create({ data: { ...rest, restaurantId: s.rid } });
  });
  return out ? NextResponse.json(out, { status: 201 }) : NextResponse.json({ error: "Category not found" }, { status: 404 });
});
