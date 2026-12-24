-- Phase 19: idempotent, tenant-scoped delivery provider webhook inbox.
CREATE TABLE "DeliveryProviderEvent" (
  "id" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "providerEventId" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "providerOccurredAt" TIMESTAMP(3),
  "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DeliveryProviderEvent_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "DeliveryProviderEvent_restaurantId_provider_providerEventId_key"
  ON "DeliveryProviderEvent"("restaurantId", "provider", "providerEventId");
CREATE INDEX "DeliveryProviderEvent_restaurantId_orderId_createdAt_idx"
  ON "DeliveryProviderEvent"("restaurantId", "orderId", "createdAt");
ALTER TABLE "DeliveryProviderEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DeliveryProviderEvent" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "DeliveryProviderEvent"
  USING ("restaurantId" = current_setting('app.tenant_id', true))
  WITH CHECK ("restaurantId" = current_setting('app.tenant_id', true));
