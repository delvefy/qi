import { createStore, del, get, set, type UseStore } from 'idb-keyval';
import type { GameState } from '../core';
import { migrations, type MigrationTable } from './migrations';
import { fromEnvelope, toEnvelope, type DecodedSave } from './serialize';

export const KEYS = {
  save: 'save',
  /** Copy of the raw save taken right before it was migrated to a newer version. */
  preMigration: 'backup:pre-migration',
  /** Copy of the raw save taken before an import or hard reset replaced it. */
  preReplace: 'backup:pre-replace',
  /** A save that failed to load, kept so it is never silently destroyed. */
  corrupt: 'backup:corrupt',
} as const;

/** Minimal async key-value store; IndexedDB in the browser, in-memory in tests. */
export interface KV {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
  del(key: string): Promise<void>;
}

export function idbKV(): KV {
  const store: UseStore = createStore('qi-game', 'kv');
  return {
    get: (k) => get(k, store),
    set: (k, v) => set(k, v, store),
    del: (k) => del(k, store),
  };
}

export function memoryKV(init: Record<string, unknown> = {}): KV & { data: Map<string, unknown> } {
  const data = new Map(Object.entries(init));
  return {
    data,
    get: async (k) => structuredClone(data.get(k)),
    set: async (k, v) => void data.set(k, structuredClone(v)),
    del: async (k) => void data.delete(k),
  };
}

export type LoadResult =
  | { kind: 'empty' }
  | ({ kind: 'loaded' } & DecodedSave)
  | { kind: 'error'; message: string };

/**
 * Load the save. If it needs migrating, the raw original is backed up first.
 * A save that cannot be read is copied to KEYS.corrupt (never deleted).
 */
export async function loadGame(kv: KV, table: MigrationTable = migrations): Promise<LoadResult> {
  const raw = await kv.get(KEYS.save);
  if (raw === undefined) return { kind: 'empty' };
  try {
    const decoded = fromEnvelope(raw, table);
    if (decoded.migrated) {
      await kv.set(KEYS.preMigration, raw);
      await kv.set(KEYS.save, toEnvelope(decoded.state, decoded.savedAt));
    }
    return { kind: 'loaded', ...decoded };
  } catch (e) {
    await kv.set(KEYS.corrupt, raw);
    return { kind: 'error', message: e instanceof Error ? e.message : String(e) };
  }
}

export async function saveGame(kv: KV, state: GameState, now: number): Promise<void> {
  await kv.set(KEYS.save, toEnvelope(state, now));
}

/** Replace the current save (import / hard reset), keeping the old one as a backup. */
export async function replaceGame(kv: KV, state: GameState, now: number): Promise<void> {
  const prev = await kv.get(KEYS.save);
  if (prev !== undefined) await kv.set(KEYS.preReplace, prev);
  await saveGame(kv, state, now);
}

/** Ask the browser not to evict our IndexedDB under storage pressure. */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
