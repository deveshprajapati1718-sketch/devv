import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
test('manual yearly and lifetime payment flow is present and uses server-side plan pricing', () => {
  const api = read('app/api/billing/manual-payment/route.ts');
  const admin = read('app/api/admin/route.ts');
  const schema = read('prisma/schema.prisma');
  assert.match(api, /priceYearly/);
  assert.match(api, /priceLifetime/);
  assert.match(api, /YEARLY.*LIFETIME/);
  assert.match(admin, /manualPayment/);
  assert.match(admin, /tx\.restaurant\.update/);
  assert.match(schema, /priceLifetime Int/);
  assert.match(schema, /model ManualPaymentRequest/);
  assert.ok(existsSync(new URL('../prisma/migrations/20261202_yearly_lifetime_manual_payments/migration.sql', import.meta.url)));
});
test('public pricing removes monthly selection and describes restaurant value', () => {
  const plans = read('app/plans/page.tsx');
  assert.match(plans, /Yearly · 365 days/);
  assert.match(plans, /Lifetime · one-time/);
  assert.match(plans, /Kitchen workflow/);
  assert.doesNotMatch(plans, /\/ month/);
});
