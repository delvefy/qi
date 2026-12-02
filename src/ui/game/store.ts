import { apply, type Action, type Decimal, type GameState } from '../../core';

/** Visual events derived from state changes; consumed by canvas/flash effects. */
export type FxEvent =
  | { type: 'meditate'; value: Decimal }
  | { type: 'breakthrough'; newRealm: boolean }
  | { type: 'breakthroughFail' }
  | { type: 'purchase' };

type Listener = () => void;
type FxListener = (e: FxEvent) => void;

/**
 * Holds the single GameState for the UI. All changes go through dispatch → core.apply,
 * with wall-clock time supplied here (the only place UI reads the clock for game logic).
 */
export class GameStore {
  private state: GameState;
  private listeners = new Set<Listener>();
  private fxListeners = new Set<FxListener>();
  constructor(
    initial: GameState,
    private readonly clock: () => number = () => Date.now(),
  ) {
    this.state = initial;
  }

  getState = (): GameState => this.state;
  now = (): number => this.clock();

  subscribe = (l: Listener): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  onFx = (l: FxListener): (() => void) => {
    this.fxListeners.add(l);
    return () => this.fxListeners.delete(l);
  };

  dispatch = (a: Action): void => {
    const prev = this.state;
    const next = apply(prev, a, this.clock());
    if (next === prev) return;
    this.state = next;
    this.emitFx(prev, next, a);
    for (const l of this.listeners) l();
  };

  /** Swap the whole state (import / hard reset). */
  replace = (s: GameState): void => {
    this.state = s;
    for (const l of this.listeners) l();
  };

  private emitFx(prev: GameState, next: GameState, a: Action) {
    let e: FxEvent | null = null;
    if (a.type === 'MEDITATE') e = { type: 'meditate', value: next.qi.minus(prev.qi) };
    else if (next.stats.breakthroughs > prev.stats.breakthroughs)
      e = { type: 'breakthrough', newRealm: next.realm !== prev.realm };
    else if (next.stats.failures > prev.stats.failures) e = { type: 'breakthroughFail' };
    else if (a.type === 'BUY_TECHNIQUE' || a.type === 'BUY_UPGRADE') e = { type: 'purchase' };
    if (e) for (const l of this.fxListeners) l(e);
  }
}
