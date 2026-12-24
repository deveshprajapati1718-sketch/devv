import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const checks = [];
const exists = (p) => fs.existsSync(path.join(root, p));
const read = (p) => exists(p) ? fs.readFileSync(path.join(root, p), 'utf8') : '';
const add = (area, item, ok, note) => checks.push({ area, item, status: ok ? 'PRESENT_IN_SOURCE' : 'NOT_FOUND_IN_EXPECTED_LOCATION', note });

const requiredFiles = [
  ['Public website', 'app/page.tsx'], ['Authentication', 'app/login/page.tsx'],
  ['Registration', 'app/register/page.tsx'], ['Owner dashboard', 'app/dashboard/page.tsx'],
  ['POS', 'app/dashboard/pos/page.tsx'], ['Menu management', 'app/dashboard/menu/page.tsx'],
  ['Guest QR ordering', 'app/r/[slug]/page.tsx'], ['Guest tracking', 'app/r/[slug]/track/page.tsx'],
  ['Kitchen display', 'app/dashboard/kitchen/page.tsx'], ['Tables/reservations', 'app/dashboard/tables/page.tsx'],
  ['Inventory', 'app/dashboard/inventory/page.tsx'], ['Purchasing', 'app/dashboard/purchasing/page.tsx'],
  ['Staff', 'app/dashboard/staff/page.tsx'], ['Customers/CRM', 'app/dashboard/customers/page.tsx'],
  ['Finance', 'app/dashboard/finance/page.tsx'], ['Insights', 'app/dashboard/insights/page.tsx'],
  ['Delivery', 'app/dashboard/delivery/page.tsx'], ['Branches', 'app/dashboard/branches/page.tsx'],
  ['Super Admin', 'app/admin/page.tsx'], ['Billing', 'app/dashboard/billing/page.tsx'],
  ['Reports', 'app/dashboard/reports/page.tsx'], ['Audit history', 'app/dashboard/audit/page.tsx'],
  ['Operations checklist', 'app/dashboard/operations/page.tsx'], ['Advanced workflows', 'app/dashboard/advanced/page.tsx'], ['Kitchen station API', 'app/api/kitchen/route.ts'], ['Menu configuration API', 'app/api/menu/advanced/route.ts'], ['Staff shift API', 'app/api/staff/shifts/route.ts'], ['CRM campaign API', 'app/api/crm/advanced/route.ts'], ['Accounting ledger API', 'app/api/finance/ledger/route.ts'], ['Database schema', 'prisma/schema.prisma'],
  ['RLS policies', 'prisma/rls.sql'], ['Deployment guide', 'docs/DEPLOYMENT.md'],
  ['Test guide', 'docs/TESTING.md'], ['CI workflow', '.github/workflows/ci.yml'],
];
for (const [area, file] of requiredFiles) add(area, file, exists(file), 'File presence only; does not prove workflow correctness.');

const schema = read('prisma/schema.prisma');
const modelChecks = [
  ['Tenant/user foundation', /model User\b/.test(schema) && /model Restaurant\b/.test(schema) && /model Membership\b/.test(schema)],
  ['Branch support', /model Branch\b/.test(schema)],
  ['Menu/order/payment', /model MenuItem\b/.test(schema) && /model Order\b/.test(schema) && /model Payment\b/.test(schema)],
  ['Inventory/recipes/batches', /model Ingredient\b/.test(schema) && /model RecipeLine\b/.test(schema) && /model StockBatch\b/.test(schema)],
  ['Purchasing/invoices/payments', /model PurchaseOrder\b/.test(schema) && /model SupplierInvoice\b/.test(schema) && /model SupplierInvoicePayment\b/.test(schema)],
  ['Staff/attendance/payroll', /model Attendance\b/.test(schema) && /model EmployeeLeave\b/.test(schema) && /model PayrollRecord\b/.test(schema)],
  ['CRM/loyalty', /model Customer\b/.test(schema) && /model LoyaltyTransaction\b/.test(schema)],
  ['Menu modifiers and combos', /model MenuModifierGroup\b/.test(schema) && /model MenuModifierOption\b/.test(schema) && /model MenuCombo\b/.test(schema)],
  ['Kitchen stations and tickets', /model KitchenStation\b/.test(schema) && /model KitchenTicket\b/.test(schema) && /model KitchenRoute\b/.test(schema)],
  ['Waitlist and floor combinations', /model TableWaitlistEntry\b/.test(schema) && /model TableCombination\b/.test(schema)],
  ['Staff scheduling', /model StaffShift\b/.test(schema)],
  ['CRM feedback and campaigns', /model CustomerFeedback\b/.test(schema) && /model MarketingCampaign\b/.test(schema) && /model LoyaltyTier\b/.test(schema)],
  ['Inventory valuation and accounting ledger', /model InventoryValuationSnapshot\b/.test(schema) && /model LedgerEntry\b/.test(schema)],
  ['Delivery/audit', /model DeliveryAttempt\b/.test(schema) && /model DeliveryProviderEvent\b/.test(schema) && /model AuditLog\b/.test(schema)],
  ['Platform support', /model SupportTicket\b/.test(schema) && /model SupportAccess\b/.test(schema) && /model PlatformAudit\b/.test(schema)],
];
for (const [label, ok] of modelChecks) add('Database models', label, ok, 'Model presence only; relations, constraints, RLS and migrations still require database validation.');

const packageJson = JSON.parse(read('package.json') || '{}');
packageJson.scripts ??= {};
packageJson.scripts['audit:static'] = 'node scripts/phase31-audit.mjs';
fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify(packageJson, null, 2) + '\n');

const missing = checks.filter((x) => x.status !== 'PRESENT_IN_SOURCE');
const summary = {
  generatedAt: new Date().toISOString(),
  totalChecks: checks.length,
  presentInSource: checks.length - missing.length,
  notFound: missing.length,
  warning: 'Static inventory only. It is not a type check, test run, database migration check, security audit, or production certification.',
  checks,
};
console.log(JSON.stringify(summary, null, 2));
if (missing.length) process.exitCode = 1;
