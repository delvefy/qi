import { describe, expect, test } from 'bun:test';
import { hashState, hashString, STATE_VERSION, toPlain } from '../core';
import { simulate } from '../core/testing/sim';
import { exportSave, importSave } from './exportImport';
import { SaveVersionError } from './migrations';
import { SaveFormatError } from './serialize';

const state = simulate({ seed: 77, durationMs: 900_000, clicksPerSec: 3 }).state;

describe('export / import', () => {
  test('round-trips exactly', () => {
    const str = exportSave(state, 42);
    expect(str.startsWith('QI1:')).toBe(true);
    const r = importSave(str);
    expect(hashState(r.state)).toBe(hashState(state));
    expect(r.savedAt).toBe(42);
  });

  test('tolerates whitespace and line breaks from copy/paste', () => {
    const str = exportSave(state, 1);
    const wrapped = `  ${str.match(/.{1,60}/g)!.join('\n')}  \n`;
    expect(hashState(importSave(wrapped).state)).toBe(hashState(state));
  });

  test('handles non-ASCII text in the save', () => {
    const s = { ...state, log: [...state.log, { seq: 999, t: 0, key: 'upgrade' as const, params: { upgrade: '道 — “Dao”' } }] };
    expect(importSave(exportSave(s, 1)).state.log.at(-1)!.params.upgrade).toBe('道 — “Dao”');
  });

  test('rejects garbage, truncation and tampering with readable errors', () => {
    const str = exportSave(state, 1);
    expect(() => importSave('hello')).toThrow(SaveFormatError);
    expect(() => importSave(str.slice(0, -20))).toThrow(SaveFormatError);
    const [body, sum] = str.split('.');
    expect(() => importSave(`${body!.slice(0, 30)}A${body!.slice(31)}.${sum}`)).toThrow(SaveFormatError);
  });

  test('rejects saves from a newer version', () => {
    const json = JSON.stringify({ version: STATE_VERSION + 1, savedAt: 0, state: { ...toPlain(state), version: STATE_VERSION + 1 } });
    const str = `QI1:${btoa(json)}.${hashString(json)}`;
    expect(() => importSave(str)).toThrow(SaveVersionError);
  });
});
