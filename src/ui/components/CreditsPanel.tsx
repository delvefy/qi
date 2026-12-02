import { CONTENT } from '../../content';

export function CreditsPanel() {
  return (
    <div className="credits">
      <p>
        <strong>{CONTENT.meta.title}</strong> is set in the world of <em>{CONTENT.meta.series}</em>.
      </p>
      <h4 className="list-sub">Assets &amp; libraries</h4>
      <ul>
        {CONTENT.credits.map((c) => (
          <li key={c.what}>
            <a href={c.url} target="_blank" rel="noopener noreferrer">
              {c.what}
            </a>{' '}
            — {c.author} <span className="muted">({c.license})</span>
          </li>
        ))}
      </ul>
      <p className="small muted">
        Icons from <a href="https://game-icons.net" target="_blank" rel="noopener noreferrer">game-icons.net</a>, licensed under{' '}
        <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">CC BY 3.0</a>. Recolored.
      </p>
      <p className="small muted">No accounts, no tracking. Your progress lives only in this browser — export it from Settings to keep a copy.</p>
    </div>
  );
}
