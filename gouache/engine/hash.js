// Deterministic randomness. Every random value in the engine comes from here.
// Never use Math.random or the clock for anything that changes a mark.

export function hash32(...ints) {
  let h = 0x811c9dc5 | 0;
  for (let v of ints) {
    v = Math.floor(v) | 0;
    h ^= v; h = Math.imul(h, 0x01000193);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d);
    h ^= h >>> 12; h = Math.imul(h, 0x297a2d39);
    h ^= h >>> 15;
  }
  return h >>> 0;
}

export function hash01(...ints) { return hash32(...ints) / 4294967296; }

// mulberry32 stream seeded from a hash
export function rng(...seed) {
  let a = hash32(...seed);
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.pick = (arr) => arr[Math.floor(next() * arr.length) % arr.length];
  next.signed = (amp = 1) => (next() * 2 - 1) * amp;
  return next;
}

// smooth 1D noise, periodic over `period` samples (for hand wobble on closed paths)
export function noise1(x, seed, period = 0) {
  const i = Math.floor(x), f = x - i;
  const wrap = (k) => (period > 0 ? ((k % period) + period) % period : k);
  const a = hash01(wrap(i), seed) * 2 - 1;
  const b = hash01(wrap(i + 1), seed) * 2 - 1;
  const u = f * f * (3 - 2 * f);
  return a + (b - a) * u;
}
