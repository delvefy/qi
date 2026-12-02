import type { Flavor } from './schema';

/**
 * Event-log and UI flavor text. Keys used by core are listed in core/log.ts (LOG_KEYS);
 * a test fails if any is missing here. Each key has 1+ variants, picked in rotation.
 * Placeholders: {realm} {stage} {technique} {upgrade} {qi} {duration} {chance}
 *
 * TODO(series): rewrite in the voice of the books.
 */
export const flavor: Flavor = {
  awaken: [
    'You sit beneath the old pine. The wind stops to listen. Your cultivation begins.',
  ],
  breakthrough: [
    'The bottleneck shatters. You stand at {realm}, {stage}.',
    'Qi floods meridians that were dry a breath ago. {realm}, {stage}.',
    'Something in you loosens, then locks into a higher place. {realm}, {stage}.',
  ],
  breakthroughFail: [
    'The qi recoils. You spit blood, steady yourself, and try to remember the shape of the wall.',
    'Close. The bottleneck held — {qi} Qi scattered back into the valley.',
    'Your meridians burn. Not yet. The Dao is patient; so must you be.',
  ],
  newRealm: [
    'Heaven trembles. You have stepped into {realm}.',
    'The old world grows small behind you. {realm} opens like a door of light.',
  ],
  peak: [
    'You stand at the peak of the known path. Beyond this, the books are silent — for now.',
  ],
  firstTechnique: [
    'You begin practicing {technique}.',
    'A new path of practice opens: {technique}.',
  ],
  upgrade: [
    'Insight gained: {upgrade}.',
    'You comprehend {upgrade}. The world looks slightly different.',
  ],
  seclusion: [
    'You emerge from {duration} of seclusion with {qi} Qi.',
  ],
  offlineTitle: ['While you cultivated in seclusion…'],
};
