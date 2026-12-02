import type { CSSProperties } from 'react';

const BASE = import.meta.env.BASE_URL;

/** Monochrome game-icons.net icon, tinted with currentColor via CSS mask. */
export function Icon({ name, size = 24, className = '' }: { name: string; size?: number | string; className?: string }) {
  const style = {
    '--icon': `url("${BASE}assets/icons/${name}.svg")`,
    width: size,
    height: size,
  } as CSSProperties;
  return <span aria-hidden="true" className={`icon ${className}`} style={style} />;
}
