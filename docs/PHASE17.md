# Phase 17 — Guest online payments (Stripe Checkout)

## Implemented in source
- Public guest order form can choose pay-at-counter or online card payment.
- Online flow creates the order using server-calculated prices, taxes, service charge and discounts.
- A pending Payment record is created before requesting a Stripe Checkout Session.
- Stripe Checkout is created server-side using `STRIPE_SECRET_KEY`; no card data is handled by RestaurantOS.
- A dedicated webhook verifies the raw Stripe signature and settles only the matching pending payment.
- Webhook settlement checks the paid amount and currency against the stored order and restaurant values.
- Duplicate/replayed webhook deliveries are harmless because only PENDING payment records can be transitioned.
- Audit entries are written for successful/failed payment settlement and amount mismatches.

## Required configuration
Set:
- `STRIPE_SECRET_KEY` to a Stripe test-mode secret while developing.
- `STRIPE_WEBHOOK_SECRET` to the signing secret for `/api/public/payments/webhook`.
- `APP_URL` to the public base URL, without a trailing slash.

Configure Stripe webhook events:
- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`

The guest flow currently supports Stripe Checkout card payment. Do not enable live payments until the webhook endpoint is reachable over HTTPS and tested with Stripe test mode.

## Important behavior
- The order is created before the customer is redirected to Stripe. If Checkout creation fails, the order remains in the system and its payment record is marked FAILED; the customer sees an error and can contact the restaurant or place another order.
- Payment success does not automatically mark the kitchen order completed. It remains in the normal order workflow.
- This phase does not store or process raw card data.
- Guest online payment is not available until Stripe environment variables and webhook are configured.

## Not implemented in this phase
- Razorpay.
- Actual binary menu image uploads/cloud storage.
- Third-party delivery platform adapters.
- Automatic route/traffic-based ETA.
- Statutory payroll calculations and bank payouts.
- Advanced forecasting.

## Verification status
Source changes only. Prisma validation, migrations, type-check, unit tests, e2e, Stripe test-mode checkout, webhook delivery and browser QA have NOT been run in this environment. Do not mark this phase verified until these are completed.
