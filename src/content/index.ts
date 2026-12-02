import { balance } from './balance';
import { credits } from './credits';
import { flavor } from './flavor';
import { meta } from './meta';
import { realms } from './realms';
import { ContentSchema, type Content } from './schema';
import { techniques } from './techniques';
import { upgrades } from './upgrades';

export const RAW_CONTENT: Content = { meta, realms, techniques, upgrades, balance, flavor, credits };

/** Validated game content. Throws at startup if any content file is malformed. */
export const CONTENT: Content = ContentSchema.parse(RAW_CONTENT);

export type * from './schema';
