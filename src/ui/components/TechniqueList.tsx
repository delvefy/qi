import { useState } from 'react';
import { CONTENT } from '../../content';
import {
  isTechniqueUnlocked,
  techniqueCost,
  techniqueMaxAffordable,
  techniqueQps,
  type BuyCount,
  type GameState,
} from '../../core';
import type { Technique } from '../../content';
import { formatNumber } from '../format';
import { useGame, useGameActions } from '../game/GameContext';
import { Icon } from './Icon';
import { LockedTeaser } from './LockedTeaser';

const AMOUNTS: BuyCount[] = [1, 10, 'max'];

export function TechniqueList() {
  const s = useGame();
  const [amount, setAmount] = useState<BuyCount>(1);
  const unlocked = CONTENT.techniques.filter((t) => isTechniqueUnlocked(s, t));
  const nextLocked = CONTENT.techniques.find((t) => !isTechniqueUnlocked(s, t));

  return (
    <div className="list">
      <div className="list-head">
        <p className="muted small">Techniques gather Qi while you rest.</p>
        <div className="segmented" role="group" aria-label="Buy amount">
          {AMOUNTS.map((a) => (
            <button key={a} type="button" aria-pressed={amount === a} onClick={() => setAmount(a)}>
              {a === 'max' ? 'Max' : `×${a}`}
            </button>
          ))}
        </div>
      </div>
      {unlocked.map((t) => (
        <TechniqueRow key={t.id} s={s} t={t} amount={amount} />
      ))}
      {nextLocked && <LockedTeaser unlock={nextLocked.unlock} what="technique" />}
    </div>
  );
}

function TechniqueRow({ s, t, amount }: { s: GameState; t: Technique; amount: BuyCount }) {
  const { dispatch } = useGameActions();
  const n = s.settings.notation;
  const owned = s.techniques[t.id] ?? 0;
  const count = amount === 'max' ? Math.max(1, techniqueMaxAffordable(s, t)) : amount;
  const cost = techniqueCost(s, t, count);
  const affordable = s.qi.gte(cost);
  const total = techniqueQps(s, t);
  const each = owned > 0 ? total.div(owned) : techniqueQps({ ...s, techniques: { ...s.techniques, [t.id]: 1 } }, t);

  return (
    <article className="row" data-testid={`technique-${t.id}`}>
      <div className="row-icon">
        <Icon name={t.icon} size={34} />
      </div>
      <div className="row-body">
        <h3>
          {t.name} <span className="owned" data-testid={`owned-${t.id}`}>{owned}</span>
        </h3>
        <p className="desc">{t.description}</p>
        <p className="small">
          +{formatNumber(each, n)}/s each
          {owned > 0 && <span className="muted"> · {formatNumber(total, n)}/s total</span>}
        </p>
      </div>
      <button
        type="button"
        className="btn-buy"
        data-testid={`buy-${t.id}`}
        disabled={!affordable}
        onClick={() => dispatch({ type: 'BUY_TECHNIQUE', id: t.id, count: amount })}
      >
        <span className="buy-count">×{count}</span>
        <span className="buy-cost">{formatNumber(cost, n)}</span>
      </button>
    </article>
  );
}
