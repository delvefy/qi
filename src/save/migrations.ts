import { STATE_VERSION } from '../core';

/**
 * Save migrations. `migrations[n]` converts a raw state of version n into version n+1.
 * Rules:
 *  - Never edit an existing migration once released; add a new one.
 *  - Treat input as untrusted `any`-shaped JSON; output must set `version: n + 1`.
 *  - Add a fixture `fixtures/v{n}.json` captured from the old version (see CLAUDE.md).
 *
 * Keys are the SOURCE version. Example — v2 adds `achievements`:
 *   1: (s) => ({ ...s, version: 2, achievements: [] }),
 */
// Raw saves are untyped JSON by nature.
type Raw = any;
export type MigrationTable = Record<number, (s: Raw) => Raw>;
export const migrations: MigrationTable = {
  // 1: (s) => ({ ...s, version: 2, achievements: [] }),
};

export class SaveVersionError extends Error {}

export interface MigrationResult {
  state: Raw;
  fromVersion: number;
  migrated: boolean;
}

/** Run every migration from the state's version up to STATE_VERSION. Does not validate. */
export function migrate(raw: Raw, migrationTable = migrations, target = STATE_VERSION): MigrationResult {
  const fromVersion = typeof raw?.version === 'number' ? raw.version : NaN;
  if (!Number.isInteger(fromVersion) || fromVersion < 0) throw new SaveVersionError('Save has no valid version.');
  if (fromVersion > target)
    throw new SaveVersionError(`Save is from a newer version of the game (v${fromVersion}). Please refresh.`);
  let s = structuredClone(raw);
  for (let v = fromVersion; v < target; v++) {
    const step = migrationTable[v];
    if (!step) throw new SaveVersionError(`No migration from save v${v} to v${v + 1}.`);
    s = step(s);
    if (s?.version !== v + 1) throw new SaveVersionError(`Migration ${v} did not set version ${v + 1}.`);
  }
  return { state: s, fromVersion, migrated: fromVersion !== target };
}
