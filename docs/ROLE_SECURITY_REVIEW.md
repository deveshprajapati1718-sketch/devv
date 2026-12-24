# Role access review — 2026-12-02

## Changes in this review

- CHEF no longer receives `orders:read` or `inventory:read`.
- DELIVERY no longer receives `orders:read`.
- CHEF uses the dedicated `kitchen:read` permission and the `/api/kitchen` read endpoint.
- The kitchen read endpoint returns only order number, order type/status, created time, kitchen note, and item name/quantity. It does not return customer, payment, price, discount, or total fields.
- CHEF can update existing kitchen ticket progress, but cannot create stations, change menu-to-station routing, or dispatch tickets. Those configuration/dispatch actions require `orders:write` (OWNER/MANAGER).
- DELIVERY uses `delivery:read` and sees only orders assigned to their own user ID. Driver responses omit delivery fee, order total, and driver ID. Manager/owner delivery views retain operational assignment fields.
- Kitchen and delivery role-isolation regression checks are in `tests/role-isolation.test.mjs`.

## Verification performed

- `node --test tests/role-isolation.test.mjs`: 5/5 passed.
- `node --test tests/final-workflows.test.mjs`: 5/5 passed.

These are source-level regression tests. A production build, TypeScript compile, authenticated API integration test, database/RLS test, and browser test have not been run in this environment. Do not treat this review as production security certification.
