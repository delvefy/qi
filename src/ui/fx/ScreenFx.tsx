import { useEffect, useRef, useState } from 'react';
import { CONTENT } from '../../content';
import { useFx, useStore } from '../game/GameContext';
import { useReducedMotion } from '../hooks/useReducedMotion';

type Flash = { id: number; kind: 'success' | 'realm' | 'fail' };

/**
 * Full-screen flash + shake on breakthrough and a calligraphy banner on entering a realm.
 * Shake is applied by toggling a class on the element passed via `shakeTarget`.
 */
export function ScreenFx({ shakeTarget }: { shakeTarget: React.RefObject<HTMLElement | null> }) {
  const store = useStore();
  const reduced = useReducedMotion();
  const [flash, setFlash] = useState<Flash | null>(null);
  const [banner, setBanner] = useState<{ id: number; realm: number } | null>(null);
  const seq = useRef(0);

  const shake = (cls: string) => {
    const el = shakeTarget.current;
    if (!el || reduced) return;
    el.classList.remove('shake', 'shake-big', 'shake-small');
    void el.offsetWidth; // restart animation
    el.classList.add(cls);
  };

  useFx((e) => {
    if (e.type === 'breakthrough') {
      const kind = e.newRealm ? 'realm' : 'success';
      setFlash({ id: ++seq.current, kind });
      shake(e.newRealm ? 'shake-big' : 'shake');
      if (e.newRealm) setBanner({ id: seq.current, realm: store.getState().realm });
    } else if (e.type === 'breakthroughFail') {
      setFlash({ id: ++seq.current, kind: 'fail' });
      shake('shake-small');
    }
  });

  useEffect(() => {
    if (!banner) return;
    const t = window.setTimeout(() => setBanner(null), 2600);
    return () => window.clearTimeout(t);
  }, [banner]);

  const realm = banner ? CONTENT.realms[banner.realm] : null;
  return (
    <>
      {flash && (
        <div
          key={flash.id}
          className={`screen-flash flash-${flash.kind} ${reduced ? 'gentle' : ''}`}
          aria-hidden="true"
          onAnimationEnd={() => setFlash(null)}
        />
      )}
      {realm && (
        <div key={banner!.id} className={`realm-banner ${reduced ? 'gentle' : ''}`} role="status">
          <div className="realm-banner-glyph" style={{ color: realm.aura.color }}>
            {realm.glyph}
          </div>
          <div className="realm-banner-name">{realm.name}</div>
          <div className="realm-banner-desc">{realm.description}</div>
        </div>
      )}
    </>
  );
}
