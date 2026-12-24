import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const permissions = readFileSync(new URL('../lib/permissions.ts', import.meta.url), 'utf8');
const kitchenApi = readFileSync(new URL('../app/api/kitchen/route.ts', import.meta.url), 'utf8');
const kitchenPage = readFileSync(new URL('../app/kitchen/page.tsx', import.meta.url), 'utf8');
const deliveryApi = readFileSync(new URL('../app/api/delivery/route.ts', import.meta.url), 'utf8');

test('chef role has kitchen-only permissions', () => {
  const chef = permissions.match(/CHEF:\s*\[([^\]]+)\]/)?.[1] ?? '';
  assert.match(chef, /kitchen:read/);
  assert.match(chef, /kitchen:write/);
  assert.doesNotMatch(chef, /orders:read|inventory:read|payments:write|reports:read/);
});

test('delivery role has delivery-only permissions', () => {
  const driver = permissions.match(/DELIVERY:\s*\[([^\]]+)\]/)?.[1] ?? '';
  assert.match(driver, /delivery:read/);
  assert.match(driver, /delivery:write/);
  assert.doesNotMatch(driver, /orders:read|inventory:read|payments:write|reports:read/);
});

test('kitchen endpoint returns only preparation fields', () => {
  assert.match(kitchenApi, /requirePerm\("kitchen:read"\)/);
  assert.match(kitchenApi, /items:\s*\{\s*select:\s*\{\s*id:\s*true,\s*name:\s*true,\s*qty:\s*true/);
  assert.doesNotMatch(kitchenApi, /payments:|customer:|total:|subtotal:|discount:/);
  assert.match(kitchenPage, /fetch\("\/api\/kitchen"/);
});

test('chef cannot configure or dispatch kitchen stations', () => {
  assert.match(kitchenApi, /d\.kind === "ticket" \? "kitchen:write" : "orders:write"/);
});

test('driver delivery list is restricted to assigned orders and omits financial fields', () => {
  assert.match(deliveryApi, /requirePerm\("delivery:read"\)/);
  assert.match(deliveryApi, /managerView \? \{ deliveryFee: true, total: true, driverId: true \} : \{\}/);
  assert.match(deliveryApi, /managerView \? \{\} : \{ driverId: s\.uid \}/);
});
