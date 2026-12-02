import { D, Decimal, ZERO } from './decimal';

/**
 * Total cost of buying `count` levels of a geometric-cost item that already has `owned` levels.
 *   cost(k) = base × r^k  →  Σ_{k=owned}^{owned+count-1} = base × r^owned × (r^count − 1) / (r − 1)
 */
export function geometricCost(base: number, r: number, owned: number, count: number): Decimal {
  if (count <= 0) return ZERO;
  const first = D(base).times(Decimal.pow(r, owned));
  if (count === 1) return first;
  return first.times(Decimal.pow(r, count).minus(1)).div(r - 1);
}

/** Largest n such that geometricCost(base, r, owned, n) <= budget. */
export function maxAffordable(base: number, r: number, owned: number, budget: Decimal): number {
  const first = D(base).times(Decimal.pow(r, owned));
  if (budget.lt(first)) return 0;
  // n = floor(log_r(budget × (r−1) / first + 1))
  const ratio = budget.times(r - 1).div(first).plus(1);
  let n = Math.max(0, Math.floor(ratio.log10() / Math.log10(r)));
  // Correct floating error at the boundary.
  while (n > 0 && geometricCost(base, r, owned, n).gt(budget)) n--;
  while (geometricCost(base, r, owned, n + 1).lte(budget)) n++;
  return n;
}

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
