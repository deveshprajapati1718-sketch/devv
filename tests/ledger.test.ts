import test from "node:test";
import assert from "node:assert/strict";
import { validateJournal } from "../lib/ledger";

test("balanced journal is accepted", () => {
  assert.deepEqual(validateJournal([
    { accountCode: "1000", accountName: "Cash", debit: 12500, credit: 0 },
    { accountCode: "4000", accountName: "Sales", debit: 0, credit: 12500 },
  ]), { ok: true, debit: 12500, credit: 12500 });
});
test("unbalanced journal is rejected", () => {
  assert.equal(validateJournal([
    { accountCode: "1000", accountName: "Cash", debit: 12500, credit: 0 },
    { accountCode: "4000", accountName: "Sales", debit: 0, credit: 12400 },
  ]).ok, false);
});
test("journal needs at least two lines", () => {
  assert.equal(validateJournal([{ accountCode: "1000", accountName: "Cash", debit: 10, credit: 0 }]).ok, false);
});
test("a journal line cannot contain both debit and credit", () => {
  assert.equal(validateJournal([
    { accountCode: "1000", accountName: "Cash", debit: 10, credit: 10 },
    { accountCode: "4000", accountName: "Sales", debit: 0, credit: 20 },
  ]).ok, false);
});
test("zero-value journal lines are rejected", () => {
  assert.equal(validateJournal([
    { accountCode: "1000", accountName: "Cash", debit: 0, credit: 0 },
    { accountCode: "4000", accountName: "Sales", debit: 0, credit: 0 },
  ]).ok, false);
});
