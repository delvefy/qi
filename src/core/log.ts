/** Event-log keys emitted by core. Each must have text in content/flavor.ts. */
export const LOG_KEYS = [
  'awaken',
  'breakthrough',
  'breakthroughFail',
  'newRealm',
  'peak',
  'firstTechnique',
  'upgrade',
  'seclusion',
] as const;
export type LogKey = (typeof LOG_KEYS)[number];

export interface LogEntry {
  /** Monotonic sequence number; also selects the flavor variant. */
  seq: number;
  /** Game time (ms epoch) when it happened. */
  t: number;
  key: LogKey;
  params: Record<string, string | number>;
}
