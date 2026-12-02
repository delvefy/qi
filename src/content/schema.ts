import { z } from 'zod';

/** Identifier used to cross-reference content: lowercase kebab-case. */
export const IdSchema = z.string().regex(/^[a-z][a-z0-9-]*$/, 'ids must be kebab-case');

/** A position on the cultivation path: realm id + 0-based stage index. */
export const UnlockSchema = z.object({
  realm: IdSchema,
  stage: z.number().int().min(0),
});

const HexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const RealmSchema = z.object({
  id: IdSchema,
  name: z.string().min(1),
  /** Short decorative glyph shown in calligraphy font. */
  glyph: z.string().min(1).max(4),
  /** Display names of stages; 3–9 per realm. */
  stages: z.array(z.string().min(1)).min(3).max(9),
  /** Production/click multiplier while in this realm (stage 0). */
  mult: z.number().positive(),
  /** Extra multiplier per stage: realmMult = mult × (1 + stageBonus × stage). */
  stageBonus: z.number().min(0),
  /** Qi cost of breaking through from stage 0; later stages scale by stageGrowth. */
  baseCost: z.number().positive(),
  stageGrowth: z.number().min(1),
  /** Success chance at stage 0 (0–1) and how much it drops per stage. */
  baseChance: z.number().gt(0).max(1),
  chancePenalty: z.number().min(0).max(1),
  aura: z.object({
    color: HexColor,
    accent: HexColor,
    /** Aura radius relative to the cultivator (1 = default). */
    size: z.number().positive(),
  }),
  description: z.string().min(1),
});

export const TechniqueSchema = z.object({
  id: IdSchema,
  name: z.string().min(1),
  icon: z.string().min(1),
  description: z.string().min(1),
  baseCost: z.number().positive(),
  /** Cost multiplier per level owned (cost = baseCost × costGrowth^owned). */
  costGrowth: z.number().gt(1).max(2),
  /** Qi per second per level, before multipliers. */
  baseProd: z.number().positive(),
  unlock: UnlockSchema,
});

export const UpgradeEffectSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('techniqueMult'), technique: IdSchema, mult: z.number().gt(1) }),
  z.object({ type: z.literal('globalMult'), mult: z.number().gt(1) }),
  z.object({ type: z.literal('clickMult'), mult: z.number().gt(1) }),
  z.object({ type: z.literal('clickQpsShare'), add: z.number().gt(0).max(1) }),
  z.object({ type: z.literal('breakthroughChance'), add: z.number().gt(0).max(1) }),
]);

export const UpgradeSchema = z.object({
  id: IdSchema,
  name: z.string().min(1),
  icon: z.string().min(1),
  description: z.string().min(1),
  cost: z.number().positive(),
  unlock: UnlockSchema,
  effect: UpgradeEffectSchema,
});

export const BalanceSchema = z.object({
  clickBase: z.number().positive(),
  /** Fraction of Qi/sec added to each Meditate click. */
  clickQpsShare: z.number().min(0).max(1),
  /** Fraction of the breakthrough cost lost on failure (progress is never lost). */
  failCostFraction: z.number().min(0).max(1),
  /** Bonus success chance per consecutive failure. */
  failStreakBonus: z.number().min(0).max(1),
  minChance: z.number().min(0).max(1),
  offlineCapMs: z.number().int().positive(),
  /** Absences shorter than this are credited silently (no popup). */
  offlinePopupMinMs: z.number().int().min(0),
  logLimit: z.number().int().min(1),
});

/** Flavor text: key -> variants. Variants may use {placeholders}. */
export const FlavorSchema = z.record(z.string(), z.array(z.string().min(1)).min(1));

export const CreditSchema = z.object({
  what: z.string().min(1),
  author: z.string().min(1),
  license: z.string().min(1),
  url: z.url(),
});

export const MetaSchema = z.object({
  title: z.string().min(1),
  series: z.string().min(1),
  tagline: z.string().min(1),
});

export const ContentSchema = z
  .object({
    meta: MetaSchema,
    realms: z.array(RealmSchema).min(1),
    techniques: z.array(TechniqueSchema).min(1),
    upgrades: z.array(UpgradeSchema),
    balance: BalanceSchema,
    flavor: FlavorSchema,
    credits: z.array(CreditSchema),
  })
  .superRefine((c, ctx) => {
    const realmIds = new Map(c.realms.map((r) => [r.id, r] as const));
    const techIds = new Set(c.techniques.map((t) => t.id));
    const dupes = (ids: string[], path: string) => {
      const seen = new Set<string>();
      for (const id of ids) {
        if (seen.has(id)) ctx.addIssue({ code: 'custom', path: [path], message: `duplicate id "${id}"` });
        seen.add(id);
      }
    };
    dupes(c.realms.map((r) => r.id), 'realms');
    dupes(c.techniques.map((t) => t.id), 'techniques');
    dupes(c.upgrades.map((u) => u.id), 'upgrades');

    const checkUnlock = (u: z.infer<typeof UnlockSchema>, path: (string | number)[]) => {
      const realm = realmIds.get(u.realm);
      if (!realm) ctx.addIssue({ code: 'custom', path, message: `unknown realm "${u.realm}"` });
      else if (u.stage >= realm.stages.length)
        ctx.addIssue({ code: 'custom', path, message: `stage ${u.stage} out of range for ${u.realm}` });
    };
    c.techniques.forEach((t, i) => checkUnlock(t.unlock, ['techniques', i, 'unlock']));
    c.upgrades.forEach((u, i) => {
      checkUnlock(u.unlock, ['upgrades', i, 'unlock']);
      if (u.effect.type === 'techniqueMult' && !techIds.has(u.effect.technique))
        ctx.addIssue({ code: 'custom', path: ['upgrades', i, 'effect'], message: `unknown technique "${u.effect.technique}"` });
    });
  });

export type Realm = z.infer<typeof RealmSchema>;
export type Technique = z.infer<typeof TechniqueSchema>;
export type Upgrade = z.infer<typeof UpgradeSchema>;
export type UpgradeEffect = z.infer<typeof UpgradeEffectSchema>;
export type Balance = z.infer<typeof BalanceSchema>;
export type Flavor = z.infer<typeof FlavorSchema>;
export type Unlock = z.infer<typeof UnlockSchema>;
export type Content = z.infer<typeof ContentSchema>;
