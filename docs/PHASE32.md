# Phase 32 — Database foundation and migration safety

- Added Prisma `directUrl = env("DIRECT_URL")` so migration/seed commands can use the owner connection while runtime queries use `DATABASE_URL`.
- Cleaned `.env.example` and documented the least-privilege runtime role.
- Added `prisma/migrations/migration_lock.toml`.
- Added `npm run db:baseline:preview`, which asks Prisma to generate a full-schema SQL preview at `prisma/baseline-preview.sql` without overwriting an existing preview.

## Important migration limitation

The repository still has no checked-in initial baseline migration. The existing Phase 19–26 migrations are additive and assume earlier tables already exist. A full-schema baseline preview must not be added alongside those additive migrations unchanged, or a fresh deployment may attempt to create the same objects twice. Before production, choose and test a migration-history strategy: back up any existing database, generate/review a full-schema baseline, archive/squash the old additive folders for fresh installs, and use `prisma migrate resolve --applied` only for an existing database after proving its schema exactly matches the baseline. This phase prepares the repeatable preview; it does not claim the migration history is repaired.

## Verification

- Source/config review completed.
- Prisma CLI is not installed in this working environment; `prisma validate`, `migrate diff`, fresh database migration and RLS were not executed.
