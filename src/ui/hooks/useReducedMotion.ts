import { useSyncExternalStore } from 'react';
import { useGame } from '../game/GameContext';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

export function useSystemReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
}

/** Effective reduced-motion: the in-game setting wins, "system" follows the OS. */
export function useReducedMotion(): boolean {
  const pref = useGame().settings.motion;
  const sys = useSystemReducedMotion();
  return pref === 'system' ? sys : pref === 'reduced';
}
