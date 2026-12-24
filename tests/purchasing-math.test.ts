import test from "node:test";
import assert from "node:assert/strict";
import { assertPaymentWithinBalance, outstandingBalancePaise, supplierInvoicePaymentStatus } from "../lib/purchasing-math";

test("outstanding balance uses integer paise and never becomes negative", () => {
  assert.equal(outstandingBalancePaise(10_000, 2_500), 7_500);
  assert.equal(outstandingBalancePaise(10_000, 10_000), 0);
  assert.equal(outstandingBalancePaise(10_000, 12_000), 0);
});

test("payment status follows paid amount", () => {
  assert.equal(supplierInvoicePaymentStatus(10_000, 0), "UNPAID");
  assert.equal(supplierInvoicePaymentStatus(10_000, 1), "PARTIALLY_PAID");
  assert.equal(supplierInvoicePaymentStatus(10_000, 10_000), "PAID");
  assert.equal(supplierInvoicePaymentStatus(10_000, 11_000), "PAID");
});

test("payment validation rejects zero, negative, unsafe and over-balance values", () => {
  assert.doesNotThrow(() => assertPaymentWithinBalance(1, 1));
  assert.throws(() => assertPaymentWithinBalance(0, 100));
  assert.throws(() => assertPaymentWithinBalance(-1, 100));
  assert.throws(() => assertPaymentWithinBalance(101, 100));
  assert.throws(() => outstandingBalancePaise(Number.MAX_SAFE_INTEGER + 1, 0));
});
