import { expect, test } from 'bun:test';
import { nextRandom, toSeed } from './rng';

test('mulberry32 is deterministic and in [0,1)', () => {
  let a = 42;
  let b = 42;
  for (let i = 0; i < 1000; i++) {
    const [x, na] = nextRandom(a);
    const [y, nb] = nextRandom(b);
    expect(x).toBe(y);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x).toBeLessThan(1);
    a = na;
    b = nb;
  }
});

test('mulberry32 is roughly uniform', () => {
  let s = 7;
  let sum = 0;
  const n = 20000;
  for (let i = 0; i < n; i++) {
    const [x, ns] = nextRandom(s);
    sum += x;
    s = ns;
  }
  expect(Math.abs(sum / n - 0.5)).toBeLessThan(0.01);
});

test('toSeed produces valid u32', () => {
  expect(toSeed(-5)).toBe(5);
  expect(toSeed(2 ** 33 + 3)).toBe(3);
  expect(toSeed(1.9)).toBe(1);
});
