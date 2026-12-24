# Setup (Phase 2)
1. Create Postgres DB + two roles: an owner role for migrations, and `restaurantos_app` (NOSUPERUSER, NOBYPASSRLS) for the app.
2. `cp .env.example .env.local` and fill values (`DATABASE_URL` = app role). Prisma CLI reads `.env`, so also copy to `.env`.
3. `npm install && npx prisma generate && npm run db:migrate` (run migrate with the owner role URL).
4. `npm run db:rls` to apply row-level security, then GRANT table privileges to `restaurantos_app`.
5. `npm run db:seed`, then `npm run dev`.
Demo (local only): owner@demo.local / Demo@12345678.

## Isolation check to run
Log in as demo owner, register a 2nd restaurant, confirm queries via `withTenant()` never return the other restaurant's rows,
and that a query without `app.tenant_id` returns zero rows from tenant tables.
Not yet covered: RLS on Restaurant/Membership/Subscription (checked in app code), Super Admin audited access (Phase 6).


## Phase 15 schema update
After installing dependencies, run `npx prisma validate` and `npx prisma generate`. Create/apply a migration for the Phase 15 schema additions using the database owner/migration role before starting the app. Then re-apply `prisma/rls.sql` and ensure the restricted `restaurantos_app` role has the required table privileges. The Phase 15 tenant models added to RLS are `StockBatch`, `BranchInventory`, `InventoryTransfer`, `EmployeeLeave`, and `PayrollRecord`.

Branch stock transfer requires opening balances to be entered for each branch/ingredient pair. Existing `Ingredient.stock` remains restaurant-wide for the legacy recipe deduction workflow; branch inventory is a separate ledger in this phase and is not automatically synchronized with recipe deductions yet.
