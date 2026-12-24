# Phase 21 — Inventory expiry and batch wastage control

## Implemented in source
- Added tenant-scoped `InventoryWaste` records linked to the ingredient and exact stock batch.
- Added batch-level wastage entry with required reason, optional note and actor attribution.
- Wastage is applied transactionally: the selected batch remaining quantity and restaurant-wide ingredient stock are both decremented, and a `StockMovement` plus `AuditLog` entry is written.
- Conditional updates prevent recording more wastage than the batch remaining quantity or ingredient stock. A failed check rolls back the transaction.
- Inventory page now highlights expired and next-seven-day batches, shows remaining quantity, and lists recent batch wastage.
- Added additive migration and tenant RLS policy.

## Important scope and limitations
- `StockBatch` remains restaurant-wide; this phase does not add branch-level batch traceability. Wastage therefore decrements restaurant-wide `Ingredient.stock`, not `BranchInventory`.
- Existing generic wastage adjustments remain available for non-batch adjustments. Use the new batch form when wastage belongs to a tracked batch.
- This phase does not automatically discard expired stock. Staff must review and record the wastage explicitly.
- Existing batches are not altered or backfilled.

## Database migration
Migration: `prisma/migrations/20261130_phase21_expiry_wastage_control/migration.sql`.
Apply through the established migration-owner process after confirming the database migration baseline. Then run `npx prisma generate`. Do not blindly apply to an unbaselined production database.

## Verification status
The source and ZIP were inspected/packaged; full Prisma validation, migration application, TypeScript build, RLS isolation and browser workflow have not been run in this environment. Run `npx prisma validate`, `npx prisma generate`, `npm run build`, and tests against a non-production database before deployment.
