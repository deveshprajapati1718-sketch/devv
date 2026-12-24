/** Pure integer-paise helpers shared by supplier invoice/payment workflows. */
function assertNonNegativeSafeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) throw new RangeError(`${label} must be a non-negative safe integer`);
}

export function outstandingBalancePaise(invoiceTotalPaise: number, paidSoFarPaise: number): number {
  assertNonNegativeSafeInteger(invoiceTotalPaise, "Invoice total");
  assertNonNegativeSafeInteger(paidSoFarPaise, "Paid amount");
  return Math.max(0, invoiceTotalPaise - paidSoFarPaise);
}

export function supplierInvoicePaymentStatus(invoiceTotalPaise: number, paidAfterPaymentPaise: number): "UNPAID" | "PARTIALLY_PAID" | "PAID" {
  assertNonNegativeSafeInteger(invoiceTotalPaise, "Invoice total");
  assertNonNegativeSafeInteger(paidAfterPaymentPaise, "Paid amount");
  if (paidAfterPaymentPaise === 0) return "UNPAID";
  if (paidAfterPaymentPaise >= invoiceTotalPaise) return "PAID";
  return "PARTIALLY_PAID";
}

export function assertPaymentWithinBalance(amountPaise: number, balancePaise: number): void {
  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) throw new RangeError("Payment amount must be a positive safe integer");
  assertNonNegativeSafeInteger(balancePaise, "Outstanding balance");
  if (amountPaise > balancePaise) throw new RangeError("Payment exceeds the outstanding balance");
}
