import { CONTENT } from '../../content';
import { currentRealm, positionIndex, stageName, totalStages } from '../../core';
import { QiCanvas } from '../fx/QiCanvas';
import { useGame } from '../game/GameContext';
import { Icon } from './Icon';

export function Cultivator() {
  const s = useGame();
  const realm = currentRealm(s);
  const progress = (positionIndex(s.realm, s.stage) + 1) / totalStages();
  return (
    <section className="stage" aria-label="Your cultivation">
      <QiCanvas />
      <div className="stage-glyph" aria-hidden="true">{realm.glyph}</div>
      <div className="cultivator" style={{ ['--aura' as string]: realm.aura.color }}>
        <Icon name="meditation" size="100%" />
      </div>
      <div className="realm-plate">
        <div className="realm-name" data-testid="realm-name">{realm.name}</div>
        <div className="realm-stage">{stageName(s)}</div>
        <div
          className="path-bar"
          role="progressbar"
          aria-label="Progress along the path"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          title={`Realm ${s.realm + 1} of ${CONTENT.realms.length}`}
        >
          <span style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
    </section>
  );
}
