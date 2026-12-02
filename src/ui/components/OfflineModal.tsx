import { useEffect, useRef } from 'react';
import { formatDuration, formatNumber } from '../format';
import { flavorLine } from '../flavor';
import { useGame, useGameActions } from '../game/GameContext';
import { CONTENT } from '../../content';

export function OfflineModal() {
  const s = useGame();
  const { dispatch } = useGameActions();
  const btn = useRef<HTMLButtonElement>(null);
  const p = s.pendingOffline;
  useEffect(() => {
    if (p) btn.current?.focus();
  }, [p]);
  if (!p) return null;
  const capped = p.elapsedMs > p.creditedMs;
  const close = () => dispatch({ type: 'DISMISS_OFFLINE' });
  return (
    <div className="modal-backdrop" onClick={close}>
      <div
        className="modal parchment"
        role="dialog"
        aria-modal="true"
        aria-labelledby="offline-title"
        data-testid="offline-modal"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && close()}
      >
        <h2 id="offline-title">{flavorLine('offlineTitle')}</h2>
        <p>
          You meditated for <strong>{formatDuration(p.elapsedMs)}</strong> and gathered
        </p>
        <p className="modal-gain">+{formatNumber(p.gained, s.settings.notation)} Qi</p>
        {capped && (
          <p className="small muted">
            Seclusion beyond {formatDuration(CONTENT.balance.offlineCapMs)} brings no further gains — the body needs tending too.
          </p>
        )}
        <button ref={btn} type="button" className="btn-seal" onClick={close}>
          Return to the world
        </button>
      </div>
    </div>
  );
}
