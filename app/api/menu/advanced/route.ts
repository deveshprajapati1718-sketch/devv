import { NextResponse } from "next/server";
import { z } from "zod";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle, bad } from "@/lib/api";

export const GET = () => handle(async () => {
  const s = await requirePerm("menu:write");
  const data = await withTenant(s.rid, async tx => ({
    menuItems: await tx.menuItem.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    modifierGroups: await tx.menuModifierGroup.findMany({ orderBy: [{ menuItemId: "asc" }, { sort: "asc" }] }),
    modifierOptions: await tx.menuModifierOption.findMany({ orderBy: { sort: "asc" } }),
    combos: await tx.menuCombo.findMany({ where: { active: true }, include: { items: true }, orderBy: { name: "asc" } }),
    schedules: await tx.menuItemSchedule.findMany({ where: { active: true } }),
  }));
  return NextResponse.json(data);
});
const schema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("modifierGroup"), menuItemId: z.string().min(1), name: z.string().trim().min(1).max(60), required: z.boolean().default(false), minSelect: z.number().int().min(0).max(20).default(0), maxSelect: z.number().int().min(1).max(20).default(1) }),
  z.object({ kind: z.literal("modifierOption"), groupId: z.string().min(1), name: z.string().trim().min(1).max(60), price: z.number().int().min(0).max(10000000).default(0) }),
  z.object({ kind: z.literal("combo"), name: z.string().trim().min(1).max(80), description: z.string().max(300).optional(), price: z.number().int().min(0).max(10000000) }),
  z.object({ kind: z.literal("comboItem"), comboId: z.string(), menuItemId: z.string(), quantity: z.number().int().min(1).max(50).default(1) }),
  z.object({ kind: z.literal("schedule"), menuItemId: z.string(), weekday: z.number().int().min(0).max(6), startMinute: z.number().int().min(0).max(1439), endMinute: z.number().int().min(1).max(1440) }),
]);
export const POST = (req: Request) => handle(async () => {
  const s = await requirePerm("menu:write");
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid menu configuration" }, { status: 400 });
  const d = parsed.data;
  const result = await withTenant(s.rid, async tx => {
    if (d.kind === "modifierGroup") {
      if (d.minSelect > d.maxSelect || (d.required && d.minSelect < 1)) throw bad("Invalid modifier selection limits");
      if (!await tx.menuItem.findFirst({ where: { id: d.menuItemId } })) throw bad("Menu item not found");
      return tx.menuModifierGroup.create({ data: { restaurantId: s.rid, menuItemId: d.menuItemId, name: d.name, required: d.required, minSelect: d.minSelect, maxSelect: d.maxSelect } });
    }
    if (d.kind === "modifierOption") {
      if (!await tx.menuModifierGroup.findFirst({ where: { id: d.groupId } })) throw bad("Modifier group not found");
      return tx.menuModifierOption.create({ data: { restaurantId: s.rid, groupId: d.groupId, name: d.name, price: d.price } });
    }
    if (d.kind === "combo") return tx.menuCombo.create({ data: { restaurantId: s.rid, name: d.name, description: d.description, price: d.price } });
    if (d.kind === "comboItem") {
      if (!await tx.menuCombo.findFirst({ where: { id: d.comboId } }) || !await tx.menuItem.findFirst({ where: { id: d.menuItemId } })) throw bad("Combo or menu item not found");
      return tx.menuComboItem.upsert({ where: { comboId_menuItemId: { comboId: d.comboId, menuItemId: d.menuItemId } }, create: { restaurantId: s.rid, comboId: d.comboId, menuItemId: d.menuItemId, quantity: d.quantity }, update: { quantity: d.quantity } });
    }
    if (d.endMinute <= d.startMinute) throw bad("End time must be after start time");
    if (!await tx.menuItem.findFirst({ where: { id: d.menuItemId } })) throw bad("Menu item not found");
    return tx.menuItemSchedule.create({ data: { restaurantId: s.rid, menuItemId: d.menuItemId, weekday: d.weekday, startMinute: d.startMinute, endMinute: d.endMinute } });
  });
  return NextResponse.json(result, { status: 201 });
});
