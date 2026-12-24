# RestaurantOS
Multi-tenant restaurant SaaS (Next.js 14, Prisma, PostgreSQL). Status and phases: `docs/BLUEPRINT.md`. Setup: `docs/SETUP.md`. Payments: `docs/PAYMENTS.md`. Deploy: `docs/DEPLOYMENT.md`. Tests: `docs/TESTING.md`. Phase 31 requirements audit: `docs/MASTER_REQUIREMENTS_AUDIT.md`. Static source inventory: `npm run audit:static`. Final requirements audit: `docs/FINAL_COMPLETION_AUDIT.md`. Windows verification steps: `docs/FINAL_LOCAL_RUNBOOK.md`. The Phase 18 schema snapshot in `prisma/schema.baseline.prisma` is used only to generate a review-only initial migration preview; never apply it without reviewing and testing fresh and existing database paths.
Local demo logins (after `SEED_DEMO=true npm run db:seed`): owner@demo.local / Demo@12345678, and the Super Admin from your `.env` (`SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD`). Local development only.
Guest ordering: `/r/<restaurant-slug>?table=<label>`. Super Admin: `/admin`.


## Final business workflows update

See [`docs/FINAL_WORKFLOWS_IMPLEMENTED.md`](docs/FINAL_WORKFLOWS_IMPLEMENTED.md) for the additional menu configuration, kitchen routing, waitlist/floor plan, staff scheduling, CRM, inventory valuation and manual accounting workflows, plus explicit limitations and migration cautions.
