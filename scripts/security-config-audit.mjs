import fs from 'node:fs';
const read = (file) => fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
const next = read('next.config.mjs');
const middleware = read('middleware.ts');
const checks = [
  ['X-Frame-Options DENY', /X-Frame-Options['"],\s*value:\s*['"]DENY/.test(next)],
  ['X-Content-Type-Options nosniff', /X-Content-Type-Options['"],\s*value:\s*['"]nosniff/.test(next)],
  ['Referrer-Policy', /Referrer-Policy/.test(next)],
  ['Permissions-Policy', /Permissions-Policy/.test(next)],
  ['API same-origin defense-in-depth', /pathname\.startsWith\("\/api\/"\)/.test(middleware) && /Bad origin/.test(middleware)],
  ['Signed webhook route exceptions', /\/api\/billing\/webhook/.test(middleware) && /\/api\/public\/payments\/webhook/.test(middleware) && /integrations/.test(middleware) && /delivery/.test(middleware)],
  ['Stripe webhook signature verification', /verifyStripeSignature/.test(read('app/api/billing/webhook/route.ts')) && /verifyStripeSignature/.test(read('app/api/public/payments/webhook/route.ts'))],
  ['Delivery webhook signature verification', /verifyDeliveryWebhook/.test(read('app/api/integrations/delivery/[provider]/webhook/route.ts'))],
];
for (const [name, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
console.log('Static source checks only; they do not replace penetration testing or runtime HTTP verification.');
if (checks.some(([, ok]) => !ok)) process.exitCode = 1;
