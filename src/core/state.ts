import { CONTENT } from '../content';
import { decFromString, decToString, ZERO, type Decimal } from './decimal';
import type { LogEntry } from './log';
import { toSeed } from './rng';

/** Bump when the shape of PlainState changes, and add a migration in save/migrations.ts. */
export const STATE_VERSION = 1;

export type Notation = 'suffix' | 'scientific';
export type MotionPref = 'system' | 'reduced' | 'full';

export interface Settings {
  notation: Notation;
  motion: MotionPref;
}

export interface Stats {
  clicks: number;
  breakthroughs: number;
  failures: number;
  techniquesBought: number;
  startedAt: number;
  playMs: number;
  offlineMs: number;
  qiFromClicks: Decimal;
  bestQiPerSec: Decimal;
}

export interface PendingOffline {
  elapsedMs: number;
  creditedMs: number;
  gained: Decimal;
}

export interface GameState {
  version: number;
  qi: Decimal;
  totalQiEarned: Decimal;
  /** Index into CONTENT.realms. */
  realm: number;
  /** Index into the current realm's stages. */
  stage: number;
  techniques: Record<string, number>;
  upgrades: string[];
  failStreak: number;
  /** mulberry32 state. */
  rng: number;
  stats: Stats;
  log: LogEntry[];
  logSeq: number;
  settings: Settings;
  /** Last time (ms epoch) the state was advanced; drives offline progress. */
  lastSeen: number;
  pendingOffline: PendingOffline | null;
}

export function newGame(seed: number, now: number): GameState {
  return {
    version: STATE_VERSION,
    qi: ZERO,
    totalQiEarned: ZERO,
    realm: 0,
    stage: 0,
    techniques: Object.fromEntries(CONTENT.techniques.map((t) => [t.id, 0])),
    upgrades: [],
    failStreak: 0,
    rng: toSeed(seed),
    stats: {
      clicks: 0,
      breakthroughs: 0,
      failures: 0,
      techniquesBought: 0,
      startedAt: now,
      playMs: 0,
      offlineMs: 0,
      qiFromClicks: ZERO,
      bestQiPerSec: ZERO,
    },
    log: [{ seq: 0, t: now, key: 'awaken', params: {} }],
    logSeq: 1,
    settings: { notation: 'suffix', motion: 'system' },
    lastSeen: now,
    pendingOffline: null,
  };
}

// ---------- Plain (JSON-safe) form: used by saves and hashing ----------

type Plainify<T> = T extends Decimal
  ? string
  : T extends (infer U)[]
    ? Plainify<U>[]
    : T extends object
      ? { [K in keyof T]: Plainify<T[K]> }
      : T;

export type PlainState = Plainify<GameState>;

export function toPlain(s: GameState): PlainState {
  return {
    ...s,
    qi: decToString(s.qi),
    totalQiEarned: decToString(s.totalQiEarned),
    techniques: { ...s.techniques },
    upgrades: [...s.upgrades],
    stats: {
      ...s.stats,
      qiFromClicks: decToString(s.stats.qiFromClicks),
      bestQiPerSec: decToString(s.stats.bestQiPerSec),
    },
    log: s.log.map((e) => ({ ...e, params: { ...e.params } })),
    settings: { ...s.settings },
    pendingOffline: s.pendingOffline && { ...s.pendingOffline, gained: decToString(s.pendingOffline.gained) },
  };
}

export function fromPlain(p: PlainState): GameState {
  // Content may have gained techniques since the save was made: default them to 0.
  const techniques: Record<string, number> = Object.fromEntries(CONTENT.techniques.map((t) => [t.id, 0]));
  for (const [id, n] of Object.entries(p.techniques)) if (id in techniques) techniques[id] = n;
  const knownUpgrades = new Set(CONTENT.upgrades.map((u) => u.id));
  const realm = Math.min(p.realm, CONTENT.realms.length - 1);
  const maxStage = CONTENT.realms[realm]!.stages.length - 1;
  return {
    ...p,
    realm,
    stage: Math.min(p.stage, maxStage),
    qi: decFromString(p.qi),
    totalQiEarned: decFromString(p.totalQiEarned),
    techniques,
    upgrades: p.upgrades.filter((id) => knownUpgrades.has(id)),
    stats: {
      ...p.stats,
      qiFromClicks: decFromString(p.stats.qiFromClicks),
      bestQiPerSec: decFromString(p.stats.bestQiPerSec),
    },
    log: p.log.map((e) => ({ ...e, params: { ...e.params } })),
    settings: { ...p.settings },
    pendingOffline: p.pendingOffline && { ...p.pendingOffline, gained: decFromString(p.pendingOffline.gained) },
  };
}

