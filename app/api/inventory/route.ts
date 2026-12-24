import { NextResponse } from "next/server";
import { z } from "zod";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle, bad } from "@/lib/api";
export const GET = () => handle(async () => {
  const s = await requirePerm("inventory:read");
  const d = await withTenant(s.rid, async (tx) => ({
    ingredients: await tx.ingredient.findMany({ orderBy: { name: "asc" } }),
    recipeLines: await tx.recipeLine.findMany({ include: { menuItem: { select: { name: true } }, ingredient: { select: { name: true, unit: true } } } }),
    dishes: await tx.menuItem.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }) }));
  return NextResponse.json(d);
});
const body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("ingredient"), name: z.string().trim().min(1).max(60), unit: z.enum(["g", "ml", "pcs"]), reorderLevel: z.number().int().min(0).default(0) }),
  z.object({ kind: z.literal("adjust"), ingredientId: z.string(), delta: z.number().int().refine((n) => n !== 0), reason: z.enum(["ADJUSTMENT", "WASTAGE"]) }),
  z.object({ kind: z.literal("recipeLine"), menuItemId: z.string(), ingredientId: z.string(), qty: z.number().int().min(0).max(1_000_000) }),
]);
export const POST = (req: Request) => handle(async () => {
  const s = await requirePerm("inventory:write");
  const p = body.safeParse(await req.json().catch(() => null)); if (!p.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const d = p.data;
  await withTenant(s.rid, async (tx) => {
    if (d.kind === "ingredient") { const { kind, ...rest } = d; void kind; await tx.ingredient.create({ data: { ...rest, restaurantId: s.rid } }); return; }
    const ing = await tx.ingredient.findFirst({ where: { id: d.ingredientId } }); if (!ing) throw bad("Ingredient not found");
    if (d.kind === "adjust") {
      if (d.reason === "WASTAGE" && d.delta > 0) throw bad("Wastage must be a negative amount");
      await tx.ingredient.update({ where: { id: ing.id }, data: { stock: { increment: d.delta } } });
      await tx.stockMovement.create({ data: { restaurantId: s.rid, ingredientId: ing.id, delta: d.delta, reason: d.reason } });
    } else {
      if (!(await tx.menuItem.findFirst({ where: { id: d.menuItemId } }))) throw bad("Dish not found");
      if (d.qty === 0) await tx.recipeLine.deleteMany({ where: { menuItemId: d.menuItemId, ingredientId: ing.id } });
      else await tx.recipeLine.upsert({ where: { menuItemId_ingredientId: { menuItemId: d.menuItemId, ingredientId: ing.id } }, update: { qty: d.qty }, create: { restaurantId: s.rid, menuItemId: d.menuItemId, ingredientId: ing.id, qty: d.qty } });
    }
    await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "inventory." + d.kind } });
  });
  return NextResponse.json({ ok: true });
});
