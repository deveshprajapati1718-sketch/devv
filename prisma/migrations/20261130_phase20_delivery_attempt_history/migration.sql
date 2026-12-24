-- Phase 20: auditable delivery assignment and attempt timeline.
CREATE TABLE "DeliveryAttempt" (
  "id" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "driverId" TEXT,
  "actorId" TEXT,
  "status" TEXT NOT NULL,
  "source" TEXT NOT NULL DEFAULT 'STAFF',
  "note" TEXT,
  "provider" TEXT,
  "providerEventId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DeliveryAttempt_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "DeliveryAttempt_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "DeliveryAttempt_restaurantId_orderId_createdAt_idx" ON "DeliveryAttempt"("restaurantId", "orderId", "createdAt");
CREATE INDEX "DeliveryAttempt_restaurantId_driverId_createdAt_idx" ON "DeliveryAttempt"("restaurantId", "driverId", "createdAt");
ALTER TABLE "DeliveryAttempt" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DeliveryAttempt" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "DeliveryAttempt"
  USING ("restaurantId" = current_setting('app.tenant_id', true))
  WITH CHECK ("restaurantId" = current_setting('app.tenant_id', true));
