import { useRef, useState } from 'react';
import { CONTENT } from '../content';
import { isUpgradeUnlocked } from '../core';
import { BootScreen } from './components/BootScreen';
import { BreakthroughPanel } from './components/BreakthroughPanel';
import { CreditsPanel } from './components/CreditsPanel';
import { Cultivator } from './components/Cultivator';
import { EventLog } from './components/EventLog';
import { Header } from './components/Header';
import { Icon } from './components/Icon';
import { MeditateButton } from './components/MeditateButton';
import { OfflineModal } from './components/OfflineModal';
import { SettingsPanel } from './components/SettingsPanel';
import { StatsPanel } from './components/StatsPanel';
import { TechniqueList } from './components/TechniqueList';
import { UpgradeList } from './components/UpgradeList';
import { ScreenFx } from './fx/ScreenFx';
import { GameProvider, useGame } from './game/GameContext';
import { useReducedMotion } from './hooks/useReducedMotion';

const TABS = [
  { id: 'techniques', label: 'Techniques', icon: 'lotus', Panel: TechniqueList },
  { id: 'insights', label: 'Insights', icon: 'crystal-growth', Panel: UpgradeList },
  { id: 'chronicle', label: 'Chronicle', icon: 'scroll-unfurled', Panel: () => <EventLog /> },
  { id: 'stats', label: 'Stats', icon: 'hourglass', Panel: StatsPanel },
  { id: 'settings', label: 'Settings', icon: 'cog', Panel: SettingsPanel },
  { id: 'credits', label: 'Credits', icon: 'quill-ink', Panel: CreditsPanel },
] as const;
type TabId = (typeof TABS)[number]['id'];

export function App() {
  return (
    <GameProvider
      fallback={(b, startFresh) => (
        <BootScreen phase={b.phase === 'error' ? 'error' : 'loading'} message={b.phase === 'error' ? b.message : undefined} onStartFresh={startFresh} />
      )}
    >
      <Game />
    </GameProvider>
  );
}

function Game() {
  const s = useGame();
  const reduced = useReducedMotion();
  const [tab, setTab] = useState<TabId>('techniques');
  const root = useRef<HTMLDivElement>(null);
  const active = TABS.find((t) => t.id === tab)!;
  const insightReady = CONTENT.upgrades.some((u) => !s.upgrades.includes(u.id) && isUpgradeUnlocked(s, u) && s.qi.gte(u.cost));

  return (
    <div
      ref={root}
      className={`app ${reduced ? 'reduced-motion' : ''}`}
      onAnimationEnd={(e) => e.target === root.current && root.current?.classList.remove('shake', 'shake-big', 'shake-small')}
    >
      <Header />
      <main className="layout">
        <div className="col-left">
          <Cultivator />
          <MeditateButton />
          <BreakthroughPanel />
          <div className="ticker parchment">
            <EventLog limit={2} />
          </div>
        </div>
        <section className="col-right panel parchment" aria-label={active.label}>
          <nav className="tabs" role="tablist" aria-label="Sections">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`tab-${t.id}`}
                data-testid={`tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls="tabpanel"
                onClick={() => setTab(t.id)}
              >
                <Icon name={t.icon} size={20} />
                <span>{t.label}</span>
                {t.id === 'insights' && insightReady && <i className="dot" aria-label="(new)" />}
              </button>
            ))}
          </nav>
          <div className="tab-panel" id="tabpanel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            <h2 className="tab-title">{active.label}</h2>
            <active.Panel />
          </div>
        </section>
      </main>
      <OfflineModal />
      <ScreenFx shakeTarget={root} />
    </div>
  );
}
