-- Phase 24: supplier and ingredient unit-price history from purchase orders.
CREATE TABLE "SupplierPriceQuote" (
  "id" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "supplierId" TEXT NOT NULL,
  "ingredientId" TEXT NOT NULL,
  "purchaseOrderId" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "lineTotalPaise" INTEGER NOT NULL,
  "unitCostPaise" INTEGER NOT NULL,
  "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SupplierPriceQuote_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SupplierPriceQuote_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "SupplierPriceQuote_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "Ingredient"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "SupplierPriceQuote_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "SupplierPriceQuote_quantity_check" CHECK ("quantity" > 0),
  CONSTRAINT "SupplierPriceQuote_lineTotalPaise_check" CHECK ("lineTotalPaise" >= 0),
  CONSTRAINT "SupplierPriceQuote_unitCostPaise_check" CHECK ("unitCostPaise" >= 0)
);
CREATE INDEX "SupplierPriceQuote_restaurantId_ingredientId_supplierId_recordedAt_idx"
  ON "SupplierPriceQuote"("restaurantId", "ingredientId", "supplierId", "recordedAt");
CREATE INDEX "SupplierPriceQuote_restaurantId_recordedAt_idx"
  ON "SupplierPriceQuote"("restaurantId", "recordedAt");
ALTER TABLE "SupplierPriceQuote" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SupplierPriceQuote" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "SupplierPriceQuote"
  USING ("restaurantId" = current_setting('app.tenant_id', true))
  WITH CHECK ("restaurantId" = current_setting('app.tenant_id', true));
