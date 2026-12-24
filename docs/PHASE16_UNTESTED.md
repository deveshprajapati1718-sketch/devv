# Phase 16 — FEFO and branch-aware sales stock consumption

## Added
- Order completion locks ingredient rows before reading stock balances.
- Prevents completing a sale when global ingredient stock is insufficient.
- If branch inventory is initialized for an ingredient, requires and decrements the order branch balance.
- If stock batches exist for an ingredient, consumes batch quantities in FEFO order (earliest expiry first, undated batches last).
- All deductions and stock movement records occur inside the existing order-completion transaction.
- Added unit tests for FEFO allocation behavior.

## Important operating rule
For each ingredient, if branch balances are in use, create opening balances for every branch that will sell that ingredient. Existing ingredients with no branch balance records continue using the legacy restaurant-wide balance. Stock batches remain restaurant-wide in this version.

## Not verified here
- Prisma schema validation/client generation or migration.
- TypeScript compilation and Next.js production build.
- Live PostgreSQL test for concurrent stock completion, branch balance deductions and batch locking.
- Browser workflow.

Run from the `restaurantos` folder:
```bash
npm install
npx prisma validate
npx prisma generate
npm test
npm run build
```
Then apply migrations and `prisma/rls.sql` to a local PostgreSQL database and exercise order completion with: (1) no branch balances, (2) initialized branch balances, (3) FEFO batches, and (4) insufficient stock.
