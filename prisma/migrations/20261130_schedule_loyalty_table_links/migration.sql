-- Restaurant timezone-aware menu windows, loyalty multiplier runtime support, and active table/order links.
ALTER TABLE "Restaurant" ADD COLUMN IF NOT EXISTS "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata';
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "diningTableId" TEXT;
CREATE INDEX IF NOT EXISTS "Order_restaurantId_diningTableId_status_idx" ON "Order"("restaurantId", "diningTableId", "status");
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Order_diningTableId_fkey') THEN
    ALTER TABLE "Order" ADD CONSTRAINT "Order_diningTableId_fkey" FOREIGN KEY ("diningTableId") REFERENCES "DiningTable"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
