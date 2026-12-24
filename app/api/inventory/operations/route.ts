import { NextResponse } from "next/server";
import { z } from "zod";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle, bad } from "@/lib/api";

export const GET = () => handle(async () => {
  const s = await requirePerm("inventory:read");
  const data = await withTenant(s.rid, async (tx) => ({
    branches: await tx.branch.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    ingredients: await tx.ingredient.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, unit: true } }),
    batches: await tx.stockBatch.findMany({ include: { ingredient: { select: { name: true, unit: true } } }, orderBy: [{ expiresAt: "asc" }, { receivedAt: "desc" }], take: 200 }),
    transfers: await tx.inventoryTransfer.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    wasteRecords: await tx.inventoryWaste.findMany({ include: { ingredient: { select: { name: true, unit: true } }, batch: { select: { reference: true, expiresAt: true } } }, orderBy: { createdAt: "desc" }, take: 50 })
  }));
  return NextResponse.json(data);
});
const schema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("batch"), ingredientId: z.string(), quantity: z.number().int().positive(), expiresAt: z.string().datetime().optional(), reference: z.string().max(100).optional() }),
  z.object({ kind: z.literal("opening"), ingredientId: z.string(), branchId: z.string(), quantity: z.number().int().min(0) }),
  z.object({ kind: z.literal("transfer"), ingredientId: z.string(), fromBranchId: z.string(), toBranchId: z.string(), quantity: z.number().int().positive(), note: z.string().max(250).optional() }),
  z.object({ kind: z.literal("wastage"), batchId: z.string().min(1), quantity: z.number().int().positive(), reason: z.string().trim().min(2).max(80), note: z.string().trim().max(250).optional() })
]);
export const POST = (req: Request) => handle(async () => {
  const s = await requirePerm("inventory:write");
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const d = p.data;
  await withTenant(s.rid, async (tx) => {
    if (d.kind === "batch") {
      const ing = await tx.ingredient.findFirst({ where: { id: d.ingredientId } }); if (!ing) throw bad("Ingredient not found");
      await tx.stockBatch.create({ data: { restaurantId: s.rid, ingredientId: ing.id, quantity: d.quantity, remaining: d.quantity, expiresAt: d.expiresAt ? new Date(d.expiresAt) : null, reference: d.reference } });
      await tx.ingredient.update({ where: { id: ing.id }, data: { stock: { increment: d.quantity } } });
      await tx.stockMovement.create({ data: { restaurantId: s.rid, ingredientId: ing.id, delta: d.quantity, reason: "PURCHASE", ref: d.reference } });
      return;
    }
    if (d.kind === "wastage") {
      const batch = await tx.stockBatch.findFirst({ where: { id: d.batchId }, include: { ingredient: true } });
      if (!batch) throw bad("Stock batch not found");
      const batchUpdate = await tx.stockBatch.updateMany({ where: { id: batch.id, remaining: { gte: d.quantity } }, data: { remaining: { decrement: d.quantity } } });
      if (!batchUpdate.count) throw bad("Wastage quantity exceeds remaining batch stock");
      const stockUpdate = await tx.ingredient.updateMany({ where: { id: batch.ingredientId, stock: { gte: d.quantity } }, data: { stock: { decrement: d.quantity } } });
      if (!stockUpdate.count) throw bad("Ingredient stock is lower than the batch wastage quantity; reconcile stock first");
      await tx.inventoryWaste.create({ data: { restaurantId: s.rid, ingredientId: batch.ingredientId, batchId: batch.id, quantity: d.quantity, reason: d.reason, note: d.note, actorId: s.uid } });
      await tx.stockMovement.create({ data: { restaurantId: s.rid, ingredientId: batch.ingredientId, delta: -d.quantity, reason: "WASTAGE", ref: `BATCH:${batch.id}` } });
      await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "inventory.batch_wastage", entity: batch.id, meta: { quantity: d.quantity, reason: d.reason } } });
      return;
    }
    if (d.kind === "opening") {
      const [branch, ingredient] = await Promise.all([tx.branch.findFirst({ where: { id: d.branchId } }), tx.ingredient.findFirst({ where: { id: d.ingredientId } })]);
      if (!branch || !ingredient) throw bad("Branch or ingredient not found");
      await tx.branchInventory.upsert({ where: { branchId_ingredientId: { branchId: branch.id, ingredientId: ingredient.id } }, update: { quantity: d.quantity }, create: { restaurantId: s.rid, branchId: branch.id, ingredientId: ingredient.id, quantity: d.quantity } });
      await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "inventory.branch_opening_balance", entity: ingredient.id, meta: { branchId: branch.id, quantity: d.quantity } } });
      return;
    }
    if (d.fromBranchId === d.toBranchId) throw bad("Choose two different branches");
    const [from, to, ing] = await Promise.all([tx.branch.findFirst({ where: { id: d.fromBranchId } }), tx.branch.findFirst({ where: { id: d.toBranchId } }), tx.ingredient.findFirst({ where: { id: d.ingredientId } })]);
    if (!from || !to || !ing) throw bad("Branch or ingredient not found");
    const debited = await tx.branchInventory.updateMany({ where: { branchId: from.id, ingredientId: ing.id, quantity: { gte: d.quantity } }, data: { quantity: { decrement: d.quantity } } });
    if (!debited.count) throw bad("Insufficient source-branch stock or opening balance missing");
    await tx.branchInventory.upsert({ where: { branchId_ingredientId: { branchId: to.id, ingredientId: ing.id } }, update: { quantity: { increment: d.quantity } }, create: { restaurantId: s.rid, branchId: to.id, ingredientId: ing.id, quantity: d.quantity } });
    await tx.inventoryTransfer.create({ data: { restaurantId: s.rid, ingredientId: ing.id, fromBranchId: from.id, toBranchId: to.id, quantity: d.quantity, note: d.note, createdBy: s.uid } });
    await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "inventory.branch_transfer", entity: ing.id, meta: { from: from.id, to: to.id, quantity: d.quantity } } });
  });
  return NextResponse.json({ ok: true }, { status: 201 });
});
