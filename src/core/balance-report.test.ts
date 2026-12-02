import { expect, test } from 'bun:test';
import { CONTENT } from '../content';
import { simulate } from './testing/sim';

const MIN = 60_000;

test('pacing: an active player reaches Nascent Soul in roughly 10–15 minutes', () => {
  const nascent = CONTENT.realms.findIndex((r) => r.id === 'nascent-soul');
  const times: number[] = [];
  for (const seed of [1, 2, 3, 4, 5]) {
    const r = simulate({ seed, durationMs: 30 * MIN, clicksPerSec: 3, stepMs: 500 });
    if (process.env.BALANCE_REPORT)
      console.log(
        `seed ${seed}:`,
        r.realmReachedAt.map((ms, i) => `${CONTENT.realms[i]!.name} @ ${(ms / MIN).toFixed(1)}m`).join(' | '),
        `| final ${CONTENT.realms[r.state.realm]!.name} ${r.state.stage + 1}`,
      );
    times.push(r.realmReachedAt[nascent] ?? Infinity);
  }
  const median = times.sort((a, b) => a - b)[2]!;
  expect(median).toBeGreaterThan(8 * MIN);
  expect(median).toBeLessThan(17 * MIN);
});
