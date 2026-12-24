CREATE TABLE IF NOT EXISTS "OrderComboLine" (
  "id" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "comboId" TEXT,
  "name" TEXT NOT NULL,
  "qty" INTEGER NOT NULL,
  "unitPrice" INTEGER NOT NULL,
  "includedItems" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OrderComboLine_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "OrderComboLine_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "OrderComboLine_restaurantId_orderId_idx" ON "OrderComboLine"("restaurantId", "orderId");
