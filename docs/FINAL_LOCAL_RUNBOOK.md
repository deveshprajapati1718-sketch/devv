# RestaurantOS — Final Local Verification Runbook (Windows)

Use this after extracting the project ZIP. Run PowerShell from the `restaurantos` project root.

## 1. Install and configure

```powershell
Copy-Item .env.example .env
npm ci
```

Edit `.env` with a real local PostgreSQL database. `DATABASE_URL` must use the restricted application role (not the database owner); `DIRECT_URL` must use the migration/owner role. Generate a private auth secret:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Put the generated value in `AUTH_SECRET`. Set `APP_URL` to the local app URL. Keep all secrets out of Git and screenshots.

## 2. Review database migrations — do not skip

```powershell
npm run audit:migrations
npm run db:baseline:preview
```

The baseline preview is generated from `prisma/schema.baseline.prisma` (the Phase 18 schema), not the final combined schema. Review `prisma/baseline-preview.sql`. The script intentionally does not install it as a migration or modify a database. Follow `docs/FINAL_COMPLETION_AUDIT.md` before creating `prisma/migrations/20261130_init/migration.sql` or running any migration command.

Never run `prisma migrate deploy` against a production database until both fresh-database and existing-database paths have been rehearsed on disposable copies.

## 3. Run local code checks

```powershell
npm run preflight
npx prisma validate
npx prisma generate
npx tsc --noEmit
npm test
npm run test:release
npm run audit:static
npm run audit:security
npm run build
```

`npm run release:gate` runs the local preflight, source inventories, Prisma validation, TypeScript check, tests and production build. It does not migrate or deploy.

## 4. Database and end-to-end verification

On a disposable PostgreSQL database only:

1. Apply the reviewed baseline and additive migrations using the strategy in the final audit.
2. Apply `prisma/rls.sql` after all schema migrations.
3. Create/use the restricted non-owner application role with `NOBYPASSRLS`.
4. Run `tests/rls_live.sql` and `npm run test:e2e` against the local app.
5. Test two separate restaurant tenants and prove cross-tenant reads/writes fail.
6. Exercise an order from POS/QR through kitchen, payment/refund, stock deduction and reporting; also exercise purchase receiving, invoice/payment, delivery and branch transfer flows.

## 5. External integrations and release

- Stripe: use test-mode keys and verify checkout, webhook signatures, retries, refunds and subscription lifecycle.
- Cloudinary: verify signed upload, file size/type handling and tenant folder isolation.
- Delivery: verify only a provider with approved API access; the current generic webhook is not a live Swiggy/Zomato connector.
- Backup: create a real custom-format PostgreSQL dump, run `npm run backup:verify -- <dump-path>`, then restore it into a separate empty database and validate application data.
- Browser QA: test desktop, tablet and mobile, keyboard navigation, error/empty/loading states and print receipts.

Do not mark production ready until all applicable checks pass and the results are recorded.
