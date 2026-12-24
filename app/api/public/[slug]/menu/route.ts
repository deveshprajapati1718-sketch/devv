import { NextResponse } from "next/server";
import { withTenant } from "@/lib/db";
import { publicRestaurant } from "@/lib/public";
import { handle } from "@/lib/api";
import { isMenuItemAvailableAt } from "@/lib/menu-schedule";
export const GET = (req: Request, { params }: { params: { slug: string } }) => handle(async () => {
  const r = await publicRestaurant(req, params.slug, 60); if (r instanceof Response) return r;
  const data = await withTenant(r.id, async tx => {
    const restaurant = await tx.restaurant.findUniqueOrThrow({ where: { id: r.id }, select: { timezone: true } });
    const categories = await tx.menuCategory.findMany({ orderBy: { sort: "asc" }, include: { items: { where: { available: true }, select: { id: true, name: true, description: true, price: true, isVeg: true, imageUrl: true, allergens: true, spiceLevel: true }, orderBy: { name: "asc" } } } });
    const ids = categories.flatMap(c => c.items.map(i => i.id));
    const schedules = await tx.menuItemSchedule.findMany({ where: { menuItemId: { in: ids } } });
    const now = new Date();
    const combos = await tx.menuCombo.findMany({ where: { active: true }, include: { items: true }, orderBy: { name: "asc" } });
    const comboMenuIds = [...new Set(combos.flatMap(combo => combo.items.map(item => item.menuItemId)))];
    const comboMenuItems = comboMenuIds.length ? await tx.menuItem.findMany({ where: { id: { in: comboMenuIds }, available: true }, select: { id: true, name: true } }) : [];
    const groups = await tx.menuModifierGroup.findMany({ where: { menuItemId: { in: ids } } });
    const options = groups.length ? await tx.menuModifierOption.findMany({ where: { groupId: { in: groups.map(g => g.id) }, available: true } }) : [];
    const availableCategories = categories.map(c => ({ ...c, items: c.items.filter(item => isMenuItemAvailableAt(schedules.filter(w => w.menuItemId === item.id), now, restaurant.timezone || "Asia/Kolkata")).map(item => ({ ...item, modifierGroups: groups.filter(g => g.menuItemId === item.id).map(g => ({ ...g, options: options.filter(o => o.groupId === g.id) })) })) }));
    const availableIds = new Set(availableCategories.flatMap(c => c.items.map(item => item.id)));
    const availableCombos = combos.filter(combo => combo.items.length > 0 && combo.items.every(item => availableIds.has(item.menuItemId))).map(combo => ({ ...combo, items: combo.items.map(item => ({ ...item, menuItem: comboMenuItems.find(menuItem => menuItem.id === item.menuItemId) ?? null })) }));
    return { categories: availableCategories, combos: availableCombos };
  });
  return NextResponse.json({ name: r.name, currency: r.currency, categories: data.categories.filter((c) => c.items.length), combos: data.combos });
});
