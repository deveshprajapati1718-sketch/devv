# Phase 26 — Supplier invoice payments and outstanding balances

## Implemented in source
- Added tenant-scoped `SupplierInvoicePayment` records with additive PostgreSQL migration, amount/method checks, indexes and forced tenant RLS.
- Purchasing dashboard shows each invoice's total, paid amount, outstanding balance and derived payment state.
- Supports multiple partial payments using UPI, bank transfer, cash, cheque, card or other. Captures optional transaction reference/note and payment date.
- Invoice row is locked before payment calculation/write to serialize concurrent payments and prevent overpayment.
- Server rejects zero/negative payments, payments above the outstanding balance, unknown invoices and attempts to pay already-settled invoices.
- Audit event `purchasing.supplier_payment_recorded` captures payment ID, amount, method and remaining balance.

## Scope and limitations
- This is a manual payment ledger, not a bank/UPI gateway integration. Recording a payment does not move money.
- No GST/tax allocation, credit/debit notes, supplier statement import, bank reconciliation, payment approval workflow or automatic accounting journal is included.
- Existing supplier invoices start unpaid; no historic payments are imported.
- Amounts are stored in integer paise; UI accepts INR decimal input.

## Verification status
- Source edits and ZIP integrity checks only. Prisma validation/client generation, PostgreSQL migration/RLS/concurrency tests, TypeScript production build and browser tests have not been run in this environment.
- Apply migrations to a disposable database first, then run `npx prisma validate`, `npx prisma generate`, `npm run build`, and `npm test`.
