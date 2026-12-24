import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "fs";
// Fails if someone adds a model with a restaurantId column but forgets to protect it with row-level security.
const PLATFORM_TABLES = ["Membership", "PlatformAudit", "PlatformPayment", "Subscription", "SupportAccess", "SupportTicket"]; // intentionally not RLS (webhooks / Super Admin); enforced in app code
test("every tenant table is covered by prisma/rls.sql", () => {
  const schema = readFileSync("prisma/schema.prisma", "utf8");
  const tenant = [...schema.matchAll(/model (\w+) \{([\s\S]*?)\n\}/g)].filter((m) => /^\s*restaurantId\b/m.test(m[2])).map((m) => m[1]).filter((n) => !PLATFORM_TABLES.includes(n));
  const rls = readFileSync("prisma/rls.sql", "utf8").match(/ARRAY\[([\s\S]*?)\]/)![1].match(/'(\w+)'/g)!.map((x) => x.replaceAll("'", ""));
  assert.deepEqual(tenant.filter((t) => !rls.includes(t)), [], "tenant tables missing RLS");
  assert.deepEqual(rls.filter((t) => !tenant.includes(t)), [], "rls.sql lists unknown tables");
});
