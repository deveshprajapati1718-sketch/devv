# Phase 20 — Delivery attempt history and exception tracking

## Implemented in source
- Added the tenant-scoped `DeliveryAttempt` model, linked to its order with cascade delete.
- Every staff driver assignment records an `ASSIGNED` history item, actor, driver, timestamp and optional note.
- Staff delivery transitions (`OUT_FOR_DELIVERY`, `DELIVERED`, `FAILED`) create history records in the same tenant transaction as the guarded order transition.
- Provider webhook transitions also create history records with provider name and provider event ID.
- Delivery API returns the latest 12 attempt records for each active delivery.
- Delivery dashboard has an expandable delivery history timeline, including source, status, timestamp and notes.
- FAILED orders can be reassigned from the dashboard; reassignment itself is recorded as a new assignment event.
- Added a tenant RLS policy for the new table in both the additive migration and `prisma/rls.sql`.

## Database migration
Apply the new additive migration:

```bash
npx prisma migrate deploy
npx prisma generate
```

Migration: `prisma/migrations/20261130_phase20_delivery_attempt_history/migration.sql`.

If the database was originally created using `prisma db push` and has no migration baseline, follow the existing baseline procedure; do not blindly run `migrate deploy` on an unbaselined database. Apply the SQL through the migration-owner connection after reviewing the existing database state.

## Data and behavior notes
- This is an operational history, not proof-of-delivery evidence: it does not collect customer signatures, photos, GPS coordinates or customer OTPs.
- Existing delivery orders have no backfilled history. New assignment, staff transition and provider webhook events are recorded from this release onward.
- The dashboard currently shows the latest 12 attempts per active order; the database retains the full history.
- Notes are optional and limited to 300 characters at the API boundary.

## Verification status
The ZIP archive was integrity-checked. Prisma validation/client generation, TypeScript build, migration application, RLS execution, webhook round-trip and browser workflow have NOT been run in this environment. Run `npx prisma validate`, `npx prisma generate`, `npm run build`, and the project's tests against a non-production database before deployment.
