import { useRef, useState } from 'react';
import { clickValue } from '../../core';
import { formatNumber } from '../format';
import { useGame, useGameActions } from '../game/GameContext';
import { Icon } from './Icon';

interface Floater {
  id: number;
  text: string;
  x: number;
}

export function MeditateButton() {
  const s = useGame();
  const { dispatch } = useGameActions();
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const nextId = useRef(0);

  const meditate = (x: number) => {
    const value = formatNumber(clickValue(s), s.settings.notation);
    dispatch({ type: 'MEDITATE' });
    const id = nextId.current++;
    setFloaters((f) => [...f.slice(-8), { id, text: `+${value}`, x }]);
    window.setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 900);
  };

  return (
    <div className="meditate-wrap">
      <button
        type="button"
        className="btn-seal meditate"
        data-testid="meditate"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = e.clientX ? ((e.clientX - r.left) / r.width) * 100 : 50;
          meditate(x);
        }}
      >
        <Icon name="meditation" size={28} />
        <span>Meditate</span>
        <small>+{formatNumber(clickValue(s), s.settings.notation)} Qi</small>
      </button>
      <div className="floaters" aria-hidden="true">
        {floaters.map((f) => (
          <span key={f.id} className="floater" style={{ left: `${f.x}%` }}>
            {f.text}
          </span>
        ))}
      </div>
    </div>
  );
}
