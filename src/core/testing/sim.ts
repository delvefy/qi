/**
 * Test helper: a simple greedy "player" used for determinism and balance tests.
 * Not shipped in the UI bundle.
 */
import { CONTENT } from '../../content';
import type { Action } from '../actions';
import { apply } from '../apply';
import {
  breakthroughCost,
  canAttemptBreakthrough,
  isPeak,
  isTechniqueUnlocked,
  isUpgradeUnlocked,
  qiPerSec,
  techniqueCost,
} from '../selectors';
import { newGame, type GameState } from '../state';

export interface SimOptions {
  seed: number;
  /** Total simulated time. */
  durationMs: number;
  /** Clicks per second while playing actively. */
  clicksPerSec: number;
  stepMs?: number;
}

export interface SimResult {
  state: GameState;
  actions: number;
  /** ms at which each realm index was first reached. */
  realmReachedAt: number[];
}

/** One decision for the greedy bot, or null if it wants to wait. */
export function botDecide(s: GameState): Action | null {
  if (canAttemptBreakthrough(s)) return { type: 'ATTEMPT_BREAKTHROUGH' };
  const reserve = isPeak(s) ? s.qi.times(0) : breakthroughCost(s);
  for (const u of CONTENT.upgrades)
    if (!s.upgrades.includes(u.id) && isUpgradeUnlocked(s, u) && s.qi.gte(u.cost) && reserve.times(0.5).gte(u.cost))
      return { type: 'BUY_UPGRADE', id: u.id };
  // Best Qi/sec per Qi among affordable techniques that cost < 25% of the next breakthrough.
  let best: { id: string; score: number } | null = null;
  for (const t of CONTENT.techniques) {
    if (!isTechniqueUnlocked(s, t)) continue;
    const cost = techniqueCost(s, t, 1);
    if (cost.gt(s.qi) || cost.gt(reserve.times(0.25))) continue;
    const score = t.baseProd / cost.toNumber();
    if (!best || score > best.score) best = { id: t.id, score };
  }
  return best ? { type: 'BUY_TECHNIQUE', id: best.id, count: 1 } : null;
}

export function simulate(o: SimOptions): SimResult {
  const step = o.stepMs ?? 250;
  let now = 1_700_000_000_000;
  let s = newGame(o.seed, now);
  let actions = 0;
  let clickDebt = 0;
  const realmReachedAt: number[] = [0];
  for (let t = 0; t < o.durationMs; t += step) {
    now += step;
    s = apply(s, { type: 'TICK', dtMs: step }, now);
    clickDebt += (o.clicksPerSec * step) / 1000;
    while (clickDebt >= 1) {
      s = apply(s, { type: 'MEDITATE' }, now);
      clickDebt--;
      actions++;
    }
    for (let i = 0; i < 20; i++) {
      const a = botDecide(s);
      if (!a) break;
      const before = s;
      s = apply(s, a, now);
      actions++;
      if (s === before) break;
      if (realmReachedAt[s.realm] === undefined) realmReachedAt[s.realm] = t + step;
    }
  }
  void qiPerSec;
  return { state: s, actions, realmReachedAt };
}
