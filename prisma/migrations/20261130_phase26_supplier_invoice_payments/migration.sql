-- Phase 26: auditable partial supplier invoice payments and outstanding balances.
CREATE TABLE "SupplierInvoicePayment" (
  "id" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "invoiceId" TEXT NOT NULL,
  "amountPaise" INTEGER NOT NULL,
  "method" TEXT NOT NULL,
  "reference" TEXT,
  "note" TEXT,
  "recordedBy" TEXT,
  "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SupplierInvoicePayment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SupplierInvoicePayment_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "SupplierInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "SupplierInvoicePayment_amountPaise_check" CHECK ("amountPaise" > 0),
  CONSTRAINT "SupplierInvoicePayment_method_check" CHECK ("method" IN ('CASH','UPI','BANK_TRANSFER','CHEQUE','CARD','OTHER'))
);
CREATE INDEX "SupplierInvoicePayment_restaurantId_invoiceId_paidAt_idx" ON "SupplierInvoicePayment"("restaurantId", "invoiceId", "paidAt");
CREATE INDEX "SupplierInvoicePayment_restaurantId_paidAt_idx" ON "SupplierInvoicePayment"("restaurantId", "paidAt");
ALTER TABLE "SupplierInvoicePayment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SupplierInvoicePayment" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "SupplierInvoicePayment"
  USING ("restaurantId" = current_setting('app.tenant_id', true))
  WITH CHECK ("restaurantId" = current_setting('app.tenant_id', true));
