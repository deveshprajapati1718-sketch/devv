# Phases 27–30 — Reporting, staff exports, audit visibility and operations readiness

These four phases were implemented together on top of Phase 26.

## Phase 27 — Date-range business reports
- Added `GET /api/reports` with validated date ranges (maximum 366 days), completed sales totals, refunds/net sales, average order value, daily sales, top-selling menu items, order types, payment methods and recorded expenses.
- Added `GET /api/reports/export` for sales-order CSV export with quoted/escaped cells and spreadsheet-friendly UTF-8 BOM.
- Added `/dashboard/reports` with date filters, summaries and report breakdowns.
- Reports are based on recorded order creation/payment/expense timestamps and are not statutory accounting statements. Sales CSV exports paise values to avoid currency rounding loss.

## Phase 28 — Staff attendance and payroll exports
- Added `GET /api/staff/export?kind=attendance|payroll`.
- Attendance export includes staff identity, clock-in/out and calculated elapsed minutes; open shifts remain marked OPEN.
- Payroll export includes period, gross, deductions, net and paid/unpaid status.
- Export endpoint requires `staff:read`; staff identities are resolved only for members of the current restaurant.
- Existing payroll remains a manual ledger; no statutory payroll, tax, overtime or bank payout calculations are introduced.

## Phase 29 — Tenant audit history
- Added read-only `GET /api/audit` with a bounded limit and optional action filter.
- Added `/dashboard/audit` showing actor, action, entity, timestamp and metadata.
- Access requires `reports:read`; tenant audit rows are queried through `withTenant` and RLS. This page does not permit editing or deleting audit records.

## Phase 30 — Operations readiness checklist
- Added `GET /api/operations` and `/dashboard/operations`.
- Runs a tenant-scoped database query and displays tenant counts plus presence checks for AUTH_SECRET, Stripe, Cloudinary, delivery webhook secret and production APP_URL.
- Only configured/not-configured booleans are exposed; secret values are never returned.
- This is a configuration-presence checklist only. It does not test third-party credentials, migrations, backups, security posture or certify production readiness.

## Verification status
- Source edits and archive creation only in this environment. No `node_modules` were present at implementation start; Prisma client generation, `prisma validate`, production build, database migrations, RLS integration, browser tests and external provider credential tests remain pending.
- No Prisma schema changes or migrations were required for Phases 27–30.
- Recommended validation on Windows: `npm ci`, `npx prisma validate`, `npx prisma generate`, `npm test`, `npm run build`, then run the app against a disposable PostgreSQL database and verify report/export/audit/operations pages using owner and restricted staff roles.
