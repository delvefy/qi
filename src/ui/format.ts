import { Decimal, type Notation } from '../core';

/** Short-scale suffixes; index i covers 10^(3i). Dc = 1e33 is the last before scientific. */
export const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'] as const;

function trimmed(n: number, digits: number): string {
  return n.toFixed(digits).replace(/\.?0+$/, '');
}

/** Format a game number. Suffixes up to 1e33 (Dc), scientific above, or always if requested. */
export function formatNumber(v: Decimal | number, notation: Notation = 'suffix', smallDigits = 1): string {
  const d = v instanceof Decimal ? v : new Decimal(v);
  if (d.lt(0)) return `-${formatNumber(d.neg(), notation, smallDigits)}`;
  if (d.eq(0)) return '0';
  const e = d.exponent;
  if (e < 3) {
    const n = d.toNumber();
    if (n < 0.01) return n.toExponential(1);
    return trimmed(n, n < 10 ? Math.max(smallDigits, 1) : n < 100 ? smallDigits : 0);
  }
  if (notation === 'scientific' || e >= SUFFIXES.length * 3) {
    // Round the mantissa first so 9.999e5 becomes 1.00e6, not 10.00e5.
    let m = Number(d.mantissa.toFixed(2));
    let ex = e;
    if (m >= 10) {
      m /= 10;
      ex += 1;
    }
    return `${m.toFixed(2)}e${ex}`;
  }
  let tier = Math.floor(e / 3);
  let scaled = d.mantissa * 10 ** (e - tier * 3);
  // 999.995K should read 1M, not 1000K.
  if (Number(scaled.toFixed(2)) >= 1000) {
    tier += 1;
    scaled /= 1000;
    if (tier >= SUFFIXES.length) return formatNumber(d, 'scientific');
  }
  const digits = scaled < 10 ? 2 : scaled < 100 ? 1 : 0;
  return `${scaled.toFixed(digits)}${SUFFIXES[tier]}`;
}

export function formatPercent(p: number): string {
  return `${Math.round(p * 100)}%`;
}

export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const parts: string[] = [];
  if (d) parts.push(`${d}d`);
  if (h) parts.push(`${h}h`);
  if (m && !d) parts.push(`${m}m`);
  if (!d && !h) parts.push(`${sec}s`);
  return parts.slice(0, 2).join(' ');
}
