import type { Prisma } from "@prisma/client";
import { bad } from "./api";
import { planFefoConsumption } from "./inventory-fefo";
import { resolveModifierSelection } from "./modifiers";
import { isMenuItemAvailableAt } from "./menu-schedule";
import { calculateLoyaltyEarn } from "./loyalty";
export type NewOrder = { type: "DINE_IN" | "TAKEAWAY" | "DELIVERY"; branchId?: string; customerId?: string | null; note?: string | null; publicToken?: string | null; diningTableId?: string; deliveryAddress?: string; zoneId?: string; couponCode?: string; items: { menuItemId: string; qty: number; modifierOptionIds?: string[] }[]; combos?: { comboId: string; qty: number }[] };
/** The ONE place orders are priced and numbered (used by staff POS and the public ordering site). Must run inside withTenant(). */
export async function createOrderTx(tx: Prisma.TransactionClient, rid: string, actorId: string | null, i: NewOrder) {
  const rest = await tx.restaurant.findUniqueOrThrow({ where: { id: rid } });
  const selectedTable = i.diningTableId ? await tx.diningTable.findFirst({ where: { id: i.diningTableId } }) : null;
  const branch = await tx.branch.findFirst({ where: i.branchId ? { id: i.branchId } : selectedTable ? { id: selectedTable.branchId } : {} });
  if (!branch) throw bad("Branch not found");
  if (i.customerId && !(await tx.customer.findFirst({ where: { id: i.customerId } }))) throw bad("Customer not found");
  if (i.diningTableId) {
    if (i.type !== "DINE_IN") throw bad("A dining table can only be assigned to dine-in orders");
    const table = selectedTable?.branchId === branch.id && selectedTable.status !== "RESERVED" ? selectedTable : null;
    if (!table) throw bad("Dining table is unavailable or belongs to another branch");
  }
  const qty = new Map<string, number>();
  for (const x of i.items) qty.set(x.menuItemId, (qty.get(x.menuItemId) ?? 0) + x.qty);
  const requestedCombos = i.combos ?? [];
  const comboIds = [...new Set(requestedCombos.map((x) => x.comboId))];
  const comboRecords = comboIds.length ? await tx.menuCombo.findMany({ where: { id: { in: comboIds }, active: true }, include: { items: true } }) : [];
  if (comboRecords.length !== comboIds.length) throw bad("One or more combos are unavailable");
  for (const combo of comboRecords) if (!combo.items.length) throw bad(`${combo.name} has no items configured`);
  for (const combo of requestedCombos) {
    const record = comboRecords.find((x) => x.id === combo.comboId)!;
    for (const component of record.items) qty.set(component.menuItemId, (qty.get(component.menuItemId) ?? 0) + component.quantity * combo.qty);
  }
  let fee = 0;
  if (i.type === "DELIVERY") { // delivery fee comes from the zone, never from the client
    if (!i.deliveryAddress?.trim() || !i.zoneId) throw bad("Delivery needs an address and a zone");
    const z = await tx.deliveryZone.findFirst({ where: { id: i.zoneId } }); if (!z) throw bad("Delivery zone not found"); fee = Number(z.fee);
  }
  const ov = new Map<string, { price: number | null; available: boolean | null }>((await tx.branchMenuItem.findMany({ where: { branchId: branch.id, menuItemId: { in: [...qty.keys()] } } })).map((x) => [x.menuItemId, { price: x.price, available: x.available }]));
  const menu = (await tx.menuItem.findMany({ where: { id: { in: [...qty.keys()] } } })).filter((m) => ov.get(m.id)?.available ?? m.available).map((m) => ({ ...m, price: Number(ov.get(m.id)?.price ?? m.price) })); // branch overrides apply
  if (menu.length !== qty.size) throw bad("An item is unavailable or does not exist");
  const scheduleRows = await tx.menuItemSchedule.findMany({ where: { menuItemId: { in: [...qty.keys()] } } });
  const now = new Date();
  const scheduledOut = menu.find((item) => !isMenuItemAvailableAt(scheduleRows.filter((w) => w.menuItemId === item.id), now, rest.timezone || "Asia/Kolkata"));
  if (scheduledOut) throw bad(`${scheduledOut.name} is not available at this time`);
  // Modifier selections are validated and priced from tenant-owned database rows; client prices are never trusted.
  const groups = await tx.menuModifierGroup.findMany({ where: { menuItemId: { in: [...qty.keys()] } } });
  const groupIds = groups.map(g => g.id);
  const options = groupIds.length ? await tx.menuModifierOption.findMany({ where: { groupId: { in: groupIds }, available: true } }) : [];
  const menuById = new Map(menu.map(m => [m.id, m]));
  const comboSnapshots = requestedCombos.map((line) => {
    const combo = comboRecords.find((x) => x.id === line.comboId)!;
    return { comboId: combo.id, name: combo.name, qty: line.qty, unitPrice: combo.price,
      includedItems: combo.items.map((component) => ({ menuItemId: component.menuItemId, name: menuById.get(component.menuItemId)!.name, qty: component.quantity * line.qty })) };
  });
  const comboKitchenItems = comboSnapshots.flatMap((combo) => combo.includedItems.map((component) => ({
    restaurantId: rid, menuItemId: component.menuItemId, name: `${combo.name} — ${component.name}`, qty: component.qty, unitPrice: 0,
    modifiers: [{ kind: "COMBO_COMPONENT", comboName: combo.name }],
  })));
  const pricedItems = i.items.map(line => {
    const item = menuById.get(line.menuItemId)!;
    const resolved = resolveModifierSelection(line.menuItemId, groups, options, line.modifierOptionIds ?? []);
    if (!resolved.ok) throw bad(`${resolved.reason} for ${item.name}`);
    return { menuItemId: item.id, qty: line.qty, unitPrice: item.price + resolved.price, modifiers: resolved.selected.map(o => ({ id: o.id, name: o.name, price: o.price })) };
  });
  const subtotal = pricedItems.reduce((a, line) => a + line.unitPrice * line.qty, 0) + comboSnapshots.reduce((a, line) => a + line.unitPrice * line.qty, 0); // prices always come from the database
  let discount = 0, couponCode: string | null = null;
  if (i.couponCode?.trim()) { // discount is computed here from the coupon row, never trusted from the client
    const c = await tx.coupon.findFirst({ where: { code: i.couponCode.trim().toUpperCase(), active: true } });
    if (!c) throw bad("Invalid or inactive coupon");
    if (subtotal < c.minSubtotal) throw bad("Order is below this coupon's minimum");
    discount = Math.min(c.kind === "PERCENT" ? Math.round((subtotal * c.value) / 100) : c.value, subtotal); couponCode = c.code;
  }
  const taxable = subtotal - discount; // tax and service charge apply after discount
  const tax = Math.round((taxable * rest.taxRateBp) / 10000);
  const service = i.type === "DINE_IN" ? Math.round((taxable * rest.serviceChargeBp) / 10000) : 0;
  await tx.$queryRaw`SELECT id FROM "Branch" WHERE id = ${branch.id} FOR UPDATE`;
  const last = await tx.order.aggregate({ _max: { number: true }, where: { branchId: branch.id } });
  const o = await tx.order.create({
    data: { restaurantId: rid, branchId: branch.id, customerId: i.customerId ?? null, diningTableId: i.diningTableId ?? null, note: i.note ?? null, publicToken: i.publicToken ?? null, number: (last._max.number ?? 0) + 1, type: i.type, subtotal, discount, couponCode, serviceCharge: service, tax, deliveryFee: fee, deliveryAddress: i.type === "DELIVERY" ? i.deliveryAddress!.trim() : null, deliveryStatus: i.type === "DELIVERY" ? "UNASSIGNED" : null, total: taxable + tax + service + fee,
      items: { create: [...pricedItems.map((line) => ({ restaurantId: rid, menuItemId: line.menuItemId, name: menuById.get(line.menuItemId)!.name, qty: line.qty, unitPrice: line.unitPrice, modifiers: line.modifiers })), ...comboKitchenItems] },
      comboLines: { create: comboSnapshots.map((line) => ({ restaurantId: rid, comboId: line.comboId, name: line.name, qty: line.qty, unitPrice: line.unitPrice, includedItems: line.includedItems })) } }, include: { items: true, comboLines: true } });
  if (i.diningTableId) await tx.diningTable.updateMany({ where: { id: i.diningTableId, status: "FREE" }, data: { status: "OCCUPIED" } });
  // Auto-dispatch every new order line to its configured kitchen station. The unique ticket key makes retries idempotent.
  const kitchenRoutes = await tx.kitchenRoute.findMany({ where: { menuItemId: { in: o.items.map(item => item.menuItemId) } } });
  const routeByItem = new Map(kitchenRoutes.map(route => [route.menuItemId, route.stationId]));
  if (o.items.length) await tx.kitchenTicket.createMany({ data: o.items.map(item => ({ restaurantId: rid, orderId: o.id, orderItemId: item.id, stationId: routeByItem.get(item.menuItemId) ?? null })) , skipDuplicates: true });
  await tx.auditLog.create({ data: { restaurantId: rid, actorId, action: i.publicToken ? "order.created.public" : "order.created", entity: o.id } });
  return o;
}

/** Runs once when an order becomes COMPLETED: stock deduction from recipes + loyalty points. Call inside the same transaction as the status change. */
export async function completionEffects(tx: Prisma.TransactionClient, rid: string, orderId: string) {
  const items = await tx.orderItem.findMany({ where: { orderId } });
  const lines = await tx.recipeLine.findMany({ where: { menuItemId: { in: items.map((i) => i.menuItemId) } } });
  const use = new Map<string, number>();
  for (const i of items) for (const l of lines.filter((l) => l.menuItemId === i.menuItemId)) use.set(l.ingredientId, (use.get(l.ingredientId) ?? 0) + l.qty * i.qty);
  const o = await tx.order.findFirstOrThrow({ where: { id: orderId } });
  for (const [id, q] of use) {
    // Serialize stock deductions for this ingredient before checking balances.
    await tx.$queryRaw`SELECT id FROM "Ingredient" WHERE id = ${id} FOR UPDATE`;
    const ingredient = await tx.ingredient.findFirst({ where: { id } });
    if (!ingredient || ingredient.stock < q) throw bad(`Insufficient ingredient stock for ${ingredient?.name ?? id}`);

    // If branch balances have been initialized for this ingredient, sales must use the order's branch balance.
    const branchTracking = await tx.branchInventory.count({ where: { ingredientId: id } });
    if (branchTracking > 0) {
      await tx.$queryRaw`SELECT id FROM "BranchInventory" WHERE "branchId" = ${o.branchId} AND "ingredientId" = ${id} FOR UPDATE`;
      const branchBalance = await tx.branchInventory.findFirst({ where: { branchId: o.branchId, ingredientId: id } });
      if (!branchBalance || branchBalance.quantity < q) throw bad(`Insufficient branch stock for ${ingredient.name}. Set an opening balance for this branch.`);
      const branchUpdate = await tx.branchInventory.updateMany({ where: { id: branchBalance.id, quantity: { gte: q } }, data: { quantity: { decrement: q } } });
      if (!branchUpdate.count) throw bad(`Insufficient branch stock for ${ingredient.name}`);
    }

    // When batches exist, consume them FEFO (earliest expiry first; undated batches last).
    const batches = await tx.$queryRaw<{ id: string; remaining: number }[]>`SELECT id, remaining FROM "StockBatch" WHERE "ingredientId" = ${id} AND remaining > 0 ORDER BY "expiresAt" ASC NULLS LAST, "receivedAt" ASC, id ASC FOR UPDATE`;
    const batchCount = await tx.stockBatch.count({ where: { ingredientId: id } });
    if (batchCount > 0) {
      const allocation = planFefoConsumption(batches, q);
      if (!allocation) throw bad(`Insufficient unexpired/batched stock for ${ingredient.name}`);
      for (const part of allocation) {
        const updated = await tx.stockBatch.updateMany({ where: { id: part.id, remaining: { gte: part.quantity } }, data: { remaining: { decrement: part.quantity } } });
        if (!updated.count) throw bad(`Stock batch changed while consuming ${ingredient.name}; retry the order`);
      }
    }

    const globalUpdate = await tx.ingredient.updateMany({ where: { id, stock: { gte: q } }, data: { stock: { decrement: q } } });
    if (!globalUpdate.count) throw bad(`Insufficient ingredient stock for ${ingredient.name}`);
    await tx.stockMovement.create({ data: { restaurantId: rid, ingredientId: id, delta: -q, reason: "SALE", ref: orderId } });
  }
  if (o.customerId) {
    // Serialize point awards so simultaneous order completions cannot select a stale tier.
    await tx.$queryRaw`SELECT id FROM "Customer" WHERE id = ${o.customerId} FOR UPDATE`;
    const [rest, customer, tiers] = await Promise.all([
      tx.restaurant.findUniqueOrThrow({ where: { id: rid }, select: { pointsPer: true } }),
      tx.customer.findFirstOrThrow({ where: { id: o.customerId } }),
      tx.loyaltyTier.findMany({ where: { active: true } }),
    ]);
    const earned = calculateLoyaltyEarn(o.total, rest.pointsPer, customer.points, tiers);
    if (earned.points > 0) {
      await tx.customer.update({ where: { id: o.customerId }, data: { points: { increment: earned.points } } });
      await tx.loyaltyTransaction.create({ data: { restaurantId: rid, customerId: o.customerId, points: earned.points, reason: "EARN", ref: orderId } });
    }
  }
}
