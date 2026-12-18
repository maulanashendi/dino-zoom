// Buildings (owner, 2026-12-18): walls, frames, windows, doors, roofs and a whole kampung house, so a
// scene never hand-types a rectangle of planks again. Every rectangle has points along its edges (four
// points would be splined into an oval) and every frame is four bars (a closed ribbon fills, lesson 68).
//   K.wall(pic, [x0, y0, x1, y1], { kind: 'gedek' | 'papan' | 'plester', paint, cell, seed, bone })
//   K.frame(pic, box, { w, paint, sill, bone })                    four bars round a box
//   K.window(pic, box, { paint, view, lit, shutters, bars, bone }) -> { shut(k) }  k 0 open .. 1 shut
//   K.door(pic, box, { paint, inside, lit, hinge, light, bone })  -> { open(k), at }  k 0 shut .. 1 open
//   K.roof(pic, [x0, x1], eave, h, { kind: 'genteng' | 'seng', paint, over, bone })
//   K.house(pic, x, y, w, h, { paint, wall, roof, door, windows, lit, bone }) -> { door, windows, light, box }
//   K.BUILD: paints per time of day (maghrib, day, night); a paint is { wall, wallDark, wood, roof, glass, lamp }
import { shapes as SH } from '../engine/index.js';
import { rng } from '../engine/hash.js';
import { mix } from '../engine/color.js';
import { ink } from './ink.js';

const hx = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
const mx = (a, b, t) => hx(mix(a, b, t));
// a rectangle with points along its edges
export function rect(x0, y0, x1, y1, n = 6) {
  const p = [];
  for (let i = 0; i < n; i++) p.push([x0 + (x1 - x0) * i / n, y0]);
  for (let i = 0; i < n; i++) p.push([x1, y0 + (y1 - y0) * i / n]);
  for (let i = 0; i < n; i++) p.push([x1 - (x1 - x0) * i / n, y1]);
  for (let i = 0; i < n; i++) p.push([x0, y1 - (y1 - y0) * i / n]);
  return p;
}
const bar = (a, b, w) => SH.ribbon([a, b], w, { cap: { start: 'flat', end: 'flat' } });

export const BUILD = {
  maghrib: { wall: ['#a8a4a8', '#8a8a98', '#6e7086', '#565a74'], wallDark: '#3c4060', wood: ['#7a6a72', '#5c5064', '#443c54', '#30283e'], roof: ['#8a6a6e', '#6c5060', '#52404e', '#3a2e3e'],
    glass: ['#3a4256', '#2c3244', '#20242e'], lamp: ['#ffe6a8', '#ffc870', '#e89848', '#a86438'], bamboo: ['#b8ae98', '#a09884', '#868070', '#6a665e'] },
  day: { wall: ['#e0c49a', '#c8a678', '#a8865c', '#86664a'], wallDark: '#5a4232', wood: ['#9a6a44', '#7a5034', '#5a3824', '#3e2618'], roof: ['#c0664a', '#9e4e3a', '#7a3a2e', '#562822'],
    glass: ['#c8dce4', '#a8c4d0', '#7896a8'], lamp: ['#fff4d0', '#ffe2a0', '#f2c070', '#c89050'], bamboo: ['#e8cc94', '#d2aa76', '#b48a58', '#946c42'] },
  night: { wall: ['#5a6078', '#484e68', '#3a3e58', '#2c2e48'], wallDark: '#1c1e30', wood: ['#4a4054', '#3a3246', '#2c2438', '#1e182a'], roof: ['#4a3e50', '#3a3044', '#2c2438', '#1e1a2a'],
    glass: ['#1a2030', '#141826', '#0c0e18'], lamp: ['#ffe0a0', '#ffb860', '#e08038', '#9a5428'], bamboo: ['#6a6874', '#5a5868', '#4a4858', '#3a3848'] },
};
const P = (o) => (typeof o.paint === 'string' ? BUILD[o.paint] : o.paint ?? BUILD.maghrib);

// ---- walls
export function wall(pic, box, o = {}) {
  const [x0, y0, x1, y1] = box, kind = o.kind ?? 'papan', pt = P(o), R = rng(pic.seed, 'wall', o.seed ?? x0 + y0), bone = o.bone;
  const base = { bone, shade: null, round: 0, receive: o.receive ?? 0.6, depth: o.depth ?? 0 };
  if (kind === 'gedek') {
    // woven bamboo (anyaman kepang, a 2/2 twill): bands of strips lying across alternate with bands of strips
    // standing up, each two cells wide per row and stepping one cell per row, so both run down diagonally;
    // the dark ground shows in the thin gaps between them
    const c = o.cell ?? 26, br = o.ramp ?? pt.bamboo, g = Math.max(1.2, c * 0.06);
    pic.shape({ ...base, points: rect(x0, y0, x1, y1, 8), color: br[3], texture: { amount: 0.9 }, strokes: false, edge: { rough: 1.6 } });
    const rows = Math.ceil((y1 - y0) / c);
    for (let s = x0 - (rows + 2) * c, n = 0; s < x1 + c; s += 2 * c, n++) {
      // each row of the band clipped to the wall; the band is the rows it keeps, top to bottom
      const across = n % 2 === 0, right = [], left = [];
      for (let k = 0; k < rows; k++) {
        const ya = y0 + k * c + g, yb = Math.min(y1, y0 + (k + 1) * c) - g, xa = Math.max(x0, s + k * c) + g, xb = Math.min(x1, s + k * c + 2 * c) - g;
        if (xb - xa < c * 0.3 || yb <= ya) { if (right.length) break; continue; }
        right.push([xb, ya], [xb, (ya + yb) / 2], [xb, yb]); left.push([xa, ya], [xa, (ya + yb) / 2], [xa, yb]);
      }
      if (right.length < 6) continue;
      const pts = [...right, ...left.reverse()];
      pic.shape({ ...base, points: pts, ramp: across ? br.slice(0, 3) : br.slice(1, 4), rampVariety: 1, texture: { amount: 0.9, angle: across ? 0 : Math.PI / 2 },
        strokes: { flow: 'facet', straight: true, size: c * 0.42, len: 2.6, jitter: 0.06, dry: 0.3 }, edge: { rough: 0.8, pool: 0.6, inner: 3 }, step: c * 0.25 });
    }
  } else if (kind === 'papan') {
    // planks: the dark gaps are the ground, each plank its own mix, nails top and bottom
    pic.shape({ ...base, points: rect(x0, y0, x1, y1, 8), color: pt.wallDark, texture: { amount: 0.6 }, strokes: false, edge: { rough: 1.2 } });
    const pw = o.cell ?? 62;
    for (let x = x0; x < x1 - 4;) {
      const w = Math.min(x1 - x, pw * R.range(0.8, 1.2));
      pic.shape({ ...base, points: rect(x + 1.5, y0, x + w - 1.5, y1, 6), ramp: o.ramp ?? pt.wood, rampVariety: 1.3, texture: { amount: 1.1, angle: Math.PI / 2 },
        strokes: { flow: 'facet', straight: true, size: Math.min(16, w * 0.32), len: 3.2, jitter: 0.04, dry: 0.3 }, edge: { rough: 1.2, pool: 0.5 } });
      for (const y of [y0 + 18, y1 - 18]) if (y1 - y0 > 80) pic.shape({ ...base, points: SH.blob(x + w / 2, y, 2.6, 2.6, { seed: x, n: 7 }), color: pt.wallDark, texture: null, strokes: false, edge: { rough: 0.4, inner: 1.5 } });
      x += w;
    }
  } else {
    // plaster: one graded wash (darker and damp toward the floor), a darker dado, a few cracks
    const pr = o.ramp ?? pt.wall;
    pic.shape({ ...base, points: rect(x0, y0, x1, y1, 8), ramp: pr.slice(0, 3), rampVariety: 0.9, grade: { color: pr[3], from: y0 + (y1 - y0) * 0.5, to: y1 }, wash: 0.25,
      texture: { amount: 1, angle: 0 }, strokes: { flow: 'facet', straight: true, size: o.stroke ?? 22, len: 2.2, jitter: 0.12 }, edge: { rough: 1.6 } });
    const dy = y1 - (y1 - y0) * 0.22;
    pic.shape({ ...base, points: rect(x0, dy, x1, y1, 8), ramp: pr.slice(1), rampVariety: 0.9, texture: { amount: 1.1, angle: 0 }, strokes: { flow: 'facet', straight: true, size: o.stroke ?? 22, len: 2.4, jitter: 0.1, dry: 0.3 }, edge: { rough: 2.4 } });
    for (let i = 0; i < (o.cracks ?? 3); i++) {
      let x = R.range(x0 + 40, x1 - 40), y = R.range(y0 + 20, dy - 40); const pts = [[x, y]];
      for (let k = 0; k < 5; k++) { x += R.signed(14); y += R.range(8, 20); pts.push([x, y]); }
      ink(pic, pts, { w: 1.6, color: pr[3], bone, seed: i });
    }
  }
}

// ---- four bars round a box (a sill sticks out at the bottom)
export function frame(pic, box, o = {}) {
  const [x0, y0, x1, y1] = box, w = o.w ?? 14, pt = P(o), h = w / 2, sill = o.sill ?? 0;
  const m = { bone: o.bone, ramp: o.ramp ?? pt.wood, rampVariety: 0.7, shade: null, round: 0, texture: { amount: 0.8 }, strokes: false, edge: { rough: 1, pool: 0.4 }, receive: o.receive ?? 0.6, depth: o.depth ?? 0 };
  for (const [a, b] of [[[x0 - h, y0 - h], [x0 - h, y1 + h]], [[x1 + h, y0 - h], [x1 + h, y1 + h]], [[x0 - w, y0 - h], [x1 + w, y0 - h]], [[x0 - w - sill, y1 + h], [x1 + w + sill, y1 + h]]])
    pic.shape({ ...m, points: bar(a, b, w) });
}

// ---- a window: what is behind the glass (lit room, dark room or the outside), a cross, shutters on hinges
export function window(pic, box, o = {}) {
  const [x0, y0, x1, y1] = box, pt = P(o), lit = !!o.lit, bone = o.bone, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const view = o.view ?? (lit ? pt.lamp : pt.glass);
  pic.shape({ bone, points: rect(x0, y0, x1, y1, 6), ramp: view, rampVariety: 0.6, grade: { color: view[view.length - 1], from: y0, to: y1 + (y1 - y0) }, shade: null, round: 0, texture: { amount: 0.5 },
    strokes: false, edge: { rough: 1.2 }, receive: lit ? 0 : 0.4, emissive: lit ? 0.6 : 0, depth: o.depth ?? 0 });
  const fw = o.w ?? Math.max(6, (x1 - x0) * 0.08);
  if (o.bars !== false) for (const [a, b] of [[[cx, y0], [cx, y1]], [[x0, cy], [x1, cy]]]) pic.shape({ bone, points: bar(a, b, fw * 0.6), ramp: o.ramp ?? pt.wood, rampVariety: 0.5, shade: null, round: 0, texture: { amount: 0.6 }, strokes: false, edge: { rough: 0.8, inner: 2 }, receive: 0.5, depth: o.depth ?? 0 });
  frame(pic, box, { ...o, w: fw, sill: fw * 0.8 });
  // shutters: one leaf per side, each on a bone at its hinge, turned edge-on (sx) as it opens
  const leaves = [];
  if (o.shutters !== false) for (const side of [-1, 1]) {
    const hxp = side < 0 ? x0 - fw : x1 + fw, w = (x1 - x0) / 2 + fw * 0.5, b = pic.bone({ parent: bone, x: hxp, y: 0 });
    const lx = side < 0 ? [0, w] : [-w, 0];
    pic.shape({ bone: b, points: rect(lx[0], y0 - fw * 0.5, lx[1], y1 + fw * 0.5, 5), ramp: o.ramp ?? pt.wood, rampVariety: 1, shade: { mode: 'cut', at: 0.2 }, round: 0.2, texture: { amount: 1, angle: Math.PI / 2 },
      strokes: { flow: 'facet', straight: true, size: Math.max(6, w * 0.2), len: 3, jitter: 0.05 }, edge: { rough: 1, pool: 0.4 }, receive: 0.6, depth: o.depth ?? 0 });
    for (let k = 1; k < 4; k++) ink(pic, [[lx[0] + 3, y0 + (y1 - y0) * k / 4], [lx[1] - 3, y0 + (y1 - y0) * k / 4 + 1]], { w: 1.4, color: pt.wallDark, bone: b, seed: k + side });   // louvres
    leaves.push({ b, side });
  }
  const shut = (k) => { const a = Math.max(0, Math.min(1, k)); leaves.forEach(({ b, side }) => b.set({ sx: -(1 - a) * 0.9 + a, x: side < 0 ? x0 - fw : x1 + fw })); };
  shut(o.shut ?? 0);
  return { shut };
}

// ---- a door: the opening (a lit inside or a dark one) and the leaf on its hinge
export function door(pic, box, o = {}) {
  const [x0, y0, x1, y1] = box, pt = P(o), lit = !!o.lit, bone = o.bone, hinge = o.hinge ?? 'left';
  const inside = o.inside ?? (lit ? pt.lamp : pt.glass);
  pic.shape({ bone, points: rect(x0, y0, x1, y1, 6), color: inside[1], grade: { color: inside[inside.length - 1], from: y0 + (y1 - y0) * 0.3, to: y1 + 80 }, shade: null, round: 0,
    texture: { amount: 0.5 }, strokes: false, edge: { rough: 1.2 }, receive: lit ? 0 : 0.4, emissive: lit ? 0.45 : 0, depth: o.depth ?? 0 });
  const fw = o.w ?? Math.max(8, (x1 - x0) * 0.1);
  frame(pic, [x0, y0, x1, y1 + fw * 0.5], { ...o, w: fw, sill: 0 });
  const hxp = hinge === 'left' ? x0 : x1, b = pic.bone({ parent: bone, x: hxp, y: 0 }), dw = x1 - x0, lx = hinge === 'left' ? [0, dw] : [-dw, 0];
  pic.shape({ bone: b, points: rect(lx[0], y0, lx[1], y1, 6), ramp: o.ramp ?? pt.wood, rampVariety: 1, shade: { mode: 'cut', at: 0.2 }, round: 0.2, texture: { amount: 1.1, angle: Math.PI / 2 },
    strokes: { flow: 'facet', straight: true, size: Math.max(6, dw * 0.16), len: 3.4, jitter: 0.05 }, edge: { rough: 1.2, pool: 0.5 }, receive: 0.6, depth: o.depth ?? 0 });
  for (let k = 1; k < 3; k++) ink(pic, [[lx[0] + dw * k / 3, y0 + 4], [lx[0] + dw * k / 3 + 1, y1 - 4]], { w: 1.6, color: pt.wallDark, bone: b, seed: k });
  pic.shape({ bone: b, points: SH.blob(lx[0] + dw * (hinge === 'left' ? 0.85 : 0.15), (y0 + y1) / 2, 3.5, 3.5, { seed: 2, n: 7 }), color: pt.wallDark, shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.4, inner: 1.5 }, receive: 0 });
  const li = lit && o.light !== false ? pic.light({ x: (x0 + x1) / 2, y: y0 + (y1 - y0) * 0.4, z: 40, color: inside[1], intensity: o.glow ?? 0.9, range: (y1 - y0) * 2.4, rim: 0.6, floor: y1 + 10 }) : null;
  const L0 = li != null ? pic.lights[li].intensity : 0;
  // k 1 = wide open: the leaf turned against the wall, edge-on; the lamp's light out of it follows k
  const open = (k) => { const a = Math.max(0, Math.min(1, k)); b.set({ sx: 1 - a * 0.88, x: hxp }); if (li != null) pic.lights[li].intensity = L0 * (0.08 + 0.92 * a); };
  open(o.open ?? 0);
  return { open, at: [(x0 + x1) / 2, y1], light: li };
}

// ---- a roof over [x0, x1] with its eave at y, h tall: genteng (rows of clay tiles) or seng (corrugated)
export function roof(pic, span, eave, h, o = {}) {
  const [x0, x1] = span, pt = P(o), over = o.over ?? 40, bone = o.bone, kind = o.kind ?? 'genteng', R = rng(pic.seed, 'roof', x0);
  const rr = o.ramp ?? pt.roof, top = [x0 + (x1 - x0) * 0.2, x1 - (x1 - x0) * 0.2];
  const outline = [[x0 - over, eave], [top[0], eave - h], [top[1], eave - h], [x1 + over, eave]];
  const side = (a, b, n) => [...Array(n)].map((_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
  pic.shape({ bone, points: outline.flatMap((p, i) => side(p, outline[(i + 1) % 4], 6)), color: rr[3], shade: null, round: 0, texture: { amount: 0.6 }, strokes: false, edge: { rough: 1.6 }, receive: 0.5, depth: o.depth ?? 0 });
  if (kind === 'genteng') {
    // rows from the ridge down: each row a band with a scalloped lower edge (one bump per tile), lit on top
    const rows = Math.max(3, Math.round(h / (o.tile ?? 26)));
    for (let r = 0; r < rows; r++) {
      const ya = eave - h + h * r / rows, yb = eave - h + h * (r + 1) / rows + 3, f = (y) => (eave - y) / h;   // f 1 at the ridge .. 0 at the eave
      const xl = (y) => x0 - over + (top[0] - x0 + over) * f(y), xr = (y) => x1 + over - (x1 + over - top[1]) * f(y);
      const tw = o.tile ?? 26, n = Math.max(2, Math.round((xr(yb) - xl(yb)) / tw)), pts = [];
      pts.push([xl(ya), ya], ...side([xl(ya), ya], [xr(ya), ya], 6).slice(1), [xr(ya), ya]);
      for (let i = n; i >= 0; i--) { const x = xl(yb) + (xr(yb) - xl(yb)) * i / n; pts.push([x, yb - 4]); if (i > 0) pts.push([x - (xr(yb) - xl(yb)) / n / 2, yb + 3 + R.signed(1)]); }
      pic.shape({ bone, points: pts, ramp: rr.slice(0, 3), rampVariety: 1.1, shade: null, round: 0, texture: { amount: 0.9, angle: 0 }, strokes: { flow: 'facet', size: tw * 0.55, len: 1.3, jitter: 0.12 },
        edge: { rough: 1.2, pool: 0.6, inner: 4 }, receive: 0.6, depth: o.depth ?? 0 });
    }
  } else {
    // corrugated iron: the sheet, ridges along the fall, a rust stain
    pic.shape({ bone, points: outline.flatMap((p, i) => side(p, outline[(i + 1) % 4], 6)), ramp: rr.slice(0, 3), rampVariety: 0.8, shade: null, round: 0, texture: { amount: 1, angle: Math.PI / 2 },
      strokes: { flow: 'facet', straight: true, size: 10, len: 4, jitter: 0.04 }, edge: { rough: 1.4 }, receive: 0.6, depth: o.depth ?? 0 });
    for (let x = x0 - over + 14; x < x1 + over; x += 18) { const f = (x - x0 + over) / (x1 - x0 + 2 * over), xt = top[0] + (top[1] - top[0]) * f; ink(pic, [[xt, eave - h + 2], [x, eave - 2]], { w: 1.4, color: rr[3], bone, seed: x }); }
  }
  pic.shape({ bone, points: bar([top[0] - 6, eave - h], [top[1] + 6, eave - h], o.ridge ?? 10), color: rr[3], shade: null, round: 0, texture: { amount: 0.6 }, strokes: false, edge: { rough: 1 }, receive: 0.4, depth: o.depth ?? 0 });
}

// ---- a kampung house seen from the front: wall, the eave's shadow, a door, windows, a roof
export function house(pic, x, y, w, h, o = {}) {
  const pt = P(o), bone = o.bone, x0 = x - w / 2, x1 = x + w / 2, top = y - h, lit = !!o.lit;
  wall(pic, [x0, top, x1, y], { kind: o.wall ?? 'papan', paint: pt, bone, seed: o.seed ?? x, cell: o.cell, depth: o.depth });
  pic.shape({ bone, points: rect(x0, top, x1, top + h * 0.12, 6), color: pt.wallDark, shade: null, round: 0, wash: 0.3, texture: { amount: 0.7 }, strokes: false, edge: { soft: 8, rough: 2 }, receive: 0.2, depth: o.depth ?? 0 });   // the eave's shadow
  const dw = o.doorW ?? w * 0.2, dh = h * 0.74, dx = x0 + w * (o.doorAt ?? 0.3);
  const d = door(pic, [dx - dw / 2, y - dh, dx + dw / 2, y], { paint: pt, lit, bone, hinge: o.hinge ?? 'left', open: o.open ?? 1, glow: o.glow, depth: o.depth });
  const windows = (o.windows ?? [0.72]).map((f) => {
    const ww = w * 0.17, wh = h * 0.32, wx = x0 + w * f, wy = top + h * 0.3;
    return window(pic, [wx - ww / 2, wy, wx + ww / 2, wy + wh], { paint: pt, lit, bone, shut: o.shut ?? 0, depth: o.depth });
  });
  roof(pic, [x0, x1], top + 6, o.roofH ?? h * 0.55, { kind: o.roof ?? 'genteng', paint: pt, bone, over: w * 0.1, tile: o.tile ?? Math.max(14, w * 0.05), depth: o.depth });
  return { door: d, windows, box: [x0, top, x1, y] };
}
