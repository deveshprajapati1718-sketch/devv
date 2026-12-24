-- Phase 21: batch-level wastage records and expiry monitoring.
CREATE TABLE "InventoryWaste" (
  "id" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "ingredientId" TEXT NOT NULL,
  "batchId" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "reason" TEXT NOT NULL,
  "note" TEXT,
  "actorId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "InventoryWaste_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "InventoryWaste_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "Ingredient"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "InventoryWaste_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "StockBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "InventoryWaste_quantity_check" CHECK ("quantity" > 0)
);
CREATE INDEX "InventoryWaste_restaurantId_createdAt_idx" ON "InventoryWaste"("restaurantId", "createdAt");
CREATE INDEX "InventoryWaste_restaurantId_ingredientId_createdAt_idx" ON "InventoryWaste"("restaurantId", "ingredientId", "createdAt");
ALTER TABLE "InventoryWaste" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "InventoryWaste" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "InventoryWaste"
  USING ("restaurantId" = current_setting('app.tenant_id', true))
  WITH CHECK ("restaurantId" = current_setting('app.tenant_id', true));
