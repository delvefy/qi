import { useEffect, useRef } from 'react';
import { CONTENT } from '../../content';
import { qiPerSec } from '../../core';
import { useFx, useStore } from '../game/GameContext';
import type { FxEvent } from '../game/store';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface Particle {
  angle: number;
  dist: number;
  /** px/s; positive flows inward, negative flies outward. */
  speed: number;
  swirl: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Ring {
  r: number;
  speed: number;
  life: number;
  color: string;
  width: number;
}

const MAX_PARTICLES = 400;

const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: [number, number, number], b: [number, number, number], t: number) =>
  a.map((v, i) => v + (b[i]! - v) * t) as [number, number, number];
const rgba = (c: [number, number, number], a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

/**
 * Canvas layer behind the cultivator: an aura sized/coloured by realm and Qi particles
 * spiralling inward at a rate that grows with log(Qi/sec). Reads state directly from the
 * store each frame (no React re-render), and reacts to FxEvents with bursts and rings.
 */
export function QiCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const store = useStore();
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  const events = useRef<FxEvent[]>([]);
  useFx((e) => events.current.push(e));

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let w = 0;
    let h = 0;
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const particles: Particle[] = [];
    const rings: Ring[] = [];
    let spawnAcc = 0;
    let last = performance.now();
    let raf = 0;
    let auraRgb = hexToRgb(CONTENT.realms[store.getState().realm]!.aura.color);
    let auraScale = 1;
    let flare = 0;

    const spawn = (base: number, color: string, opts: Partial<Particle> = {}) => {
      if (particles.length >= MAX_PARTICLES) particles.shift();
      const maxLife = 1.6 + Math.random() * 1.4;
      particles.push({
        angle: Math.random() * Math.PI * 2,
        dist: base * (0.45 + Math.random() * 0.2),
        speed: base * (0.12 + Math.random() * 0.12),
        swirl: (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.8),
        size: 1 + Math.random() * 2.2,
        life: 0,
        maxLife,
        color,
        ...opts,
      });
    };

    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const s = store.getState();
      const realm = CONTENT.realms[s.realm]!;
      const red = reducedRef.current;
      const base = Math.min(w, h);
      const cx = w / 2;
      const cy = h * 0.5;
      const target = hexToRgb(realm.aura.color);
      const accent = hexToRgb(realm.aura.accent);
      auraRgb = mix(auraRgb, target, Math.min(1, dt * 1.5));
      const goalScale = realm.aura.size * (1 + 0.05 * s.stage);
      auraScale += (goalScale - auraScale) * Math.min(1, dt * 2);
      flare = Math.max(0, flare - dt * 1.2);

      // --- react to game events
      for (const e of events.current.splice(0)) {
        const jade = rgba(mix(auraRgb, accent, 0.5), 1);
        if (e.type === 'meditate') {
          const n = red ? 2 : 9;
          for (let i = 0; i < n; i++)
            spawn(base, jade, { angle: Math.PI / 2 + (Math.random() - 0.5) * 1.2, speed: base * (0.5 + Math.random() * 0.4), maxLife: 1.2 });
          flare = Math.min(1, flare + 0.15);
        } else if (e.type === 'breakthrough') {
          const n = red ? 0 : e.newRealm ? 160 : 70;
          for (let i = 0; i < n; i++)
            spawn(base, rgba(accent, 1), {
              dist: base * 0.08,
              speed: -base * (0.35 + Math.random() * 0.6),
              maxLife: 1.1 + Math.random() * 0.8,
              size: 1.5 + Math.random() * 2.5,
            });
          rings.push({ r: base * 0.1, speed: base * (e.newRealm ? 0.9 : 0.6), life: 1, color: rgba(accent, 1), width: e.newRealm ? 6 : 3 });
          if (e.newRealm) rings.push({ r: base * 0.05, speed: base * 0.45, life: 1.3, color: rgba(target, 1), width: 10 });
          flare = 1;
        } else if (e.type === 'breakthroughFail') {
          const n = red ? 0 : 40;
          for (let i = 0; i < n; i++)
            spawn(base, 'rgb(176,65,62)', { dist: base * 0.1, speed: -base * (0.2 + Math.random() * 0.3), maxLife: 0.9, size: 1 + Math.random() * 2 });
          rings.push({ r: base * 0.12, speed: base * 0.35, life: 0.7, color: 'rgb(176,65,62)', width: 2 });
        } else if (e.type === 'purchase') {
          flare = Math.min(1, flare + 0.3);
        }
      }

      // --- ambient spawn: grows with log10(Qi/sec)
      const qpsLog = Math.max(0, qiPerSec(s).plus(1).log10());
      const rate = Math.min(140, 5 + qpsLog * 12) * (red ? 0.1 : 1);
      spawnAcc += rate * dt;
      const ambient = rgba(mix(auraRgb, accent, 0.35), 1);
      while (spawnAcc >= 1) {
        spawn(base, ambient);
        spawnAcc -= 1;
      }

      // --- draw
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      const pulse = red ? 1 : 1 + 0.035 * Math.sin(t / 650) + 0.02 * Math.sin(t / 211);
      const auraR = base * 0.2 * auraScale * pulse * (1 + flare * 0.25);
      const g = ctx.createRadialGradient(cx, cy, auraR * 0.1, cx, cy, auraR * 1.6);
      g.addColorStop(0, rgba(accent, 0.55 + flare * 0.3));
      g.addColorStop(0.25, rgba(auraRgb, 0.4 + flare * 0.2));
      g.addColorStop(0.6, rgba(auraRgb, 0.12));
      g.addColorStop(1, rgba(auraRgb, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, auraR * 1.6, 0, Math.PI * 2);
      ctx.fill();

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]!;
        p.life += dt;
        const sp = red ? p.speed * 0.4 : p.speed;
        p.dist -= sp * dt;
        p.angle += (p.swirl * dt * base * 0.12) / Math.max(20, p.dist);
        const fadeIn = Math.min(1, p.life / 0.3);
        const lifeLeft = 1 - p.life / p.maxLife;
        const nearCore = p.speed > 0 ? Math.min(1, (p.dist - auraR * 0.15) / (auraR * 0.6)) : 1;
        const a = fadeIn * Math.max(0, lifeLeft) * Math.max(0, nearCore);
        if (a <= 0.01 && p.life > 0.3) {
          particles.splice(i, 1);
          continue;
        }
        const x = cx + Math.cos(p.angle) * p.dist;
        const y = cy + Math.sin(p.angle) * p.dist * 0.85;
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i]!;
        r.life -= dt;
        r.r += r.speed * dt;
        if (r.life <= 0) {
          rings.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.min(1, r.life);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.width * r.life;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r.r, r.r * 0.85, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [store]);

  return <canvas ref={ref} className="qi-canvas" aria-hidden="true" />;
}
