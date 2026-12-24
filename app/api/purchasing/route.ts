import { NextResponse } from "next/server";
import { z } from "zod";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle, bad } from "@/lib/api";
import { assertPaymentWithinBalance, outstandingBalancePaise, supplierInvoicePaymentStatus } from "@/lib/purchasing-math";

export const GET = () => handle(async () => {
  const s = await requirePerm("suppliers:write");
  const d = await withTenant(s.rid, async (tx) => ({
    suppliers: await tx.supplier.findMany({ orderBy: { name: "asc" } }),
    orders: await tx.purchaseOrder.findMany({ orderBy: { createdAt: "desc" }, take: 50,
      include: { supplier: { select: { name: true } }, lines: { include: { ingredient: { select: { name: true, unit: true } } } } } }),
    ingredients: await tx.ingredient.findMany({ orderBy: { name: "asc" } }),
    invoices: await tx.supplierInvoice.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { supplier: { select: { name: true } }, purchaseOrder: { select: { id: true } }, lines: { include: { purchaseOrderLine: { include: { ingredient: { select: { name: true, unit: true } } } } } }, payments: { orderBy: { paidAt: "desc" } } } }),
    priceQuotes: await tx.supplierPriceQuote.findMany({
      orderBy: { recordedAt: "desc" }, take: 250,
      include: { supplier: { select: { name: true } }, ingredient: { select: { name: true, unit: true } } },
    }),
  }));
  return NextResponse.json(d);
});

const receiveLine = z.object({
  lineId: z.string().min(1),
  quantity: z.number().int().min(1),
  expiresAt: z.string().datetime().optional(),
  batchReference: z.string().trim().max(100).optional(),
});
const body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("supplier"), name: z.string().trim().min(1).max(80), phone: z.string().trim().max(20).optional(), email: z.string().trim().email().optional() }),
  z.object({ kind: z.literal("po"), supplierId: z.string(), lines: z.array(z.object({ ingredientId: z.string(), qty: z.number().int().min(1), lineTotal: z.number().int().min(0) })).min(1).max(100) }),
  z.object({ kind: z.literal("receive"), id: z.string(), lines: z.array(receiveLine).min(1).max(100).refine((xs) => new Set(xs.map((x) => x.lineId)).size === xs.length, "Duplicate purchase order line") }),
  z.object({ kind: z.literal("payment"), invoiceId: z.string().min(1), amountPaise: z.number().int().positive().max(2_000_000_000), method: z.enum(["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "CARD", "OTHER"]), reference: z.string().trim().max(100).optional(), note: z.string().trim().max(500).optional(), paidAt: z.string().datetime().optional() }),
  z.object({ kind: z.literal("invoice"), purchaseOrderId: z.string(), invoiceNumber: z.string().trim().min(1).max(80), invoiceDate: z.string().datetime().optional(), lines: z.array(z.object({ lineId: z.string().min(1), quantity: z.number().int().min(1), lineTotalPaise: z.number().int().min(0) })).min(1).max(100).refine((xs) => new Set(xs.map((x) => x.lineId)).size === xs.length, "Duplicate invoice line") }),
]);

export const POST = (req: Request) => handle(async () => {
  const s = await requirePerm("suppliers:write");
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const d = p.data;
  await withTenant(s.rid, async (tx) => {
    if (d.kind === "supplier") {
      const { kind, ...rest } = d; void kind;
      await tx.supplier.create({ data: { ...rest, restaurantId: s.rid } });
    } else if (d.kind === "po") {
      const ids = [...new Set(d.lines.map((l) => l.ingredientId))];
      if (!(await tx.supplier.findFirst({ where: { id: d.supplierId } })) || (await tx.ingredient.count({ where: { id: { in: ids } } })) !== ids.length) throw bad("Supplier or ingredient not found");
      const order = await tx.purchaseOrder.create({
        data: { restaurantId: s.rid, supplierId: d.supplierId, lines: { create: d.lines.map((l) => ({ ...l, restaurantId: s.rid })) } },
        include: { lines: true },
      });
      await tx.supplierPriceQuote.createMany({ data: order.lines.map((line) => ({
        restaurantId: s.rid, supplierId: d.supplierId, ingredientId: line.ingredientId,
        purchaseOrderId: order.id, quantity: line.qty, lineTotalPaise: line.lineTotal,
        unitCostPaise: Math.round(line.lineTotal / line.qty),
      })) });
    } else if (d.kind === "payment") {
      await tx.$queryRaw`SELECT "id" FROM "SupplierInvoice" WHERE "id" = ${d.invoiceId} FOR UPDATE`;
      const invoice = await tx.supplierInvoice.findFirst({ where: { id: d.invoiceId } });
      if (!invoice) throw bad("Supplier invoice not found");
      const paid = await tx.supplierInvoicePayment.aggregate({ where: { invoiceId: invoice.id }, _sum: { amountPaise: true } });
      const alreadyPaid = paid._sum.amountPaise || 0;
      const balance = outstandingBalancePaise(invoice.totalPaise, alreadyPaid);
      if (balance <= 0) throw bad("This invoice is already fully paid");
      try { assertPaymentWithinBalance(d.amountPaise, balance); } catch { throw bad("Payment exceeds the outstanding invoice balance"); }
      const payment = await tx.supplierInvoicePayment.create({ data: {
        restaurantId: s.rid, invoiceId: invoice.id, amountPaise: d.amountPaise, method: d.method,
        reference: d.reference || null, note: d.note || null, recordedBy: s.uid, paidAt: d.paidAt ? new Date(d.paidAt) : new Date(),
      } });
      const newPaid = alreadyPaid + d.amountPaise;
      await tx.supplierInvoice.update({ where: { id: invoice.id }, data: { status: supplierInvoicePaymentStatus(invoice.totalPaise, newPaid) } });
      await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "purchasing.supplier_payment_recorded", entity: invoice.id, meta: { paymentId: payment.id, amountPaise: d.amountPaise, method: d.method, balancePaise: invoice.totalPaise - newPaid } } });
      return;
    } else if (d.kind === "invoice") {
      await tx.$queryRaw`SELECT "id" FROM "PurchaseOrder" WHERE "id" = ${d.purchaseOrderId} FOR UPDATE`;
      const order = await tx.purchaseOrder.findFirst({ where: { id: d.purchaseOrderId }, include: { lines: true } });
      if (!order || order.status === "CANCELLED") throw bad("Purchase order not found or cancelled");
      const duplicate = await tx.supplierInvoice.findFirst({ where: { supplierId: order.supplierId, invoiceNumber: d.invoiceNumber } });
      if (duplicate) throw bad("This supplier invoice number has already been recorded");
      for (const item of d.lines) {
        const line = order.lines.find((x) => x.id === item.lineId);
        if (!line) throw bad("Invoice line does not belong to this purchase order");
        const prior = await tx.supplierInvoiceLine.aggregate({ where: { purchaseOrderLineId: line.id }, _sum: { quantity: true } });
        const alreadyInvoiced = prior._sum.quantity || 0;
        const available = line.receivedQty - alreadyInvoiced;
        if (item.quantity > available) throw bad(`Invoice quantity exceeds received, uninvoiced quantity for ${line.id}`);
      }
      const totalPaise = d.lines.reduce((sum, line) => sum + line.lineTotalPaise, 0);
      const invoice = await tx.supplierInvoice.create({ data: {
        restaurantId: s.rid, supplierId: order.supplierId, purchaseOrderId: order.id,
        invoiceNumber: d.invoiceNumber, invoiceDate: d.invoiceDate ? new Date(d.invoiceDate) : null,
        totalPaise, createdBy: s.uid,
        lines: {
          create: d.lines.map(({ lineId, ...line }) => ({
            ...line,
            restaurantId: s.rid,
            purchaseOrderLine: { connect: { id: lineId } },
          })),
        },
      } });
      await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "purchasing.invoice_recorded", entity: invoice.id, meta: { purchaseOrderId: order.id, invoiceNumber: d.invoiceNumber, totalPaise, lineCount: d.lines.length } } });
      return;
    } else {
      const order = await tx.purchaseOrder.findFirst({ where: { id: d.id }, include: { lines: true } });
      if (!order || order.status === "RECEIVED" || order.status === "CANCELLED") throw bad("Purchase order not found or closed");
      const receipt = await tx.purchaseReceipt.create({ data: { restaurantId: s.rid, purchaseOrderId: d.id, receivedBy: s.uid } });
      for (const item of d.lines) {
        const line = order.lines.find((x) => x.id === item.lineId);
        if (!line) throw bad("Purchase order line not found");
        const remaining = line.qty - line.receivedQty;
        if (item.quantity > remaining) throw bad(`Received quantity exceeds remaining quantity for ${line.id}`);
        const changed = await tx.purchaseOrderLine.updateMany({
          where: { id: line.id, purchaseOrderId: d.id, receivedQty: line.receivedQty },
          data: { receivedQty: { increment: item.quantity } },
        });
        if (!changed.count) throw bad("This purchase order line was updated by another user. Refresh and try again.");
        const expiry = item.expiresAt ? new Date(item.expiresAt) : null;
        const ref = item.batchReference || `PO:${d.id}`;
        await tx.ingredient.update({ where: { id: line.ingredientId }, data: { stock: { increment: item.quantity } } });
        await tx.stockBatch.create({ data: { restaurantId: s.rid, ingredientId: line.ingredientId, quantity: item.quantity, remaining: item.quantity, expiresAt: expiry, reference: ref } });
        await tx.stockMovement.create({ data: { restaurantId: s.rid, ingredientId: line.ingredientId, delta: item.quantity, reason: "PURCHASE", ref: d.id } });
        await tx.purchaseReceiptLine.create({ data: { restaurantId: s.rid, receiptId: receipt.id, purchaseOrderLineId: line.id, ingredientId: line.ingredientId, quantity: item.quantity, expiresAt: expiry, batchReference: ref } });
      }
      const updatedLines = await tx.purchaseOrderLine.findMany({ where: { purchaseOrderId: d.id } });
      const complete = updatedLines.every((line) => line.receivedQty >= line.qty);
      const anyReceived = updatedLines.some((line) => line.receivedQty > 0);
      await tx.purchaseOrder.update({ where: { id: d.id }, data: { status: complete ? "RECEIVED" : anyReceived ? "PARTIALLY_RECEIVED" : "ORDERED", receivedAt: complete ? new Date() : null } });
      await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "purchasing.goods_received", entity: d.id, meta: { receiptId: receipt.id, lineCount: d.lines.length, totalQuantity: d.lines.reduce((sum, x) => sum + x.quantity, 0) } } });
      return;
    }
    await tx.auditLog.create({ data: { restaurantId: s.rid, actorId: s.uid, action: "purchasing." + d.kind } });
  });
  return NextResponse.json({ ok: true });
});
