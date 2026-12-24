import test from "node:test";
import assert from "node:assert/strict";
import { can, type Role } from "../lib/permissions";
test("owner can do everything", () => assert.ok(can("OWNER", "anything:at-all")));
test("chef moves tickets but cannot take payments or edit menu", () => { assert.ok(can("CHEF", "kitchen:write")); assert.ok(!can("CHEF", "payments:write")); assert.ok(!can("CHEF", "menu:write")); });
test("cashier takes payments but cannot manage staff", () => { assert.ok(can("CASHIER", "payments:write")); assert.ok(!can("CASHIER", "staff:write")); });
test("only the owner can add staff", () => { for (const r of ["MANAGER", "CASHIER", "WAITER", "CHEF", "INVENTORY", "DELIVERY"] as Role[]) assert.ok(!can(r, "staff:write"), r); assert.ok(can("OWNER", "staff:write")); });
test("reports are limited to owner and manager", () => { for (const r of ["CASHIER", "WAITER", "CHEF", "INVENTORY", "DELIVERY"] as Role[]) assert.ok(!can(r, "reports:read"), r); assert.ok(can("MANAGER", "reports:read")); });
