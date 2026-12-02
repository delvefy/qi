import { CONTENT, type Upgrade } from '../../content';
import { isUpgradeUnlocked } from '../../core';
import { formatNumber } from '../format';
import { useGame, useGameActions } from '../game/GameContext';
import { Icon } from './Icon';
import { LockedTeaser } from './LockedTeaser';

export function UpgradeList() {
  const s = useGame();
  const { dispatch } = useGameActions();
  const n = s.settings.notation;
  const available = CONTENT.upgrades.filter((u) => !s.upgrades.includes(u.id) && isUpgradeUnlocked(s, u));
  const owned = CONTENT.upgrades.filter((u) => s.upgrades.includes(u.id));
  const nextLocked = CONTENT.upgrades.find((u) => !isUpgradeUnlocked(s, u));

  const card = (u: Upgrade, isOwned: boolean) => (
    <article key={u.id} className={`row ${isOwned ? 'owned-up' : ''}`} data-testid={`upgrade-${u.id}`}>
      <div className="row-icon">
        <Icon name={u.icon} size={30} />
      </div>
      <div className="row-body">
        <h3>{u.name}</h3>
        <p className="desc">{u.description}</p>
      </div>
      {isOwned ? (
        <span className="seal-stamp" title="Comprehended">悟</span>
      ) : (
        <button
          type="button"
          className="btn-buy"
          data-testid={`buy-upgrade-${u.id}`}
          disabled={s.qi.lt(u.cost)}
          onClick={() => dispatch({ type: 'BUY_UPGRADE', id: u.id })}
        >
          <span className="buy-count">Learn</span>
          <span className="buy-cost">{formatNumber(u.cost, n)}</span>
        </button>
      )}
    </article>
  );

  return (
    <div className="list">
      <p className="muted small">Insights deepen your understanding of the Dao. Each is learned once.</p>
      {available.length === 0 && !nextLocked && owned.length === 0 && <p className="muted">No insights yet.</p>}
      {available.map((u) => card(u, false))}
      {nextLocked && <LockedTeaser unlock={nextLocked.unlock} what="insight" />}
      {owned.length > 0 && (
        <>
          <h4 className="list-sub">Comprehended</h4>
          {owned.map((u) => card(u, true))}
        </>
      )}
    </div>
  );
}
