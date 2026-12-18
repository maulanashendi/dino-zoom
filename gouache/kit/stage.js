// The stage: a flat ground seen from an eye height, things placed on it by distance, and a camera
// that stands in that space (owner, 2026-12-18). One number, the distance d, gives a thing its
// place, its size, its air and how it answers the camera; a scene never types a parallax factor.
//   const st = K.stage(pic, { horizon: 340, eye: 570, d0: 1.5, vp: 700, home: { x: 800, y: 450 } });
//   st.at(d, X)                 -> { x, y, s }: feet and size of a thing at distance d (X = its x as measured at d0)
//   st.plane(d)                 everything added after it stands upright at distance d (Infinity = the sky)
//   st.put(d, X, (x, y, s) => ...)  one thing on its own plane: build it at (x, y) in size s
//   st.set(d, y0, { s, x })     the same for a ready-made set whose ground line is y0 (moved and scaled, not rewritten)
//   st.ground / row / lane      paint lying on the floor, in true perspective under any camera
//   st.camera({ x, y, z, pan: [dx, dy], zoom }) -> the view's { x, y, zoom } for this frame
//       x, y: the camera steps sideways / down (px at the subject); z: it walks forward (distance units,
//       so z = d0 would stand in the subject); pan and zoom turn and tighten the lens (no parallax)
import { shapes as SH } from '../engine/index.js';

export function stage(pic, o) {
  const hz = o.horizon, eye = o.eye, d0 = o.d0 ?? 1.5, vx = o.vp ?? 800, home = o.home ?? { x: 800, y: 450 };
  pic.stage({ vp: [vx, hz], d0, eye });
  const at = (d, X = vx) => ({ x: vx + (X - vx) * d0 / d, y: hz + eye / d, s: d0 / d });
  const paint = (d, p) => ({ shade: null, round: 0, texture: { amount: 0.8, angle: 0 }, strokes: false, edge: { rough: 1.6 }, receive: 0.3, depth: pic.airOf(d), ...p, floor: true });
  return { at, horizon: hz, d0, eye, home,
    plane: (d, pos, s) => pic.plane(d, pos, s),
    put: (d, X, make) => { const a = at(d, X); pic.plane(d); return make(a.x, a.y, a.s); },
    set: (d, y0, q = {}) => { const s = q.s ?? d0 / d; return pic.plane(d, [q.x ?? vx * (1 - s), hz + eye / d - s * y0], s); },
    // a band of ground from distance far to near (near 0 = to under the camera), X from x0 to x1; its
    // brush (p.stroke = size at the subject) shrinks with distance
    ground(far, near, p = {}) {
      const mid = near ? Math.sqrt(far * near) : far * 0.6, y0 = hz + eye / far, y1 = near ? hz + eye / near : hz + eye / 0.1, n = 14, pts = [];
      const [x0, x1] = p.x ?? [vx - 2400, vx + 2400];
      for (let i = 0; i <= n; i++) pts.push([x0 + (x1 - x0) * i / n, y0]);
      const wide = near ? 1 : 3.8;                              // under the camera the floor spreads: a camera pulled back sees its sides
      for (let i = n; i >= 0; i--) pts.push([vx + (x0 + (x1 - x0) * i / n - vx) * wide, y1]);
      const { stroke = 26, x, ...rest } = p;
      return pic.shape(paint(mid, { points: pts, rampVariety: 1.2, texture: { amount: 1, angle: 0 },
        strokes: { flow: 'facet', straight: true, size: Math.max(7, stroke * Math.min(1.3, d0 / mid)), len: 3.6, jitter: 0.08, dry: 0.3 }, edge: { rough: 4, pool: 0 }, receive: 0.15, ...rest }));
    },
    // a strip across the view at distance d (a dyke, a kerb, a shore): w = its width at the subject
    row(d, w, p = {}) {
      const { y, s } = at(d), [x0, x1] = p.x ?? [vx - 2400, vx + 2400], pts = [];
      for (let i = 0; i <= 6; i++) pts.push([x0 + (x1 - x0) * i / 6, y + (i % 2 ? 3 : -3) * s]);
      return pic.shape(paint(d, { points: SH.ribbon(pts, w * s + 1.5, { cap: { start: 'flat', end: 'flat' } }), ...p, x: undefined }));
    },
    // a strip going away from us at X, from distance far to near (a dyke, a path, a furrow)
    lane(X, far, near, w, p = {}) {
      const a = at(far, X), b = at(near, X);
      return pic.shape(paint(Math.sqrt(far * near), { points: SH.ribbon([[a.x, a.y], [b.x, b.y]], (t) => w * (a.s + (b.s - a.s) * t) + 1.5, { cap: { start: 'flat', end: 'flat' } }), ...p }));
    },
    // the pan that puts point p (of a thing at distance d) at `on` of the frame (0.5, 0.5 = its middle) for camera c
    aim(p, c = {}, on = [0.5, 0.5], d = d0) {
      const m = d / Math.max(0.06, d - (c.z ?? 0)), k = d0 / d;
      return [vx + m * (p[0] - vx - (c.x ?? 0) * k) - home.x * 2 * on[0], hz + m * (p[1] - hz - (c.y ?? 0) * k) - home.y * 2 * on[1]];
    },
    camera(c = {}) { pic.camera(c); return { x: home.x + (c.pan?.[0] ?? 0), y: home.y + (c.pan?.[1] ?? 0), zoom: c.zoom ?? 1 }; },
  };
}
