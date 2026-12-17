// One wind field per picture drives everything that moves: grass, flowers, bushes, trees.
// After code-frames/codeframes-anime-scenes (MIT, engine/anime/hillside/wind.ts): a breeze that
// breathes, gusts that rise fast and fade slowly and TRAVEL across the picture (a point at x feels
// a gust at t - x / width * travel), a little turbulence on top, and the same field felt late by
// heavy bodies (inertia). Gusts come from the seed, never the clock or Math.random.
import { rng } from '../engine/hash.js';

const smooth = (u) => u * u * (3 - 2 * u);

// o: { seed, width (picture units), travel (s across the width), period (s, the gust pattern loops),
//      breeze (calm strength), gusts (count per period), strength }
export function makeWind(o = {}) {
  const R = rng('wind', o.seed ?? 1);
  const width = o.width ?? 1920, travel = o.travel ?? 0.8, period = o.period ?? 24;
  const breeze = o.breeze ?? 0.22, k = o.strength ?? 1;
  const n = o.gusts ?? 4, gusts = [];
  for (let i = 0; i < n; i++) {             // [start, strength, attack, decay], spread over the period
    gusts.push([((i + 0.25 + R() * 0.5) / n) * period, (0.45 + R() * 0.8) * k, 0.35 + R() * 0.3, 1.2 + R() * 0.4]);
  }
  // gust envelope at x; lagA / lagD: extra seconds of inertia on the rise / on the recovery
  const gust = (x, t, lagA, lagD) => {
    const tt = t - (x / width) * travel;
    let g = 0;
    for (const [t0, a, att, dec] of gusts) {
      for (const rep of [-period, 0, period]) {           // the pattern loops without a seam
        const u = tt - t0 - rep, at = att + lagA, dc = dec + lagD;
        if (u < 0 || u > at + dc * 6) continue;
        g += a * (u < at ? smooth(u / at) : Math.exp(-(u - at) / dc));
      }
    }
    return g;
  };
  const base = (x, t) => breeze + 0.04 * Math.sin(t * 0.7 - x * 0.002);
  const noise = (x) => { const i = Math.floor(x), f = x - i, h = (j) => { const s = Math.sin(j * 127.1 + 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }; return h(i) + (h(i + 1) - h(i)) * smooth(f); };
  return {
    breeze,
    // the fast field (grass, leaf flutter): about 0.2 calm, up to ~1.5 in a gust
    at: (x, t) => (base(x, t) + gust(x, t, 0, 0)) * (1 + 0.12 * noise(t * 2.2 + x * 0.006)),
    // the same through a heavy body's inertia
    lag: (x, t, lagA = 0.5, lagD = 1.2) => base(x, t) + gust(x, t, lagA, lagD),
  };
}

// How each kind of thing answers the wind (code-frames' WRESP, extended with grass and flowers).
//   amp: lean per unit of wind (radians at the tip)   lagA/lagD: inertia   exp: bend curve along the height
//   fq: sway frequency (rad/s, kept slow: fast shaking reads as fake)   osc: sway around the lean
//   leaf: how much its leaf clusters swing on their own
export const RESPONSE = {
  grass:   { amp: 0.32, lagA: 0.0, lagD: 0.1, exp: 1.4, fq: 2.2, osc: 0.35, leaf: 0 },
  flower:  { amp: 0.22, lagA: 0.05, lagD: 0.2, exp: 1.3, fq: 1.9, osc: 0.35, leaf: 0 },
  shrub:   { amp: 0.045, lagA: 0.2, lagD: 0.5, exp: 1.4, fq: 1.2, osc: 0.4, leaf: 0 },   // cloth: subtle, never split
  spray:   { amp: 0.09, lagA: 0.1, lagD: 0.3, exp: 1.2, fq: 1.6, osc: 0.5, leaf: 0.6 },
  whippy:  { amp: 0.06, lagA: 0.1, lagD: 0.3, exp: 1.35, fq: 1.5, osc: 0.3, leaf: 1.2 },  // poplar, birch
  heavy:   { amp: 0.035, lagA: 0.55, lagD: 1.3, exp: 2.6, fq: 1.0, osc: 0.25, leaf: 1.0 }, // oak, linden, spread
  conifer: { amp: 0.04, lagA: 0.35, lagD: 0.6, exp: 3.2, fq: 1.2, osc: 0.25, leaf: 0.6 }, // only the top bends
  hero:    { amp: 0.0, lagA: 0.9, lagD: 1.8, exp: 2.0, fq: 0.8, osc: 0.2, leaf: 0.75 },   // trunk never moves
};
