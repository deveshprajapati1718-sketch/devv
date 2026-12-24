-- Additive-only SaaS billing update. Existing restaurant/order data is untouched.
ALTER TABLE "Plan" ADD COLUMN IF NOT EXISTS "priceLifetime" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Subscription" ADD COLUMN IF NOT EXISTS "graceEndsAt" TIMESTAMP(3);
CREATE TABLE IF NOT EXISTS "ManualPaymentRequest" (
  "id" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "planId" TEXT NOT NULL,
  "interval" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "utr" TEXT NOT NULL,
  "note" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "reviewedBy" TEXT,
  "reviewedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ManualPaymentRequest_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ManualPaymentRequest_utr_key" ON "ManualPaymentRequest"("utr");
CREATE INDEX IF NOT EXISTS "ManualPaymentRequest_status_createdAt_idx" ON "ManualPaymentRequest"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "ManualPaymentRequest_restaurantId_createdAt_idx" ON "ManualPaymentRequest"("restaurantId", "createdAt");
