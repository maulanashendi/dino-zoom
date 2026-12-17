// Point generators for common silhouettes. All return arrays of [x,y] control points
// for Picture.shape({points}). They are deterministic given their seed.

import { rng } from './hash.js';

export function blob(cx, cy, rx, ry = rx, o = {}) {
  const r = rng(o.seed ?? 1, 11), n = o.n ?? 9, irr = o.irregular ?? 0.12, rot = o.rot ?? 0;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r.signed(0.12);
    const k = 1 + r.signed(irr);
    const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
    pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return pts;
}

// almond leaf, base at (x,y), pointing along angle
export function leaf(x, y, len, wid, angle, o = {}) {
  const r = rng(o.seed ?? 1, 23), bend = o.bend ?? r.signed(0.15);
  const local = [
    [0, 0], [len * 0.18, -wid * 0.42], [len * 0.5, -wid * (0.52 + r.signed(0.05))], [len * 0.82, -wid * 0.3],
    [len, bend * wid], [len * 0.8, wid * 0.32], [len * 0.48, wid * (0.5 + r.signed(0.05))], [len * 0.16, wid * 0.38],
  ];
  const c = Math.cos(angle), s = Math.sin(angle);
  return local.map(([u, v]) => { v += bend * (u / len) * (u / len) * wid * 2; return [x + u * c - v * s, y + u * s + v * c]; });
}

// grass blade from base (x,y) with height h, base width w, lean in radians
export function blade(x, y, h, w, lean, o = {}) {
  const r = rng(o.seed ?? 1, 31), curl = o.curl ?? r.signed(0.4);
  const pts = [];
  const path = (t) => {
    const a = lean + curl * t * t;
    return [x + Math.sin(a) * h * t, y - Math.cos(a) * h * t];
  };
  const steps = 4;
  for (let i = 0; i <= steps; i++) { const t = i / steps, [px, py] = path(t), hw = (w / 2) * (1 - t) ** 0.9; pts.push([px - hw, py]); }
  for (let i = steps - 1; i >= 0; i--) { const t = i / steps, [px, py] = path(t), hw = (w / 2) * (1 - t) ** 0.9; pts.push([px + hw, py]); }
  pts.splice(steps + 1, 0, path(1.03));
  return pts;
}

// tapered trunk with root flare, from ground (x,y) up to height h
export function trunk(x, y, h, wBase, wTop, o = {}) {
  const r = rng(o.seed ?? 1, 41), lean = o.lean ?? 0, flare = o.flare ?? 0.6, n = 6;
  const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, yy = y - h * t, cx = x + lean * h * t + r.signed(wBase * 0.03);
    let w = wBase + (wTop - wBase) * t;
    if (t < 0.15) w *= 1 + flare * (1 - t / 0.15) ** 2;
    L.push([cx - w / 2 + r.signed(w * 0.03), yy]); R.push([cx + w / 2 + r.signed(w * 0.03), yy]);
  }
  return [...L, ...R.reverse()];
}

// rounded rectangle-ish slab (points around a box), useful for lantern parts
export function slab(cx, cy, w, h, round = 0.25, o = {}) {
  const rw = (w / 2) * round, rh = (h / 2) * round, x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  const top = o.topScale ?? 1, tx0 = cx - (w / 2) * top, tx1 = cx + (w / 2) * top;
  return [[tx0 + rw, y0], [tx1 - rw, y0], [tx1, y0 + rh], [x1, y1 - rh], [x1 - rw, y1], [x0 + rw, y1], [x0, y1 - rh], [tx0, y0 + rh]];
}

// thick arc band (a ring piece) as one closed path
export function arcBand(cx, cy, r, thick, a0, a1, n = 10) {
  const out = [], inn = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push([cx + Math.cos(a) * (r + thick / 2), cy + Math.sin(a) * (r + thick / 2)]);
    inn.push([cx + Math.cos(a) * (r - thick / 2), cy + Math.sin(a) * (r - thick / 2)]);
  }
  return [...out, ...inn.reverse()];
}

// small wedge (branch stub)
export function wedge(x, y, len, wid, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const P = [[0, -wid / 2], [len * 0.7, -wid * 0.2], [len, 0], [len * 0.7, wid * 0.15], [0, wid / 2]];
  return P.map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]);
}
