# Phase 34 — Supplier payment calculation tests

- Added pure integer-paise helpers for outstanding supplier invoice balance, payment status and payment-within-balance validation.
- Integrated those helpers into the supplier payment API while retaining the existing invoice row lock and transaction.
- Added unit tests for partial/full/overpaid balances, zero/negative payments and unsafe integer values.

## Verification

Tests were added but not executed because dependencies could not be installed in this environment. The API still requires real PostgreSQL concurrency testing.
