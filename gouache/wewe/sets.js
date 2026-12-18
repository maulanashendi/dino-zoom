// The places of "Petak Umpet Maghrib", painted with the engine and the kit. Every set is a function
// (pic, o) that paints back to front; things that stand in a set are placed by the scene.
// Picture units: 1600 x 900.
import { Picture, shapes as SH } from '../engine/index.js';
import { rng } from '../engine/hash.js';
import { mix } from '../engine/color.js';
import * as K from '../kit/index.js';

export const W = 1600, H = 900;
const hx = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
const mx = (a, b, t) => hx(mix(a, b, t));

// Times of day: the paints of the sky, the air, the ground and the light.
export const TIME = {
  day: { bg: '#8fb3c8', sky: ['#7fa6c4', '#a9c4cf', '#d9dcc6'], haze: '#a8bcc0', hazeAmt: 0.5, ground: '#556b3a', groundShade: '#2f4022', wood: '#4a3a2c',
    key: [-0.4, -1], fill: { color: '#c8d8e0', amount: 0.35 }, vignette: 0.25, bloom: 0.6, lightWarm: 0.15, leaf: '#4f6a34', far: '#6f8a86' },
  dusk: { bg: '#2c2740', sky: ['#24263f', '#6a4b5a', '#d07a3c'], haze: '#7a5a5a', hazeAmt: 0.62, ground: '#2d2b20', groundShade: '#16150f', wood: '#3a2c22',
    key: [-0.9, -0.35], fill: { color: '#c08060', amount: 0.22 }, vignette: 0.45, bloom: 1.0, lightWarm: 0.25, leaf: '#2c3422', far: '#3c3446' },
  night: { bg: '#080d16', sky: ['#060a12', '#0c1524', '#16233a'], haze: '#142236', hazeAmt: 0.75, ground: '#10150f', groundShade: '#070a07', wood: '#1c1814',
    key: [0.4, -1], fill: { color: '#4a6688', amount: 0.22 }, vignette: 0.7, bloom: 1.1, lightWarm: 0.22, leaf: '#121a14', far: '#0e1622' },
  dark: { bg: '#030406', sky: ['#020305', '#04060a', '#070a10'], haze: '#0a0f16', hazeAmt: 0.85, ground: '#07090a', groundShade: '#030404', wood: '#100e0c',
    key: [0.4, -1], fill: { color: '#22324a', amount: 0.05 }, vignette: 0.85, bloom: 1.2, lightWarm: 0.25, leaf: '#080c0a', far: '#06090f' },
  // maghrib, the look of the still frame (wewe/still.js): the sun gone pale behind mist, cold blue-greys, one warm thing (the boy's shirt): cold, alone, quiet, and still not dark
  maghrib: { bg: '#8fa0b0', sky: ['#3c4a68', '#6f8098', '#b4bcc0'], haze: '#a8b4bc', hazeAmt: 0.6, ground: '#5e7468', groundShade: '#2c3c48', wood: '#4a4a5c',
    key: [-0.95, -0.3], fill: { color: '#a0b4d0', amount: 0.3 }, vignette: 0.4, bloom: 0.45, lightWarm: 0.08, leaf: '#38545a', far: '#56647c', wash: 0.6 },
  room: { bg: '#2a2420', sky: ['#2a2420', '#2a2420', '#2a2420'], haze: '#3a302a', hazeAmt: 0.3, ground: '#3a2e24', groundShade: '#1c150f', wood: '#4a3828',
    key: [-0.6, -1], fill: { color: '#d8b890', amount: 0.25 }, vignette: 0.45, bloom: 0.8, lightWarm: 0.25, leaf: '#3a4a2a', far: '#5a5048' },
};

export function picture(time, o = {}) {
  const T = TIME[time];
  return new Picture({ seed: o.seed ?? 31, bg: T.bg, haze: T.haze, hazeAmt: T.hazeAmt, key: T.key, bloom: T.bloom, bloomTint: o.bloomTint ?? '#ffc890',
    lightWarm: T.lightWarm, scatter: o.scatter ?? 0.35, airGlow: o.airGlow ?? 0.05, vignette: o.vignette ?? T.vignette, fill: T.fill, paper: 1,
    shadows: o.shadows ?? true, shadowSamples: 8, boil: 1 });
}

// A sky in soft horizontal bands, top to horizon.
export function sky(pic, time, horizon = 620) {
  const c = TIME[time].sky;
  const band = (y0, y1, col, soft) => pic.shape({ points: [[-60, y0], [W + 60, y0], [W + 60, y1], [-60, y1]], color: col, shade: null, round: 0, depth: 0.5,
    texture: { amount: 0.5, angle: 0.02 }, strokes: false, edge: { soft, rough: 4 }, receive: 0 });
  band(-60, horizon, c[0], 0);
  band(horizon * 0.35, horizon, mx(c[0], c[1], 0.6), 60);
  band(horizon * 0.62, horizon + 40, c[1], 50);
  band(horizon * 0.82, horizon + 40, mx(c[1], c[2], 0.7), 30);
  if (time === 'dusk') pic.sparkle({ x: 260, y: horizon - 10, size: 260, kind: 'core', color: '#f2a050', intensity: 0.5 });
  if (time === 'night') K.stars(pic, 10, [40, 20, W - 40, 300], { color: '#c9d2e0', intensity: 0.45 });
}

// Far hills (the kaki bukit) and a tree line.
export function hills(pic, time, y = 600) {
  const T = TIME[time], R = rng(pic.seed, 'hills');
  const ridge = (y0, amp, col, depth, s) => {
    const pts = [[-60, H]]; for (let i = 0; i <= 12; i++) pts.push([-60 + (W + 120) * i / 12, y0 - amp * (0.5 + 0.5 * Math.sin(i * 0.9 + s)) - R.range(0, amp * 0.3)]);
    pts.push([W + 60, H]);
    pic.shape({ points: pts, color: col, shade: null, round: 0, depth, wash: TIME[time].wash ?? 0, texture: { amount: 0.6, angle: 0 }, strokes: false, edge: { soft: 6, rough: 3 }, receive: 0.2 });
  };
  ridge(y - 40, 110, mx(T.far, T.sky[2], 0.35), 0.85, 1);
  ridge(y, 60, T.far, 0.7, 3);
  // a tree line: a bumpy band of crowns (no trunks against the sky)
  const pts = [[-60, H]]; for (let i = 0; i <= 64; i++) pts.push([-60 + (W + 120) * i / 64, y + 10 - 22 * Math.abs(Math.sin(i * 1.7 + 0.5)) - R.range(0, 26)]);
  pts.push([W + 60, H]);
  pic.shape({ points: pts, color: mx(T.far, '#000000', 0.35), shade: null, round: 0, depth: 0.55, texture: { amount: 0.8 }, strokes: false, edge: { soft: 2, rough: 3 }, receive: 0.3 });
}

export function ground(pic, time, top = 640, o = {}) {
  const T = TIME[time];
  K.meadow(pic, W, H, top, { color: T.ground, shade: T.groundShade, tufts: o.tufts ?? 0, still: true });
  const R = rng(pic.seed, 'tufts', top), cols = [mx(T.ground, '#000000', 0.4), T.ground, mx(T.ground, T.leaf, 0.5), mx(T.ground, '#ffffff', 0.08)];
  for (const y of [...Array(o.n ?? 18)].map(() => R.range(top + 15, H)).sort((a, b) => a - b))
    K.grassTuft(pic, R.range(-20, W + 20), y, R.range(24, 52) * (0.6 + 0.6 * (y - top) / (H - top)), { colors: cols, still: true, depth: 0.25 * (1 - (y - top) / (H - top)) });
}

// ------------------------------------------------------------------ the randu
// A giant kapok: a pale grey trunk going up out of frame, tiers of near-horizontal branches,
// buttress roots that flare to the ground, and a dark hollow between two of them where a man can
// crouch. Painted in two passes so a figure can sit inside: randuBack(), then the figure, then randuFront().
export function randuBack(pic, time, cx = 860, gy = 760, o = {}) {
  const T = TIME[time], R = rng(pic.seed, 'randu', cx);
  const bark = o.bark ?? (time === 'day' || time === 'room' ? '#6a6a5e' : time === 'dusk' ? '#4a4540' : time === 'night' ? '#262a2a' : '#121414');
  const barkShade = o.barkShade ?? mx(bark, '#000000', 0.6), paint = { color: bark, shade: { mode: 'soft', at: 0.3, soft: 0.6, color: barkShade }, round: 0.95, texture: { amount: 1.4 },
    strokes: { flow: 'axis', contrast: 0.7 }, edge: { rough: 1.6, pool: 0.5 }, cast: true, drift: { color: mx(bark, '#4a5a3a', 0.6), amount: 0.4 }, ...o.paint };
  // tiers of branches (behind the trunk's top)
  const tiers = o.tiers ?? [[-560, 1], [-700, -1], [-640, -1], [-820, 1]];
  for (const [dy, side] of tiers) {
    const y0 = gy + dy, len = R.range(420, 620), pts = [];
    for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push([cx + side * (60 + len * t), y0 - 40 * t + 30 * t * t + R.signed(6)]); }
    pic.shape({ points: SH.ribbon(pts, (t) => 34 * (1 - 0.75 * t) + 3, { cap: { start: 'flat', end: 'point' } }), ...paint, round: 0.7 });
    if (o.leaves !== false) for (let j = 0; j < 7; j++) {                                            // sparse leaf clumps on the tier
      const p = pts[1 + (j % 5)], lx = p[0] + R.signed(60), ly = p[1] - R.range(10, 50);
      pic.shape({ points: SH.blob(lx, ly, R.range(40, 70), R.range(18, 30), { seed: R() * 1e6, n: 10, irregular: 0.25 }), color: T.leaf,
        shade: { mode: 'soft', at: 0.4 }, round: 0.6, texture: { amount: 1 }, strokes: { flow: 'contour', contrast: 0.7 }, edge: { rough: 2 }, depth: 0.1 });
    }
  }
  // the trunk (out of frame at the top)
  const trunk = SH.trunk(cx, gy, 1200, 270, 190, { seed: 3, lean: -0.02, flare: 0.25 }), roots = [];   // kept for pen and crayon over the paint
  paint.roots = roots;
  pic.shape({ points: trunk, ...paint });
  // long vertical bark streaks
  for (let i = 0; i < 7; i++) {
    const x0 = cx + R.signed(110), y0 = gy - R.range(150, 400), y1 = y0 - R.range(200, 420);
    pic.shape({ points: SH.ribbon([[x0, y0], [x0 + R.signed(8), (y0 + y1) / 2], [x0 + R.signed(10), y1]], (t) => 7 * Math.sin(Math.PI * t) + 1, { cap: { start: 'point', end: 'point' } }),
      color: barkShade, shade: null, texture: { amount: 0.6 }, strokes: false, edge: { rough: 0.9, inner: 2 } });
  }
  // the back buttress roots
  for (const [dx, reach, hgt] of [[-1, 320, 170], [1, 340, 185]]) root(pic, cx + dx * 80, gy, dx * reach, hgt, paint, R);
  // the hollow: a dark mouth between the roots, a little right of centre
  const hx = cx + (o.hollowDx ?? 70), hy = gy - 4;
  pic.shape({ points: [[hx - 84, hy], [hx - 88, hy - 110], [hx - 62, hy - 190], [hx - 18, hy - 228], [hx + 26, hy - 222], [hx + 70, hy - 176], [hx + 90, hy - 100], [hx + 86, hy]],
    color: o.hollow ?? mx(bark, '#000000', 0.82), shade: { mode: 'soft', at: 0.5, soft: 0.8, color: o.hollowShade ?? '#000000' }, round: 0.2, texture: { amount: 1.0 }, strokes: false, edge: { rough: 2.6, soft: 5, pool: 0.7 }, receive: 0.5 });
  return { hollow: [hx, hy], gy, paint, R, cx, bark, trunk, roots };
}
function root(pic, x, gy, reach, hgt, paint, R) {
  const s = Math.sign(reach), pts = [[x - s * 14, gy - hgt]];
  for (let i = 1; i <= 8; i++) { const t = i / 8; pts.push([x + reach * t, gy - hgt * (1 - t) ** 1.8 - 8 * Math.sin(t * Math.PI) + R.signed(3)]); }
  pts.push([x + reach * 1.03, gy + 8], [x + reach * 0.5, gy + 14], [x - s * 34, gy + 12], [x - s * 30, gy - hgt * 0.5]);
  const ri = paint.roots ? paint.roots.push(pts) - 1 : 0;       // which root: the still paints the ones away from the sun in shade
  pic.shape({ points: pts, ...paint, ramp: paint.rootRamps?.[ri] ?? paint.rootRamp ?? paint.ramp, color: paint.rootColor ?? mx(paint.color, '#000000', 0.25), shade: { mode: 'cut', at: 0.35, color: paint.shade.color }, round: 0.5, receive: paint.rootReceive ?? 0.75,
    texture: { amount: 1.5, angle: Math.atan2(hgt, Math.abs(reach)) * -s }, strokes: paint.rootStrokes ?? { flow: 'axis', contrast: 0.8, len: 6 } });
}
export function randuFront(pic, B) {
  const { cx, gy, paint, R, hollow } = B;
  root(pic, hollow[0] - 70, gy + 8, -240, 95, paint, R);   // the front-left root, over the hollow's foot
  root(pic, hollow[0] + 95, gy + 14, 220, 80, paint, R);
}

// A banana plant: a stem and long drooping leaves on their own bones (they can stir).
export function pisang(pic, x, y, h, time, o = {}) {
  const T = TIME[time], R = rng(pic.seed, 'pisang', x), depth = o.depth ?? 0.2;
  const col = mx(T.leaf, '#3a5a2a', time === 'day' ? 0.5 : 0.25);
  pic.shape({ points: SH.trunk(x, y, h * 0.55, h * 0.07, h * 0.05, { seed: R() * 1e6, flare: 0.1 }), color: mx(col, '#4a3a2a', 0.4), depth, shade: { mode: 'soft', at: 0.3 },
    round: 0.8, texture: { amount: 1 }, strokes: o.strokes ?? { flow: 'axis' }, edge: { rough: 1 }, ramp: o.trunkRamp, receive: o.receive ?? 1 });
  const top = [x, y - h * 0.55], bones = [];
  for (let i = 0; i < (o.n ?? 6); i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.45 + R.signed(0.15), len = h * R.range(0.45, 0.65), b = pic.bone({});
    const pts = []; for (let j = 0; j <= 6; j++) { const t = j / 6, aa = a + Math.sign(Math.cos(a) || 1) * 1.3 * t * t; pts.push([top[0] + Math.cos(aa) * len * t, top[1] + Math.sin(aa) * len * t + len * 0.25 * t * t]); }
    pic.shape({ bone: b, points: SH.ribbon(pts, (t) => h * 0.085 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + 1.5, { cap: { start: 'point', end: 'point' } }), color: col, depth,
      shade: { mode: 'soft', at: 0.45 }, round: 0.5, texture: { amount: 1 }, strokes: o.strokes ?? { flow: 'axis', contrast: 0.6 }, edge: { rough: 1.8, pool: 0.3 }, ramp: o.leafRamp, receive: o.receive ?? 1 });
    bones.push({ b, pivot: top });
  }
  return (rot) => bones.forEach(({ b, pivot }, i) => K.pivot(b, pivot[0], pivot[1], rot * (0.6 + 0.4 * Math.sin(i * 2.1))));
}

// A tripod with a phone on it, standing at (x, y), seen from the side; the phone faces dir.
export function tripod(pic, x, y, s = 1, o = {}) {
  const m = { color: '#18191b', shade: null, round: 0.3, texture: { amount: 0.4 }, strokes: false, edge: { rough: 0.5, inner: 2 }, receive: 0.4 };
  const head = [x, y - 150 * s];
  for (const dx of [-38, 4, 40]) pic.shape({ points: SH.ribbon([[x + dx * s, y], head], 3.2 * s, { cap: { start: 'flat', end: 'flat' } }), ...m });
  pic.shape({ points: SH.slab(head[0], head[1] - 6 * s, 18 * s, 14 * s, 0.3), ...m });
  pic.shape({ points: SH.slab(head[0], head[1] - 30 * s, 10 * s, 40 * s, 0.3), ...m });
  pic.shape({ points: SH.slab(head[0] + (o.dir ?? 1) * 4 * s, head[1] - 30 * s, 3 * s, 32 * s, 0.3), color: '#9fb8d8', emissive: 0.5, shade: null, round: 0, strokes: false, texture: null, edge: { rough: 0.3, inner: 1 }, receive: 0 });
  pic.sparkle({ x: head[0] - (o.dir ?? 1) * 4 * s, y: head[1] - 44 * s, size: 9 * s, kind: 'firefly', color: '#ff3030', intensity: 0.9 });   // the red LIVE dot
  return head;
}

// A woven bamboo tray (tampah), seen at an angle (tilt 0 = edge on, 1 = face on), on a bone.
export function tampah(pic, x, y, r, o = {}) {
  const b = o.bone ?? pic.bone({}), tilt = o.tilt ?? 0.35;
  pic.shape({ bone: b, points: SH.blob(x, y, r, r * tilt, { seed: 9, n: 18, irregular: 0.02 }), color: o.color ?? '#a47e4c', shade: { mode: 'soft', at: 0.3, color: '#5a4024' },
    round: 0.4, texture: { amount: 1.6, angle: 0.8, speckle: 0.4 }, strokes: { flow: 'contour', size: 3, contrast: 0.9 }, edge: { rough: 1, pool: 0.5 }, receive: o.receive ?? 1 });
  pic.shape({ bone: b, points: SH.arcBand(x, y, r * 0.97, r * 0.09, 0, Math.PI * 2, 24).map(([px, py]) => [px, y + (py - y) * tilt]), color: '#6e5030', shade: null, round: 0.3,
    texture: { amount: 1 }, strokes: false, edge: { rough: 0.8, inner: 2 }, receive: o.receive ?? 1 });
  return b;
}

// A small oil lamp (pelita): a glass bottle, a wick, a flame; adds its light. On a bone.
export function pelita(pic, x, y, s = 1, o = {}) {
  const b = o.bone ?? pic.bone({});
  pic.shape({ bone: b, points: SH.slab(x, y - 18 * s, 26 * s, 36 * s, 0.6, { topScale: 0.6 }), color: '#3a4a40', shade: { mode: 'soft', at: 0.3 }, round: 0.6, texture: { amount: 0.6 },
    strokes: false, edge: { rough: 0.6 }, receive: 0.3 });
  pic.shape({ bone: b, points: SH.blob(x, y - 50 * s, 7 * s, 13 * s, { seed: 4, n: 7 }), color: '#ffd27a', emissive: 1.3, shade: null, round: 0, strokes: false, texture: { amount: 0.4 },
    edge: { soft: 4, rough: 2 }, receive: 0 });
  const li = pic.light({ x, y: y - 50 * s, z: 30 * s, color: o.color ?? '#ffb060', intensity: o.intensity ?? 1.8, range: o.range ?? 520, rim: 1.2, bloom: 34 * s, floor: o.floor ?? y + 200 });
  return { b, li, flame: [x, y - 50 * s] };
}

// A kampung house: plank walls, a tiled roof, a door that can close (door(k), 0 open .. 1 shut)
// and a lit window. (x, y) = the middle of its foot.
export function house(pic, x, y, w, h, time, o = {}) {
  const T = TIME[time], R = rng(pic.seed, 'house', x), depth = o.depth ?? 0.15;
  const wood = o.wood ?? mx(T.wood, '#6a5038', 0.3), lit = time === 'day' ? 0 : 1;
  pic.shape({ points: [[x - w / 2, y], [x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2, y]], color: wood, depth, shade: { mode: 'cut', at: 0.15 }, round: 0.2,
    texture: { amount: 1.3, angle: Math.PI / 2 }, strokes: o.strokes ?? { flow: 'axis', size: 6, len: 8, contrast: 0.8 }, edge: { rough: 1.2 }, cast: o.cast, ramp: o.wallRamp, receive: o.receive ?? 1 });
  const roof = mx(T.wood, '#6a2c1e', 0.55);
  pic.shape({ points: [[x - w / 2 - 40, y - h + 6], [x - w * 0.18, y - h - h * 0.62], [x + w * 0.18, y - h - h * 0.62], [x + w / 2 + 40, y - h + 6]], color: roof, depth,
    shade: { mode: 'cut', at: 0.2 }, round: 0.3, texture: { amount: 1.5, angle: 0 }, strokes: o.strokes ?? { flow: 'axis', size: 5, len: 4, contrast: 0.8 }, edge: { rough: 1.5 }, cast: o.cast, ramp: o.roofRamp, receive: o.receive ?? 1 });
  // window
  const wx = x + w * 0.22, wy = y - h * 0.62;
  pic.shape({ points: SH.slab(wx, wy, w * 0.2, h * 0.28, 0.05), color: lit ? '#e8a858' : '#2a3036', emissive: lit ? 0.6 : 0, depth, shade: null, round: 0, strokes: false,
    texture: { amount: 0.8 }, edge: { rough: 0.8 }, receive: lit ? 0 : 1 });
  pic.shape({ points: SH.slab(wx, wy, 5, h * 0.28, 0.1), color: mx(wood, '#000000', 0.4), depth, shade: null, strokes: false, texture: null, edge: { inner: 2 } });
  // door: the warm opening, then the panel on a hinge bone
  const dx = x - w * 0.18, dw = w * 0.22, dh = h * 0.72;
  pic.shape({ points: [[dx - dw / 2, y], [dx - dw / 2, y - dh], [dx + dw / 2, y - dh], [dx + dw / 2, y]], color: lit ? '#d8904a' : '#1c1612', emissive: lit ? 0.45 : 0, depth,
    shade: null, round: 0, strokes: false, texture: { amount: 0.6 }, edge: { rough: 0.6 }, receive: lit ? 0 : 1 });
  const db = pic.bone({});
  pic.shape({ bone: db, points: [[dx - dw / 2, y], [dx - dw / 2, y - dh], [dx + dw / 2, y - dh], [dx + dw / 2, y]], color: mx(wood, '#000000', 0.35), depth,
    shade: { mode: 'soft', at: 0.2 }, round: 0.2, texture: { amount: 1.2, angle: Math.PI / 2 }, strokes: false, edge: { rough: 0.8 } });
  let li = null;
  if (lit) li = pic.light({ x: dx, y: y - dh * 0.5, z: 40, color: '#ffb060', intensity: o.glow ?? 0.9, range: 260, rim: 0.6, floor: y + 20 });
  const door = (k) => db.set({ x: (dx - dw / 2) * (1 - (0.12 + 0.88 * k)), sx: 0.12 + 0.88 * k });
  door(o.door ?? 1);
  return { door, doorAt: [dx, y], li, w, h };
}

// A plank wall (interiors): fills the picture above the floor line.
export function wall(pic, color, floorY = 700, o = {}) {
  pic.shape({ points: [[-60, -60], [W + 60, -60], [W + 60, floorY], [-60, floorY]], color, shade: { mode: 'soft', at: 0.1, soft: 0.9 }, round: 0, depth: 0.05,
    texture: { amount: 1.4, angle: Math.PI / 2 }, strokes: { flow: 'axis', size: 9, len: 12, contrast: 0.5, density: 0.8 }, edge: { rough: 0 }, receive: 1 });
  const R = rng(pic.seed, 'planks');
  for (let x = 40; x < W; x += R.range(110, 150))
    pic.shape({ points: SH.ribbon([[x, -40], [x + R.signed(3), floorY]], 2.5, { cap: { start: 'flat', end: 'flat' } }), color: mx(color, '#000000', 0.5), shade: null, depth: 0.05,
      strokes: false, texture: null, edge: { rough: 0.8, inner: 1.5 } });
  pic.shape({ points: [[-60, floorY], [W + 60, floorY], [W + 60, H + 60], [-60, H + 60]], color: o.floor ?? mx(color, '#000000', 0.35), ground: true,
    shade: { mode: 'soft', at: 0.4, soft: 0.8 }, round: 0, texture: { amount: 1.2, angle: 0 }, strokes: { flow: 'axis', size: 7, len: 10, contrast: 0.5 }, edge: { rough: 0 } });
}

// a plain box (furniture: a table, a bench, a shelf)
export function box(pic, x, y, w, h, color, o = {}) {
  pic.shape({ bone: o.bone, points: [[x, y + h], [x, y], [x + w, y], [x + w, y + h]], color, shade: { mode: 'cut', at: 0.12 }, round: o.round ?? 0.3, depth: o.depth ?? 0,
    texture: { amount: 1.1, angle: o.angle ?? 0 }, strokes: o.strokes ?? false, edge: { rough: 1 }, cast: o.cast, emissive: o.emissive ?? 0, receive: o.receive ?? 1 });
}
