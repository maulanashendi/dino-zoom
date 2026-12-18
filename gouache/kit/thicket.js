// Things to look through: boughs with leaves and hanging vines, a thicket (a frame of boughs round a
// gap, for a camera that pushes through), a canopy of leaf masses, leaves that fall. All in the
// picture's ramp language (flat paints, no strokes on small leaves), each bough on a bone that stirs.
import { shapes as SH } from '../engine/index.js';
import { rng } from '../engine/hash.js';
import { pivot } from './rig.js';

export const LEAVES = {                                            // paints by how near the thing is: near = in shade
  lens: { wood: '#0c111c', leaf: ['#1c3038', '#16262f', '#111c27', '#0c141e'], vine: '#090d16' },
  near: { wood: '#141a28', leaf: ['#2c4a50', '#223a46', '#1a2c3a', '#14202e'], vine: '#101622' },
  mid: { wood: '#2a3444', leaf: ['#4a6e68', '#3a5a5c', '#2e4852', '#243a48'], vine: '#1e2836' },
  far: { wood: '#4a566a', leaf: ['#7c9a8e', '#648480', '#527076', '#445e6c'], vine: '#3a4658' },
};
const lance = (x, y, a, len, wid, bend) => { const p = []; for (let j = 0; j <= 5; j++) { const t = j / 5, aa = a + bend * t * t; p.push([x + Math.cos(aa) * len * t, y + Math.sin(aa) * len * t]); }
  return SH.ribbon(p, (t) => wid * Math.sin(Math.PI * Math.min(1, t * 1.1)) ** 0.8 + 1, { cap: { start: 'point', end: 'point' } }); };

// One bough along `path` (root first): tapering wood, sprays of long leaves that hang, a few vines.
// o: { w (root width), paint (LEAVES.x), leaf (length), vines, seed, depth } -> { b, root } for stir()
export function bough(pic, path, o = {}) {
  const R = rng(pic.seed, 'bough', o.seed ?? path[0][0]), P = o.paint ?? LEAVES.mid, w = o.w ?? 26, L = o.leaf ?? 90, b = pic.bone({}), depth = o.depth ?? 0;
  const flat = { bone: b, shade: null, round: 0, strokes: false, depth, receive: o.receive ?? 0.15 };
  const at = (t) => { const f = t * (path.length - 1), i = Math.min(path.length - 2, Math.floor(f)), u = f - i; return [path[i][0] + (path[i + 1][0] - path[i][0]) * u, path[i][1] + (path[i + 1][1] - path[i][1]) * u, Math.atan2(path[i + 1][1] - path[i][1], path[i + 1][0] - path[i][0])]; };
  for (let k = 0; k < (o.vines ?? 2); k++) {                       // vines first: they hang behind the leaves
    const [x, y] = at(R.range(0.3, 0.95)), len = R.range(1.2, 3.6) * L, sw = R.signed(14);
    pic.shape({ ...flat, points: SH.ribbon([[x, y], [x + sw, y + len * 0.5], [x + sw * 0.4, y + len]], (t) => 3.2 * (1 - 0.6 * t) + 1, { cap: { start: 'flat', end: 'point' } }), color: P.vine, texture: { amount: 0.6 }, edge: { rough: 1 } });
  }
  pic.shape({ ...flat, points: SH.ribbon(path, (t) => w * (1 - 0.82 * t) + 2, { cap: { start: 'flat', end: 'point' } }), color: P.wood, shade: { mode: 'cut', at: 0.2 }, round: 0.6, texture: { amount: 1 }, edge: { rough: 1.6 } });
  const n = o.n ?? 9;
  for (let k = 0; k < n; k++) {                                    // sprays: a fan of leaves, most of them hanging
    const t = 0.22 + 0.78 * (k + R.range(0, 0.8)) / n, [x, y, dir] = at(Math.min(1, t)), m = 3 + Math.floor(R() * 3);
    for (let j = 0; j < m; j++) {
      const a = Math.PI / 2 + R.signed(1.25) + 0.25 * Math.cos(dir), len = L * R.range(0.6, 1.15), c = Math.floor(R() * 3);
      pic.shape({ ...flat, points: lance(x + R.signed(8), y + R.signed(6), a, len, len * R.range(0.14, 0.2), R.signed(0.5)), ramp: P.leaf.slice(c, c + 2), rampVariety: 1, shade: { mode: 'cut', at: 0.05, color: P.leaf[3] },
        round: 0.5, texture: { amount: 0.9 }, edge: { rough: 1.8 } });
    }
  }
  return { b, root: path[0], ph: R.range(0, 6.28), k: o.stir ?? 1 };
}
// per frame: every bough turns a little about its root, each with its own slow phase
export function stir(list, t, amount = 0.012) { for (const g of list) pivot(g.b, g.root[0], g.root[1], amount * g.k * (Math.sin(t * 0.7 + g.ph) + 0.4 * Math.sin(t * 1.9 + g.ph * 2))); }

// A thicket: boughs that come in from the frame's edges and stop short of a gap. Authored as one
// 1600 x 900 frame; stand it on a near plane and a camera that walks in sees it open round the gap.
// o: { gap: [x, y, rx, ry], n, paint, seed, leaf, w, trunks: [[x, w]], open: 'top' } -> the boughs (for stir)
export function thicket(pic, o = {}) {
  const R = rng(pic.seed, 'thicket', o.seed ?? 1), [gx, gy, rx, ry] = o.gap ?? [800, 450, 380, 250], n = o.n ?? 6, out = [], P = o.paint ?? LEAVES.mid;
  for (const [x, w] of o.trunks ?? []) {                           // trunks the camera passes between: top to bottom of the frame, leaning a little
    const lean = R.signed(60), path = [[x + lean, -700], [x + lean * 0.3 + R.signed(20), 100], [x - lean * 0.2, 700], [x - lean * 0.6, 1700]];
    pic.shape({ points: SH.ribbon(path, (t) => w * (0.85 + 0.5 * t * t), { cap: { start: 'flat', end: 'flat' } }), ramp: [P.leaf[3], P.wood, P.vine], rampVariety: 1, shade: { mode: 'cut', at: 0.15, color: P.vine }, round: 0.8,
      texture: { amount: 1.2 }, strokes: { flow: 'facet', straight: true, size: 22, len: 3, jitter: 0.12 }, edge: { rough: 2.4 }, depth: o.depth ?? 0, receive: 0.1 });
  }
  for (let i = 0; i < n; i++) {
    const a = (i + R.range(0.1, 0.9)) / n * 6.283 + (o.turn ?? 0), ca = Math.cos(a), sa = Math.sin(a);
    if (o.open === 'top' && sa < 0.15) continue;                   // nothing from above: the camera will rise through here
    const far = 1250, from = [gx + ca * far, gy + sa * far * 0.62], to = [gx + ca * rx * R.range(1.0, 1.35), gy + sa * ry * R.range(1.0, 1.35)], path = [];
    for (let j = 0; j <= 4; j++) { const t = j / 4, bow = Math.sin(Math.PI * t) * R.signed(70); path.push([from[0] + (to[0] - from[0]) * t - sa * bow, from[1] + (to[1] - from[1]) * t + ca * bow + 40 * t * t]); }
    out.push(bough(pic, path, { w: o.w ?? 34, paint: o.paint, leaf: o.leaf ?? 110, n: 11, vines: sa < 0.2 ? 3 : 1, seed: (o.seed ?? 1) * 31 + i, depth: o.depth }));
  }
  return out;
}

// Leaf masses of a crown: scalloped clumps laid back to front, darker underneath. box = [x0, y0, x1, y1]
export function canopy(pic, box, o = {}) {
  const R = rng(pic.seed, 'canopy', o.seed ?? box[0]), P = o.paint ?? LEAVES.mid, n = o.n ?? 14, size = o.size ?? 150;
  for (let i = 0; i < n; i++) {
    const x = R.range(box[0], box[2]), y = box[1] + (box[3] - box[1]) * (i / n) ** 0.8 + R.signed(20), r = size * R.range(0.7, 1.3), c = Math.floor(R() * 2);
    pic.shape({ points: SH.blob(x, y, r, r * R.range(0.42, 0.6), { seed: R() * 1e6, n: 13, irregular: 0.32 }), ramp: P.leaf.slice(c, c + 3), shade: { mode: 'cut', at: 0.1, color: P.leaf[3] }, round: 0.6,
      texture: { amount: 1 }, strokes: { flow: 'facet', straight: true, size: o.stroke ?? 18, len: 2.2, jitter: 0.3 }, edge: { rough: 3 }, depth: o.depth ?? 0, receive: 0.15, rampVariety: o.variety ?? 1.2 });
  }
}

// Leaves coming down: n small leaves, each on its own bone. Returns fall(t). box = where they fall.
export function leafFall(pic, n, box, o = {}) {
  const R = rng(pic.seed, 'fall', o.seed ?? 1), P = o.paint ?? LEAVES.mid, list = [];
  for (let i = 0; i < n; i++) {
    const b = pic.bone({}), len = R.range(16, 30) * (o.size ?? 1);
    pic.shape({ bone: b, points: lance(-len / 2, 0, 0, len, len * 0.2, 0.3), color: P.leaf[Math.floor(R() * 3)], shade: null, round: 0, strokes: false, texture: { amount: 0.8 }, edge: { rough: 1.2 }, receive: 0.2 });
    list.push({ b, x: R.range(box[0], box[2]), y: R(), v: R.range(0.05, 0.09), ph: R.range(0, 6.28), w: R.range(20, 60) });
  }
  return (t) => { for (const l of list) { const u = (l.y + l.v * t) % 1; l.b.set({ x: l.x + l.w * Math.sin(t * 1.1 + l.ph) + 30 * u, y: box[1] + (box[3] - box[1]) * u, rot: 0.9 * Math.sin(t * 1.4 + l.ph) + l.ph }); } };
}
