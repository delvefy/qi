import { CONTENT } from '../content';
import type { Action } from './actions';
import { decToString } from './decimal';
import type { LogEntry, LogKey } from './log';
import { offlineProgress } from './offline';
import { nextRandom } from './rng';
import {
  breakthroughChance,
  breakthroughCost,
  canAttemptBreakthrough,
  clickValue,
  isPeak,
  isTechniqueUnlocked,
  isUpgradeUnlocked,
  nextPosition,
  techniqueById,
  techniqueCost,
  techniqueMaxAffordable,
  upgradeById,
} from './selectors';
import type { GameState } from './state';
import { tick } from './tick';

const { realms, balance } = CONTENT;

function withLog(s: GameState, now: number, key: LogKey, params: LogEntry['params'] = {}): GameState {
  const entry: LogEntry = { seq: s.logSeq, t: now, key, params };
  const log = [...s.log, entry];
  return { ...s, log: log.length > balance.logLimit ? log.slice(-balance.logLimit) : log, logSeq: s.logSeq + 1 };
}

/**
 * The game reducer. Pure: same (state, action, now) always yields the same result.
 * Invalid actions (can't afford, locked, …) return the original state object unchanged.
 */
export function apply(s: GameState, a: Action, now: number): GameState {
  const next = reduce(s, a, now);
  return next === s ? s : { ...next, lastSeen: now };
}

function reduce(s: GameState, a: Action, now: number): GameState {
  switch (a.type) {
    case 'MEDITATE': {
      const v = clickValue(s);
      return {
        ...s,
        qi: s.qi.plus(v),
        totalQiEarned: s.totalQiEarned.plus(v),
        stats: { ...s.stats, clicks: s.stats.clicks + 1, qiFromClicks: s.stats.qiFromClicks.plus(v) },
      };
    }

    case 'BUY_TECHNIQUE': {
      const t = techniqueById(a.id);
      if (!t || !isTechniqueUnlocked(s, t)) return s;
      const n = a.count === 'max' ? techniqueMaxAffordable(s, t) : a.count;
      if (n <= 0) return s;
      const cost = techniqueCost(s, t, n);
      if (cost.gt(s.qi)) return s;
      const owned = s.techniques[t.id] ?? 0;
      const bought: GameState = {
        ...s,
        qi: s.qi.minus(cost),
        techniques: { ...s.techniques, [t.id]: owned + n },
        stats: { ...s.stats, techniquesBought: s.stats.techniquesBought + n },
      };
      return owned === 0 ? withLog(bought, now, 'firstTechnique', { technique: t.name }) : bought;
    }

    case 'BUY_UPGRADE': {
      const u = upgradeById(a.id);
      if (!u || s.upgrades.includes(u.id) || !isUpgradeUnlocked(s, u) || s.qi.lt(u.cost)) return s;
      return withLog({ ...s, qi: s.qi.minus(u.cost), upgrades: [...s.upgrades, u.id] }, now, 'upgrade', {
        upgrade: u.name,
      });
    }

    case 'ATTEMPT_BREAKTHROUGH': {
      if (!canAttemptBreakthrough(s)) return s;
      const cost = breakthroughCost(s);
      const chance = breakthroughChance(s);
      const [roll, rng] = nextRandom(s.rng);
      if (roll < chance) {
        const pos = nextPosition(s)!;
        let n: GameState = {
          ...s,
          rng,
          qi: s.qi.minus(cost),
          realm: pos.realm,
          stage: pos.stage,
          failStreak: 0,
          stats: { ...s.stats, breakthroughs: s.stats.breakthroughs + 1 },
        };
        const realm = realms[pos.realm]!;
        n =
          pos.realm !== s.realm
            ? withLog(n, now, 'newRealm', { realm: realm.name })
            : withLog(n, now, 'breakthrough', { realm: realm.name, stage: realm.stages[pos.stage]! });
        return isPeak(n) ? withLog(n, now, 'peak') : n;
      }
      const lost = cost.times(balance.failCostFraction);
      return withLog(
        {
          ...s,
          rng,
          qi: s.qi.minus(lost),
          failStreak: s.failStreak + 1,
          stats: { ...s.stats, failures: s.stats.failures + 1 },
        },
        now,
        'breakthroughFail',
        { qi: decToString(lost) },
      );
    }

    case 'TICK':
      return tick(s, a.dtMs);

    case 'RETURN_FROM_SECLUSION': {
      const elapsedMs = now - s.lastSeen;
      const { state, gained, creditedMs } = offlineProgress(s, elapsedMs);
      if (creditedMs < balance.offlinePopupMinMs || gained.lte(0)) return state;
      const prev = s.pendingOffline;
      return withLog(
        {
          ...state,
          pendingOffline: {
            elapsedMs: (prev?.elapsedMs ?? 0) + elapsedMs,
            creditedMs: (prev?.creditedMs ?? 0) + creditedMs,
            gained: prev ? prev.gained.plus(gained) : gained,
          },
        },
        now,
        'seclusion',
        { duration: creditedMs, qi: decToString(gained) },
      );
    }

    case 'DISMISS_OFFLINE':
      return s.pendingOffline ? { ...s, pendingOffline: null } : s;

    case 'SET_NOTATION':
      return { ...s, settings: { ...s.settings, notation: a.notation } };

    case 'SET_MOTION':
      return { ...s, settings: { ...s.settings, motion: a.motion } };
  }
}
