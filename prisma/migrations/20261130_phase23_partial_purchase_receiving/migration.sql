-- Phase 23: partial purchase receiving and per-receipt batch traceability.
ALTER TYPE "PoStatus" ADD VALUE IF NOT EXISTS 'PARTIALLY_RECEIVED';

ALTER TABLE "PurchaseOrderLine"
  ADD COLUMN "receivedQty" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "PurchaseOrderLine"
  ADD CONSTRAINT "PurchaseOrderLine_receivedQty_check"
  CHECK ("receivedQty" >= 0 AND "receivedQty" <= "qty");
CREATE INDEX "PurchaseOrderLine_restaurantId_purchaseOrderId_idx"
  ON "PurchaseOrderLine"("restaurantId", "purchaseOrderId");

CREATE TABLE "PurchaseReceipt" (
  "id" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "purchaseOrderId" TEXT NOT NULL,
  "receivedBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PurchaseReceipt_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PurchaseReceipt_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "PurchaseReceipt_restaurantId_purchaseOrderId_createdAt_idx"
  ON "PurchaseReceipt"("restaurantId", "purchaseOrderId", "createdAt");

CREATE TABLE "PurchaseReceiptLine" (
  "id" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "receiptId" TEXT NOT NULL,
  "purchaseOrderLineId" TEXT NOT NULL,
  "ingredientId" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "expiresAt" TIMESTAMP(3),
  "batchReference" TEXT,
  CONSTRAINT "PurchaseReceiptLine_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PurchaseReceiptLine_receiptId_fkey" FOREIGN KEY ("receiptId") REFERENCES "PurchaseReceipt"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "PurchaseReceiptLine_purchaseOrderLineId_fkey" FOREIGN KEY ("purchaseOrderLineId") REFERENCES "PurchaseOrderLine"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "PurchaseReceiptLine_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "Ingredient"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "PurchaseReceiptLine_quantity_check" CHECK ("quantity" > 0)
);
CREATE INDEX "PurchaseReceiptLine_restaurantId_receiptId_idx"
  ON "PurchaseReceiptLine"("restaurantId", "receiptId");
CREATE INDEX "PurchaseReceiptLine_restaurantId_purchaseOrderLineId_idx"
  ON "PurchaseReceiptLine"("restaurantId", "purchaseOrderLineId");

ALTER TABLE "PurchaseReceipt" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PurchaseReceipt" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "PurchaseReceipt"
  USING ("restaurantId" = current_setting('app.tenant_id', true))
  WITH CHECK ("restaurantId" = current_setting('app.tenant_id', true));
ALTER TABLE "PurchaseReceiptLine" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PurchaseReceiptLine" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "PurchaseReceiptLine"
  USING ("restaurantId" = current_setting('app.tenant_id', true))
  WITH CHECK ("restaurantId" = current_setting('app.tenant_id', true));
