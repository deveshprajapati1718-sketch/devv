import test from "node:test";
import assert from "node:assert/strict";
import { isMenuItemAvailableAt } from "../lib/menu-schedule";
const w = [{ weekday: 1, startMinute: 9 * 60, endMinute: 17 * 60, active: true }];
test("no active schedule means always available", () => assert.equal(isMenuItemAvailableAt([], new Date("2026-11-30T03:30:00Z"), "Asia/Kolkata"), true));
test("schedule evaluates restaurant timezone weekday and time", () => {
  assert.equal(isMenuItemAvailableAt(w, new Date("2026-11-30T04:00:00Z"), "Asia/Kolkata"), true); // Monday 09:30
  assert.equal(isMenuItemAvailableAt(w, new Date("2026-11-30T13:00:00Z"), "Asia/Kolkata"), false); // Monday 18:30
});
test("invalid timezone is rejected", () => assert.throws(() => isMenuItemAvailableAt(w, new Date(), "Not/AZone")));
