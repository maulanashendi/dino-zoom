// Things that are not alive: a lantern that lights the scene, a mossy rock.
import { rng } from '../engine/hash.js';
import * as SH from '../engine/shapes.js';
import { NIGHT as P } from './palette.js';

// A standing oil lantern, base at (x, y), s = scale (1 = about 200 px tall). Its metal parts
// take little of its own light (receive 0.3, CLAUDE.md #10), the glass and flame are
// emissive (the bloom source), and it adds the point light that falls on everything near.
// Returns the light's index.
export function lantern(pic, x, y, s = 1, o = {}) {
  const sh = (o2) => pic.shape({ bone: o.bone, ...o2 });   // o.bone: the lantern swings on it
  const metal = { receive: 0.3, texture: { amount: 0.8 }, strokes: false };
  const cut = { mode: 'cut', at: 0.1 };
  const gy = y - 100 * s;                                    // glass center
  // handle: one ribbon over the cap
  const hr = 46 * s, hy = y - 196 * s, arc = [];
  for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.05 + 0.9 * (i / 8)); arc.push([x + Math.cos(a) * hr, hy + Math.sin(a) * hr]); }
  sh({ points: SH.ribbon(arc, 7 * s), color: o.metal ?? P.metal, ...metal, shade: null, edge: { rough: 0.6, inner: 2 } });
  // base plate
  sh({ points: SH.slab(x, y - 14 * s, 112 * s, 26 * s, 0.3), color: o.metal ?? P.metal, ...metal, shade: cut });
  // glass and flame
  sh({ points: SH.slab(x, gy, 92 * s, 140 * s, 0.45), color: o.glass ?? P.glass, emissive: 0.85, shade: null, round: 0, strokes: false,
    texture: { amount: 1.6, angle: 0.8, speckle: 0.6 }, edge: { rough: 0.8 } });
  sh({ points: SH.blob(x, gy + 6 * s, 20 * s, 28 * s, { seed: 2, n: 7 }), color: o.flame ?? P.flame, emissive: 1.2, shade: null, round: 0, strokes: false,
    texture: { amount: 0.6, angle: 0.8 }, edge: { soft: 6, rough: 2.5 } });
  // cap: a trapezoid hood and a rim
  sh({ points: [[x - 50 * s, y - 170 * s], [x + 50 * s, y - 170 * s], [x + 40 * s, y - 190 * s], [x - 40 * s, y - 190 * s]], color: o.metal ?? P.metal, ...metal, shade: cut });
  sh({ points: SH.slab(x, y - 172 * s, 116 * s, 16 * s, 0.4), color: o.metal ?? P.metal, ...metal, shade: cut });
  // two side bars of the frame
  for (const side of [-1, 1]) sh({ points: SH.slab(x + side * 54 * s, gy, 9 * s, 150 * s, 0.4), color: o.frame ?? P.metalDark, ...metal, shade: null, edge: { inner: 3 } });
  return pic.light({ x, y: gy, z: 46 * s, color: o.light ?? P.lamp, intensity: o.intensity ?? 2.2, range: o.range ?? 640 * s, rim: 1.0, bloom: 46 * s, floor: o.floor ?? y });
}

// A boulder resting on the ground at (x, y): flat-bottomed, a cut shade, a cap of moss on top.
export function rock(pic, x, y, r, o = {}) {
  const R = rng(pic.seed, 'rock', Math.round(x), Math.round(y)), depth = o.depth ?? 0;
  const pts = SH.blob(x, y - r * 0.5, r, r * 0.62, { seed: R() * 1e6, n: 9, irregular: 0.12 }).map(([px, py]) => [px, Math.min(py, y + 2)]);
  pic.shape({ points: pts, color: o.color ?? P.rock, depth, cast: o.cast, shade: { mode: 'cut', at: 0.15 }, light: { amount: 0.5, color: P.rockLit },
    round: 0.85, texture: { amount: 1.1 }, edge: { rough: 1.2, pool: 0.5 } });
  if (o.moss === false) return;
  const top = [];
  for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.12 + 0.76 * (i / 6)); top.push([x + Math.cos(a) * r * 0.86, y - r * 0.5 + Math.sin(a) * r * 0.56]); }
  pic.shape({ points: SH.ribbon(top, (t) => r * 0.2 * Math.sin(Math.PI * t) + 2, { cap: { start: 'point', end: 'point' } }), color: o.moss ?? P.moss, depth,
    shade: { mode: 'soft', at: 0.3 }, round: 0.5, texture: { amount: 1 }, strokes: { flow: 'blades', size: 2.5, len: 3, contrast: 0.8 }, edge: { rough: 1.4 } });
}
