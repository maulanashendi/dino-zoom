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

// ---- a child's hand: wax crayon passes and a pen outline that never quite fits ----
// One crayon pass: a broad grainy line of even weight, its ends blunt.
export function crayon(pic, pts, o = {}) {
  const w = o.w ?? 10;
  return pic.shape({ bone: o.bone, points: SH.ribbon(pts, (t) => w * (0.82 + 0.18 * Math.sin(t * 9 + (o.seed ?? 0))), { cap: { start: 'round', end: 'round' } }), color: o.color ?? INK,
    shade: null, round: 0, texture: { amount: o.grain ?? 1.8, speckle: 1.4 }, strokes: false, wobble: 1.6, edge: { rough: 3, inner: w * 0.8, pool: 0 }, receive: o.receive ?? 0, depth: o.depth ?? 0 });
}

// Colouring-in: back-and-forth crayon passes across a polygon at angle a, gap apart. Like a child's,
// they stop short of the edge or run over it, lean a little, and skip where the hand lifted.
export function scribble(pic, poly, o = {}) {
  const a = o.angle ?? 0, gap = o.gap ?? 26, w = o.w ?? 10, ca = Math.cos(a), sa = Math.sin(a);
  const R = rng(pic.seed, 'scribble', Math.round(poly[0][0]), Math.round(poly[0][1]), o.seed ?? 0);
  const uv = poly.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca]);
  let v0 = Infinity, v1 = -Infinity; for (const p of uv) { v0 = Math.min(v0, p[1]); v1 = Math.max(v1, p[1]); }
  let k = 0;
  for (let v = v0 + gap * 0.6; v < v1 - gap * 0.3; v += gap * R.range(0.75, 1.3)) {
    const xs = [];
    for (let i = 0; i < uv.length; i++) { const p = uv[i], q = uv[(i + 1) % uv.length]; if ((p[1] - v) * (q[1] - v) < 0) xs.push(p[0] + (q[0] - p[0]) * (v - p[1]) / (q[1] - p[1])); }
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const over = o.over ?? 0.12, len = xs[i + 1] - xs[i]; if (len < w * 2) continue;
      let u = xs[i] + (R() < over ? -R.range(4, 16) : R.range(2, Math.min(22, len * 0.2))); const end = xs[i + 1] + (R() < over ? R.range(4, 16) : -R.range(2, Math.min(22, len * 0.2)));
      while (u < end - w * 2) {                                  // the hand lifts now and then
        const u1 = Math.min(end, u + R.range(o.run?.[0] ?? 160, o.run?.[1] ?? 520)), n = Math.max(2, Math.round((u1 - u) / 90)), tilt = R.signed(0.03) * (u1 - u), pts = [];
        for (let j = 0; j <= n; j++) { const t = j / n, uu = u + (u1 - u) * t, vv = v + tilt * (t - 0.5) + R.signed(gap * 0.16); pts.push([uu * ca - vv * sa, uu * sa + vv * ca]); }
        crayon(pic, pts, { ...o, w: w * R.range(0.8, 1.15), seed: k++ });
        u = u1 + R.range(10, 46);
      }
    }
  }
}

// A pen outline drawn round a splined shape by hand: in a few strokes that start and stop where
// they like, drift off the paint by a pixel or two, and overshoot where they should meet.
export function outline(pic, pts, o = {}) {
  const n = pts.length, R = rng(pic.seed, 'outline', Math.round(pts[0][0]), Math.round(pts[0][1])), loose = o.loose ?? 3, path = [];
  const P = (i) => pts[((i % n) + n) % n];
  for (let i = 0; i < n; i++) for (let s = 0; s < 4; s++) {       // Catmull-Rom through the control points
    const t = s / 4, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], q = [0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t));
    path.push([q[0] + R.signed(loose), q[1] + R.signed(loose)]);
  }
  const m = path.length, parts = o.parts ?? 3, from = o.from ?? 0, span = (o.span ?? 1) * m;
  for (let p = 0; p < parts; p++) {
    const i0 = Math.round(from * m + span * p / parts) - (p ? 2 : 0), i1 = Math.round(from * m + span * (p + 1) / parts) + 2, seg = [];
    for (let i = i0; i <= i1; i += 2) seg.push(path[((i % m) + m) % m]);
    if (seg.length > 1) ink(pic, seg, { ...o, wobble: 0.02, seed: p });
  }
}

// A highlight: one pull of pale opaque paint put on last, loaded where it starts and dragged dry.
export function dab(pic, x, y, len, w, a, o = {}) {
  const c = Math.cos(a), s = Math.sin(a), pts = [[x, y], [x + c * len * 0.5 - s * w * 0.15, y + s * len * 0.5 + c * w * 0.15], [x + c * len, y + s * len]];
  return pic.shape({ bone: o.bone, points: SH.ribbon(pts, (t) => w * (1 - 0.55 * t * t), { cap: { start: 'round', end: 'flat' } }), color: o.color ?? '#fde4e6', shade: null, round: 0,
    texture: { amount: 0.7 }, strokes: false, wobble: 1.5, edge: { rough: 2.6, pool: 0, inner: w * 0.8 }, receive: 0 });
}
