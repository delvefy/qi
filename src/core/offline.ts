import { CONTENT } from '../content';
import { D, type Decimal } from './decimal';
import { qiPerSec } from './selectors';
import type { GameState } from './state';

export interface OfflineResult {
  state: GameState;
  gained: Decimal;
  /** Time actually credited (elapsed clamped to [0, offlineCapMs]). */
  creditedMs: number;
}

/** Credit an absence in one step: rate × min(elapsed, cap). Must agree with repeated tick(). */
export function offlineProgress(s: GameState, elapsedMs: number): OfflineResult {
  const creditedMs = Math.min(Math.max(0, elapsedMs), CONTENT.balance.offlineCapMs);
  const gained = qiPerSec(s).times(D(creditedMs).div(1000));
  return {
    gained,
    creditedMs,
    state: {
      ...s,
      qi: s.qi.plus(gained),
      totalQiEarned: s.totalQiEarned.plus(gained),
      stats: { ...s.stats, offlineMs: s.stats.offlineMs + creditedMs },
    },
  };
}
