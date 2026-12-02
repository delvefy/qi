export function BootScreen({ phase, message, onStartFresh }: { phase: 'loading' | 'error'; message?: string; onStartFresh: () => void }) {
  if (phase === 'loading')
    return (
      <div className="boot">
        <div className="boot-glyph" aria-hidden="true">气</div>
        <p>Gathering qi…</p>
      </div>
    );
  return (
    <div className="boot">
      <div className="modal parchment" role="alertdialog" aria-labelledby="boot-err">
        <h2 id="boot-err">Your save could not be read</h2>
        <p>{message}</p>
        <p className="small">
          A copy of the unreadable save has been kept in this browser's storage. If you have an exported save string, start fresh and
          then import it from Settings.
        </p>
        <button type="button" className="btn-seal" onClick={onStartFresh}>
          Start a new journey
        </button>
      </div>
    </div>
  );
}
