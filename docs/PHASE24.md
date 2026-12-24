# Phase 24 — Supplier price history and purchase cost comparison

## Implemented in source
- Added `SupplierPriceQuote` records for every purchase-order line when an order is placed.
- Captures supplier, ingredient, ordered quantity, line total in paise, rounded unit cost in paise, purchase order and timestamp.
- Purchasing API returns the 250 most recent quotes with supplier and ingredient names.
- Purchasing dashboard groups quotes by supplier + ingredient and compares the latest unit price with the previous recorded price, including percentage movement.
- Added database checks, indexes and forced tenant RLS policy for price quote records.

## Scope and limitations
- These are prices recorded at purchase-order creation (order/quote history), not confirmed supplier invoice prices.
- Partial receipt quantities do not rewrite quote history. Invoice reconciliation, taxes, discounts, freight allocation, credit notes and supplier payments are not included.
- Existing purchase orders are not backfilled; history starts with new orders after this migration.
- Unit prices use integer paise, rounded from line total divided by ordered quantity.

## Verification status
- Source-level edits and ZIP integrity only. Prisma validation/client generation, PostgreSQL migration/RLS tests, full build and browser workflow tests have not been run in this environment.
- Apply migration to a disposable database first; then run `npx prisma validate`, `npx prisma generate`, `npm run build`, and `npm test`.
