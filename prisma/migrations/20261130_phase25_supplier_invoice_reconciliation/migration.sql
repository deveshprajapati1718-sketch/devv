-- Phase 25: supplier invoice capture and quantity reconciliation against received stock.
CREATE TABLE "SupplierInvoice" (
  "id" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "supplierId" TEXT NOT NULL,
  "purchaseOrderId" TEXT NOT NULL,
  "invoiceNumber" TEXT NOT NULL,
  "invoiceDate" TIMESTAMP(3),
  "totalPaise" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'RECORDED',
  "createdBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SupplierInvoice_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SupplierInvoice_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "SupplierInvoice_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "SupplierInvoice_totalPaise_check" CHECK ("totalPaise" >= 0)
);
CREATE TABLE "SupplierInvoiceLine" (
  "id" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "invoiceId" TEXT NOT NULL,
  "purchaseOrderLineId" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "lineTotalPaise" INTEGER NOT NULL,
  CONSTRAINT "SupplierInvoiceLine_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SupplierInvoiceLine_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "SupplierInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "SupplierInvoiceLine_purchaseOrderLineId_fkey" FOREIGN KEY ("purchaseOrderLineId") REFERENCES "PurchaseOrderLine"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "SupplierInvoiceLine_quantity_check" CHECK ("quantity" > 0),
  CONSTRAINT "SupplierInvoiceLine_lineTotalPaise_check" CHECK ("lineTotalPaise" >= 0)
);
CREATE UNIQUE INDEX "SupplierInvoice_restaurantId_supplierId_invoiceNumber_key"
  ON "SupplierInvoice"("restaurantId", "supplierId", "invoiceNumber");
CREATE INDEX "SupplierInvoice_restaurantId_createdAt_idx" ON "SupplierInvoice"("restaurantId", "createdAt");
CREATE INDEX "SupplierInvoice_restaurantId_purchaseOrderId_idx" ON "SupplierInvoice"("restaurantId", "purchaseOrderId");
CREATE INDEX "SupplierInvoiceLine_restaurantId_invoiceId_idx" ON "SupplierInvoiceLine"("restaurantId", "invoiceId");
CREATE INDEX "SupplierInvoiceLine_restaurantId_purchaseOrderLineId_idx" ON "SupplierInvoiceLine"("restaurantId", "purchaseOrderLineId");
ALTER TABLE "SupplierInvoice" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SupplierInvoice" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "SupplierInvoice"
  USING ("restaurantId" = current_setting('app.tenant_id', true))
  WITH CHECK ("restaurantId" = current_setting('app.tenant_id', true));
ALTER TABLE "SupplierInvoiceLine" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SupplierInvoiceLine" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "SupplierInvoiceLine"
  USING ("restaurantId" = current_setting('app.tenant_id', true))
  WITH CHECK ("restaurantId" = current_setting('app.tenant_id', true));
