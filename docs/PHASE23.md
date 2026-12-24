# Phase 23 — Partial purchase receiving and receipt-level batch traceability

## Implemented in source
- Purchase order lines track `receivedQty`; quantities can be received across multiple deliveries.
- A purchase order transitions through `ORDERED` → `PARTIALLY_RECEIVED` → `RECEIVED`. It is marked received only when every line's received quantity reaches its ordered quantity.
- Each receipt creates a `PurchaseReceipt` header and per-line `PurchaseReceiptLine` records.
- Staff enter the received quantity, expiry date and batch/invoice reference independently for each line on each receipt.
- Every received line creates its own stock batch, increments ingredient stock and writes a purchase stock movement.
- The receiving transaction validates remaining quantities and uses an optimistic `receivedQty` guard to reject stale concurrent updates.
- Audit metadata records the receipt id, affected line count and total quantity.
- Tenant RLS is enabled and forced on both receipt tables; the migration adds a database check preventing received quantity from exceeding ordered quantity.

## Scope and limitations
- This is partial receiving, not supplier invoice/payment reconciliation.
- A line can be received in multiple batches, but supplier price history, invoice file attachments, credit notes and supplier statements are not included.
- Existing orders that were fully received before Phase 23 remain marked `RECEIVED`; their prior receipts are not reconstructed and their `receivedQty` defaults to zero. They are not reopened by this phase.
- Stock remains restaurant-wide for batches; branch-specific receiving and batch ownership are not included.

## Verification status
- Source changes and ZIP integrity checks only. Prisma validation, generated-client compatibility, migration application, PostgreSQL concurrency/RLS tests, full production build and browser workflow testing have not been run here.
- Use a disposable database first. Run `npx prisma validate`, `npx prisma generate`, `npm run build`, `npm test`, then test multiple partial receipts until the order becomes fully received. Confirm stock and batch quantities increase only by each recorded receipt.
