import { CONTENT } from '../../content';
import { qiPerSec } from '../../core';
import { formatNumber } from '../format';
import { useGame } from '../game/GameContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTweenedDecimal } from '../hooks/useTween';

export function Header() {
  const s = useGame();
  const reduced = useReducedMotion();
  const shown = useTweenedDecimal(s.qi, reduced);
  const qps = qiPerSec(s);
  const n = s.settings.notation;
  return (
    <header className="hud">
      <div className="brand">
        <span className="brand-glyph" aria-hidden="true">气</span>
        <div>
          <h1 className="brand-title">{CONTENT.meta.title}</h1>
          <div className="brand-sub">{CONTENT.meta.series}</div>
        </div>
      </div>
      <div className="qi-readout" aria-live="off">
        <div className="qi-amount" data-testid="qi-amount" data-value={s.qi.toString()}>
          {formatNumber(shown, n)}
          <span className="qi-unit">Qi</span>
        </div>
        <div className="qi-rate" data-testid="qi-rate">
          +{formatNumber(qps, n)} / sec
        </div>
      </div>
    </header>
  );
}
