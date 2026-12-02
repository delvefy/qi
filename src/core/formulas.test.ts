import { describe, expect, test } from 'bun:test';
import { CONTENT } from '../content';
import { D } from './decimal';
import { geometricCost, maxAffordable } from './formulas';
import {
  breakthroughChance,
  breakthroughCost,
  clickValue,
  positionIndex,
  qiPerSec,
  realmMult,
  totalStages,
} from './selectors';
import { newGame, type GameState } from './state';

const close = (a: number, b: number, rel = 1e-9) => expect(Math.abs(a - b)).toBeLessThanOrEqual(Math.abs(b) * rel);

describe('geometric costs', () => {
  test('single purchase = base × r^owned', () => {
    close(geometricCost(10, 1.15, 0, 1).toNumber(), 10);
    close(geometricCost(10, 1.15, 5, 1).toNumber(), 10 * 1.15 ** 5);
  });

  test('bulk cost equals the sum of single costs', () => {
    let sum = 0;
    for (let k = 3; k < 13; k++) sum += 10 * 1.15 ** k;
    close(geometricCost(10, 1.15, 3, 10).toNumber(), sum);
  });

  test('maxAffordable is the exact boundary', () => {
    for (const budget of [0, 9.99, 10, 21.5, 1e3, 12345.678, 1e9]) {
      const n = maxAffordable(10, 1.15, 2, D(budget));
      expect(geometricCost(10, 1.15, 2, n).lte(budget)).toBe(true);
      expect(geometricCost(10, 1.15, 2, n + 1).gt(budget)).toBe(true);
    }
  });

  test('works past 1e308', () => {
    const c = geometricCost(1e300, 1.5, 2000, 1);
    expect(c.exponent).toBeGreaterThan(308);
    expect(maxAffordable(1e300, 1.5, 2000, c.times(1.01))).toBe(1);
  });
});

describe('production & click', () => {
  const base = (): GameState => newGame(1, 0);

  test('no techniques → 0 Qi/sec, click = clickBase', () => {
    const s = base();
    expect(qiPerSec(s).toNumber()).toBe(0);
    close(clickValue(s).toNumber(), CONTENT.balance.clickBase);
  });

  test('Qi/sec = Σ owned × prod × techMult × globalMult × realmMult', () => {
    const [t0, t1] = CONTENT.techniques;
    const s: GameState = { ...base(), stage: 2, techniques: { ...base().techniques, [t0!.id]: 5, [t1!.id]: 2 } };
    const rm = realmMult(s);
    close(rm, CONTENT.realms[0]!.mult * (1 + CONTENT.realms[0]!.stageBonus * 2));
    close(qiPerSec(s).toNumber(), (5 * t0!.baseProd + 2 * t1!.baseProd) * rm);
  });

  test('upgrades multiply the right things', () => {
    const t0 = CONTENT.techniques[0]!;
    const techUp = CONTENT.upgrades.find((u) => u.effect.type === 'techniqueMult' && u.effect.technique === t0.id)!;
    const globalUp = CONTENT.upgrades.find((u) => u.effect.type === 'globalMult')!;
    const s0: GameState = { ...base(), techniques: { ...base().techniques, [t0.id]: 10 } };
    const s1: GameState = { ...s0, upgrades: [techUp.id, globalUp.id] };
    const m = (techUp.effect as { mult: number }).mult * (globalUp.effect as { mult: number }).mult;
    close(qiPerSec(s1).toNumber(), qiPerSec(s0).toNumber() * m);
  });

  test('click includes a share of Qi/sec', () => {
    const t0 = CONTENT.techniques[0]!;
    const s: GameState = { ...base(), techniques: { ...base().techniques, [t0.id]: 100 } };
    close(
      clickValue(s).toNumber(),
      CONTENT.balance.clickBase + qiPerSec(s).toNumber() * CONTENT.balance.clickQpsShare,
    );
  });
});

describe('breakthrough', () => {
  test('cost = baseCost × stageGrowth^stage', () => {
    const r = CONTENT.realms[0]!;
    close(breakthroughCost({ ...newGame(1, 0), stage: 4 }).toNumber(), r.baseCost * r.stageGrowth ** 4);
  });

  test('chance drops per stage, rises with fail streak, and is clamped', () => {
    const r = CONTENT.realms[1]!;
    const s: GameState = { ...newGame(1, 0), realm: 1, stage: 2 };
    close(breakthroughChance(s), r.baseChance - 2 * r.chancePenalty);
    close(breakthroughChance({ ...s, failStreak: 2 }), Math.min(1, r.baseChance - 2 * r.chancePenalty + 2 * CONTENT.balance.failStreakBonus));
    expect(breakthroughChance({ ...s, failStreak: 100 })).toBe(1);
  });

  test('breakthrough costs strictly increase along the whole path', () => {
    let prev = D(0);
    for (let r = 0; r < CONTENT.realms.length; r++)
      for (let st = 0; st < CONTENT.realms[r]!.stages.length; st++) {
        const c = breakthroughCost({ ...newGame(1, 0), realm: r, stage: st });
        expect(c.gt(prev)).toBe(true);
        prev = c;
      }
  });

  test('positions are contiguous', () => {
    expect(positionIndex(1, 0)).toBe(CONTENT.realms[0]!.stages.length);
    expect(totalStages()).toBe(CONTENT.realms.reduce((n, r) => n + r.stages.length, 0));
  });
});
