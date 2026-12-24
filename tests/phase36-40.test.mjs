import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('migration audit is read-only and explicitly reports missing baseline', () => {
  const source = read('scripts/migration-audit.mjs');
  assert.match(source, /initialBaselineDetected/);
  assert.match(source, /BLOCKED_NO_BASELINE/);
  assert.doesNotMatch(source, /writeFileSync|spawnSync/);
});

test('backup verifier inspects archive without restoring it', () => {
  const source = read('scripts/verify-backup.mjs');
  assert.match(source, /pg_restore.*--list/s);
  assert.match(source, /sha256/);
  assert.doesNotMatch(source, /'--clean'|'--dbname'/);
});

test('signed webhook routes are excluded from browser-origin CSRF check', () => {
  const source = read('middleware.ts');
  assert.match(source, /api\/billing\/webhook/);
  assert.match(source, /api\/public\/payments\/webhook/);
  assert.match(source, /api\\\/integrations\\\/delivery/);
  assert.match(source, /!signedWebhook/);
});

test('readiness endpoint returns only a boolean and checks database', () => {
  const source = read('app/api/ready/route.ts');
  assert.match(source, /prisma\.\$queryRaw`SELECT 1`/);
  assert.match(source, /ready: false/);
  assert.doesNotMatch(source, /DATABASE_URL|AUTH_SECRET.*json/);
});

test('release gate does not run database migrations or deploy', () => {
  const source = read('scripts/release-gate.mjs');
  assert.match(source, /Prisma schema validation/);
  assert.match(source, /Production build/);
  assert.doesNotMatch(source, /migrate deploy|migrate dev|db:rls/);
});

test('baseline schema is the Phase 18 pre-additive schema, not the current final schema', () => {
  const baseline = read('prisma/schema.baseline.prisma');
  const current = read('prisma/schema.prisma');
  assert.match(baseline, /directUrl\s*=\s*env\("DIRECT_URL"\)/);
  assert.match(baseline, /model Supplier \{/);
  assert.doesNotMatch(baseline, /model DeliveryProviderEvent \{/);
  assert.doesNotMatch(baseline, /model DeliveryAttempt \{/);
  assert.doesNotMatch(baseline, /model InventoryWaste \{/);
  assert.doesNotMatch(baseline, /model SupplierPriceQuote \{/);
  assert.match(current, /model DeliveryProviderEvent \{/);
  assert.match(current, /model InventoryWaste \{/);
});

test('baseline preview is generated from the pre-additive schema and never applies it', () => {
  const source = read('scripts/prepare-baseline-preview.mjs');
  assert.match(source, /schema\.baseline\.prisma/);
  assert.match(source, /baseline-preview\.sql/);
  assert.match(source, /migrate', 'diff/);
  assert.doesNotMatch(source, /migrate', 'deploy|migrate', 'resolve|db:rls/);
});
