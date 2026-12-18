// The aperture: our own way from one picture into the next (owner, 2026-12-18, after dino-zoom's
// portal). In dino-zoom the window to the next scene is there whole and only a veil over it is
// scraped away. Here the window itself opens: a hole cut in this picture's paint (a shape with
// `portal`, renderer: view.inner) that grows from a pupil, or parts like a lid from a slit, with
// a rim of its own paint along the ragged edge, while the next picture walks toward us inside it.
//   const ap = K.aperture(pic, { at: [x, y], kind: 'pupil' | 'lid' | points, w, h, from, rim, color, bone })
//   ap.open(k, view)     per frame, k 0..1: 0 = shut (scale `from`), 1 = the hole holds the whole frame of
//                        `view` ({ x, y, zoom } of the outer camera + w, h of the frame in picture px)
//   ap.covers(view)      true once nothing of the outer picture is left in the frame: show the inner alone
//   K.passage(ap, t, [t0, t1], outerView, innerView, o) -> the views of this frame (see below)
import { shapes as SH } from '../engine/index.js';

const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };

// the outline of a hole in its own unit frame (half sizes w, h): a pupil is a round blob, a lid an
// almond with a sharper outer corner
function outline(kind, w, h, seed) {
  if (Array.isArray(kind)) return kind;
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
  const id = pic.shape({ bone, points: outline(kind, w * BIG, h * BIG, o.seed ?? 3), color: o.color ?? '#14121c', shade: null, round: 0, texture: { amount: 0.6 },
    strokes: false, edge: { rough: o.rough ?? 1.4, pool: o.pool ?? 0.9, inner: 16 }, receive: 0, portal: { rim: o.rim ?? 5 } });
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
    for (const [x, y] of [[v.x - hw, v.y - hh], [v.x + hw, v.y - hh], [v.x - hw, v.y + hh], [v.x + hw, v.y + hh]]) q = Math.max(q, Math.hypot((x - cx) / w, (y - cy) / (h * 0.8)));
    return 1.25 * q / s;                                 // the almond is thinner than its ellipse, and the rim must leave too
  };
  return { bone, id, get k() { return k; },
    open(kk, v) {
      k = kk;
      const big = v ? need(v) : 1, u = ease(k), sy = from[1] + (1 - from[1]) * Math.min(1, u * 1.6);   // a lid parts first, then widens
      const g = Math.pow(Math.max(big, 1), u);                                                       // geometric growth: an even speed to the eye
      bone.set({ sx: (from[0] + (1 - from[0]) * u) * g / BIG, sy: sy * g / BIG });
      return this;
    },
    covers: (v) => k >= 1 && need(v) <= Math.min(bone.sx, bone.sy) * BIG * 1.0001,
    center: () => { const m = bone.matrix(); return [m[4], m[5]]; },
  };
}

// One frame of a passage from the outer picture into the inner one. t: scene time; span: when the
// hole opens; outer: { pic, cam }; inner: a view { pic, cam }, or 'next' = the next scene's own frame
// (wewe/film.js puts it in). Returns the views to render: before the span the outer alone, during it
// the outer with the inner behind its hole, once the hole holds the whole frame the inner alone.
// o.frame: { w, h } of the frame in picture px at zoom 1 (default 1600 x 900).
export function passage(ap, t, span, outer, inner = 'next', o = {}) {
  const k = (t - span[0]) / (span[1] - span[0]), fr = o.frame ?? { w: 1600, h: 900 };
  const v = { ...outer.cam, zoom: outer.cam.zoom ?? 1, ...fr };
  ap.open(Math.max(0, Math.min(1, k)), v);
  if (k <= 0) return [outer];
  if (k >= 1 && ap.covers(v)) return [inner];
  return [{ ...outer, inner }];
}
