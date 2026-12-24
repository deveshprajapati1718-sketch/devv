export type FefoBatch = { id: string; remaining: number };
export type FefoAllocation = { id: string; quantity: number };

/** Allocate required stock from batches already sorted by expiry (earliest first), null expiry last. */
export function planFefoConsumption(batches: FefoBatch[], required: number): FefoAllocation[] | null {
  if (!Number.isSafeInteger(required) || required < 0) return null;
  if (required === 0) return [];
  let left = required;
  const allocations: FefoAllocation[] = [];
  for (const batch of batches) {
    if (!Number.isSafeInteger(batch.remaining) || batch.remaining < 0) return null;
    if (left === 0) break;
    const take = Math.min(left, batch.remaining);
    if (take > 0) allocations.push({ id: batch.id, quantity: take });
    left -= take;
  }
  return left === 0 ? allocations : null;
}
