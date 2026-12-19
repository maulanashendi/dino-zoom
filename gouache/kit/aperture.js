// The aperture: our own way from one picture into the next (owner, 2026-12-18, after dino-zoom's
// portal). In dino-zoom the window to the next scene is there whole and only a veil over it is
// scraped away. Here the window itself opens: a hole cut in this picture's paint (a shape with
// `portal`, renderer: view.inner) that grows from a pupil, or parts like a lid from a slit, with
// a rim of its own paint along the ragged edge, while the next picture walks toward us inside it.
//   const ap = K.aperture(pic, { at: [x, y], kind: 'pupil' | 'lid' | points, w, h, from, rim, color, bone })
//                        rim: the lip of `color` round the hole, a fraction of its half size (0.06)
//   ap.open(k, view)     per frame, k 0..1: 0 = shut (scale `from`), 1 = the hole holds the whole frame of
//                        `view` ({ x, y, zoom } of the outer camera + w, h of the frame in picture px)
//   ap.covers(view)      true once nothing of the outer picture is left in the frame: show the inner alone
//   K.passage(ap, t, [t0, t1], outerView, innerView, o) -> the views of this frame (see below)
import { shapes as SH } from '../engine/index.js';

const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };

// the outline of a hole in its own unit frame (half sizes w, h): a pupil is a round blob, a lid an
// almond with a sharper outer corner
function outline(kind, w, h, seed, big = 1) {
  if (Array.isArray(kind)) return kind.map(([x, y]) => [x * big, y * big]);   // given at the hole's own size, round its centre
  if (kind === 'lid') {
    const pts = [], n = 18;
    for (let i = 0; i <= n; i++) { const u = -1 + 2 * i / n; pts.push([u * w, -h * Math.pow(1 - u * u, 0.62) - 0.12 * h * u]); }
    for (let i = n - 1; i > 0; i--) { const u = -1 + 2 * i / n; pts.push([u * w, h * 0.8 * Math.pow(1 - u * u, 0.9) - 0.12 * h * u]); }
    return pts;
  }
  return SH.blob(0, 0, w, h, { seed, n: 16, irregular: 0.04 });
}

export function aperture(pic, o = {}) {
  const w = o.w ?? 40, h = o.h ?? w, kind = o.kind ?? 'pupil';
  const from = Array.isArray(o.from) ? o.from : [o.from ?? 0.15, o.from ?? 0.15];
  // the outline is built at the size it has when it holds the frame (BIG x), and scaled down: its ragged
  // edge and rim are then a few px wide on screen when it matters, not magnified with the opening
  const BIG = o.big ?? Math.max(4, 900 / Math.min(w, h));
  const bone = pic.bone({ x: o.at?.[0] ?? 0, y: o.at?.[1] ?? 0, parent: o.bone, s: 1 / BIG });
  const R = (o.rim ?? 0.06) * Math.min(w, h) * BIG;               // the lip: a fraction of the hole's half size
  const id = pic.shape({ bone, points: outline(kind, w * BIG, h * BIG, o.seed ?? 3, BIG), color: o.color ?? '#14121c', shade: null, round: 0, texture: { amount: 0.6 },
    strokes: false, edge: { rough: o.rough ?? 1.4, pool: o.pool ?? 0.9, inner: 2.2 * R }, receive: 0, portal: { rim: R } });
  let k = 0;
  // where the hole's centre is on screen and how big one unit of it is, for an outer view
  const onScreen = (v) => {
    const m = bone.matrix();
    const pm = bone.parent ? bone.parent.matrix() : [1, 0];
    return { cx: m[4], cy: m[5], s: Math.hypot(pm[0], pm[1]) };   // the parent's scale (the bone's own may be 0)
  };
  // the scale (x = y) at which an ellipse of half sizes w, h round the hole holds the frame's corners
  const need = (v) => {
    const { cx, cy, s } = onScreen(v), hw = v.w / 2 / v.zoom, hh = v.h / 2 / v.zoom;
    let q = 0;
    for (const [x, y] of [[v.x - hw, v.y - hh], [v.x + hw, v.y - hh], [v.x - hw, v.y + hh], [v.x + hw, v.y + hh]]) q = Math.max(q, Math.hypot((x - cx) / w, (y - cy) / (h * (kind === 'lid' ? 0.8 : 1))));
    return 1.25 * q / s;                                 // the almond is thinner than its ellipse, and the rim must leave too
  };
  return { bone, id, get k() { return k; },
    open(kk, v) {
      k = kk;
      const big = v ? need(v) : 1, u = 0.5 * (ease(k) + Math.max(0, Math.min(1, k)) ** 1.6), sy = from[1] + (1 - from[1]) * (kind === 'lid' ? Math.min(1, u * 1.6) : u);   // a lid parts first, then widens; a pupil grows round
      const g = Math.pow(Math.max(big, 1), u);                                                       // geometric growth: an even speed to the eye
      // a round hole on a foreshortened parent (a turned head) grows out of its squash into a true round
      let fx = 1, fy = 1;
      if (kind === 'pupil' && bone.parent) { const pm = bone.parent.matrix(), ax = Math.hypot(pm[0], pm[1]), ay = Math.hypot(pm[2], pm[3]), m = Math.sqrt(ax * ay); if (ax > 0 && ay > 0) { fx = 1 + (m / ax - 1) * u; fy = 1 + (m / ay - 1) * u; } }
      bone.set({ sx: (from[0] + (1 - from[0]) * u) * g * fx / BIG, sy: sy * g * fy / BIG });
      return this;
    },
    covers: (v) => k >= 1 && need(v) <= Math.min(bone.sx, bone.sy) * BIG * 1.0001,
    center: () => { const m = bone.matrix(); return [m[4], m[5]]; },
  };
}

// One frame of a passage from the outer picture into the inner one: ONE continuous zoom, as in
// dino-zoom, where the next scene sits inside the window at a fixed scale and the camera flies at
// both. Here the inner picture is glued behind the hole at scale s and grows with the outer camera
// (log s rises at a constant rate r, so it feels like one push); once the hole holds the whole frame
// the inner picture plays alone and its push runs out over a tail, s -> 1 (its own camera), never a
// stop. The outer camera must push at the same rate across the span (K.glide).
//   t: scene time; span [t0, t1]: the hole opens; outer: { pic, cam }; inner: { pic, cam } or 'next' (the next
//   scene's own frame, put in by wewe/film.js, at negative time until it begins)
//   o.s0: the inner's scale when the hole starts (default 1/3); o.frame: { w, h } in picture px at zoom 1
// Returns the views; each inner view carries `nest: { s, h: [dx, dy] }` (K.nest applies it to a camera).
export function passage(ap, t, span, outer, inner = 'next', o = {}) {
  const [t0, t1] = span, k = (t - t0) / (t1 - t0), fr = o.frame ?? { w: 1600, h: 900 };
  const s0 = o.s0 ?? 1 / 3, r = -Math.log(s0) / ((t1 - t0) + (o.tail ?? 0.9) / 2);   // the rate; the tail takes r * tail / 2 of the log
  const tail = o.tail ?? 0.9, ls = t <= t1 ? Math.log(s0) + r * (t - t0) : -r * tail / 2 * Math.pow(Math.max(0, 1 - (t - t1) / tail), 2);
  const s = Math.exp(Math.min(0, ls)), v = { ...outer.cam, zoom: outer.cam.zoom ?? 1, ...fr };
  ap.open(Math.max(0, Math.min(1, k)), v);
  if (k <= 0) { ap.bone.set({ sx: 0, sy: 0 }); return [outer]; }      // shut: not there at all (its paint is the rim's)
  // the inner's middle starts on the hole's centre and drifts to the frame's middle as s reaches 1
  const c = ap.center(), w = Math.max(0, Math.min(1, (1 - s) / (1 - s0))), z = v.zoom;
  const nest = { s, h: [(c[0] - v.x) * z * w, (c[1] - v.y) * z * w] };
  if (k >= 1 && ap.covers(v)) return [inner === 'next' ? { next: true, nest } : { ...inner, nest }];
  return [{ ...outer, inner, nest }];
}
// The camera of an inner view inside a passage: its own camera, scaled by s about the hole's centre.
// h is in frame px at zoom 1 of the outer view (the frame's px / fit).
export const nest = (cam, n) => (n ? { ...cam, zoom: (cam.zoom ?? 1) * n.s, x: cam.x - n.h[0] / ((cam.zoom ?? 1) * n.s), y: cam.y - n.h[1] / ((cam.zoom ?? 1) * n.s) } : cam);
// The log of a camera's zoom that starts pushing at a, gains speed until b and then pushes on at the
// rate r (per second): zoom = base * Math.exp(K.glide(t, a, b, r)). Match r to the passage's.
export const glide = (t, a, b, r) => (t <= a ? 0 : t <= b ? r * (t - a) * (t - a) / (2 * (b - a)) : r * ((b - a) / 2 + (t - b)));
// the rate a passage pushes at (for the outer camera's glide)
export const rate = (span, o = {}) => -Math.log(o.s0 ?? 1 / 3) / ((span[1] - span[0]) + (o.tail ?? 0.9) / 2);
