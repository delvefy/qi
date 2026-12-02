/**
 * mulberry32: tiny, fast, deterministic PRNG. State is a single u32 stored in GameState,
 * so every random outcome is reproducible from the seed + action sequence.
 * Returns [value in [0,1), next state].
 */
export function nextRandom(state: number): [number, number] {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
}

/** Normalise any number into a valid u32 seed. */
export const toSeed = (n: number): number => (Math.floor(Math.abs(n)) % 4294967296) >>> 0;
