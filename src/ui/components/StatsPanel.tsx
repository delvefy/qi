import { CONTENT } from '../../content';
import { currentRealm, positionIndex, qiPerSec, stageName, totalStages } from '../../core';
import { formatDuration, formatNumber } from '../format';
import { useGame } from '../game/GameContext';

export function StatsPanel() {
  const s = useGame();
  const n = s.settings.notation;
  const st = s.stats;
  const rows: [string, string][] = [
    ['Realm', `${currentRealm(s).name} — ${stageName(s)}`],
    ['Path walked', `${positionIndex(s.realm, s.stage) + 1} / ${totalStages()} stages`],
    ['Qi / sec', formatNumber(qiPerSec(s), n)],
    ['Highest Qi / sec', formatNumber(st.bestQiPerSec, n)],
    ['Total Qi gathered', formatNumber(s.totalQiEarned, n)],
    ['Meditations', st.clicks.toLocaleString()],
    ['Qi from meditation', formatNumber(st.qiFromClicks, n)],
    ['Breakthroughs', st.breakthroughs.toLocaleString()],
    ['Failed attempts', st.failures.toLocaleString()],
    ['Technique levels learned', st.techniquesBought.toLocaleString()],
    ['Insights', `${s.upgrades.length} / ${CONTENT.upgrades.length}`],
    ['Time cultivating', formatDuration(st.playMs)],
    ['Time in seclusion', formatDuration(st.offlineMs)],
    ['Journey began', new Date(st.startedAt).toLocaleDateString()],
  ];
  return (
    <dl className="stats">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
