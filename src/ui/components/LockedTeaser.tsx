import { CONTENT, type Unlock } from '../../content';

export function LockedTeaser({ unlock, what }: { unlock: Unlock; what: string }) {
  const realm = CONTENT.realms.find((r) => r.id === unlock.realm)!;
  return (
    <div className="row locked">
      <div className="row-icon">?</div>
      <div className="row-body">
        <h3>Sealed {what}</h3>
        <p className="small muted">
          Revealed at {realm.name}, {realm.stages[unlock.stage]}.
        </p>
      </div>
    </div>
  );
}
