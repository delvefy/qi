import { CONTENT } from '../../content';
import { breakthroughChance, breakthroughCost, canAttemptBreakthrough, isPeak, nextPosition } from '../../core';
import { formatNumber, formatPercent } from '../format';
import { useGame, useGameActions } from '../game/GameContext';
import { Icon } from './Icon';

export function BreakthroughPanel() {
  const s = useGame();
  const { dispatch } = useGameActions();
  const n = s.settings.notation;

  if (isPeak(s))
    return (
      <section className="panel parchment breakthrough peak">
        <h2>The Peak</h2>
        <p className="muted">{CONTENT.flavor.peak?.[0]}</p>
      </section>
    );

  const cost = breakthroughCost(s);
  const chance = breakthroughChance(s);
  const next = nextPosition(s)!;
  const nextRealm = CONTENT.realms[next.realm]!;
  const crossing = next.realm !== s.realm;
  const ready = canAttemptBreakthrough(s);
  const pct = Math.min(1, s.qi.div(cost).toNumber());

  return (
    <section className={`panel parchment breakthrough ${ready ? 'ready' : ''} ${crossing ? 'crossing' : ''}`}>
      <h2>
        {crossing ? 'Realm Breakthrough' : 'Breakthrough'}
        <span className="to"> → {crossing ? nextRealm.name : nextRealm.stages[next.stage]}</span>
      </h2>
      <div className="bt-bar" role="progressbar" aria-label="Qi towards breakthrough" aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${pct * 100}%` }} />
      </div>
      <dl className="bt-stats">
        <div>
          <dt>Cost</dt>
          <dd>{formatNumber(cost, n)} Qi</dd>
        </div>
        <div>
          <dt>Success</dt>
          <dd data-testid="bt-chance">{formatPercent(chance)}</dd>
        </div>
        <div>
          <dt>On failure</dt>
          <dd>−{formatNumber(cost.times(CONTENT.balance.failCostFraction), n)} Qi</dd>
        </div>
      </dl>
      {s.failStreak > 0 && (
        <p className="muted small">
          Failure steadies the mind: +{formatPercent(s.failStreak * CONTENT.balance.failStreakBonus)} from {s.failStreak} failed{' '}
          {s.failStreak === 1 ? 'attempt' : 'attempts'}.
        </p>
      )}
      <button
        type="button"
        className="btn-seal gold"
        data-testid="breakthrough"
        disabled={!ready}
        onClick={() => dispatch({ type: 'ATTEMPT_BREAKTHROUGH' })}
      >
        <Icon name="lightning-helix" size={22} />
        <span>Attempt Breakthrough</span>
      </button>
    </section>
  );
}
