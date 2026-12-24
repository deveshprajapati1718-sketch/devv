# RestaurantOS — Combined Phases 32–35

This update focuses on reliability rather than adding more business features.

| Phase | Change | Status |
|---|---|---|
| 32 | Prisma direct URL, clean env template, migration lock, baseline preview tool | Source added; actual migration baseline still pending review and safe squash |
| 33 | CI schema snapshot, Prisma checks, typecheck, tests, RLS and E2E steps | Workflow updated; not run in GitHub Actions here |
| 34 | Integer-paise supplier payment helpers and unit tests | Added; focused tests executed independently, full suite pending |
| 35 | Environment preflight and PostgreSQL backup/restore scripts | Added; live backup/restore drill pending |

## Local commands

```bash
npm ci
npm run preflight
npx prisma validate
npx prisma generate
npm test
npx tsc --noEmit
npm run build
```

To prepare a review-only SQL snapshot of the complete current schema:

```bash
npm run db:baseline:preview
```

Do not deploy that preview alongside the existing Phase 19–26 additive migrations unchanged. Read `PHASE32.md` and establish a tested migration-history strategy first.

For backups, use `scripts/db-backup.ps1` on Windows or `sh scripts/db-backup.sh` on POSIX. Restore only into a separate empty test database with the matching restore script, then run application smoke tests.

## Verification actually performed in this environment

- `npm run audit:static` equivalent: 37/37 expected source paths/model groups present.
- Node syntax checks passed for the new `.mjs` scripts; shell syntax checks passed for backup/restore scripts.
- Modified TypeScript files transpiled without syntax diagnostics using the globally available TypeScript compiler.
- The three new supplier payment math tests passed when transpiled and run independently with Node's test runner.
- Full `npm ci` timed out. Therefore project-level Prisma validation/generation, full `npm test`, type-check, Next production build, live PostgreSQL migration/RLS, browser QA, provider sandbox and backup/restore drill remain unverified.

**Release decision remains NOT READY FOR PRODUCTION.**
