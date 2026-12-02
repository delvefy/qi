import Decimal from 'break_infinity.js';

export { Decimal };
export type DecimalSource = Decimal | number | string;

export const D = (v: DecimalSource): Decimal => new Decimal(v);
export const ZERO = D(0);

/** Lossless string form used for saving and hashing. */
export const decToString = (d: Decimal): string => d.toString();
export const decFromString = (s: string): Decimal => {
  const d = new Decimal(s);
  if (!Number.isFinite(d.mantissa) || !Number.isFinite(d.exponent)) throw new Error(`Invalid Decimal "${s}"`);
  return d;
};
