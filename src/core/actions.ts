import type { MotionPref, Notation } from './state';

export type BuyCount = 1 | 10 | 'max';

export type Action =
  | { type: 'MEDITATE' }
  | { type: 'BUY_TECHNIQUE'; id: string; count: BuyCount }
  | { type: 'BUY_UPGRADE'; id: string }
  | { type: 'ATTEMPT_BREAKTHROUGH' }
  /** Live loop step. dtMs is the real time since the previous tick. */
  | { type: 'TICK'; dtMs: number }
  /** Returning after an absence: credit offline progress for (now − lastSeen). */
  | { type: 'RETURN_FROM_SECLUSION' }
  | { type: 'DISMISS_OFFLINE' }
  | { type: 'SET_NOTATION'; notation: Notation }
  | { type: 'SET_MOTION'; motion: MotionPref };
