import { D } from './decimal';
import { qiPerSec } from './selectors';
import type { GameState } from './state';

/** Advance the live game by dtMs. Qi/sec is constant between actions, so this is linear in dt. */
export function tick(s: GameState, dtMs: number): GameState {
  const dt = Math.max(0, dtMs);
  if (dt === 0) return s;
  const qps = qiPerSec(s);
  const gained = qps.times(D(dt).div(1000));
  return {
    ...s,
    qi: s.qi.plus(gained),
    totalQiEarned: s.totalQiEarned.plus(gained),
    stats: {
      ...s.stats,
      playMs: s.stats.playMs + dt,
      bestQiPerSec: qps.gt(s.stats.bestQiPerSec) ? qps : s.stats.bestQiPerSec,
    },
  };
}
