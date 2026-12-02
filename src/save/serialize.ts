import { fromPlain, STATE_VERSION, toPlain, type GameState } from '../core';
import { migrate, migrations, type MigrationTable } from './migrations';
import { EnvelopeSchema, PlainStateSchema, type SaveEnvelope } from './schema';

export class SaveFormatError extends Error {}

export function toEnvelope(state: GameState, now: number): SaveEnvelope {
  return { version: STATE_VERSION, savedAt: now, state: toPlain(state) };
}

export interface DecodedSave {
  state: GameState;
  fromVersion: number;
  migrated: boolean;
  savedAt: number;
}

/** Validate + migrate an envelope read from storage or an import string. */
export function fromEnvelope(raw: unknown, table: MigrationTable = migrations): DecodedSave {
  const env = EnvelopeSchema.safeParse(raw);
  if (!env.success) throw new SaveFormatError('Not a save file.');
  const { state, fromVersion, migrated } = migrate(env.data.state, table);
  const parsed = PlainStateSchema.safeParse(state);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new SaveFormatError(`Save is corrupted (${first?.path.join('.') || 'root'}: ${first?.message}).`);
  }
  return { state: fromPlain(parsed.data), fromVersion, migrated, savedAt: env.data.savedAt };
}
