import { describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { LOG_KEYS } from '../core/log';
import { ContentSchema } from './schema';
import { RAW_CONTENT } from './index';

const ICON_DIR = join(import.meta.dir, '../../public/assets/icons');

describe('content', () => {
  test('passes zod validation', () => {
    const r = ContentSchema.safeParse(RAW_CONTENT);
    if (!r.success) console.error(r.error.issues);
    expect(r.success).toBe(true);
  });

  test('has 5 realms (3–9 stages), 6 techniques, 10 upgrades', () => {
    expect(RAW_CONTENT.realms).toHaveLength(5);
    expect(RAW_CONTENT.techniques).toHaveLength(6);
    expect(RAW_CONTENT.upgrades).toHaveLength(10);
  });

  test('every core log key has flavor text', () => {
    for (const k of LOG_KEYS) expect(RAW_CONTENT.flavor[k]?.length ?? 0).toBeGreaterThan(0);
  });

  test('every referenced icon exists and is credited', () => {
    const icons = new Set([...RAW_CONTENT.techniques, ...RAW_CONTENT.upgrades].map((x) => x.icon));
    for (const icon of icons) {
      expect(existsSync(join(ICON_DIR, `${icon}.svg`))).toBe(true);
      expect(RAW_CONTENT.credits.some((c) => c.url.endsWith(`/${icon}.html`))).toBe(true);
    }
  });

  test('schema rejects broken content', () => {
    const bad = structuredClone(RAW_CONTENT);
    bad.techniques[1]!.id = bad.techniques[0]!.id;
    bad.upgrades[0]!.unlock = { realm: 'nowhere', stage: 0 };
    bad.realms[0]!.stages = ['only', 'two'];
    const r = ContentSchema.safeParse(bad);
    expect(r.success).toBe(false);
    expect(r.error!.issues.length).toBeGreaterThanOrEqual(3);
  });
});
