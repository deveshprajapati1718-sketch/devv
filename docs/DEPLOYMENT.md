# Deployment guide
**Hosting:** any Node 20 host (Vercel, Railway, Render, Fly) + managed PostgreSQL (Neon, Supabase, RDS, Railway).
1. Create the database. Create two roles: an owner/migration role, and `restaurantos_app` (NOSUPERUSER, NOBYPASSRLS). Row-level security does NOT protect you if the app connects as a superuser or table owner with BYPASSRLS.
2. Set env vars on the host: `DATABASE_URL` (app role), `DIRECT_URL` (owner/migration role), `AUTH_SECRET` (`openssl rand -base64 32`), `APP_URL`, and optional provider credentials. Never expose them to the browser. Run `npm run preflight` before deployment.
3. Build step: `npx prisma validate && npx prisma generate && npx prisma migrate deploy && next build` (Prisma CLI uses `DIRECT_URL` for migration commands). **Do not deploy until the migration baseline strategy in `docs/PHASE32.md` is completed and tested.**
4. Run `prisma/rls.sql` once and after every migration that adds a tenant table, then `GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO restaurantos_app;` and grant sequence usage.
5. Seed plans and your Super Admin (`SEED_DEMO` must be unset in production).
6. Stripe: add a webhook endpoint `https://YOUR_DOMAIN/api/billing/webhook` (events in docs/PAYMENTS.md).
7. Health check: `GET /api/health`.
**Backups:** use the provider's point-in-time recovery, plus a daily `pg_dump` to separate storage; test a restore before launch.
**Before real customers:** replace the in-memory rate limiter (`lib/ratelimit.ts`) with Redis if you run more than one instance; add error monitoring (e.g. Sentry); add a Content-Security-Policy; replace 3-second polling with WebSockets/SSE for large venues; have a lawyer review terms/privacy (customer phone numbers are stored).


## Backup and restore drill

- Create a custom-format backup with `scripts/db-backup.ps1` (Windows PowerShell) or `sh scripts/db-backup.sh` (POSIX). Set `DIRECT_URL`; optionally set `BACKUP_DIR`.
- Restore only into a separate, empty test database: set `RESTORE_DATABASE_URL` and `BACKUP_FILE`, then run `scripts/db-restore.ps1` or `sh scripts/db-restore.sh`.
- Run login, tenant-isolation, order, payment, inventory and report smoke tests against the restored database. Keep backups encrypted and outside the application host; apply a retention policy and periodically prove point-in-time recovery with your database provider.
