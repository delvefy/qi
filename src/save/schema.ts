import { z } from 'zod';
import { decFromString, LOG_KEYS, STATE_VERSION, type PlainState } from '../core';

const DecStr = z.string().refine((s) => {
  try {
    decFromString(s);
    return true;
  } catch {
    return false;
  }
}, 'not a valid number');

const Int = z.number().int().min(0);
const Num = z.number().finite();

/** Shape of the CURRENT save state. Older versions are migrated before validation. */
export const PlainStateSchema = z.object({
  version: z.literal(STATE_VERSION),
  qi: DecStr,
  totalQiEarned: DecStr,
  realm: Int,
  stage: Int,
  techniques: z.record(z.string(), Int),
  upgrades: z.array(z.string()),
  failStreak: Int,
  rng: z.number().int().min(0).max(0xffffffff),
  stats: z.object({
    clicks: Int,
    breakthroughs: Int,
    failures: Int,
    techniquesBought: Int,
    startedAt: Num,
    playMs: Num,
    offlineMs: Num,
    qiFromClicks: DecStr,
    bestQiPerSec: DecStr,
  }),
  log: z.array(
    z.object({
      seq: Int,
      t: Num,
      key: z.enum(LOG_KEYS),
      params: z.record(z.string(), z.union([z.string(), z.number()])),
    }),
  ),
  logSeq: Int,
  settings: z.object({
    notation: z.enum(['suffix', 'scientific']),
    motion: z.enum(['system', 'reduced', 'full']),
  }),
  lastSeen: Num,
  pendingOffline: z.object({ elapsedMs: Num, creditedMs: Num, gained: DecStr }).nullable(),
}) satisfies z.ZodType<PlainState>;

/** What is actually written to storage / export strings. */
export interface SaveEnvelope {
  version: number;
  savedAt: number;
  state: unknown;
}

export const EnvelopeSchema = z.object({
  version: z.number().int().min(0),
  savedAt: z.number(),
  state: z.unknown(),
});
