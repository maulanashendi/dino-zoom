// Plants, painted as stacked gouache shapes. Each function is (pic, x, y, size, o) with
// (x, y) the root on the ground, deterministic from the picture seed and its position,
// and sways in the wind (kit/rig.js) unless o.still. Like dino-zoom's src/kit/plants.js.
import { rng } from '../engine/hash.js';
import { mix } from '../engine/color.js';
import * as SH from '../engine/shapes.js';
import { NIGHT as P } from './palette.js';
import { sway } from './rig.js';

const R0 = (pic, name, x, y) => rng(pic.seed, name, Math.round(x * 10), Math.round(y * 10));
const bendOf = (pic, x, y, h, o, cls) => (o.still ? {} : sway(pic, [x, y], h, { cls, amp: o.amp }));

// A tuft: blades fanned from one root, back blades darker, front ones lighter, each
// a ribbon that tapers to a point. depth 0..1 hazes the whole tuft.
export function grassTuft(pic, x, y, h, o = {}) {
  const R = R0(pic, 'tuft', x, y), depth = o.depth ?? 0;
  const n = o.n ?? 9 + Math.floor(R() * 6);
  const colors = o.colors ?? [P.grassDark, P.grass, P.grassMid, P.grassLit];
  const bend = bendOf(pic, x, y, h, o, 'grass');
  const order = [...Array(n).keys()].sort(() => R() - 0.5);
  order.forEach((i, k) => {
    const t = n > 1 ? i / (n - 1) : 0.5;
    const lean = (t - 0.5) * (o.spread ?? 1.1) + R.signed(0.12);
    const bh = h * (0.55 + 0.45 * Math.sin(Math.PI * (0.2 + 0.6 * t))) * R.range(0.75, 1.15);
    const front = k / Math.max(1, n - 1);                 // later = in front = lighter
    const col = colors[Math.min(colors.length - 1, Math.floor(front * colors.length))];
    pic.shape({
      points: SH.blade(x + R.signed(h * 0.08), y + R.range(0, 3), bh, (o.width ?? h * 0.09) * R.range(0.7, 1.2), lean, { seed: R() * 1e6, curl: lean * 0.8 + R.signed(0.25) }),
      color: col, depth, ...bend, round: 0.5, strokes: false,
      shade: { mode: 'soft', at: 0.25, soft: 0.5 }, texture: { amount: 0.5 }, edge: { rough: 0.5, inner: 2.5, pool: 0.25 }, step: 4.5,
    });
  });
}

// One leaf on a short stalk; the building block of bushes and sprays.
function leafShape(pic, x, y, len, ang, col, R, extra = {}) {
  pic.shape({
    points: SH.leaf(x, y, len, len * (extra.wide ?? 0.36), ang, { seed: R() * 1e6 }),
    color: col, shade: { mode: 'cut', at: 0.12 }, light: { amount: 0.5 }, round: 0.6,
    texture: { amount: 0.7 }, strokes: { contrast: 0.5, accent: 0 }, edge: { rough: 0.7, inner: 4, pool: 0.3 }, ...extra.shape,
  });
}

// A bush: a dark mass painted first, then leaves radiating out of it, back leaves dark,
// front leaves lighter (light comes from the lit edge of each leaf, not a halo).
export function bush(pic, x, y, r, o = {}) {
  const R = R0(pic, 'bush', x, y), depth = o.depth ?? 0;
  const bend = bendOf(pic, x, y, r * 1.6, o, 'shrub');
  const sh = { depth, ...bend };
  pic.shape({ points: SH.blob(x, y - r * 0.5, r * 0.85, r * 0.5, { seed: R() * 1e6, n: 11, irregular: 0.22 }), color: o.mass ?? '#24504a', ...sh,
    shade: { mode: 'soft', at: 0.25, soft: 0.7 }, round: 0.7, texture: { amount: 0.8 }, strokes: { flow: 'contour', contrast: 0.6 }, edge: { rough: 1.1 } });
  // leaves cover the whole clump: each starts inside the mass and points outward from its
  // center; low leaves are darker (in the clump's own shade), the top and front ones lighter
  const n = o.leaves ?? Math.round(26 + r / 3);
  const tones = o.colors ?? [P.leafDark, P.bush, P.leaf, P.leafLit];
  const cy = y - r * 0.55;
  const ls = [];
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2;                     // all round; the ground hides what is below
    const rr = R.range(0.1, 0.75);
    const bx = x + Math.cos(a) * rr * r * 1.0, by = cy + Math.sin(a) * rr * r * 0.62;
    const up = (cy + r * 0.62 - by) / (r * 1.24);           // 0 at the bottom of the clump, 1 at its top
    ls.push({ bx, by, a, rr, up });
  }
  ls.sort((p, q) => p.up - q.up || p.rr - q.rr);                  // bottom first, top last
  ls.forEach(({ bx, by, a, up }) => {
    const k = Math.min(tones.length - 1, Math.max(0, Math.floor((up * 0.8 + R() * 0.35) * tones.length)));
    // leaves reach up toward the light and only partly outward (all-outward reads as a sea urchin)
    const ox = Math.cos(a), oy = Math.sin(a) * 0.4 - 1.1;
    leafShape(pic, bx, by, r * R.range(0.3, 0.48), Math.atan2(oy, ox) + R.signed(0.3), tones[k], R, { shape: sh });
  });
}

// A leafy spray: a thin stem with alternating leaves along it (overhanging foliage).
export function leafSpray(pic, x, y, len, ang, o = {}) {
  const R = R0(pic, 'spray', x, y), depth = o.depth ?? 0, curl = o.curl ?? R.signed(0.5);
  const path = [];
  for (let i = 0; i <= 6; i++) { const t = i / 6, a = ang + curl * t * t; path.push([x + Math.cos(a) * len * t, y + Math.sin(a) * len * t]); }
  const bend = bendOf(pic, x, y, len, o, 'spray');
  const sh = { depth, ...bend };
  pic.shape({ points: SH.ribbon(path, (t) => (o.stem ?? 3) * (1 - 0.6 * t) + 0.8, { cap: { end: 'point' } }), color: o.stemColor ?? P.leafDark, ...sh,
    shade: null, texture: { amount: 0.5 }, strokes: false, edge: { rough: 0.5, inner: 2 } });
  // leaves sit close along the stem, pointing forward (a ladder of perpendicular leaves reads as a comb)
  const n = o.leaves ?? Math.max(5, Math.round(len / 16));
  const tones = o.colors ?? [P.leafDark, P.bush, P.leaf, P.leafLit];
  for (let i = 0; i < n; i++) {
    const t = 0.12 + 0.86 * (i / (n - 1)), k = Math.min(5, Math.floor(t * 6)), f = t * 6 - k;
    const p = [path[k][0] + (path[k + 1][0] - path[k][0]) * f, path[k][1] + (path[k + 1][1] - path[k][1]) * f];
    const dir = ang + curl * t * t, side = i % 2 ? 1 : -1;
    // small at the base, fullest past the middle, small again at the tip; darker toward the base
    const ll = len * (o.leaf ?? 0.15) * (0.5 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.08))) * R.range(0.8, 1.15);
    // never the darkest paint: against the night sky it read as black pills
    const tone = tones[Math.min(tones.length - 1, Math.max(1, Math.floor((0.35 + 0.55 * t + R.signed(0.25)) * tones.length)))];
    // narrow, softly shaded leaves: a broad almond with a cut down its middle reads as a pill
    leafShape(pic, p[0], p[1], ll, dir + side * R.range(0.3, 0.65), tone, R, { shape: { ...sh, shade: { mode: 'soft', at: 0.15, soft: 0.7 } }, wide: R.range(0.24, 0.32) });
  }
}

// A small wildflower: stem, five petals (paler at the tips), a warm center.
export function flower(pic, x, y, h, o = {}) {
  const R = R0(pic, 'flower', x, y), depth = o.depth ?? 0;
  const lean = o.lean ?? R.signed(0.25);
  const head = [x + Math.sin(lean) * h, y - Math.cos(lean) * h];
  const bend = bendOf(pic, x, y, h, o, 'flower');
  const sh = { depth, ...bend };
  pic.shape({ points: SH.ribbon([[x, y], [x + Math.sin(lean) * h * 0.5 + R.signed(3), y - h * 0.5], head], 2.4, { cap: { start: 'flat' } }), color: P.grassDark, ...sh,
    shade: null, texture: { amount: 0.4 }, strokes: false, edge: { rough: 0.4, inner: 1.5 } });
  if (o.leaf !== false) leafShape(pic, x + Math.sin(lean) * h * 0.3, y - h * 0.3, h * 0.38, -Math.PI / 2 + lean + (R() < 0.5 ? -0.9 : 0.9), P.grass, R, { shape: sh, wide: 0.3 });
  const r = o.r ?? h * 0.3, petals = o.petals ?? 5, rot = R() * Math.PI * 2;
  const col = o.color ?? P.flower;
  for (let i = 0; i < petals; i++) {
    const a = rot + (i / petals) * Math.PI * 2 + R.signed(0.15);
    pic.shape({ points: SH.leaf(head[0], head[1], r * R.range(0.9, 1.1), r * 0.62, a, { seed: R() * 1e6, bend: 0 }), color: col, ...sh,
      shade: { mode: 'soft', at: 0.3, soft: 0.6 }, light: { amount: 0.8, color: o.petal ?? P.petal }, round: 0.4,
      texture: { amount: 0.5 }, strokes: false, edge: { rough: 0.6, inner: 3, pool: 0.4 } });
  }
  pic.shape({ points: SH.blob(head[0], head[1], r * 0.22, r * 0.2, { seed: R() * 1e6, n: 6 }), color: o.core ?? P.flowerCore, ...sh,
    shade: { mode: 'soft', at: 0.2 }, texture: { amount: 0.4 }, strokes: false, edge: { rough: 0.5, inner: 2 } });
}

// A tree trunk with root flare, long planes of bark along it, a few knots and branch stubs.
// Far trunks (depth >= 0.6) are flat silhouettes: the haze took their detail.
export function tree(pic, x, y, h, w, o = {}) {
  const R = R0(pic, 'tree', x, y), depth = o.depth ?? 0, lean = o.lean ?? R.signed(0.05);
  const col = o.color ?? P.trunk;
  pic.shape({
    points: SH.trunk(x, y, h, w, w * (o.taper ?? 0.72), { seed: R() * 1e6, lean, flare: o.flare ?? 0.4 }), color: col, depth, cast: o.cast,
    shade: { mode: 'cut', at: o.shadeAt ?? 0.2, color: o.shade ?? mix(col, P.skyDeep, 0.45) }, texture: { amount: 1.2 }, round: 0.95,
    edge: { rough: 1.3, pool: 0.45 }, drift: depth < 0.5 ? { color: P.trunkLit, amount: 0.25 } : undefined,
  });
  if (depth >= 0.6 || o.detail === false) return;
  // bark: a few long darker streaks along the trunk, thin at both ends
  const marks = o.marks ?? Math.round(h / 140);
  for (let i = 0; i < marks; i++) {
    const t0 = R.range(0.15, 0.75), t1 = t0 + R.range(0.12, 0.25), u = R.signed(0.3);
    const at = (t) => [x + lean * h * t + u * w * (1 - 0.28 * t), y - h * t];
    pic.shape({ points: SH.ribbon([at(t0), at((t0 + t1) / 2), at(t1)], (t) => w * 0.05 * Math.sin(Math.PI * t) + 0.8, { cap: { start: 'point', end: 'point' } }),
      color: o.knot ?? P.knot, depth, shade: null, texture: { amount: 0.6 }, strokes: false, edge: { rough: 0.8, inner: 2 } });
  }
  // knots: dark almond eyes, and stubs of broken branches
  const stubs = o.stubs ?? 1 + Math.floor(R() * 2);
  for (let i = 0; i < stubs; i++) {
    const t = R.range(0.35, 0.85), side = R() < 0.5 ? -1 : 1, wt = w * (1 - 0.28 * t);
    const sx = x + lean * h * t + side * wt * 0.46, sy = y - h * t;
    const a = side > 0 ? R.range(-0.6, -0.2) : Math.PI + R.range(0.2, 0.6);
    pic.shape({ points: SH.wedge(sx - side * 6, sy, w * R.range(0.32, 0.45), w * 0.09, a), color: o.knot ?? P.knot, depth, shade: null, texture: { amount: 0.5 }, strokes: false });
  }
}
