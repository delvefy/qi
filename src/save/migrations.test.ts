import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { STATE_VERSION } from '../core';
import { migrate, migrations, SaveVersionError, type MigrationTable } from './migrations';
import { PlainStateSchema } from './schema';
import { fromEnvelope } from './serialize';

const FIXTURES = join(import.meta.dir, 'fixtures');
const fixture = (v: number) => JSON.parse(readFileSync(join(FIXTURES, `v${v}.json`), 'utf8'));

describe('save migrations', () => {
  test('a migration exists for every version below current', () => {
    for (let v = 1; v < STATE_VERSION; v++) expect(typeof migrations[v]).toBe('function');
  });

  test('a fixture exists for every version up to current', () => {
    const files = new Set(readdirSync(FIXTURES));
    for (let v = 1; v <= STATE_VERSION; v++) expect(files.has(`v${v}.json`)).toBe(true);
  });

  for (let v = 1; v <= STATE_VERSION; v++)
    test(`fixture v${v} migrates to v${STATE_VERSION} and validates`, () => {
      const env = fixture(v);
      const { state } = migrate(env.state);
      expect(state.version).toBe(STATE_VERSION);
      const r = PlainStateSchema.safeParse(state);
      if (!r.success) console.error(r.error.issues);
      expect(r.success).toBe(true);
      expect(() => fromEnvelope(env)).not.toThrow();
    });

  test('rejects saves from a newer game version', () => {
    expect(() => migrate({ version: STATE_VERSION + 1 })).toThrow(SaveVersionError);
  });

  test('rejects saves with no version', () => {
    expect(() => migrate({})).toThrow(SaveVersionError);
  });

  test('runs a chain of migrations in order and checks each sets its version', () => {
    const table: MigrationTable = {
      1: (s) => ({ ...s, version: 2, trail: [...s.trail, 'a'] }),
      2: (s) => ({ ...s, version: 3, trail: [...s.trail, 'b'] }),
    };
    const r = migrate({ version: 1, trail: [] }, table, 3);
    expect(r.state).toEqual({ version: 3, trail: ['a', 'b'] });
    expect(r.migrated).toBe(true);
    expect(r.fromVersion).toBe(1);
    expect(() => migrate({ version: 1, trail: [] }, { 1: (s) => s }, 2)).toThrow(/did not set version/);
    expect(() => migrate({ version: 1, trail: [] }, {}, 2)).toThrow(/No migration/);
  });

  test('does not mutate its input', () => {
    const input = { version: 1, trail: [] as string[] };
    migrate(input, { 1: (s) => (s.trail.push('x'), { ...s, version: 2 }) }, 2);
    expect(input.trail).toEqual([]);
  });
});
