# Phase 33 — CI schema and tenant-security verification

- Reworked CI to validate/generate Prisma, type-check, run unit tests and build the current schema snapshot on disposable PostgreSQL.
- CI now applies `prisma/rls.sql`, grants the restricted app role and runs the live RLS isolation script before end-to-end tests.
- The CI schema snapshot is generated from the current Prisma schema with `migrate diff --from-empty`; it deliberately does not claim the historical Phase 19–26 migration chain is deployable.

## Verification

Workflow source was reviewed only. GitHub Actions, PostgreSQL service, Prisma CLI, RLS and E2E steps have not been executed from this environment.
