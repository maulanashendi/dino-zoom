// Ink: pen lines over the paint, for the few details paint cannot carry (a crack, a vein, a blade,
// hatching in a shadow). A line is pressed at its start and lifts to a point, wanders a little
// like a hand, and is never black: a deep colour of the picture.
import { rng } from '../engine/hash.js';
import * as SH from '../engine/shapes.js';

export const INK = '#2b1c44';

// One pen line through pts. o: { w (width, picture units), color, bone, depth, seed, wobble }
export function ink(pic, pts, o = {}) {
  const w = o.w ?? 3, R = rng(pic.seed, 'ink', Math.round(pts[0][0] * 7), Math.round(pts[0][1] * 7), o.seed ?? 0), path = [];
  for (let i = 0; i < pts.length - 1; i++) {                     // a hand's wander between the given points
    const [a, b] = [pts[i], pts[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = (o.wobble ?? 0.035) * d;
    path.push(a, [(a[0] + b[0]) / 2 - (b[1] - a[1]) / d * R.signed(k), (a[1] + b[1]) / 2 + (b[0] - a[0]) / d * R.signed(k)]);
  }
  path.push(pts[pts.length - 1]);
  return pic.shape({ bone: o.bone, points: SH.ribbon(path, (t) => w * (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95)) ** 0.7), { cap: { start: 'round', end: 'point' } }),
    color: o.color ?? INK, shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.5, inner: 1.5 }, receive: o.receive ?? 0, depth: o.depth ?? 0 });
}

// Hatching: n parallel lines of about len, spread along (x0, y0) -> (x1, y1), drawn at angle a.
export function hatch(pic, [x0, y0], [x1, y1], n, len, a, o = {}) {
  const R = rng(pic.seed, 'hatch', Math.round(x0), Math.round(y0), n);
  for (let i = 0; i < n; i++) {
    const t = (i + R.range(0.2, 0.8)) / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, l = len * R.range(0.55, 1.1), aa = a + R.signed(0.08);
    ink(pic, [[x, y], [x + Math.cos(aa) * l, y + Math.sin(aa) * l]], { ...o, seed: i });
  }
}
