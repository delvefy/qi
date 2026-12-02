import { renderLog } from '../flavor';
import { useGame } from '../game/GameContext';

export function EventLog({ limit }: { limit?: number }) {
  const s = useGame();
  const entries = [...s.log].reverse().slice(0, limit);
  return (
    <ol className="chronicle" aria-label="Chronicle">
      {entries.map((e) => (
        <li key={e.seq} className={`log-${e.key}`}>
          <time dateTime={new Date(e.t).toISOString()}>
            {new Date(e.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </time>
          <span>{renderLog(e, s.settings.notation)}</span>
        </li>
      ))}
    </ol>
  );
}
