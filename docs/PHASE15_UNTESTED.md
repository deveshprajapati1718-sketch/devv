# Phase 15 — verification status

This phase adds schema fields/models, API routes and UI for menu metadata, stock batches/expiry, branch inventory transfers, staff leave/payroll records, delivery ETA and a dashboard dark-mode toggle.

## Not verified in this environment
- Prisma schema validation/client generation and migration generation.
- PostgreSQL migration and RLS policy application for the five new tenant models.
- TypeScript compilation and Next.js production build.
- API workflows against a live database.
- Browser visual QA for the new screens and dark theme.

## Important constraints
- Menu image is an externally hosted URL, not file upload.
- Branch inventory balances must be initialized before transfers; legacy ingredient stock is restaurant-wide.
- Stock batches are recorded and add to restaurant-wide stock, but sales do not yet consume batches by FEFO.
- Payroll is a manual record and mark-paid workflow, not payroll calculation or payment processing.
- Delivery ETA is manually entered.
- Online guest payments and third-party delivery APIs remain outstanding.

Run `npx prisma validate`, `npx prisma generate`, create a migration with `npx prisma migrate dev --name phase15_operations`, apply `prisma/rls.sql`, then run `npm run build`, `npm test` and `npm run test:e2e`.
