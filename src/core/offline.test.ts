import { describe, expect, test } from 'bun:test';
import { CONTENT } from '../content';
import { apply } from './apply';
import { D } from './decimal';
import { offlineProgress } from './offline';
import { qiPerSec } from './selectors';
import { newGame, type GameState } from './state';
import { tick } from './tick';

const relClose = (a: number, b: number, rel = 1e-9) =>
  expect(Math.abs(a - b)).toBeLessThanOrEqual(Math.max(Math.abs(b) * rel, 1e-12));

const withTechs = (): GameState => {
  const s = newGame(1, 0);
  const techniques = Object.fromEntries(CONTENT.techniques.map((t, i) => [t.id, 7 + i * 3]));
  return { ...s, realm: 2, stage: 1, techniques, upgrades: CONTENT.upgrades.map((u) => u.id), qi: D(123.456) };
};

describe('tick vs offline equivalence', () => {
  for (const [label, totalMs, stepMs] of [
    ['1 minute in 16ms frames', 60_000, 16],
    ['1 hour in 1s steps', 3_600_000, 1_000],
    ['11 hours in 1 min steps', 11 * 3_600_000, 60_000],
  ] as const) {
    test(label, () => {
      const s = withTechs();
      let live = s;
      for (let t = 0; t < totalMs; t += stepMs) live = tick(live, Math.min(stepMs, totalMs - t));
      const off = offlineProgress(s, totalMs).state;
      relClose(live.qi.toNumber(), off.qi.toNumber());
      relClose(live.totalQiEarned.toNumber(), off.totalQiEarned.toNumber());
    });
  }

  test('offline gain = Qi/sec × seconds', () => {
    const s = withTechs();
    const r = offlineProgress(s, 90_000);
    relClose(r.gained.toNumber(), qiPerSec(s).toNumber() * 90);
    expect(r.creditedMs).toBe(90_000);
  });

  test(`offline is capped at ${CONTENT.balance.offlineCapMs / 3_600_000}h`, () => {
    const s = withTechs();
    const cap = CONTENT.balance.offlineCapMs;
    const r = offlineProgress(s, cap * 3);
    expect(r.creditedMs).toBe(cap);
    relClose(r.gained.toNumber(), offlineProgress(s, cap).gained.toNumber());
  });

  test('negative elapsed credits nothing', () => {
    expect(offlineProgress(withTechs(), -1000).gained.eq(0)).toBe(true);
  });

  test('RETURN_FROM_SECLUSION uses now − lastSeen', () => {
    const s = { ...withTechs(), lastSeen: 10_000 };
    const n = apply(s, { type: 'RETURN_FROM_SECLUSION' }, 10_000 + 7_200_000);
    relClose(n.qi.toNumber(), offlineProgress(s, 7_200_000).state.qi.toNumber());
    expect(n.lastSeen).toBe(10_000 + 7_200_000);
  });
});
