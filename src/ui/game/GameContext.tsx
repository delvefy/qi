import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { newGame, type GameState } from '../../core';
import { idbKV, loadGame, replaceGame, requestPersistence, saveGame, type KV } from '../../save';
import { GameStore, type FxEvent } from './store';

export const AUTOSAVE_MS = 10_000;
const TICK_MS = 100;
const SAVE_SOON_MS = 500;
/** A gap longer than this between ticks (sleep, frozen tab) is treated as an absence. */
const MAX_LIVE_DT_MS = 5_000;

interface Ctx {
  store: GameStore;
  kv: KV;
  /** Save immediately. */
  save: () => Promise<void>;
  /** Replace the game (import / hard reset), backing up the old save. */
  replace: (s: GameState) => Promise<void>;
}

const GameCtx = createContext<Ctx | null>(null);

function useCtx(): Ctx {
  const c = useContext(GameCtx);
  if (!c) throw new Error('GameProvider missing');
  return c;
}

export const useStore = (): GameStore => useCtx().store;
export const useGameActions = () => {
  const { save, replace, store } = useCtx();
  return { dispatch: store.dispatch, save, replace };
};

/** Subscribe to the whole game state (re-renders on every change, ~10×/s). */
export function useGame(): GameState {
  const store = useStore();
  return useSyncExternalStore(store.subscribe, store.getState);
}

export function useFx(handler: (e: FxEvent) => void): void {
  const store = useStore();
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => store.onFx((e) => ref.current(e)), [store]);
}

export function randomSeed(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0]!;
}

type Boot =
  | { phase: 'loading' }
  | { phase: 'ready'; ctx: Ctx }
  | { phase: 'error'; message: string; kv: KV };

/** Loads the save, then runs the game loop and autosave for its children. */
export function GameProvider({ children, fallback }: { children: ReactNode; fallback: (b: Boot, startFresh: () => void) => ReactNode }) {
  const [boot, setBoot] = useState<Boot>({ phase: 'loading' });

  const start = (kv: KV, state: GameState, isNew: boolean) => {
    const store = new GameStore(state);
    const save = () => saveGame(kv, store.getState(), Date.now());
    const replace = async (s: GameState) => {
      store.replace(s);
      await replaceGame(kv, s, Date.now());
    };
    if (!isNew) store.dispatch({ type: 'RETURN_FROM_SECLUSION' });
    void save();
    setBoot({ phase: 'ready', ctx: { store, kv, save, replace } });
  };

  useEffect(() => {
    const kv = idbKV();
    let cancelled = false;
    void requestPersistence();
    loadGame(kv)
      .then((r) => {
        if (cancelled) return;
        if (r.kind === 'loaded') start(kv, r.state, false);
        else if (r.kind === 'empty') start(kv, newGame(randomSeed(), Date.now()), true);
        else setBoot({ phase: 'error', message: r.message, kv });
      })
      .catch((e: unknown) => !cancelled && setBoot({ phase: 'error', message: String(e), kv }));
    return () => {
      cancelled = true;
    };
  }, []);

  useGameLoop(boot.phase === 'ready' ? boot.ctx : null);

  if (boot.phase !== 'ready')
    return (
      <>
        {fallback(boot, () => {
          if (boot.phase === 'error') {
            const s = newGame(randomSeed(), Date.now());
            void replaceGame(boot.kv, s, Date.now()).then(() => start(boot.kv, s, true));
          }
        })}
      </>
    );
  return <GameCtx.Provider value={boot.ctx}>{children}</GameCtx.Provider>;
}

function useGameLoop(ctx: Ctx | null) {
  useEffect(() => {
    if (!ctx) return;
    const { store, save } = ctx;
    let last = Date.now();

    const step = () => {
      if (document.hidden) return; // absence is credited on return, through the offline path
      const now = Date.now();
      const dt = now - last;
      last = now;
      if (dt > MAX_LIVE_DT_MS || dt < 0) store.dispatch({ type: 'RETURN_FROM_SECLUSION' });
      else store.dispatch({ type: 'TICK', dtMs: dt });
    };

    const onVisibility = () => {
      if (document.hidden) {
        step();
        void save();
      } else {
        last = Date.now();
        store.dispatch({ type: 'RETURN_FROM_SECLUSION' });
      }
    };
    const onPageHide = () => void save();

    // Important moments (purchases, breakthroughs) are saved shortly after they happen.
    let soon = 0;
    const offFx = store.onFx((e) => {
      if (e.type === 'meditate') return;
      window.clearTimeout(soon);
      soon = window.setTimeout(() => void save(), SAVE_SOON_MS);
    });

    const tickId = window.setInterval(step, TICK_MS);
    const saveId = window.setInterval(() => void save(), AUTOSAVE_MS);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      offFx();
      window.clearTimeout(soon);
      window.clearInterval(tickId);
      window.clearInterval(saveId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [ctx]);
}
