import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { hashState, newGame, STATE_VERSION } from '../core';
import { simulate } from '../core/testing/sim';
import type { MigrationTable } from './migrations';
import { KEYS, loadGame, memoryKV, replaceGame, saveGame } from './storage';

const fixtureV1 = () => JSON.parse(readFileSync(join(import.meta.dir, 'fixtures/v1.json'), 'utf8'));

describe('storage', () => {
  test('empty store', async () => {
    expect(await loadGame(memoryKV())).toEqual({ kind: 'empty' });
  });

  test('save → load round-trips exactly', async () => {
    const kv = memoryKV();
    const s = simulate({ seed: 8, durationMs: 600_000, clicksPerSec: 3 }).state;
    await saveGame(kv, s, 123);
    const r = await loadGame(kv);
    expect(r.kind).toBe('loaded');
    if (r.kind === 'loaded') {
      expect(hashState(r.state)).toBe(hashState(s));
      expect(r.migrated).toBe(false);
      expect(r.savedAt).toBe(123);
    }
  });

  test('migrating backs up the original save first', async () => {
    // Simulate an "old" v0 save where `qi` used to be called `chi`.
    const old = fixtureV1();
    old.version = 0;
    old.state.version = 0;
    old.state.chi = old.state.qi;
    delete old.state.qi;
    const table: MigrationTable = { 0: ({ chi, ...rest }) => ({ ...rest, qi: chi, version: 1 }) };
    if (STATE_VERSION !== 1) for (let v = 1; v < STATE_VERSION; v++) table[v] = (await import('./migrations')).migrations[v]!;

    const kv = memoryKV({ [KEYS.save]: old });
    const r = await loadGame(kv, table);
    expect(r.kind).toBe('loaded');
    if (r.kind === 'loaded') {
      expect(r.migrated).toBe(true);
      expect(r.fromVersion).toBe(0);
      expect(r.state.qi.toString()).toBe(old.state.chi);
    }
    expect(kv.data.get(KEYS.preMigration)).toEqual(old);
    expect((kv.data.get(KEYS.save) as { version: number }).version).toBe(STATE_VERSION);
  });

  test('corrupt save is preserved and reported, never overwritten silently', async () => {
    const bad = { version: 1, savedAt: 0, state: { version: 1, qi: 'banana' } };
    const kv = memoryKV({ [KEYS.save]: bad });
    const r = await loadGame(kv);
    expect(r.kind).toBe('error');
    expect(kv.data.get(KEYS.corrupt)).toEqual(bad);
    expect(kv.data.get(KEYS.save)).toEqual(bad);
  });

  test('replaceGame keeps the previous save as a backup', async () => {
    const kv = memoryKV();
    const a = simulate({ seed: 1, durationMs: 60_000, clicksPerSec: 3 }).state;
    await saveGame(kv, a, 1);
    const prev = kv.data.get(KEYS.save);
    await replaceGame(kv, newGame(2, 5), 5);
    expect(kv.data.get(KEYS.preReplace)).toEqual(prev);
  });
});
