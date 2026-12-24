# RestaurantOS — Operational Workflow Completion Update

## Implemented in this source update

### Combo checkout
- Active combo definitions and component quantities are loaded into staff POS and guest QR menus.
- POS and QR checkout accept combo IDs and quantities only; combo prices and included menu components are reloaded from tenant-owned database records server-side.
- Orders store a dedicated `OrderComboLine` price/name/component snapshot for stable receipts.
- Included components create zero-price kitchen/recipe lines so kitchen routing and recipe stock consumption still see each included dish; the separately stored combo line carries the sale price.
- Receipt output displays the combo price and included component snapshot.

### Restaurant-local menu schedules
- Added `Restaurant.timezone` (IANA timezone, default `Asia/Kolkata`).
- Added owner settings UI/API support for editing and validating the timezone.
- POS menu reads and public QR menu reads now hide items outside their active weekday/minute windows.
- Central order creation validates schedules again server-side, so stale clients cannot submit a currently unavailable item.
- Items with no active schedule remain available all day.

### Loyalty tier multipliers
- Order completion now locks the customer row before reading the current points balance.
- It selects the highest active tier whose `minPoints` is not greater than the pre-award balance.
- Earned points are calculated using `multiplierBp` and recorded in `LoyaltyTransaction`.
- The pure calculation helper has focused tests.

### Active table/order association
- Orders can now store an optional `diningTableId` relation.
- POS can select a table for dine-in orders; QR orders resolve the scanned table and attach it to the order.
- The table operations API can move active dine-in orders to a target table, provided all orders belong to the same branch.
- The advanced operations view displays active checks by table and exposes the assignment workflow.
- A table is returned to FREE after its final active linked order is completed or cancelled.
- This moves active checks to a shared table; it does **not** consolidate separate orders, payments, receipts or refunds into one financial order.

## Database migration

`prisma/migrations/20261130_schedule_loyalty_table_links/migration.sql` adds:
- `Restaurant.timezone`
- `Order.diningTableId`
- An index for tenant/table/status lookups
- An optional FK from `Order.diningTableId` to `DiningTable.id`

The migration is additive and has not been executed against PostgreSQL in this environment. Run it only after reviewing the existing migration history and testing on a disposable database. The historical initial baseline is still missing; this update does not claim to resolve it.

## Verification performed

- Node structural tests: 11/11 passed (`tests/final-workflows.test.mjs`, `tests/phase36-40.test.mjs`).
- Pure menu schedule and loyalty calculations: 6 assertions passed after compiling the two helper modules with global TypeScript.
- TypeScript/TSX syntax transpilation: 122 files, zero syntax diagnostics. This is syntax-only, not semantic type-checking.
- Static source inventory: 49/49 expected paths/model groups present.
- Security source configuration checks: 8/8 passed (static only).
- ZIP archive integrity: passed.

## Still not verified / incomplete

- `npm ci` timed out because the package registry/cache was unavailable; `node_modules` is absent.
- Prisma schema validation/client generation, semantic `tsc --noEmit`, complete TS test suite and Next.js production build were not run.
- No PostgreSQL migration, fresh install, upgrade path, RLS or tenant-isolation test was run.
- Campaigns remain drafts; provider sending, opt-in consent, unsubscribe and delivery tracking are not complete.
- Accounting journals remain manual and are not yet auto-posted from sales, refunds, supplier invoices, payroll or gateway settlements.
- Kitchen real-time push, official outbound delivery-provider integrations, Razorpay, full subscription dunning/proration, and end-to-end browser/device QA remain incomplete.

**Release decision: NOT PRODUCTION READY.**
