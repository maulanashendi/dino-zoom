// The still: one frame of "Petak Umpet Maghrib" that sets the look before any more film is made
// (owner, 2026-12-18). Bayu hides in the randu's hollow at maghrib while the wewe looks round the
// trunk above him. Rules it proves: figures as flat designed shapes, strokes that read at 854 x 480,
// one light (the low sun) with decisive values, never too dark, and screens that are painted.
import { shapes as SH } from '../engine/index.js';
import { rng } from '../engine/hash.js';
import { mix } from '../engine/color.js';
import * as K from '../kit/index.js';
import { W, H, TIME, picture, hills, ground, randuBack, randuFront, pisang, house } from './sets.js';
import { BAYU, POSE, person, act, wewe, weweHair, curtain } from './cast.js';

const hx = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
const mx = (a, b, t) => hx(mix(a, b, t));
const T = TIME.maghrib, SUN = [575, 452];
// the wewe bent low over the hollow, both long arms coming down to the boy who has not seen her
const REACH = { ...POSE.bendLow, armN: [0.3, 0.2], armF: [0.1, 0.45] };

// The sky: broad horizontal bands, every brush stroke a little different, and the sun's disc.
function sky(pic) {
  const [top, mid, low] = T.sky, R = rng(pic.seed, 'still-sky');
  // a band's top edge wanders like a loaded brush dragged across the sheet
  const band = (y0, color, over, h) => {
    const pts = []; for (let i = 0; i <= 16; i++) pts.push([-80 + (W + 160) * i / 16, y0 + R.signed(9) + 10 * Math.sin(i * 0.8 + y0)]);
    pts.push([W + 80, 720], [-80, 720]);
    pic.shape({ points: pts, color, shade: null, round: 0, depth: 0.4, texture: { amount: 0.9, angle: 0 },
      strokes: { flow: 'axis', size: 26, len: 9, contrast: 1, density: 0.9, accent: 0.3 }, edge: { rough: 5 }, receive: 0 });    K.scribble(pic, [...pts.slice(0, 17), [W + 80, y0 + (h ?? 110)], [-80, y0 + (h ?? 110)]], { color: over, w: 13, gap: 38, angle: R.signed(0.02), depth: 0.4, seed: y0, over: 0.3 });
  };
  pic.shape({ points: [[-80, -80], [W + 80, -80], [W + 80, 720], [-80, 720]].flatMap(([x, y], i, a) => { const n = a[(i + 1) % 4]; return [0, 1, 2, 3].map((k) => [x + (n[0] - x) * k / 4, y + (n[1] - y) * k / 4]); }),
    color: top, shade: null, round: 0, depth: 0.4, wash: 0.6, grade: { color: '#a02c4c', from: 130, to: 320 }, drift: { color: '#5a3a80', amount: 0.6 }, texture: { amount: 0.9, angle: 0 }, strokes: false, edge: { rough: 0 }, receive: 0 });
  K.scribble(pic, [[-80, 150], [W + 80, 150], [W + 80, 260], [-80, 260]].reverse(), { color: '#4a3470', w: 13, gap: 40, depth: 0.4, over: 0.3 });
  band(290, mid, '#c03c50'); band(350, mx(mid, low, 0.55), '#e05a40', 90); band(440, low, '#f58a40', 80); band(520, mx(low, '#f0c070', 0.55), '#f0d088', 90);
  // long thin clouds, lit from under
  for (let i = 0; i < 7; i++) {
    const x = R.range(-40, W - 200), y = R.range(120, 470), len = R.range(260, 620), k = (y - 120) / 350;
    const pts = []; for (let j = 0; j <= 5; j++) pts.push([x + len * j / 5, y + R.signed(7)]);
    pic.shape({ points: SH.ribbon(pts, (t) => R.range(15, 26) * Math.sin(Math.PI * t) + 2, { cap: { start: 'point', end: 'point' } }),
      ramp: [mx('#b05068', '#e8805c', k), mx('#6a3460', '#a03c50', k), mx('#3a2450', '#5a2444', k)], rampVariety: 1.2, shade: { mode: 'cut', at: -0.1 }, round: 0.4, depth: 0.4, texture: { amount: 0.8, angle: 0 },
      strokes: { flow: 'facet', straight: true, size: 13, len: 3.4, jitter: 0.08, dry: 0.35 }, edge: { rough: 3 }, receive: 0 });
  }
  pic.shape({ points: SH.blob(SUN[0], SUN[1], 92, 92, { seed: 2, n: 16, irregular: 0.02 }), ramp: ['#ff9a6a', '#f8603c', '#e8402e', '#c82a30'], rampVariety: 1.2, emissive: 0.7, shade: null, round: 0.8, depth: 0.3,
    texture: { amount: 0.5 }, strokes: { flow: 'facet', size: 22, contrast: 0.5 }, edge: { rough: 3 }, receive: 0 });
  const disc = SH.blob(SUN[0], SUN[1], 92, 92, { seed: 2, n: 16, irregular: 0.02 });
  K.scribble(pic, disc, { color: '#b01c2c', w: 11, gap: 24, angle: 0.5, over: 0.05, run: [300, 400] });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + R.signed(0.08), r0 = 108 + R.range(0, 8), r1 = r0 + R.range(26, 52);
    K.crayon(pic, [[SUN[0] + Math.cos(a) * r0, SUN[1] + Math.sin(a) * r0], [SUN[0] + Math.cos(a) * r1, SUN[1] + Math.sin(a) * r1]], { color: '#e8503c', w: 8, depth: 0.3, seed: i }); }
  K.outline(pic, disc, { w: 2.6, color: '#5a1430', loose: 2.5, parts: 2, span: 1.06 });
  // bats crossing the sun: small things worth finding
  for (const [x, y, s] of [[540, 440, 1], [610, 412, 0.8], [650, 470, 0.7], [420, 380, 0.6], [330, 410, 0.5], [500, 350, 0.9], [590, 300, 0.7], [660, 250, 1.1], [700, 330, 0.6], [610, 190, 0.8], [730, 200, 0.6], [560, 240, 0.5]])
    pic.shape({ points: [[x - 22 * s, y - 6 * s], [x - 9 * s, y - 2 * s], [x, y - 7 * s], [x + 9 * s, y - 2 * s], [x + 22 * s, y - 6 * s], [x + 12 * s, y + 5 * s], [x, y + 2 * s], [x - 12 * s, y + 5 * s]],
      color: '#2c1a34', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.6, inner: 2 }, receive: 0 });
}

// A phone that is paint: a dark slab on its tripod, the live picture and its red badge as shapes.
function paintedTripod(pic, x, y, s) {
  const m = { color: '#2a2238', shade: null, round: 0, texture: { amount: 0.5 }, strokes: false, edge: { rough: 0.8, inner: 2 }, receive: 0.3, cast: true };
  const head = [x, y - 170 * s];
  for (const dx of [-44, 6, 46]) pic.shape({ points: SH.ribbon([[x + dx * s, y], head], 5 * s, { cap: { start: 'flat', end: 'flat' } }), ...m });
  pic.shape({ points: SH.slab(head[0], head[1] - 44 * s, 46 * s, 88 * s, 0.25), ...m });
  pic.shape({ points: SH.slab(head[0], head[1] - 44 * s, 36 * s, 74 * s, 0.2), color: '#ffd8d0', emissive: 0.35, shade: null, round: 0, texture: { amount: 0.6 }, strokes: false,
    edge: { rough: 0.8, inner: 2 }, receive: 0 });
  pic.shape({ points: SH.slab(head[0] + 3 * s, head[1] - 34 * s, 12 * s, 40 * s, 0.2), color: '#d8402c', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.8, inner: 1.5 }, receive: 0 });
  pic.shape({ points: SH.blob(head[0] - 9 * s, head[1] - 72 * s, 5 * s, 5 * s, { seed: 3, n: 8 }), color: '#e8262e', emissive: 0.6, shade: null, round: 0, texture: null, strokes: false,
    edge: { rough: 0.4, inner: 1.5 }, receive: 0 });
}

// The middle distance: a rise with coconut palms and field dykes, paler and bluer than what is near.
function distance(pic) {
  const R = rng(pic.seed, 'still-far'), col = '#8a5a86';
  for (const [x, h] of [[290, 250], [385, 190], [640, 170], [1085, 210], [1390, 265], [1470, 200]]) {
    const top = [x + R.signed(14), 652 - h];
    pic.shape({ points: SH.ribbon([[x, 660], [x + (top[0] - x) * 0.3, 660 - h * 0.5], top], (t) => 11 - 5 * t, { cap: { start: 'flat', end: 'flat' } }), color: col, shade: null, round: 0, depth: 0.5,
      texture: { amount: 0.6 }, strokes: false, edge: { rough: 1 }, receive: 0 });
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.55 + R.signed(0.12), l = h * R.range(0.34, 0.46), pts = [];
      for (let j = 0; j <= 4; j++) { const t = j / 4; pts.push([top[0] + Math.cos(a) * l * t, top[1] + Math.sin(a) * l * t + l * 0.55 * t * t]); }
      pic.shape({ points: SH.ribbon(pts, (t) => 11 * Math.sin(Math.PI * Math.min(1, t * 1.2)) + 1.5, { cap: { start: 'point', end: 'point' } }), color: mx(col, '#4f7a5a', 0.35), shade: null, round: 0,
        depth: 0.5, texture: { amount: 0.6 }, strokes: false, edge: { rough: 1.2 }, receive: 0 });
    }
  }
}
// Field dykes: darker bands that close up toward the horizon, each with an inked edge.
function fields(pic) {
  for (const [y, w, k] of [[676, 5, 0.5], [698, 8, 0.65], [732, 12, 0.8]]) {
    const pts = []; for (let i = 0; i <= 8; i++) pts.push([-60 + (W + 120) * i / 8, y + 5 * Math.sin(i * 1.3 + y) - (i - 4) * (y - 660) * 0.05]);
    pic.shape({ points: SH.ribbon(pts, w, { cap: { start: 'flat', end: 'flat' } }), color: mx(T.ground, '#3e5a4a', k), shade: null, round: 0, depth: 0.3 * (1 - k), texture: { amount: 0.8, angle: 0 },
      strokes: false, edge: { rough: 1.5 }, receive: 0.6 });
    for (let i = 0; i < 8; i += 2) K.ink(pic, [pts[i].map((v, j) => v + (j ? w * 0.6 : 0)), pts[i + 1].map((v, j) => v + (j ? w * 0.6 : 0))], { w: 2.2, color: '#3a4a52', depth: 0.2 });
  }
}
// The near layer: leaves and grass in shade, darker and cooler than everything behind them, cut by
// the frame. They overlap the middle ground, so the picture has a front.
function near(pic) {
  const R = rng(pic.seed, 'still-near'), dark = '#27424a', dark2 = '#1f3340', vein = '#7fa68a', bones = [];
  const leaf = (root, a0, len, wid, bend) => {
    const pts = []; for (let j = 0; j <= 7; j++) { const t = j / 7, a = a0 + bend * t * t; pts.push([root[0] + Math.cos(a) * len * t, root[1] + Math.sin(a) * len * t]); }
    const b = pic.bone({});
    pic.shape({ bone: b, points: SH.ribbon(pts, (t) => wid * Math.sin(Math.PI * Math.min(1, t * 1.08)) ** 0.8 + 2, { cap: { start: 'point', end: 'point' } }), ramp: ['#3f6a5e', '#2f5250', '#27424a', '#1f3340', '#182838'], rampVariety: 1.1,
      shade: { mode: 'cut', at: 0.1, color: '#182838' }, round: 0.6, texture: { amount: 1 }, strokes: { flow: 'facet', straight: true, size: 20, len: 2.2, jitter: 0.2 }, edge: { rough: 2.2 }, receive: 0.25 });
    K.ink(pic, pts.filter((_, j) => j % 2 === 0), { w: 3, color: vein, bone: b });
    for (let j = 2; j <= 5; j++) for (const s of [-1, 1]) {
      const p = pts[j], q = pts[j + 1], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / d, (q[0] - p[0]) / d];
      K.ink(pic, [p, [p[0] + (q[0] - p[0]) * 0.7 + n[0] * s * wid * 0.62, p[1] + (q[1] - p[1]) * 0.7 + n[1] * s * wid * 0.62]], { w: 1.8, color: vein, bone: b, seed: j * 2 + s });
    }
    bones.push({ b, root });
  };
  leaf([150, 120], 0.25, 470, 62, 0.75); leaf([190, 60], 0.05, 420, 54, 0.6); leaf([120, 250], 0.7, 330, 50, 0.7);
  leaf([1540, 900], -2.0, 330, 58, -0.7); leaf([1560, 880], -1.45, 300, 54, 0.5); leaf([1500, 910], -2.6, 250, 46, -0.4);
  for (let i = 0; i < 46; i++) {                                 // tall grass along the bottom edge, in shade
    const x = R.range(200, 1500), h = R.range(40, 105) * (1 - 0.5 * Math.exp(-(((x - 850) / 260) ** 2))), lean = R.signed(0.5);
    pic.shape({ points: SH.ribbon([[x, 880], [x + lean * h * 0.3, 880 - h * 0.6], [x + lean * h * 0.9, 880 - h]], (t) => 6 * (1 - t) + 1, { cap: { start: 'flat', end: 'point' } }),
      color: R() < 0.6 ? dark : '#35584a', shade: null, round: 0, texture: { amount: 0.8 }, strokes: false, edge: { rough: 1.2 }, receive: 0.2 });
  }
  return (t) => bones.forEach(({ b, root }, i) => K.pivot(b, root[0], root[1], 0.025 * Math.sin(t * 0.8 + i * 1.7)));
}
// The hand of a child on the randu: crayon coloured in over the paint, and a pen outline that misses
// it here and there. Called for the trunk and back roots before the figures, for the front roots after.
function childHand(pic, B, roots, trunk) {
  if (trunk) {
    const top = B.gy - 250, side = (s) => B.trunk.filter(([x, y]) => (x - B.cx) * s > 0 && y < B.gy - 120 && y > 100).sort((a, b) => a[1] - b[1]);
    K.scribble(pic, B.trunk.map(([x, y]) => [x, Math.min(Math.max(y, 120), top)]), { color: '#f2c878', w: 9, gap: 62, angle: Math.PI / 2 - 0.02, over: 0.1, run: [90, 240] });
    for (const s of [-1, 1]) K.ink(pic, side(s).filter((_, i) => i % 2 === 0).map(([x, y]) => [x + s * 3, y]), { w: 3, color: '#4a3458', wobble: 0.05, seed: s });
  }
  roots.forEach((r, i) => {
    const lit = r[5][0] < r[0][0], ridge = r.slice(0, 8);         // r[0..8] run from the trunk down the root's top edge
    if (lit || !trunk) pic.shape({ points: SH.ribbon(ridge.map(([x, y]) => [x, y + 7]), (t) => 9 * Math.sin(Math.PI * Math.min(1, 0.15 + t)) + 2, { cap: { start: 'point', end: 'point' } }), color: lit ? '#fff0c4' : '#b6a0c0',
      shade: null, round: 0, texture: { amount: 1.2 }, strokes: false, wobble: 1.5, edge: { rough: 2.6, pool: 0 }, receive: 0 });
    pic.shape({ points: SH.ribbon([r[8], r[9], r[10], r[11]].map(([x, y]) => [x, y + 2]), (t) => 12 * Math.sin(Math.PI * t) + 3, { cap: { start: 'point', end: 'point' } }), color: '#3e5648',
      shade: null, round: 0, texture: { amount: 1 }, strokes: false, edge: { rough: 3 }, receive: 0.1 });
  });
  roots.forEach((r, i) => { if (r[5][0] > r[0][0]) return; K.scribble(pic, r, { color: i % 2 ? '#c89a70' : '#e0b880', w: 8, gap: 46, angle: (r[5][0] > r[0][0] ? 1 : -1) * 0.45, over: 0.15, run: [80, 220], seed: i });
    K.outline(pic, r, { w: 2.8, color: '#4a3458', loose: 3, parts: 3 }); });
}
// Pen details on the randu and what stands round it.
function details(pic, B) {
  const R = rng(pic.seed, 'still-ink'), { cx, gy } = B;
  for (let i = 0; i < 9; i++) {                                  // bark cracks on the lit side, long and broken
    const x = cx - 118 + i * 21 + R.signed(6), y0 = gy - R.range(230, 330);
    K.ink(pic, [[x, y0], [x + R.signed(5), y0 - R.range(60, 150)]], { w: 2.4, color: '#8a6a5c', seed: i });
    if (i % 2) K.ink(pic, [[x + 9, y0 - 190], [x + 9 + R.signed(5), y0 - 190 - R.range(50, 120)]], { w: 2, color: '#8a6a5c', seed: 20 + i });
  }
  K.hatch(pic, [cx - 300, gy - 6], [cx - 120, gy - 6], 9, 22, -2.2, { w: 2, color: '#5a4660' });       // under the roots
  K.hatch(pic, [cx + 250, gy + 6], [cx + 400, gy + 4], 8, 20, -0.9, { w: 2, color: '#3a3a52' });
  for (const [x, y, s] of [[520, 800, 1], [585, 838, 1.2], [690, 846, 1.1], [1260, 818, 1.2], [1330, 846, 1.3], [470, 760, 0.8], [1180, 770, 0.8], [330, 842, 1.2]])   // grass in pen
    for (let j = 0; j < 4; j++) K.ink(pic, [[x + j * 5 * s, y], [x + j * 5 * s + (j - 1.5) * 7 * s, y - R.range(16, 30) * s]], { w: 2 * s, color: '#3a5240', seed: j });
  // crayon coloured in over the grass
  K.scribble(pic, [[200, 760], [640, 772], [640, 870], [200, 870]], { color: '#a8a040', w: 10, gap: 30, angle: 0.03, over: 0.3, run: [90, 260], seed: 1 });
  K.scribble(pic, [[1080, 790], [1500, 780], [1500, 860], [1080, 868]], { color: '#6a8a3c', w: 10, gap: 30, angle: -0.03, over: 0.3, run: [90, 260], seed: 2 });
  // the house: thatch and door in pen
  K.hatch(pic, [1185, 545], [1320, 545], 9, 26, 1.75, { w: 1.8, color: '#5a3050', depth: 0.3 });
  K.ink(pic, [[1178, 574], [1250, 569], [1326, 575]], { w: 2, color: '#5a3050', depth: 0.3 });
}

export function still(o = {}) {
  const flat = o.flat === false ? undefined : { stroke: 11, facet: true };
  const pic = picture('maghrib', { scatter: 0.2, airGlow: 0.03, shadows: true });
  sky(pic); hills(pic, 'maghrib', 610);
  distance(pic);
  house(pic, 1250, 652, 150, 80, 'maghrib', { depth: 0.45, door: 1, glow: 0, receive: 0.15, wallRamp: ['#d89a70', '#b0705c', '#885060', '#643c5c'], roofRamp: ['#d8885c', '#b0604c', '#8a4450', '#663052'],
    strokes: { flow: 'facet', straight: true, size: 13, len: 2.2, jitter: 0.15 } });
  ground(pic, 'maghrib', 660, { n: 26 });
  fields(pic);
  // the low sun lies on the grass in a few dragged strokes, brighter toward it
  for (const [x, y, rx, ry, k] of [[560, 700, 210, 9, 1], [470, 735, 260, 13, 0.8], [620, 778, 230, 15, 0.6], [330, 800, 190, 16, 0.5], [1180, 712, 150, 8, 0.5]])
    pic.shape({ points: SH.blob(x, y, rx, ry, { seed: x, n: 12, irregular: 0.25 }), ramp: [mx('#c0a858', '#f8b070', k), mx('#a89a4a', '#e88c54', k), mx('#8c8c44', '#c87048', k)], rampVariety: 1.3, shade: null, round: 0,
      texture: { amount: 1.2, angle: 0 }, strokes: { flow: 'facet', straight: true, size: Math.max(7, ry * 0.9), len: 4.5, jitter: 0.06, dry: 0.6 }, edge: { rough: 4, pool: 0 }, receive: 0.1 });
  // the randu's long shadow, thrown toward us and to the right by the low sun
  pic.shape({ points: [[770, 780], [1010, 772], [1340, 800], [1700, 846], [1700, 910], [1420, 910], [1080, 850]], ramp: ['#4a6a5a', '#3a5a5c', '#324a60'], rampVariety: 1.3, shade: null, round: 0, ground: true,
    texture: { amount: 1, angle: 0.1 }, strokes: { flow: 'facet', straight: true, size: 26, len: 3, jitter: 0.1, dry: 0.4 }, edge: { rough: 4 }, receive: 0.05 });
  const PIS = { leafRamp: ['#7c9460', '#587a58', '#3e6252', '#2c4c4c', '#223a46'], trunkRamp: ['#9a8c62', '#747654', '#52604c', '#3a4846'], receive: 0.15,
    strokes: { flow: 'facet', straight: true, size: 18, len: 2.4, jitter: 0.2 } };
  const leafA = pisang(pic, 250, 800, 380, 'maghrib', { depth: 0.1, ...PIS }), leafB = pisang(pic, 1400, 800, 520, 'maghrib', { depth: 0.05, ...PIS });
  const B = randuBack(pic, 'maghrib', 860, 770, { leaves: false, bark: '#d2bd9c', barkShade: '#5e4a78', hollow: '#3a2850', hollowShade: '#22183a',
    paint: { ramp: ['#f6e2ae', '#e4c48c', '#cfa37c', '#b07f86', '#7a5c8c', '#4a3870'], rampVariety: 1.1, round: 0.9, receive: 0.12, strokes: { flow: 'facet', straight: true, size: 30, len: 2.6, jitter: 0.1 },
      shade: { mode: 'cut', at: 0.1, color: '#5e4a78' }, drift: { color: '#c0b878', amount: 0.4 }, rootRamp: ['#ecd2a0', '#d4b088', '#b48c80', '#8a6a84', '#5a4474'],
      rootRamps: [null, ['#b89a9a', '#96789a', '#7a5e90', '#5e4682', '#463470'], null, ['#a88c96', '#866c94', '#6a5088', '#523c7a', '#3e2c68']].map((r) => r ?? undefined),
      rootStrokes: { flow: 'facet', straight: true, size: 20, len: 2.4, jitter: 0.15 }, rootReceive: 0.12 } });
  childHand(pic, B, B.roots.slice(0, 2), true);
  const [hx0, hy0] = B.hollow;                                   // the hollow's rim in pen, behind him
  K.ink(pic, [[hx0 - 88, hy0 - 40], [hx0 - 84, hy0 - 130], [hx0 - 50, hy0 - 205]], { w: 3, color: '#2b1c44' });
  K.ink(pic, [[hx0 - 20, hy0 - 230], [hx0 + 40, hy0 - 216], [hx0 + 80, hy0 - 160]], { w: 2.6, color: '#2b1c44' });
  // her hair comes down the trunk from the branches out of frame and hangs over the hollow's mouth
  const hang = curtain(pic, hx0 - 10, 60, hy0 - 120, 250, 11, { color: '#241a30', shade: '#120c1c', w: 11 });
  const man = person(pic, { ...BAYU, paint: { skin: '#c88a5c', skinShade: '#7a4a48', skinLit: '#f0c090', hair: '#2a1c26', shirt: '#d8402c', shirtShade: '#8a2238', sarong: '#34467c', sarongShade: '#1e2650' } },
    B.hollow[0] - 6, B.gy - 4, 330, { phone: false, face: -1, pose: POSE.wary, flat, line: 3 });
  // the wewe, in front of the pale trunk so her dark shape reads: bent over the hollow from behind him
  const ww = wewe(pic, 1120, 800, 400, { face: -1, pose: POSE.bend, flat: flat && { stroke: 22, facet: true, lift: 0.12, variety: 0.7 }, line: 2.8, hair: '#241a30', hairShade: '#120c1c', hairRamp: ['#5a4a78', '#3a2c54', '#241a30', '#160e22'],
    hairStrokes: { flow: 'facet', straight: true, size: 22, len: 2.6, jitter: 0.15 },
    paint: { skin: '#c4d0b8', skinShade: '#4e5e74', skinLit: '#eef2e0', shirt: '#33274a', shirtShade: '#1c1430', sarong: '#2c2242', sarongShade: '#181028' } });
  randuFront(pic, B);
  childHand(pic, B, B.roots.slice(2), false);
  details(pic, B);
  paintedTripod(pic, 420, 815, 1.1);
  const sway = near(pic);
  pic.light({ x: SUN[0], y: SUN[1], z: 260, color: '#ff9a5c', intensity: 1.1, range: 2200, rim: 1.6, bloom: 60, floor: 780 });
  const update = (t) => {
    act(pic, man, { pose: POSE.squat, hip: [-0.35, 2.7], face: 'fear', headTurn: 0, handN: { curl: 0.6, thumb: 0.5 } });
    K.poseHuman(ww, REACH, { face: { smile: 1, jaw: 0.1, lid: -1, brow: -0.5, tilt: -0.3, gaze: [0.5, 1] }, handN: { curl: 0.12, spread: 1, thumb: 0 }, handF: { curl: 0.2, spread: 1, thumb: 0 } }); weweHair(ww);
    hang(1, t);
    leafA(0.02 * Math.sin(t)); leafB(0.02 * Math.sin(t + 1));
    sway(t); K.animate(pic, t);
  };
  return { pic, W, H, update, cam: { x: 850, y: 505, zoom: 1.28 } };
}
