# Phase 36–40 quick start

1. Upload this complete ZIP to your development workspace and preserve the existing project.
2. Run `npm ci`.
3. Run `npm run audit:migrations` and read the baseline status before any migration command.
4. Run `npm run audit:security` and `npm run test:release`.
5. Run `npm run release:gate` after local `.env` is configured.
6. Create a PostgreSQL backup, verify it with `npm run backup:verify -- <path-to-dump>`, then conduct a restore drill only against a separate empty test database.

The release gate intentionally does not deploy or migrate. The project is still marked NOT READY FOR PRODUCTION until the initial migration baseline strategy, fresh/existing database migration paths, live RLS isolation, full build, browser QA, provider sandbox tests and restore drill are complete.
