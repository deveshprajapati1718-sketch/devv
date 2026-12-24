# Phase 19 — Delivery provider webhook framework

## Implemented in source
- Added provider-neutral webhook ingress at `POST /api/integrations/delivery/{provider}/webhook`.
- Supports signed `PICKED_UP`, `DELIVERED`, and `FAILED` delivery events.
- Verifies `x-delivery-signature: sha256=<hex>` using HMAC-SHA256 over the exact raw request body.
- Requires the shared server-side `DELIVERY_WEBHOOK_SECRET`; no secret is sent to the browser.
- Event inbox is tenant-scoped and idempotent on `(restaurantId, provider, providerEventId)`.
- Delivery state transitions are constrained: ASSIGNED → OUT_FOR_DELIVERY → DELIVERED/FAILED.
- A DELIVERED event completes the order and calls the existing stock/loyalty completion effects in the same transaction.
- Provider events are audited; duplicate webhook deliveries return `{ ok: true, duplicate: true }`.
- FAILED deliveries can be reassigned by staff from the Delivery dashboard.

## Configuration
Set `DELIVERY_WEBHOOK_SECRET` to a long random secret shared with your provider-side integration/middleware. Use a different secret in production and staging. Do not commit it or expose it as a `NEXT_PUBLIC_` variable.

Apply the additive database migration before deploying the new code:

```bash
npx prisma migrate deploy
npx prisma generate
```

If this repository's existing database was created with `prisma db push` and has no migration history, follow the project's database baseline procedure first; do not blindly run `migrate deploy` against an unbaselined database. Apply the equivalent SQL in `prisma/migrations/20261130_phase19_delivery_provider_events/migration.sql` using the migration owner connection if needed.

## Webhook contract
Endpoint example:

```text
POST https://YOUR_HOST/api/integrations/delivery/sandbox/webhook
Content-Type: application/json
X-Delivery-Signature: sha256=<HMAC-SHA256-hex>
```

Exact raw JSON body to sign:

```json
{
  "eventId": "evt_10001",
  "restaurantId": "YOUR_RESTAURANT_ID",
  "orderId": "YOUR_INTERNAL_ORDER_ID",
  "status": "PICKED_UP",
  "occurredAt": "2026-11-30T12:30:00.000Z"
}
```

Allowed statuses: `PICKED_UP`, `DELIVERED`, `FAILED`. The provider must send the internal order ID and restaurant ID through a trusted server-side mapping. Never expose internal IDs or the signing secret in a public customer page. The same event ID can be retried safely; the event is processed once.

## Important scope boundary
This is an integration foundation, not a live Swiggy, Zomato, Uber Eats, or DoorDash integration. Actual connectors require provider approval, API documentation, credentials, sandbox access, order mapping, and certification. No outbound order publishing, menu sync, cancellation sync, rider assignment API, or live ETA API is claimed in this phase. A provider adapter can be added when its official API contract and credentials are available.

## Verification status
Source and ZIP integrity checks only. The Prisma migration, generated Prisma client, TypeScript build, database/RLS behavior, signed webhook round-trip, duplicate delivery, and browser workflow have NOT been run in this environment. Configure a non-production database and secret, apply the migration, and run the project's build and tests before production deployment.
