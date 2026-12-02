import { expect, test } from 'bun:test';
import type { Action } from './actions';
import { apply } from './apply';
import { hashState } from './hash';
import { fromPlain, newGame, toPlain, type GameState } from './state';
import { botDecide, simulate } from './testing/sim';

const MIN = 60_000;

test('same seed + same actions ⇒ identical state hash', () => {
  const a = simulate({ seed: 1234, durationMs: 12 * MIN, clicksPerSec: 3 });
  const b = simulate({ seed: 1234, durationMs: 12 * MIN, clicksPerSec: 3 });
  expect(a.actions).toBeGreaterThan(500);
  expect(hashState(a.state)).toBe(hashState(b.state));
});

test('replaying a recorded action log reproduces the state', () => {
  let now = 5_000;
  let s = newGame(99, now);
  const log: [Action, number][] = [];
  for (let i = 0; i < 4000; i++) {
    now += 250;
    const acts: Action[] = [{ type: 'TICK', dtMs: 250 }, { type: 'MEDITATE' }];
    const d = botDecide(s);
    if (d) acts.push(d);
    for (const a of acts) {
      s = apply(s, a, now);
      log.push([a, now]);
    }
  }
  let r = newGame(99, 5_000);
  for (const [a, t] of log) r = apply(r, a, t);
  expect(hashState(r)).toBe(hashState(s));
  expect(s.stats.breakthroughs + s.stats.failures).toBeGreaterThan(5);
});

test('different seeds diverge on breakthrough outcomes', () => {
  const hashes = new Set([1, 2, 3, 4].map((seed) => hashState(simulate({ seed, durationMs: 20 * MIN, clicksPerSec: 3 }).state)));
  expect(hashes.size).toBeGreaterThan(1);
});

test('plain round-trip is lossless', () => {
  const s: GameState = simulate({ seed: 5, durationMs: 15 * MIN, clicksPerSec: 3 }).state;
  const json = JSON.parse(JSON.stringify(toPlain(s)));
  expect(hashState(fromPlain(json))).toBe(hashState(s));
});
