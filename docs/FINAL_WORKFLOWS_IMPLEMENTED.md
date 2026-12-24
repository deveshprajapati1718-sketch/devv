# RestaurantOS — Additional Business Workflows

This update adds source-level workflows that were identified as gaps in the Phase 31–40 requirements audit. It is an additive update; it does not replace the existing POS, order, payment, purchasing, inventory, delivery, staff or tenant logic.

## Added

- **Menu configuration:** modifier groups/options, combo definitions and combo items, plus weekday/time availability windows. Modifier selections are validated and priced server-side for POS and public QR orders, with option names/prices stored as order-line snapshots. Menu schedules are now enforced in POS/public menu reads and revalidated at order creation using the restaurant IANA timezone. Active combos are now selectable in POS and QR checkout; server-side combo pricing and component snapshots are stored on the order.
- **Kitchen routing:** optionally branch-linked kitchen stations, menu-item-to-station routes, automatic order dispatch plus idempotent manual retry into kitchen tickets, priority field and ticket lifecycle (`NEW`, `PREPARING`, `DONE`). The ticket controls are exposed on Advanced Operations. Real-time push updates and branch-specific route selection remain pending.
- **Tables:** waitlist creation and seating, floor coordinates/rotation/shape, free-table combination groups, and an optional `Order.diningTableId`. POS and QR dine-in orders can attach to a table; active orders can be reassigned to a shared table within one branch. Separate checks/payments remain separate financial orders.
- **Staff scheduling:** shift records with membership/branch checks and overlapping-shift prevention.
- **CRM:** feedback records, loyalty tier definitions and campaign drafts with simple audience criteria. Active tier multipliers now affect points earned at order completion. No external email/SMS/WhatsApp messages are sent; consent, provider integration, unsubscribe and delivery tracking are still required.
- **Inventory:** reorder suggestions from ingredient reorder levels and an estimated valuation based on latest supplier quote. Valuation snapshots can be saved. Missing price quotes are valued at zero; this is an operational estimate, not audited FIFO/weighted-average accounting.
- **Accounting:** manual balanced journal posting with per-line debit/credit validation. It is not yet automatically connected to sales, refunds, purchases, payroll, payment gateways or statutory tax reporting.

## New API and UI

- `GET/POST /api/menu/advanced`
- `GET/POST /api/kitchen`
- `GET/POST /api/tables/advanced`
- `GET/POST /api/staff/shifts`
- `GET/POST /api/crm/advanced`
- `GET/POST /api/finance/ledger`
- `GET/POST /api/inventory/valuation`
- `/dashboard/advanced` — Advanced Operations workspace

## Database changes

The additive migration is `prisma/migrations/20261130_final_business_workflows/migration.sql`. It adds the supporting tables and floor-plan columns. The tenant table list in `prisma/rls.sql` has been extended for every new tenant table.

**Important:** apply this migration only after the existing database's migration history has been inspected and the missing initial baseline has been resolved on a disposable database. Re-run `prisma/rls.sql` after the new migration. Use a restricted application DB role without `BYPASSRLS`. Never run a guessed baseline against production.

## Verification state

- Source syntax transpilation: run separately and record exact result in the handoff report.
- Focused ledger unit tests: added, not run here unless the `tsx` dependency is installed.
- Prisma validation/generation, TypeScript typecheck, full unit suite, production build, PostgreSQL migration/RLS, browser QA and external provider tests: require dependencies, a real disposable PostgreSQL database, and provider credentials. They are not certified by source presence.

## Still not complete

- Active combos are included in POS/QR checkout with server-side pricing and receipt snapshots. Menu availability schedules are enforced using the restaurant timezone.
- Menu schedules are stored but not enforced by menu visibility at POS/QR endpoints.
- Kitchen dispatch is manual; automatic dispatch and real-time WebSocket/SSE updates are not implemented.
- Active dine-in orders can be assigned to a shared table, but orders/payments are not consolidated into one financial check.
- Marketing campaign sending, customer consent/unsubscribe and delivery reports are not implemented.
- Loyalty tier multipliers now affect points earned on completion; redemption benefits and tier-specific redemption rules remain incomplete.
- Inventory valuation requires proper batch-level acquisition cost and a chosen costing method before it can be used for financial statements.
- Accounting journals are manual; automated subledger integration, tax, bank/gateway reconciliation and statutory reports remain pending.
- Third-party delivery partner outbound integration, Razorpay, complete subscription lifecycle, advanced employee-specific surfaces and full accessibility/browser review remain external or separate release tasks.
