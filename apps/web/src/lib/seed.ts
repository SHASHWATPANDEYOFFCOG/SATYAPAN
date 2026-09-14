/**
 * A seeded PRNG so the demo universe is byte-stable across reloads and
 * machines. A demo that shuffles its own numbers between rehearsal and stage
 * is not a demo, it is a liability.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next(): number {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Rng {
  next(): number;
  int(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
  bool(p?: number): boolean;
}

export function rng(seed: number): Rng {
  const next = mulberry32(seed);
  return {
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    pick: <T,>(items: readonly T[]): T => {
      if (items.length === 0) throw new Error('cannot pick from an empty list');
      return items[Math.floor(next() * items.length)]!;
    },
    bool: (p = 0.5) => next() < p,
  };
}

/**
 * A deterministic 64-hex-character digest used for demo evidence hashes.
 *
 * This is NOT SHA-256 and does not pretend to be: in demo mode nothing is
 * actually hashed, because there is no real payload to hash. It produces a
 * stable, realistic-looking digest so the evidence footer has something honest
 * to display. In live mode the real SHA-256 arrives from the backend with the
 * payload it was computed over.
 */
export function demoDigest(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  let h3 = 0x9e3779b9;
  let h4 = 0x85ebca6b;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 + c, 0x85ebca6b) >>> 0;
    h3 = Math.imul(h3 ^ (c + i), 0xc2b2ae35) >>> 0;
    h4 = Math.imul(h4 + (c * (i + 1)), 0x27d4eb2f) >>> 0;
  }
  const part = (n: number): string => n.toString(16).padStart(8, '0');
  const base = part(h1) + part(h2) + part(h3) + part(h4);
  // Expand deterministically to a full 64 hex characters.
  let out = base;
  let mix = h1 ^ h4;
  while (out.length < 64) {
    mix = Math.imul(mix ^ (mix >>> 13), 0x5bd1e995) >>> 0;
    out += part(mix);
  }
  return out.slice(0, 64);
}
