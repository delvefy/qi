import { useState } from 'react';
import { newGame, type MotionPref, type Notation } from '../../core';
import { exportSave, importSave } from '../../save';
import { randomSeed, useGame, useGameActions, useStore } from '../game/GameContext';

const RESET_WORD = 'ascend';

export function SettingsPanel() {
  const s = useGame();
  const store = useStore();
  const { dispatch, save, replace } = useGameActions();
  const [exported, setExported] = useState('');
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState('');
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmImport, setConfirmImport] = useState(false);
  const [resetText, setResetText] = useState('');
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const doExport = () => {
    setExported(exportSave(store.getState(), Date.now()));
    setCopied(false);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(exported);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  const validateImport = () => {
    try {
      importSave(importText);
      setConfirmImport(true);
      setImportMsg(null);
    } catch (e) {
      setConfirmImport(false);
      setImportMsg({ ok: false, text: e instanceof Error ? e.message : String(e) });
    }
  };
  const doImport = async () => {
    try {
      const r = importSave(importText);
      await replace(r.state);
      setImportText('');
      setConfirmImport(false);
      setImportMsg({ ok: true, text: 'Save restored. Your previous save was kept as a backup.' });
    } catch (e) {
      setImportMsg({ ok: false, text: e instanceof Error ? e.message : String(e) });
    }
  };
  const doReset = async () => {
    await replace(newGame(randomSeed(), Date.now()));
    setResetText('');
  };

  return (
    <div className="settings">
      <fieldset>
        <legend>Numbers</legend>
        <Radio<Notation>
          name="notation"
          value={s.settings.notation}
          options={[
            ['suffix', 'Suffixes (1.5M, 2.3Qa…)'],
            ['scientific', 'Scientific (1.5e6)'],
          ]}
          onChange={(notation) => dispatch({ type: 'SET_NOTATION', notation })}
        />
      </fieldset>

      <fieldset>
        <legend>Motion</legend>
        <Radio<MotionPref>
          name="motion"
          value={s.settings.motion}
          options={[
            ['system', 'Follow system setting'],
            ['reduced', 'Reduced (no shake; softer flashes, few slow particles)'],
            ['full', 'Full effects'],
          ]}
          onChange={(motion) => dispatch({ type: 'SET_MOTION', motion })}
        />
      </fieldset>

      <fieldset>
        <legend>Save</legend>
        <p className="small muted">The game saves itself every 10 seconds and whenever you leave the page.</p>
        <button
          type="button"
          className="btn"
          onClick={() => void save().then(() => setSavedAt(Date.now()))}
        >
          Save now
        </button>
        {savedAt && <span className="small muted"> Saved.</span>}
      </fieldset>

      <fieldset>
        <legend>Export</legend>
        <p className="small muted">Copy this string somewhere safe. It holds your whole journey.</p>
        <button type="button" className="btn" data-testid="export-generate" onClick={doExport}>
          Generate save string
        </button>
        {exported && (
          <>
            <textarea readOnly data-testid="export-text" value={exported} rows={4} onFocus={(e) => e.currentTarget.select()} />
            <button type="button" className="btn" onClick={() => void copy()}>
              {copied ? 'Copied ✓' : 'Copy to clipboard'}
            </button>
          </>
        )}
      </fieldset>

      <fieldset>
        <legend>Import</legend>
        <textarea
          data-testid="import-text"
          value={importText}
          rows={4}
          placeholder="Paste a save string (QI1:…)"
          onChange={(e) => {
            setImportText(e.target.value);
            setConfirmImport(false);
            setImportMsg(null);
          }}
        />
        {!confirmImport ? (
          <button type="button" className="btn" data-testid="import-submit" disabled={!importText.trim()} onClick={validateImport}>
            Import
          </button>
        ) : (
          <div className="confirm">
            <p className="small">This replaces your current journey with the imported one.</p>
            <button type="button" className="btn danger" data-testid="import-confirm" onClick={() => void doImport()}>
              Replace my progress
            </button>
            <button type="button" className="btn" onClick={() => setConfirmImport(false)}>
              Cancel
            </button>
          </div>
        )}
        {importMsg && (
          <p role="status" className={`small ${importMsg.ok ? 'ok' : 'error'}`}>
            {importMsg.text}
          </p>
        )}
      </fieldset>

      <fieldset className="danger-zone">
        <legend>Hard reset</legend>
        <p className="small">
          Erase this journey and begin again from nothing. Type <strong>{RESET_WORD}</strong> to confirm. (The current save is kept as
          a single backup.)
        </p>
        <input
          type="text"
          data-testid="reset-input"
          value={resetText}
          onChange={(e) => setResetText(e.target.value)}
          autoComplete="off"
          aria-label={`Type ${RESET_WORD} to confirm`}
        />
        <button
          type="button"
          className="btn danger"
          data-testid="reset-submit"
          disabled={resetText.trim().toLowerCase() !== RESET_WORD}
          onClick={() => void doReset()}
        >
          Begin anew
        </button>
      </fieldset>
    </div>
  );
}

function Radio<T extends string>({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <div className="radios">
      {options.map(([v, label]) => (
        <label key={v}>
          <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} />
          {label}
        </label>
      ))}
    </div>
  );
}
