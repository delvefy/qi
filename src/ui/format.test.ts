import { describe, expect, test } from 'bun:test';
import { Decimal } from '../core';
import { formatDuration, formatNumber } from './format';

const f = (v: number | string, n: 'suffix' | 'scientific' = 'suffix') => formatNumber(new Decimal(v), n);

describe('formatNumber', () => {
  test('small numbers', () => {
    expect(f(0)).toBe('0');
    expect(f(1)).toBe('1');
    expect(f(2.5)).toBe('2.5');
    expect(f(12.34)).toBe('12.3');
    expect(f(999)).toBe('999');
  });
  test('suffixes', () => {
    expect(f(1000)).toBe('1.00K');
    expect(f(12_345)).toBe('12.3K');
    expect(f(123_456)).toBe('123K');
    expect(f(1.5e6)).toBe('1.50M');
    expect(f(2e9)).toBe('2.00B');
    expect(f(4.2e33)).toBe('4.20Dc');
    expect(f(999.4e33)).toBe('999Dc');
  });
  test('rolls over to the next suffix when rounding', () => {
    expect(f(999_999)).toBe('1.00M');
    expect(f(999.999e33)).toBe('1.00e36');
  });
  test('scientific past Dc', () => {
    expect(f('1e36')).toBe('1.00e36');
    expect(f('3.456e1234')).toBe('3.46e1234');
  });
  test('scientific setting', () => {
    expect(f(12_345, 'scientific')).toBe('1.23e4');
    expect(f(9.999e5, 'scientific')).toBe('1.00e6');
    expect(f(5, 'scientific')).toBe('5');
  });
  test('negative', () => {
    expect(f(-1500)).toBe('-1.50K');
  });
});

describe('formatDuration', () => {
  test('formats', () => {
    expect(formatDuration(5_000)).toBe('5s');
    expect(formatDuration(65_000)).toBe('1m 5s');
    expect(formatDuration(3_720_000)).toBe('1h 2m');
    expect(formatDuration(12 * 3_600_000)).toBe('12h');
    expect(formatDuration(90_000_000)).toBe('1d 1h');
  });
});
