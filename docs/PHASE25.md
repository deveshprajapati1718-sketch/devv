# Phase 25 — Supplier invoice capture and received-quantity reconciliation

## Implemented in source
- Added tenant-scoped `SupplierInvoice` and `SupplierInvoiceLine` records with additive PostgreSQL migration, constraints, indexes and forced tenant RLS.
- Purchasing dashboard can record supplier invoice number/date, line quantities and invoice line totals against a purchase order.
- Invoice quantities are restricted to stock quantities already received and not yet invoiced; repeated invoice numbers for the same supplier are rejected.
- Purchase-order row is locked during invoice creation to serialize invoice quantity checks for concurrent submissions.
- Invoice list shows captured totals and a line-quantity-weighted comparison against the original PO line prices.
- Added audit event `purchasing.invoice_recorded`.

## Scope and limitations
- This records invoices and matches quantities to received PO lines. It does not record supplier payments, due balances, tax/GST breakdown, freight, discounts, credit notes, debit notes or bank reconciliation.
- Invoice line total is entered by staff in paise from the INR form; tax and additional charges must not be folded into line totals unless allocated by the operator.
- The variance compares invoice line totals against the original PO unit price prorated by invoiced quantity. It is a review indicator, not an accounting adjustment.
- Existing invoices are not imported or backfilled.

## Verification status
- Source and ZIP integrity checks only. Prisma validation/client generation, PostgreSQL migration/RLS tests, TypeScript full build and browser workflow tests have not been run in this environment.
- Apply migrations to a disposable database first; then run `npx prisma validate`, `npx prisma generate`, `npm run build`, and the project test suite.
