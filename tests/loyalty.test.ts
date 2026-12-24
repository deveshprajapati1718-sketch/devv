import test from "node:test";
import assert from "node:assert/strict";
import { calculateLoyaltyEarn } from "../lib/loyalty";
const tiers = [{ minPoints: 0, multiplierBp: 10000, active: true }, { minPoints: 500, multiplierBp: 15000, active: true }, { minPoints: 1000, multiplierBp: 20000, active: true }];
test("base tier earns one point per configured spend unit", () => assert.deepEqual(calculateLoyaltyEarn(10000, 10000, 0, tiers), { basePoints: 1, multiplierBp: 10000, points: 1, tierMinPoints: 0 }));
test("highest eligible tier multiplier is applied", () => assert.equal(calculateLoyaltyEarn(10000, 10000, 1200, tiers).points, 2));
test("inactive tiers are ignored", () => assert.equal(calculateLoyaltyEarn(10000, 10000, 800, tiers.map(t => ({ ...t, active: t.minPoints !== 500 }))).points, 1));
