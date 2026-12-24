# RestaurantOS public website and SaaS launch

## Public website
- `/` is the public product/marketing website.
- `/plans` reads current subscription plans and prices from the PostgreSQL `Plan` table.
- `/register` creates a restaurant owner account and a trial workspace.
- `/login` signs in restaurant staff. Chef and delivery roles are routed to their dedicated workspaces.
- `/contact` is embedded on the homepage. Website enquiries are stored in the `Lead` table and shown in Super Admin > Website leads.

## Founder contact displayed publicly
- Founder & CEO: Devesh Prajapati
- Phone / WhatsApp: +91 63673 29609
- WhatsApp uses the wa.me link in the public site.

## Website enquiry data
The public enquiry form collects name, email, phone, restaurant name (optional) and message. The API validates and stores submissions in PostgreSQL. The Super Admin dashboard reads recent leads. This implementation does not yet send automatic SMS, WhatsApp or email notifications; configure a transactional email/WhatsApp provider and credentials if push notifications are required.

## Subscription purchase path
1. Visitor opens `/plans`.
2. Visitor creates an account at `/register`.
3. Restaurant owner opens Dashboard > Billing & support.
4. Owner chooses Yearly (365 days) or Lifetime access.
5. Owner submits a UPI/bank UTR; the server records a pending manual payment request using the Plan price stored in the database.
6. Super Admin verifies the payment against the actual bank/UPI record and approves or rejects it. Approval activates access and records the payment.

Required production environment:
- `APP_URL=https://your-real-domain`
- `DATABASE_URL` using a dedicated PostgreSQL runtime role with required RLS restrictions
- `DIRECT_URL` for controlled migrations
- Strong random `AUTH_SECRET`
- `STRIPE_SECRET_KEY` (live key only after test mode verification)
- `STRIPE_WEBHOOK_SECRET` for the deployed webhook
- Configure the business UPI ID and optional QR image URL; verify UTRs manually before approval

Configure the webhook URL at:
`https://your-real-domain/api/billing/webhook`

Do not use test keys in production. Do not commit `.env` files or expose secrets in browser code.

## Database migration
Before deploying, take a verified PostgreSQL backup and apply:
`prisma/migrations/20261202_lead_phone_contact/migration.sql`
This migration adds a nullable `phone` column to the existing `Lead` table and preserves prior leads.

## Pre-launch requirements
- Configure a real domain and HTTPS.
- Apply and verify all database migrations against a backup/staging copy first.
- Configure production PostgreSQL, RLS and the official business UPI payment instructions.
- Run `npm ci`, `npx prisma generate`, `npm run build`, all test scripts and end-to-end tests.
- Test signup, manual payment submission/approval/rejection, kitchen workflow, driver workflow and contact lead in staging.
- Verify database backup and restore.
- Add legal pages (Privacy Policy, Terms of Service, Refund/Cancellation Policy) with business-accurate information before accepting public payments.
- Configure automatic email/WhatsApp lead notifications if founder wants enquiries delivered outside the Super Admin panel.

The source package is not certified production-ready until these environment-dependent checks pass.
