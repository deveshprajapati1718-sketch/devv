# RestaurantOS Blueprint & Progress

Stack: Next.js 14 (App Router) · TypeScript · Tailwind 3 · Recharts · Lucide. Next: PostgreSQL + Prisma + Auth.js.

## Interfaces
Public site `/` · Owner dashboard `/dashboard` · Staff (POS, KDS, waiter) · Customer ordering `/r/[slug]` · Super Admin `/admin`

## Phases
- [x] **1. Design system + marketing site + owner Command Center shell (demo dataset, labeled)**
- [~] 2. Prisma schema, auth, tenant isolation (RLS), RBAC, seed — written; needs DB run + tests (see docs/SETUP.md)
- [~] 3. Menu, POS & billing, transactional orders, kitchen display (3s polling) — written, untested against a DB; inventory deduction moves to Phase 4 (needs recipes)
- [~] 4. Tables & reservations, inventory & recipes (auto stock deduction on order completion), suppliers & purchase orders — written, untested against a DB
- [~] 5A. Staff & attendance, customers & loyalty, finance (P&L with labeled estimates), real Command Center — written, untested against a DB
- [~] 5B/8. Delivery (zones, driver assignment, status flow) + multi-branch (plan-limited branches, branch menu overrides, comparison) — written, untested against a DB. Still open: branch stock + transfers, ETA, 3rd-party delivery APIs, shifts/payroll/leave, advanced analytics
- [~] 6. Subscriptions (Stripe Checkout + verified webhooks), billing page, Super Admin panel, owner-approved audited support access, account suspension — written, untested against a DB or Stripe
- [~] 7. Customer QR ordering + live tracking, rule-based insights, security headers + origin checks, health check, deployment/testing docs — written; 5 permission unit tests pass; nothing else run against a DB

Run: `npm install && npm run dev`
- [x] 9. Testability: CI workflow, docker-compose Postgres + app role, Stripe signature tests, RLS coverage test, `tests/rls_live.sql`. Verified here: 10 unit tests pass; `rls.sql` + isolation script PASS on a real Postgres using stub tables. NOT verified here: Prisma client generation, migrations, the app itself.
- [x] 10. Public site completed: mobile menu, labeled sample testimonials, contact/demo form saving leads (honeypot + rate limit) shown in Super Admin. Verified by running the dev server: /, /login, /register render (200) and /dashboard redirects to login without a session. Dark mode not built.
- [x] 11. Verification pass. Found and fixed two real bugs: `prisma/schema.prisma` used single-line `datasource`/`enum` blocks that Prisma rejects (`prisma generate` would have failed for you). Upgraded to Prisma 6.19 (the version tested). Verified in a sandbox with a real PostgreSQL: whole app type-checks against generated Prisma types; `tests/e2e.py` passes 51/51 against the running app as the restricted DB role. NOT verified: `prisma migrate` itself (tables were built from the same schema by a test harness), Stripe, browsers/UI rendering of dashboard pages, and the app on the default (non-adapter) Prisma engine.
- [x] 12. Coupons (percent/fixed, minimum, server-side discount), owner-configurable tax rate + dine-in service charge + loyalty rate (Settings page; previously tax could not be set), refunds with audit trail and finance line, split/part payments, row locks against double-pay/double-refund. Verified: type-check clean, e2e 69/69 on real Postgres as restricted role. Refunds do not restore stock or claw back loyalty points. Still not built: menu photos, import/export, receipts, cash register/shifts, expiry/wastage reports, per-branch stock, payroll/leave, dark mode, online guest payment.
- [x] 13. Cash register shifts (float, expected vs counted cash, variance, history; card/UPI listed separately), printable receipt page, menu CSV export/import (all-or-nothing, exact money parsing, formula-injection guard), refund method (cash/card/UPI). Verified: type-check clean, 20 unit tests, e2e 85/85 on real Postgres as restricted role. Not verified: how the register/receipt pages look in a browser or on a thermal printer. Shift is per restaurant (not per branch/cashier); recording payments doesn't require an open shift. Still not built: menu photos, per-branch stock, payroll/leave, dark mode, online guest payment, wastage/expiry reports.
- [x] 14. Visual QA with a real headless browser (screenshots in docs/screenshots). Logged in through the real login form and viewed landing, dashboard, POS, kitchen, menu, finance, inventory and guest ordering at 1280px and 390px. Found and fixed: no navigation at all on phones/tablets (added a slide-out menu), desktop sidebar now stays fixed while scrolling, POS cart unreachable on phones (added a sticky "View order" bar), and landing copy that claimed unbuilt features (station routing, expiry tracking, branch transfers, custom roles) or contained a doubled phrase. No browser console/page errors besides a Recharts library warning. Re-verified after changes: type-check clean, 20 unit tests, e2e 85/85. NOT viewed: tablets in landscape, dark mode (not built), print output, pages other than those listed (tables, staff, customers, delivery, branches, purchasing, settings, register, billing, admin).


- [x] **15. Remaining operations foundations (implementation added; DB/runtime verification pending):** menu image URL/allergen/spice metadata; stock batch and expiry records; branch inventory balances and transactional stock transfers; staff leave requests/approval and payroll records; delivery ETA; optional dashboard dark mode. Menu images are URL-based in this phase (no binary upload/storage provider). Online guest payment and third-party delivery provider adapters remain open.

### Phase 15 limitations / remaining gaps
- Stock transfer uses branch-specific `BranchInventory` balances. Existing restaurant-wide ingredient stock is not automatically migrated into branch balances; initialize opening balances before transferring.
- Stock batch receipt increments restaurant-wide ingredient stock and records expiry; automatic FEFO batch consumption on sales is not implemented yet.
- Payroll records are manual records, not statutory payroll/tax calculations or bank payouts.
- Delivery ETA is manually entered; no routing/traffic prediction.
- Menu image support stores an externally hosted HTTPS URL; upload/storage integration is still required.
- Dark mode currently covers shared surfaces and form controls; a full page-by-page visual pass remains pending.
- Online guest checkout/payment and third-party delivery platform APIs remain unimplemented.


## Current development status
- [~] **15. Remaining operations foundations:** code added for menu image URL/allergen/spice metadata, expiry stock batches, branch opening balances/transfers, leave requests/approval, manual payroll records, delivery ETA and dashboard dark mode. This phase is **implemented in source but not validated**. See `docs/PHASE15_UNTESTED.md`.
- **Still outstanding after Phase 16:** online guest payments; actual image upload/storage; third-party delivery API adapters; automatic ETA/routing; full payroll calculations/exports; richer analytics/forecasting; migration baseline and end-to-end verification.


- [~] **16. FEFO and branch-aware sales stock consumption (implementation added; DB/runtime verification pending):** order completion now locks ingredient and stock rows, prevents negative stock, consumes tracked batches in FEFO order (earliest expiry first; no-expiry batches last), decrements initialized branch balances, and records stock movements in the same transaction as order completion. Legacy ingredients without any branch balances continue using restaurant-wide stock. Ingredients with batch records require sufficient batch balance.

### Phase 16 limitations / remaining gaps
- FEFO batch records are restaurant-wide because `StockBatch` has no `branchId`; branch-level batch traceability still needs a schema migration.
- Branch balance tracking activates per ingredient once any branch balance exists for that ingredient. Initialize opening balances for every active branch before enabling branch-based sales for that ingredient.
- Stock is deducted when an order is marked completed, preserving the existing workflow.
- Online guest payments, actual image upload/storage, third-party delivery provider adapters, automatic routing/ETA, full payroll calculations/exports and advanced forecasting remain outstanding.
- Prisma validation, migration generation/application, TypeScript build and live PostgreSQL workflow tests have not been run for Phase 16.


## Phase 17 — Guest online payments
- [~] Added Stripe Checkout for public guest orders, pay-at-counter fallback, pending payment records, signed webhook settlement, amount/currency checks and audit events.
- Requires Stripe test-mode keys and webhook configuration. This phase is implemented in source but NOT verified; see `docs/PHASE17.md`.
- Still outstanding: binary image upload/cloud storage, third-party delivery provider adapters, route/traffic-based ETA, statutory payroll and advanced forecasting.

## Phase 18 — Secure menu image uploads
- [~] Added signed Cloudinary upload flow, server-side permission gate, restaurant-scoped upload folders, 5 MB JPG/PNG/WebP limit, new-item upload and existing-item photo replacement.
- Requires `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. Source implementation only; not validated. See `docs/PHASE18.md`.
- Still outstanding: real third-party delivery provider integrations, automatic routing/ETA, statutory payroll/bank payouts and advanced forecasting.

## Phase 19 — Delivery provider webhook foundation
- [~] Added signed provider-neutral delivery webhook ingress, tenant-scoped idempotent event inbox, audited status transitions, delivery completion side-effects and FAILED-order reassignment. See `docs/PHASE19.md`.
- Live Swiggy/Zomato/etc. APIs, outbound order/menu sync, partner certification, rider assignment and provider ETA remain unimplemented pending official partner access.
- Requires additive migration `20261130_phase19_delivery_provider_events` and `DELIVERY_WEBHOOK_SECRET`. Source only; no build/database/webhook runtime verification has been run for this phase.

## Phase 20 — Delivery attempt history and exception tracking
- [~] Added tenant-scoped delivery attempt records for staff assignments, staff status transitions and signed provider webhook transitions; added an expandable dashboard timeline and failed-delivery reassignment visibility. See `docs/PHASE20.md`.
- Additive migration: `20261130_phase20_delivery_attempt_history`. Existing orders are not backfilled. Source and ZIP integrity only; Prisma, build, migration, RLS, webhook and browser verification remain pending.


## Phase 21 — Inventory expiry and batch wastage control
- [~] Added batch-linked wastage records, transactional quantity reduction, stock movement/audit trail, expiry warning labels and recent wastage history. See `docs/PHASE21.md`.
- Stock batches remain restaurant-wide; branch-specific batch expiry and wastage are still open. No automatic expiry disposal is performed. Source implementation only; full DB/build/RLS/browser verification pending.

## Phase 22 — Purchase receiving and batch traceability
- [~] Purchase order receipt now creates one stock batch per purchase-order line, increments ingredient stock, records stock movements, and stores an optional common expiry date and supplier batch/invoice reference. Receipt is guarded by the ORDERED → RECEIVED transition so stock is not added twice.
- [~] Supplier creation now accepts optional phone and email. See `docs/PHASE22.md`.
- This remains a full-order receipt workflow: partial receipts, per-line distinct expiry dates, supplier price history and supplier statement reconciliation are not included. Source-only until database, build and UI verification are run.

## Phase 23 — Partial purchase receiving and receipt-level traceability
- [~] Added per-line received quantities and `ORDERED` → `PARTIALLY_RECEIVED` → `RECEIVED` lifecycle. Each receipt records individual quantities, expiry dates and supplier batch/invoice references; creates stock batches, stock movements and audit records transactionally. Includes optimistic stale-update protection, DB quantity constraint and tenant RLS on receipt records. See `docs/PHASE23.md`.
- Existing Phase 22 orders already marked `RECEIVED` are not backfilled; supplier price history, invoice/payment reconciliation and branch-specific batch receiving remain open. Source only; Prisma, DB, RLS, build and browser verification pending.


## Phase 24 — Supplier price history and purchase cost comparison
- [~] Record per-supplier/per-ingredient unit price quotes at purchase-order creation and compare latest vs previous price in purchasing dashboard. See `docs/PHASE24.md`.

## Phase 25 — Supplier invoice capture and received-quantity reconciliation
- [~] Added supplier invoice headers/lines, duplicate invoice-number protection, received-but-not-yet-invoiced quantity checks, PO row locking for concurrent invoice submissions, invoice-vs-PO price variance indicator and audit event. See `docs/PHASE25.md`.
- Supplier payments, due balances, GST/tax allocation, freight/discounts, credit notes and bank reconciliation remain open. Source-only; Prisma, PostgreSQL migration/RLS, build and browser verification pending.


## Phase 26 — Supplier invoice payment ledger
- [~] Added multiple partial supplier invoice payments, outstanding balance display, payment method/reference/note capture, invoice row locking against concurrent overpayment and audit events. See `docs/PHASE26.md`.
- Manual ledger only: no actual payment gateway, GST allocation, credit notes or bank reconciliation. Additive migration `20261130_phase26_supplier_invoice_payments`. Prisma, PostgreSQL migration/RLS/concurrency, build and browser verification pending.

## Phases 27–30 — reporting, audit and release operations
- [~] **27. Date-range business reports:** completed sales, refunds/net sales, average order value, daily sales, best sellers, order types, payment methods and recorded expenses; sales CSV export; `/dashboard/reports`.
- [~] **28. Staff exports:** attendance duration and payroll CSV exports, restricted by `staff:read`; manual payroll limitations remain.
- [~] **29. Audit visibility:** read-only tenant-scoped audit history with actor lookup and action filter; `/dashboard/audit`.
- [~] **30. Operations readiness:** database query check, tenant counts and environment-variable presence checklist; `/dashboard/operations`. Does not certify production readiness.
- All four phases are source-implemented without Prisma schema changes. Full Prisma, PostgreSQL/RLS, build, browser and provider verification remains pending. See `docs/PHASE27_30.md`.

## Phase 31 — Master requirements coverage audit
- [x] Compared the Phase 30 source tree with the original RestaurantOS master prompt.
- [x] Added a requirement-by-requirement coverage matrix, P0/P1 gaps and release decision in `docs/MASTER_REQUIREMENTS_AUDIT.md`.
- [x] Added `npm run audit:static` for source inventory checks (37/37 expected paths/model groups found in this audit).
- [ ] Install dependencies and run Prisma validate/generate, TypeScript type-check, unit tests and production build.
- [ ] Establish a clean initial migration baseline and configure Prisma `directUrl` consistently with `.env.example`.
- [ ] Apply migrations and RLS on a fresh PostgreSQL instance; verify with the least-privilege app role and tenant-isolation tests.
- [ ] Complete browser/device QA and Stripe/Cloudinary/delivery sandbox tests.
- **Release decision: NOT READY FOR PRODUCTION.** Phase 31 is an audit/documentation phase; no feature/schema changes were made.


## Phases 32–35 — reliability and release engineering
- [~] **32. Database foundation:** added Prisma `directUrl`, corrected env example and migration-baseline preview tooling. Initial baseline is NOT checked in; migration history still requires an explicit safe squash/baseline procedure.
- [~] **33. CI hardening:** CI now validates Prisma, type-checks, tests, builds a disposable current-schema snapshot, applies RLS and runs E2E. Workflow has not been executed here; this snapshot does not validate old migration-chain deployment.
- [~] **34. Supplier payment math:** extracted integer-paise balance/status validation and added unit tests. Tests and concurrent DB payment behavior remain unverified.
- [~] **35. Operations:** added env preflight and PostgreSQL backup/restore scripts/runbook. No live backup/restore drill or provider connectivity check has been performed.
- **Release status remains NOT READY FOR PRODUCTION** until the migration baseline, dependencies, full CI, fresh PostgreSQL/RLS, browser QA and provider sandbox tests pass.

## Phases 36–40 — release hardening continuation
- [~] **36. Migration inventory:** read-only migration folder/lock/SQL audit; explicitly reports that no initial baseline is checked in. Does not repair or apply migrations.
- [~] **37. Backup verification:** `backup:verify` checks custom-format archive readability using `pg_restore --list` and reports SHA-256; restore drill remains mandatory.
- [~] **38. Security hardening:** signed billing, guest-payment and delivery webhook endpoints are excluded from browser-origin CSRF checks because they perform provider signature validation; static security-header/config audit added.
- [~] **39. Readiness probe:** `/api/ready` checks minimum app config and database reachability; `/api/health` remains the lightweight DB liveness endpoint.
- [~] **40. Release gate:** local sequence for preflight, migration/security inventory, Prisma validate, typecheck, tests, static audit and build. It never migrates or deploys.
- Focused source-guard tests passed; full project, DB/RLS, provider sandbox, restore drill and production build verification remain pending. **Release status remains NOT READY FOR PRODUCTION.** See `docs/PHASE36_40.md`.
