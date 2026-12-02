import { useEffect, useRef, useState } from 'react';
import { Decimal } from '../../core';

/**
 * Smoothly animates a displayed Decimal towards `target` (exponential ease, ~250ms).
 * Jumps immediately when reduced motion is on or the change is huge (e.g. after import).
 */
export function useTweenedDecimal(target: Decimal, reduced: boolean): Decimal {
  const [shown, setShown] = useState(target);
  const shownRef = useRef(target);
  const targetRef = useRef(target);
  targetRef.current = target;

  useEffect(() => {
    const cur = shownRef.current;
    const ratio = cur.gt(0) ? target.div(cur).toNumber() : Infinity;
    if (reduced || !Number.isFinite(ratio) || ratio > 1e3 || ratio < 1e-3) {
      shownRef.current = target;
      setShown(target);
      return;
    }
    let raf = 0;
    let last = performance.now();
    const frame = (t: number) => {
      const dt = t - last;
      last = t;
      const k = 1 - Math.exp(-dt / 90);
      const goal = targetRef.current;
      const next = shownRef.current.plus(goal.minus(shownRef.current).times(k));
      const done = goal.minus(next).abs().lte(goal.abs().times(1e-4).max(0.005));
      shownRef.current = done ? goal : next;
      setShown(shownRef.current);
      if (!done) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [target, reduced]);

  return shown;
}
