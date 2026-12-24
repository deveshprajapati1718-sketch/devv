# RestaurantOS progress checklist

| Phase | Scope | Status | Verification note |
|---|---|---|---|
| 1 | Design and marketing shell | Implemented per prior blueprint | Browser QA documented for selected pages |
| 2–8 | Core SaaS, POS, operations, staff, CRM, finance, delivery, billing, QR | Written / partially implemented | Prior blueprint says untested or partially verified; review each module |
| 9 | CI and testability | Implemented per prior blueprint | RLS checked against stand-in tables; unit tests noted |
| 10 | Public site and leads | Implemented per prior blueprint | Selected routes returned expected responses |
| 11 | Verification and schema fixes | Implemented per prior blueprint | E2E results documented; migrations/Stripe/browser gaps remain |
| 12 | Coupons, tax/service charge, refunds, split payments | Implemented per prior blueprint | E2E results documented; refund stock/loyalty reversal not included |
| 13 | Register, receipts, CSV | Implemented per prior blueprint | E2E results documented; print/device visual check pending |
| 14 | Selected desktop/mobile visual QA | Implemented per prior blueprint | Several pages and views remain uninspected |
| 15 | Operations foundations | Implemented in source; unverified | See `PHASE15_UNTESTED.md` |
| 16 | FEFO and branch-aware sales stock | Implemented in source; unverified | See `PHASE16_UNTESTED.md` |
| 22 | Purchase receipt to traceable stock batches | Implemented in source; unverified | See `PHASE22.md` |

Do not treat a source-code implementation as production-verified until the full installation, database, integration, security and browser test pass.

## Phase 20 — Delivery attempt history
- [x] Add tenant-scoped DeliveryAttempt schema and additive SQL migration.
- [x] Record staff assignments and status transitions.
- [x] Record provider webhook status transitions.
- [x] Show the latest 12 events in the delivery dashboard and allow failed-order reassignment.
- [ ] Run Prisma validation and generate client.
- [ ] Apply migration and verify tenant RLS on PostgreSQL.
- [ ] Run TypeScript production build and automated tests.
- [ ] Verify staff and provider delivery workflows in a browser/sandbox.

## Phase 22 — Purchase receiving and batch traceability
- [x] Capture optional supplier phone and email on supplier creation.
- [x] On goods receipt, create a StockBatch for every purchase-order line.
- [x] Accept optional expiry date and supplier batch/invoice reference at receipt.
- [x] Keep receipt idempotent using the guarded ORDERED → RECEIVED transition.
- [x] Record stock movement and audit metadata for receipt.
- [ ] Run Prisma validation, migration checks, production build and automated tests.
- [ ] Verify purchase receipt, batch expiry monitor and FEFO consumption against a disposable PostgreSQL database.
- [ ] Verify supplier and purchasing screens in desktop and mobile browsers.

## Phase 23 — Partial purchase receiving
- [x] Per-line received quantity and partial order lifecycle
- [x] Receipt headers and per-line expiry/reference capture
- [x] Stock batches, stock movements and audit records per receipt
- [x] Tenant RLS + received-quantity database constraint
- [ ] Prisma validation/generation, PostgreSQL migration/RLS/concurrency tests, full build and browser verification

- [~] Phase 24: supplier price history and latest-vs-previous unit cost comparison (source implemented; database/build/browser verification pending).


## Phase 26 — Supplier invoice payment ledger
- [x] Add tenant-scoped supplier invoice payment model and migration with RLS.
- [x] Record multiple partial payments with method, reference, note and paid date.
- [x] Prevent overpayment using invoice row lock and server-side outstanding balance check.
- [x] Show paid amount, outstanding balance and payment history in purchasing UI.
- [x] Add audit event for each recorded supplier payment.
- [ ] Run Prisma validation/client generation and PostgreSQL migration/RLS/concurrency tests.
- [ ] Run production build and automated test suite.
- [ ] Verify purchasing/payment workflow in desktop and mobile browsers.

## Phases 27–30
- [~] Date-range reports and CSV export — source added; full DB/build/browser verification pending.
- [~] Attendance/payroll CSV exports — source added; authorization and browser verification pending.
- [~] Read-only tenant audit history — source added; RLS and restricted-role verification pending.
- [~] Operations readiness checklist — source added; provider checks only report configuration presence.

## Phase 31 — Master requirements coverage audit
- [x] Audit current source inventory against the user-provided master prompt.
- [x] Document present/partial/missing/not-verified areas and P0/P1 release gaps.
- [x] Add repeatable static inventory command (`npm run audit:static`).
- [ ] Establish and test the clean-database migration baseline and `DIRECT_URL` setup.
- [ ] Run Prisma validation/generation, TypeScript check, automated tests and production build with dependencies installed.
- [ ] Verify PostgreSQL migrations/RLS, end-to-end workflows, browser/device UI and provider sandboxes.
- [ ] Resolve P0 blockers before production deployment.


## Phases 32–35 — reliability and release engineering
- [x] Phase 32: add Prisma `directUrl`, clean env template, migration lock and baseline preview generator.
- [ ] Phase 32: generate/review/check in a real initial migration baseline and test both fresh and existing database migration paths.
- [x] Phase 33: strengthen CI workflow with Prisma validation, type-check, unit tests, current-schema PostgreSQL snapshot, RLS and E2E steps.
- [ ] Phase 33: run the workflow on GitHub Actions and fix every failure.
- [x] Phase 34: extract integer-paise supplier invoice payment math and add focused unit tests.
- [ ] Phase 34: execute tests and test payment concurrency/rollback on real PostgreSQL.
- [x] Phase 35: add environment preflight and cross-platform PostgreSQL backup/restore scripts.
- [ ] Phase 35: perform a restore drill and smoke test restored data.
- [ ] Production readiness remains blocked until all P0 items in `MASTER_REQUIREMENTS_AUDIT.md` are verified.

## Final completion review — 2026-11-30
- [x] Re-opened the original user Master Prompt and compared its commercial SaaS requirements with the Phase 36–40 source.
- [x] Added `docs/FINAL_COMPLETION_AUDIT.md` with evidence-based coverage and explicit release blockers.
- [x] Added `docs/FINAL_LOCAL_RUNBOOK.md` for Windows PowerShell verification.
- [x] Recovered the Phase 18 pre-additive Prisma schema as `prisma/schema.baseline.prisma`.
- [x] Updated baseline preview generation to use the Phase 18 schema instead of the combined final schema; generation remains review-only.
- [x] Added source-guard tests for the baseline schema/preview strategy (7 focused tests pass).
- [ ] `npm ci` complete (timed out in this environment).
- [ ] Generate and review baseline SQL; check in initial migration after review.
- [ ] Fresh and existing PostgreSQL migration paths, RLS, and cross-tenant negative tests.
- [ ] Full TypeScript, unit/integration, Next.js production build and browser/device QA.
- [ ] Stripe/Cloudinary/provider sandbox validation and backup restore drill.
- [ ] Implement remaining partial Master Prompt workflows listed in `docs/FINAL_COMPLETION_AUDIT.md`.
- **Final status: NOT READY FOR PRODUCTION.** Source coverage is substantial, but several requested workflows are still partial and the required runtime infrastructure is unavailable in this workspace.
