export type LoyaltyTierRule = { minPoints: number; multiplierBp: number; active: boolean };

/** Tier is selected from the customer's balance before this order earns points. */
export function calculateLoyaltyEarn(totalMinor: number, pointsPerMinor: number, currentPoints: number, tiers: LoyaltyTierRule[]) {
  const basePoints = Math.floor(totalMinor / Math.max(pointsPerMinor, 1));
  const tier = tiers.filter((t) => t.active && t.minPoints <= currentPoints).sort((a, b) => b.minPoints - a.minPoints)[0];
  const multiplierBp = tier?.multiplierBp ?? 10000;
  return { basePoints, multiplierBp, points: Math.floor((basePoints * multiplierBp) / 10000), tierMinPoints: tier?.minPoints ?? 0 };
}
