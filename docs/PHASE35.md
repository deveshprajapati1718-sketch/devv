# Phase 35 — Deployment preflight and backup/restore runbook

- Added `npm run preflight` to check required environment variables, secret lengths, HTTPS `APP_URL` in production, demo seed safety, and all-or-none Stripe/Cloudinary configuration. It reads `.env` and `.env.local` for local runs; process environment values take precedence.
- Added PowerShell and POSIX shell scripts for custom-format PostgreSQL backups and restore into an explicitly selected empty test database.
- Expanded deployment guidance with migration, least-privilege, backup retention and restore-drill cautions.

Preflight checks configuration shape, not live database/provider connectivity. A successful `pg_restore` command alone is not proof of a valid restore; run smoke tests against the restored database.
