# Phase 22 — Purchase receiving and stock-batch traceability

## Implemented in source
- Supplier creation accepts optional phone and email details.
- Purchase order goods receipt accepts an optional expiry date and supplier batch/invoice reference.
- A successful receipt creates one `StockBatch` per purchase-order line, with the received quantity as both original and remaining quantity.
- Ingredient stock is incremented and a `StockMovement` is written for each line.
- The purchase order status transition is guarded (`ORDERED` → `RECEIVED`) inside the tenant transaction, preventing the same purchase order from adding stock more than once.
- Receipt audit metadata records the purchase order, line count, reference and expiry date.
- The purchasing screen exposes the expiry and batch/invoice reference fields at receipt time, and supplier creation includes optional phone/email.

## Scope and limitations
- One expiry date and one reference are applied to all lines in a purchase order receipt. Distinct dates/references per line are not supported yet.
- Partial receipts and backorders are not supported; the purchase order is received in full.
- Supplier price history, invoice attachment, payment reconciliation and supplier statements are not included.
- Existing purchase orders already marked `RECEIVED` are not backfilled into `StockBatch`; only future receipts use this path.
- When no expiry date is supplied, the batch is recorded without an expiry date and FEFO logic treats it according to the existing no-expiry behavior.

## Verification status
- Source changes and ZIP packaging only. Prisma validation, generated-client compatibility, PostgreSQL transaction behavior, migration application, RLS, full production build and browser testing have not been run in this environment.
- Before deployment, use a disposable/non-production database, run `npx prisma validate`, `npx prisma generate`, `npm run build`, `npm test`, and exercise a test purchase order through receipt, expiry monitor, and stock consumption.
