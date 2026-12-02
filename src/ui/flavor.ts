import { CONTENT } from '../content';
import type { LogEntry, Notation } from '../core';
import { Decimal } from '../core';
import { formatDuration, formatNumber } from './format';

/** Render a log entry using its flavor variants (rotating by sequence number). */
export function renderLog(e: LogEntry, notation: Notation): string {
  const variants = CONTENT.flavor[e.key] ?? [e.key];
  const tpl = variants[e.seq % variants.length]!;
  return tpl.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = e.params[k];
    if (v === undefined) return `{${k}}`;
    if (k === 'qi') return formatNumber(new Decimal(v), notation);
    if (k === 'duration') return formatDuration(Number(v));
    return String(v);
  });
}

export const flavorLine = (key: string): string => CONTENT.flavor[key]?.[0] ?? key;
