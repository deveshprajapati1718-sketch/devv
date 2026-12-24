# RestaurantOS: yearly/lifetime billing and customer value proposition

## Customer promise
RestaurantOS is positioned as a connected restaurant operations workspace, not merely a website builder. The public value proposition should explain the workflows it brings together: branded menu/online presence, QR ordering, POS and billing, kitchen queue, assigned delivery workspace, inventory/purchasing, staff roles and business reports. Avoid claiming integrations or outcomes that have not been tested in production.

## Pricing model in this release
- Monthly plan selection is removed from the public plans and owner billing screens.
- Yearly access is a one-time payment for 365 days from admin approval.
- Lifetime access is a one-time payment with no recurring renewal date. Define lifetime/service availability, hosting, third-party costs, support scope, termination and data export in the published Terms before selling it.
- Prices are stored in the Plan table in minor currency units and edited by Super Admin. `priceLifetime = 0` means lifetime is not currently offered for that plan.

## Manual payment review
1. Owner chooses a plan and YEARLY or LIFETIME from Billing & Support.
2. Owner pays using the published business UPI ID / QR and submits the UTR/reference number.
3. The server creates a PENDING ManualPaymentRequest using the price from the database, not a client-supplied amount.
4. Super Admin independently checks the actual bank/UPI statement and chooses Verify & activate or Reject.
5. Approval marks the request APPROVED, creates a payment ledger record, activates the subscription and restaurant. YEARLY gets a 365-day end date; LIFETIME has no end date.
6. Duplicate UTRs are rejected by a unique database constraint. Do not activate from a screenshot or customer claim alone.

The current implementation records UTR and optional note; it does not upload/store payment screenshots. Add a private, access-controlled file upload only if required later. Never request or store UPI PIN, OTP, card CVV or banking passwords.

## Data retention and expiry policy
The current release does not automatically delete restaurant data when a subscription expires. Yearly expiry timestamps are recorded. Before commercial launch, implement and test a scheduled expiry/grace workflow: notify before expiry, offer a clearly disclosed grace period, then move the account to restricted/read-only mode while preserving data for a published retention period. Do not describe the grace/read-only automation as active until that workflow and all API authorization checks are implemented and tested.

## Admin responsibilities
- Set yearly and lifetime prices in Admin > Yearly & lifetime pricing.
- Configure `NEXT_PUBLIC_PAYMENT_UPI_ID` and optional `NEXT_PUBLIC_PAYMENT_QR_IMAGE_URL` in the deployment environment.
- Verify each UTR against the actual receiving bank/UPI account before approval.
- Publish Terms, Privacy, Refund/Cancellation and data retention/export policies before accepting real payments.
- Keep database backups and test restore procedures.

## Validation before launch
- Apply this additive migration only after reviewing all earlier pending migrations against the existing database.
- Run Prisma generate/validate, TypeScript build, migration status, RLS tests and full manual-payment approval/rejection tests.
- Test yearly expiry, lifetime no-expiry, duplicate UTR, wrong/unauthorized admin, and data preservation.
- Test tenant isolation with at least two separate restaurant accounts.
- A demo should use clearly labelled sample data and never expose another customer's real data.
