# Testing
Automated: `npm test` (role permissions, Stripe signature verification, RLS table coverage). CI (`.github/workflows/ci.yml`) also runs prisma generate, typecheck, migrations, `prisma/rls.sql`, `tests/rls_live.sql` and a build against Postgres.
Local DB: `docker compose up -d` (creates the least-privilege `restaurantos_app` role), then see SETUP.md. Isolation check on a migrated DB: `psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f tests/rls_live.sql` (rolls back; prints PASS). Typecheck: `npx tsc --noEmit`.
Manual end-to-end checklist (needs a running database, see SETUP.md):
1. Register restaurant A and B in two browsers. Add menu items in A. Confirm B's POS/menu is empty.
2. A: add a table, open `/r/<slug>?table=T1` (QR on Tables page), order as a guest, watch it appear in Kitchen, advance it, watch the tracking page update.
3. Tenant isolation: in psql as the app role, `SELECT count(*) FROM "Order";` with no `app.tenant_id` must return 0.
4. Ingredients + recipe + received purchase order; complete an order; stock must drop once (double-click the button).
5. Role limits: add a chef; confirm payments, reports and staff pages are refused.
6. Super Admin: suspend A; A's next action must fail immediately. Request support access; approve as A's owner; view summary; confirm both audit logs.
7. Stripe test card 4242 4242 4242 4242 via Checkout; confirm status becomes active only after the webhook.

## End-to-end test (85 checks)
`tests/e2e.py` drives a running app over HTTP: two restaurants, tenant isolation, menu, orders and status rules, stock deduction exactly once, purchasing, loyalty, payments, finance/COGS, role limits, guest QR ordering and tracking, delivery fees, coupons, tax and service charge, split payments, refunds, cash-register shifts, receipt data, menu CSV import/export, plan limits, trial lapse and suspension.
Needs a migrated + seeded DB and the app running as the restricted role (so RLS is enforced):
`BASE=http://localhost:3000 DIRECT_URL=<owner url> npm run test:e2e` (it waits out the sign-up rate limit if needed).
