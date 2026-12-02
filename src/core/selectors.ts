import { CONTENT, type Realm, type Technique, type Unlock, type Upgrade } from '../content';
import { D, Decimal, ZERO } from './decimal';
import { clamp, geometricCost, maxAffordable } from './formulas';
import type { GameState } from './state';

const { realms, techniques, upgrades, balance } = CONTENT;

// ---------- Cultivation position ----------

export const currentRealm = (s: GameState): Realm => realms[s.realm]!;

/** Absolute position along the whole path (0 = Qi Condensation stage 0). */
export function positionIndex(realm: number, stage: number): number {
  let idx = 0;
  for (let i = 0; i < realm; i++) idx += realms[i]!.stages.length;
  return idx + stage;
}

export function unlockIndex(u: Unlock): number {
  const r = realms.findIndex((x) => x.id === u.realm);
  return positionIndex(r, u.stage);
}

export const isReached = (s: GameState, u: Unlock): boolean => positionIndex(s.realm, s.stage) >= unlockIndex(u);

export const totalStages = (): number => positionIndex(realms.length - 1, realms.at(-1)!.stages.length - 1) + 1;

/** True when standing at the final stage of the final realm. */
export const isPeak = (s: GameState): boolean =>
  s.realm === realms.length - 1 && s.stage === realms[s.realm]!.stages.length - 1;

export const stageName = (s: GameState): string => currentRealm(s).stages[s.stage]!;

// ---------- Multipliers ----------

const ownedUpgrades = (s: GameState): Upgrade[] => upgrades.filter((u) => s.upgrades.includes(u.id));

export function realmMult(s: GameState): number {
  const r = currentRealm(s);
  return r.mult * (1 + r.stageBonus * s.stage);
}

export function globalMult(s: GameState): number {
  let m = 1;
  for (const u of ownedUpgrades(s)) if (u.effect.type === 'globalMult') m *= u.effect.mult;
  return m;
}

export function techniqueMult(s: GameState, id: string): number {
  let m = 1;
  for (const u of ownedUpgrades(s))
    if (u.effect.type === 'techniqueMult' && u.effect.technique === id) m *= u.effect.mult;
  return m;
}

export function clickMult(s: GameState): number {
  let m = 1;
  for (const u of ownedUpgrades(s)) if (u.effect.type === 'clickMult') m *= u.effect.mult;
  return m;
}

export function clickQpsShare(s: GameState): number {
  let share = balance.clickQpsShare;
  for (const u of ownedUpgrades(s)) if (u.effect.type === 'clickQpsShare') share += u.effect.add;
  return share;
}

// ---------- Production ----------

/** Qi/sec contributed by one technique (all multipliers applied). */
export function techniqueQps(s: GameState, t: Technique): Decimal {
  const owned = s.techniques[t.id] ?? 0;
  if (owned === 0) return ZERO;
  return D(t.baseProd * owned * techniqueMult(s, t.id) * globalMult(s) * realmMult(s));
}

export function qiPerSec(s: GameState): Decimal {
  let total = ZERO;
  for (const t of techniques) total = total.plus(techniqueQps(s, t));
  return total;
}

/** Qi gained from one Meditate click. */
export function clickValue(s: GameState): Decimal {
  return D(balance.clickBase * realmMult(s))
    .plus(qiPerSec(s).times(clickQpsShare(s)))
    .times(clickMult(s));
}

// ---------- Techniques & upgrades ----------

export const techniqueById = (id: string): Technique | undefined => techniques.find((t) => t.id === id);
export const upgradeById = (id: string): Upgrade | undefined => upgrades.find((u) => u.id === id);

export const isTechniqueUnlocked = (s: GameState, t: Technique): boolean => isReached(s, t.unlock);
export const isUpgradeUnlocked = (s: GameState, u: Upgrade): boolean => isReached(s, u.unlock);

export function techniqueCost(s: GameState, t: Technique, count: number): Decimal {
  return geometricCost(t.baseCost, t.costGrowth, s.techniques[t.id] ?? 0, count);
}

export function techniqueMaxAffordable(s: GameState, t: Technique): number {
  return maxAffordable(t.baseCost, t.costGrowth, s.techniques[t.id] ?? 0, s.qi);
}

// ---------- Breakthrough ----------

export function breakthroughCost(s: GameState): Decimal {
  const r = currentRealm(s);
  return D(r.baseCost).times(Decimal.pow(r.stageGrowth, s.stage));
}

export function breakthroughChance(s: GameState): number {
  const r = currentRealm(s);
  let chance = r.baseChance - r.chancePenalty * s.stage + s.failStreak * balance.failStreakBonus;
  for (const u of ownedUpgrades(s)) if (u.effect.type === 'breakthroughChance') chance += u.effect.add;
  return clamp(chance, balance.minChance, 1);
}

export const canAttemptBreakthrough = (s: GameState): boolean => !isPeak(s) && s.qi.gte(breakthroughCost(s));

/** Where a successful breakthrough leads. */
export function nextPosition(s: GameState): { realm: number; stage: number } | null {
  if (isPeak(s)) return null;
  const r = currentRealm(s);
  return s.stage + 1 < r.stages.length ? { realm: s.realm, stage: s.stage + 1 } : { realm: s.realm + 1, stage: 0 };
}
