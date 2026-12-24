# RestaurantOS — Combined Phases 36–40

This update continues the reliability/release-hardening track. It does not add new restaurant business modules.

| Phase | Scope | Delivered | Important boundary |
|---|---|---|---|
| 36 | Migration inventory | Read-only migration folder/lock/SQL inventory and explicit baseline status | Does not generate or apply a baseline; current migration history remains blocked for fresh production deployment until safely reconciled |
| 37 | Backup archive verification | `backup:verify` checks non-empty custom-format archive readability with `pg_restore --list` and prints SHA-256 | Does not restore data; perform a restore drill against a separate empty database |
| 38 | Security configuration hardening | Signed Stripe/public-payment/delivery webhook paths bypass browser-origin CSRF check because each route validates provider signatures; static header/security inventory | Does not replace signature verification, penetration testing, or browser security review |
| 39 | Readiness probe | `/api/ready` checks minimum app configuration and database reachability, returning only `{ ready: boolean }` | Not a full dependency/provider health dashboard; liveness remains `/api/health` |
| 40 | Release gate | `npm run release:gate` runs preflight, migration/security inventories, Prisma validation, TypeScript, tests, static audit and production build | Never runs migrations or deploys; it can fail until dependencies and environment are correctly configured |

## Commands

```bash
npm ci
npm run audit:migrations
npm run audit:security
npm run test:release
npm run backup:verify -- ./backups/restaurantos-example.dump
npm run release:gate
```

The backup verification command requires PostgreSQL client tools (`pg_restore`) on PATH. On PowerShell, quote the path if it contains spaces.

## Migration warning — still a release blocker

The migration inventory intentionally reports the absence of a checked-in initial baseline. Existing additive migrations must not be treated as a complete fresh-install migration chain. Do not run `prisma migrate deploy` on a new production database until the baseline/squash strategy has been reviewed and tested on both a fresh database and a copy of an existing database. No automatic migration, `migrate resolve`, destructive SQL, or live database action is performed by these phases.

## Verification performed while preparing this ZIP

- Node syntax checks passed for the new `.mjs` scripts.
- Five focused source-guard tests passed with `node --test tests/phase36-40.test.mjs`.
- Migration inventory reports the known no-baseline condition as `BLOCKED_NO_BASELINE` (warning, not a successful migration certification).
- Full `npm ci`, Prisma validation, complete TypeScript check, full unit suite, Next production build, live PostgreSQL/RLS, webhook provider sandbox, and backup restore drill were not run in this environment.

**Release status: NOT READY FOR PRODUCTION.**
