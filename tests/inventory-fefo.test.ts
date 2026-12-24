import test from "node:test";
import assert from "node:assert/strict";
import { planFefoConsumption } from "../lib/inventory-fefo";

test("FEFO consumes earliest batches first", () => {
  assert.deepEqual(planFefoConsumption([{ id: "expired-soon", remaining: 3 }, { id: "later", remaining: 8 }], 5), [
    { id: "expired-soon", quantity: 3 }, { id: "later", quantity: 2 }
  ]);
});
test("FEFO refuses insufficient batch stock", () => assert.equal(planFefoConsumption([{ id: "a", remaining: 2 }], 3), null));
test("FEFO supports zero and rejects invalid quantities", () => {
  assert.deepEqual(planFefoConsumption([{ id: "a", remaining: 2 }], 0), []);
  assert.equal(planFefoConsumption([{ id: "a", remaining: 2 }], -1), null);
  assert.equal(planFefoConsumption([{ id: "a", remaining: -1 }], 1), null);
});
