import { describe, expect, test } from 'bun:test';
import { CONTENT } from '../content';
import { apply } from './apply';
import { D } from './decimal';
import { breakthroughCost, clickValue, isPeak } from './selectors';
import { newGame, type GameState } from './state';

const T0 = 1_000_000;
const rich = (s: GameState, qi = 1e40): GameState => ({ ...s, qi: D(qi) });

describe('apply', () => {
  test('MEDITATE adds click value and counts', () => {
    const s = newGame(1, T0);
    const n = apply(s, { type: 'MEDITATE' }, T0 + 5);
    expect(n.qi.eq(clickValue(s))).toBe(true);
    expect(n.stats.clicks).toBe(1);
    expect(n.lastSeen).toBe(T0 + 5);
  });

  test('invalid actions return the same object', () => {
    const s = newGame(1, T0);
    const t0 = CONTENT.techniques[0]!.id;
    expect(apply(s, { type: 'BUY_TECHNIQUE', id: t0, count: 1 }, T0)).toBe(s); // can't afford
    expect(apply(s, { type: 'BUY_TECHNIQUE', id: 'nope', count: 1 }, T0)).toBe(s);
    expect(apply(s, { type: 'ATTEMPT_BREAKTHROUGH' }, T0)).toBe(s);
    expect(apply(s, { type: 'BUY_UPGRADE', id: CONTENT.upgrades[0]!.id }, T0)).toBe(s); // locked
    expect(apply(s, { type: 'DISMISS_OFFLINE' }, T0)).toBe(s);
  });

  test('locked techniques cannot be bought', () => {
    const locked = CONTENT.techniques.at(-1)!;
    const s = rich(newGame(1, T0));
    expect(apply(s, { type: 'BUY_TECHNIQUE', id: locked.id, count: 1 }, T0)).toBe(s);
  });

  test('BUY_TECHNIQUE 1/10/max', () => {
    const t = CONTENT.techniques[0]!;
    const s = { ...newGame(1, T0), qi: D(1000) };
    const one = apply(s, { type: 'BUY_TECHNIQUE', id: t.id, count: 1 }, T0);
    expect(one.techniques[t.id]).toBe(1);
    expect(one.qi.toNumber()).toBeCloseTo(1000 - t.baseCost, 9);
    expect(one.log.at(-1)!.key).toBe('firstTechnique');
    const ten = apply(s, { type: 'BUY_TECHNIQUE', id: t.id, count: 10 }, T0);
    expect(ten.techniques[t.id]).toBe(10);
    const max = apply(s, { type: 'BUY_TECHNIQUE', id: t.id, count: 'max' }, T0);
    expect(max.techniques[t.id]).toBeGreaterThan(10);
    expect(max.qi.gte(0)).toBe(true);
  });

  test('BUY_UPGRADE once only', () => {
    const u = CONTENT.upgrades[0]!;
    const s: GameState = rich({ ...newGame(1, T0), stage: u.unlock.stage });
    const a = apply(s, { type: 'BUY_UPGRADE', id: u.id }, T0);
    expect(a.upgrades).toEqual([u.id]);
    expect(apply(a, { type: 'BUY_UPGRADE', id: u.id }, T0)).toBe(a);
  });

  test('breakthrough failure costs some Qi but never progress', () => {
    // Force failure: stage with low chance and a seed whose first roll is high.
    let s: GameState = { ...newGame(1, T0), realm: 3, stage: 2, rng: 0 };
    s = rich(s, breakthroughCost(s).toNumber() * 1.0001);
    for (let seed = 0; seed < 200; seed++) {
      const tryS = { ...s, rng: seed };
      const n = apply(tryS, { type: 'ATTEMPT_BREAKTHROUGH' }, T0);
      if (n.stats.failures === 1) {
        expect(n.realm).toBe(3);
        expect(n.stage).toBe(2);
        expect(n.failStreak).toBe(1);
        const lost = tryS.qi.minus(n.qi).toNumber();
        expect(lost / (breakthroughCost(tryS).toNumber() * CONTENT.balance.failCostFraction)).toBeCloseTo(1, 6);
        return;
      }
    }
    throw new Error('no failing seed found');
  });

  test('success advances stage, then realm, and stops at the peak', () => {
    let s: GameState = rich(newGame(3, T0), 1e300);
    let guard = 0;
    while (!isPeak(s) && guard++ < 10_000) s = apply(s, { type: 'ATTEMPT_BREAKTHROUGH' }, T0);
    expect(isPeak(s)).toBe(true);
    expect(s.realm).toBe(CONTENT.realms.length - 1);
    expect(s.log.some((e) => e.key === 'newRealm')).toBe(true);
    expect(s.log.at(-1)!.key).toBe('peak');
    expect(apply(s, { type: 'ATTEMPT_BREAKTHROUGH' }, T0)).toBe(s);
  });

  test('log is capped', () => {
    let s: GameState = rich(newGame(3, T0), 1e300);
    for (let i = 0; i < 200; i++) s = apply(s, { type: 'ATTEMPT_BREAKTHROUGH' }, T0);
    expect(s.log.length).toBeLessThanOrEqual(CONTENT.balance.logLimit);
  });

  test('RETURN_FROM_SECLUSION credits time and opens popup only for long absences', () => {
    const t = CONTENT.techniques[0]!;
    const s: GameState = { ...newGame(1, T0), techniques: { ...newGame(1, T0).techniques, [t.id]: 10 } };
    const short = apply(s, { type: 'RETURN_FROM_SECLUSION' }, T0 + 5_000);
    expect(short.pendingOffline).toBeNull();
    expect(short.qi.gt(0)).toBe(true);
    const long = apply(s, { type: 'RETURN_FROM_SECLUSION' }, T0 + 3_600_000);
    expect(long.pendingOffline?.creditedMs).toBe(3_600_000);
    expect(long.log.at(-1)!.key).toBe('seclusion');
    expect(apply(long, { type: 'DISMISS_OFFLINE' }, T0 + 3_600_001).pendingOffline).toBeNull();
    // Nothing gathered (no techniques yet): no popup.
    expect(apply(newGame(1, T0), { type: 'RETURN_FROM_SECLUSION' }, T0 + 3_600_000).pendingOffline).toBeNull();
    // Clock moved backwards: nothing credited.
    expect(apply(s, { type: 'RETURN_FROM_SECLUSION' }, T0 - 10_000).qi.eq(0)).toBe(true);
  });
});
