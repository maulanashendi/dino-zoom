// Scene 2, the bus at midday, as two plates (../CLAUDE.md "Staging and camera"):
//   busPlate()   Bayu at the window seat, his face to us (kit/face.js), the land sliding past the glass:
//                every outside thing stands on a plane at its distance and slides at its own speed
//                (V * d0 / d), so the near poles flick past and the hills hardly move
//   phonePlate() what he sees: his hands, the phone, its screen painted (kit/letters.js): Ibu's 23
//                missed calls swiped away, the sponsor's mail, the last live's 300
// The scene opens out of scene 1's dark through a lid that parts (kit/aperture.js) and ends in his
// pupil, which opens into the kitchen of scene 3.
import { shapes as SH } from '../engine/index.js';
import { rng } from '../engine/hash.js';
import { mix } from '../engine/color.js';
import * as K from '../kit/index.js';
import { picture } from './sets.js';
import { BOY } from './still.js';

const W = 1600, H = 900;
const hx = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
const mx = (a, b, t) => hx(mix(a, b, t));
// a rectangle with points along its edges (four points would be splined into an oval)
const rect = (x0, y0, x1, y1, n = 6) => { const p = []; for (let i = 0; i < n; i++) p.push([x0 + (x1 - x0) * i / n, y0]); for (let i = 0; i < n; i++) p.push([x1, y0 + (y1 - y0) * i / n]);
  for (let i = 0; i < n; i++) p.push([x1 - (x1 - x0) * i / n, y1]); for (let i = 0; i < n; i++) p.push([x0, y1 - (y1 - y0) * i / n]); return p; };
// a rounded rectangle (r = corner radius)
const rrect = (x0, y0, x1, y1, r, n = 5) => { const p = [], c = [[x1 - r, y0 + r, -Math.PI / 2], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, Math.PI / 2], [x0 + r, y0 + r, Math.PI]];
  for (const [cx, cy, a0] of c) for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; };

// the day's paints: a hot pale sky, wet green fields, the bus's faded mint paint, the boy's red shirt
export const DAY = { sky: ['#cfdde2', '#e2e8e0', '#f2efe0'], hill: '#8ea4b0', hillFar: '#b4c4c8', tree: '#557a5e', treeDark: '#2e4c44', field: '#7fa860', fieldLit: '#b8cc80', water: '#d8e4e0',
  wall: ['#eef0e0', '#d4dcc8', '#b0bca8', '#86967e'], rubber: '#2a3032', seat: ['#5e8c92', '#3e6a74', '#2a4c58', '#1c3440'], cloth: '#efe8d8', curtain: ['#c86a5a', '#a04a48', '#743440', '#4c2234'] };
const FACE_P = { skin: BOY.paint.skin, skinShade: BOY.paint.skinShade, hair: BOY.paint.hair, hairShade: '#140e16', iris: '#5a3a28', irisDark: '#24140f', lip: '#9a5048' };

// One outside layer: things at distance d across a period P, drawn twice so the slide wraps.
function layer(pic, st, d, P, make) {
  const pl = st.plane(d); for (const k of [0, 1]) make(k * P); return { pl, d, P, home: pl.at[0] };
}

export function busPlate() {
  const pic = picture('day', { shadows: false, scatter: 0.1, airGlow: 0.02, vignette: 0.3 }), R = rng(pic.seed, 'bus');
  pic.key = [-0.72, -0.69];                                     // the light comes in through the window, high on the left
  const st = K.stage(pic, { horizon: 520, eye: 260, d0: 1.5, vp: 700, home: { x: W / 2, y: H / 2 } });
  const slides = [];
  // ---- outside: the sky, then hills, trees, fields, the roadside, each on its plane
  st.plane(Infinity);
  pic.shape({ points: rect(-900, -600, 2600, 700, 8), color: DAY.sky[1], shade: null, round: 0, wash: 0.5, grade: { color: DAY.sky[2], from: 120, to: 520 }, drift: { color: DAY.sky[0], amount: 0.5 },
    texture: { amount: 0.8, angle: 0 }, strokes: false, edge: { rough: 0 }, receive: 0 });
  for (let i = 0; i < 6; i++) {                                 // fair-weather clouds: flat bottoms, lit tops
    const x = R.range(-500, 2000), y = R.range(40, 300), w = R.range(160, 320);
    pic.shape({ points: [...SH.blob(x, y, w, w * 0.32, { seed: i, n: 14, irregular: 0.22 }).map(([px, py]) => [px, Math.min(py, y + w * 0.12)])], ramp: ['#fbfaf2', '#eceee6', '#d0d8dc', '#b4c0cc'], rampVariety: 1,
      shade: { mode: 'cut', at: 0.1 }, round: 0.8, texture: { amount: 0.5 }, strokes: { flow: 'facet', size: 22, len: 2, contrast: 0.6 }, edge: { rough: 4, pool: 0 }, receive: 0 });
  }
  const hz = st.horizon;
  slides.push(layer(pic, st, 40, 3200, (o) => {
    const pts = [[o - 900, hz + 60]]; for (let i = 0; i <= 16; i++) pts.push([o - 900 + 3200 * i / 16, hz - 70 - 90 * Math.abs(Math.sin(i * 0.7 + 1)) - R.range(0, 30)]); pts.push([o + 2300, hz + 60]);
    pic.shape({ points: pts, color: DAY.hillFar, shade: null, round: 0, depth: 0.35, wash: 0.4, texture: { amount: 0.6, angle: 0 }, strokes: false, edge: { soft: 5, rough: 3 }, receive: 0 });
  }));
  slides.push(layer(pic, st, 14, 2600, (o) => {
    const pts = [[o - 900, hz + 80]]; for (let i = 0; i <= 40; i++) pts.push([o - 900 + 2600 * i / 40, hz - 14 - 26 * Math.abs(Math.sin(i * 1.9 + 0.4)) - (i % 7 === 3 ? 40 : 0)]); pts.push([o + 1700, hz + 80]);
    pic.shape({ points: pts, color: DAY.tree, shade: null, round: 0, depth: 0.2, texture: { amount: 0.8 }, strokes: { flow: 'facet', size: 12, len: 1.8, contrast: 0.7 }, ramp: ['#7a9a78', '#5e826a', '#4a6c5c'], rampVariety: 1.2, edge: { rough: 3 }, receive: 0 });
    for (const px of [120, 690, 1420, 2000]) K.plant(pic, 'poplar', o - 900 + px + 400, hz - 8, 70, { depth: 0.25, still: true, seed: px });
  }));
  slides.push(layer(pic, st, 5, 2400, (o) => {                 // flooded paddies: green bands, water holding the sky, dykes
    pic.shape({ points: rect(o - 1000, hz - 6, o + 1400, hz + 240, 6), ramp: [DAY.fieldLit, DAY.field, '#5f8a4a'], rampVariety: 1.2, shade: null, round: 0, texture: { amount: 1, angle: 0 },
      strokes: { flow: 'facet', straight: true, size: 16, len: 3, jitter: 0.1 }, edge: { rough: 2 }, receive: 0 });
    for (let j = 0; j < 3; j++) pic.shape({ points: SH.ribbon([[o - 1000, hz + 18 + j * 55], [o + 1400, hz + 22 + j * 55]], 14 + j * 9, { cap: { start: 'flat', end: 'flat' } }), color: DAY.water, shade: null, round: 0, wash: 0.4,
      texture: { amount: 0.6, angle: 0 }, strokes: false, edge: { rough: 2 }, receive: 0 });
    for (let j = 0; j < 7; j++) { const px = o - 1000 + j * 340 + R.range(0, 80); K.plant(pic, 'spread', px, hz + 4, 40 + R.range(0, 20), { depth: 0.1, still: true, seed: j + 9 }); }
  }));
  slides.push(layer(pic, st, 2.2, 2000, (o) => {               // the roadside: grass, banana leaves, a pole and its wire
    pic.shape({ points: rect(o - 900, hz + 140, o + 1100, hz + 520, 6), ramp: ['#8cae5a', '#6a9048', '#4e7238'], rampVariety: 1.2, shade: null, round: 0, texture: { amount: 1, angle: 0 },
      strokes: { flow: 'blades', size: 4, len: 6, contrast: 0.8 }, edge: { rough: 3 }, receive: 0 });
    for (let j = 0; j < 5; j++) K.grassTuft(pic, o - 800 + j * 400 + R.range(0, 120), hz + 170, R.range(70, 120), { still: true });
    const px = o - 300;
    pic.shape({ points: SH.ribbon([[px, hz + 180], [px + 4, -300]], 22, { cap: { start: 'flat', end: 'flat' } }), ramp: ['#9a948a', '#6e6a66', '#4a4850'], rampVariety: 0.6, shade: { mode: 'cut', at: 0.1 }, round: 0.8,
      texture: { amount: 1 }, strokes: { flow: 'axis', size: 9, len: 6 }, edge: { rough: 1.5 }, receive: 0 });
    K.ink(pic, [[o - 900, -40], [px, -60], [o + 1100, -30]], { w: 3, color: '#3a3c44' });
    K.plant(pic, 'spread', o + 450, hz + 190, 260, { still: true, seed: 5 });
  }));
  // ---- the bus: its side wall round the window, at the distance of the seat back behind him
  st.plane(1.75);
  const [wx0, wy0, wx1, wy1] = [70, 150, 1160, 600];
  const wallP = { ramp: DAY.wall, rampVariety: 0.9, shade: null, round: 0.3, texture: { amount: 0.8, angle: 0 }, strokes: { flow: 'facet', straight: true, size: 18, len: 2.6, jitter: 0.1 }, edge: { rough: 2 }, receive: 0.3 };
  pic.shape({ points: rect(-900, -700, 2600, wy0, 8), ...wallP });                                       // above the window: the luggage rack's shade
  pic.shape({ points: rect(-900, wy1, 2600, 1400, 8), ...wallP, ramp: ['#c4ccb4', '#a4b09c', '#86967e', '#66745e'] });
  pic.shape({ points: rect(-900, wy0 - 20, wx0, wy1 + 20, 6), ...wallP });
  pic.shape({ points: rect(wx1, wy0 - 20, 2600, wy1 + 20, 6), ...wallP });
  pic.shape({ points: rect(-900, -700, 2600, -80, 8), ramp: ['#868e84', '#6a7268', '#525a54'], rampVariety: 0.8, shade: null, round: 0, texture: { amount: 0.8 }, strokes: { flow: 'facet', straight: true, size: 18, len: 3 }, edge: { rough: 2 }, receive: 0 });
  // the window's rubber frame and the sliding pane's bar, glare on the glass
  const frame = rrect(wx0, wy0, wx1, wy1, 46);
  pic.shape({ points: SH.ribbon([...frame, frame[0]], 16, { cap: { start: 'flat', end: 'flat' } }), color: DAY.rubber, shade: null, round: 0, texture: { amount: 0.5 }, strokes: false, edge: { rough: 1.2 }, receive: 0.2 });
  pic.shape({ points: SH.ribbon([[640, wy0 + 4], [640, wy1 - 4]], 14, { cap: { start: 'flat', end: 'flat' } }), color: '#4a5052', shade: null, round: 0, texture: { amount: 0.4 }, strokes: false, edge: { rough: 1 }, receive: 0.2 });
  for (const [x, y, l] of [[200, 520, 150], [250, 540, 70], [820, 480, 190], [880, 520, 90]]) K.dab(pic, x, y, l, 7, -0.9, { color: '#f6f6ee' });
  // the curtain bunched at the window's edge, tied
  for (let i = 0; i < 6; i++) {
    const x = wx0 - 70 + i * 26, sw = R.signed(14);
    pic.shape({ points: SH.ribbon([[x, wy0 - 30], [x + sw * 0.3, wy0 + 150], [x + 30 + sw, 330], [x + sw, wy1 + 40]], (t) => 26 + 14 * Math.sin(t * 3), { cap: { start: 'flat', end: 'round' } }),
      ramp: DAY.curtain, rampVariety: 0.9, shade: { mode: 'cut', at: 0.1 }, round: 0.8, texture: { amount: 0.8 }, strokes: { flow: 'axis', size: 10, len: 6 }, edge: { rough: 1.5 }, receive: 0.4 });
  }
  pic.shape({ points: SH.ribbon([[wx0 - 80, 320], [wx0 - 20, 336], [wx0 + 90, 322]], 16, { cap: { start: 'round', end: 'round' } }), color: '#e8d6a0', shade: { mode: 'cut', at: 0.2 }, round: 0.6, texture: { amount: 0.5 }, strokes: false, edge: { rough: 1 }, receive: 0.4 });
  // ---- his seat's back behind him, its white cloth over the head rest (lace-edged)
  st.plane(1.6);
  const sx0 = 760, sx1 = 1160;
  pic.shape({ points: rrect(sx0, 260, sx1, 1300, 70), ramp: DAY.seat, rampVariety: 0.8, shade: { mode: 'cut', at: 0.2 }, round: 0.7, texture: { amount: 0.9 }, strokes: { flow: 'facet', size: 16, len: 2, jitter: 0.2 }, edge: { rough: 1.6 }, receive: 0.5 });
  const lace = []; for (let i = 0; i <= 16; i++) lace.push([sx0 + 6 + (sx1 - sx0 - 12) * i / 16, 470 + (i % 2 ? 18 : 0)]);
  const arc = []; for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI; arc.push([(sx0 + sx1) / 2 + Math.cos(a) * (sx1 - sx0 - 12) / 2, 330 + Math.sin(a) * 80 * Math.min(1, Math.abs(Math.sin(a)) * 3)]); }
  pic.shape({ points: [...arc, ...lace.reverse()], ramp: ['#fbf6ea', DAY.cloth, '#d4ccbc', '#aea694'], rampVariety: 0.6, shade: { mode: 'cut', at: 0.25 }, round: 0.6,
    texture: { amount: 0.6 }, strokes: false, edge: { rough: 1.2 }, receive: 0.5 });
  // ---- Bayu: bust, face, on the subject's plane
  st.plane(st.d0);
  const fx = 960, fy = 400, FH = 230;
  const bust = K.bust(pic, fx, fy, FH, { turn: -0.3, P: { ...FACE_P, shirt: BOY.paint.shirt, shirtShade: BOY.paint.shirtShade } });
  const face = K.face(pic, 0, 0, FH, { turn: -0.3, P: FACE_P, bone: bust.bone, locks: 11, part: -0.3 });
  // his forearms come up to the phone, out of the frame's bottom; its glow under his chin
  for (const s of [-1, 1]) pic.shape({ bone: bust.bone, points: SH.ribbon([[s * 190, 520], [s * 120, 600], [s * 40, 640]], 70, { cap: { start: 'round', end: 'round' } }),
    ramp: [mx(BOY.paint.shirt, '#fff2dc', 0.15), BOY.paint.shirt, mx(BOY.paint.shirt, BOY.paint.shirtShade, 0.5), BOY.paint.shirtShade], rampVariety: 0.8, shade: null, round: 0.8, texture: { amount: 0.8 }, strokes: { flow: 'facet', size: 12, len: 1.8, straight: true }, edge: { rough: 1.6 }, receive: 0.4 });
  pic.shape({ bone: bust.bone, points: rrect(-60, 560, 50, 700, 14).map(([x, y]) => [x, y]), color: '#1c1e26', shade: null, round: 0, texture: { amount: 0.3 }, strokes: false, edge: { rough: 1 }, receive: 0.2 });
  pic.light({ x: fx - 10, y: fy + 560, z: 60, color: '#d8ecff', intensity: 0.7, range: 420, rim: 0.4, floor: 0 });
  // the pupil that opens into the kitchen (scene 3): his near eye
  const ap = K.aperture(pic, { bone: face.pupil(0), w: face.eyes[0].ri * 0.4, h: face.eyes[0].ri * 0.4, from: 0, rim: 0.07, color: '#5a3622' });   // its lip is the iris's dark ring
  // ---- near: the seat in front of his, its grab bar, a pole by the aisle
  st.plane(1.05);
  pic.shape({ points: rrect(980, 760, 2200, 1500, 80), ramp: DAY.seat.map((c) => mx(c, '#1a2a34', 0.35)), rampVariety: 0.8, shade: { mode: 'cut', at: 0.1 }, round: 0.7, texture: { amount: 0.9 }, strokes: { flow: 'facet', size: 18, len: 2 }, edge: { rough: 1.6 }, receive: 0.2 });
  pic.shape({ points: SH.ribbon([[1040, 800], [1200, 760], [1500, 770]], 18, { cap: { start: 'round', end: 'round' } }), ramp: ['#e6eaea', '#aab4b8', '#6a7680', '#3e4852'], rampVariety: 0.5, shade: { mode: 'cut', at: 0.1 }, round: 0.9, texture: { amount: 0.4 }, strokes: false, edge: { rough: 1 }, receive: 0.4 });
  st.plane(0.8);
  pic.shape({ points: SH.ribbon([[1720, -900], [1716, 1800]], 34, { cap: { start: 'flat', end: 'flat' } }), ramp: ['#d8dede', '#9aa4aa', '#5e6a74', '#36404a'], rampVariety: 0.5, shade: { mode: 'cut', at: 0.15 }, round: 0.9, texture: { amount: 0.4 }, strokes: { flow: 'axis', size: 10, len: 8 }, edge: { rough: 1 }, receive: 0.3 });

  const V = 640;                                                  // px/s at the subject's distance: the bus's speed
  const br = K.breath({ rate: () => 0.26, depth: () => 1, fear: () => 0, t1: 120 });
  const life = K.hidup(null, { seed: 21, t1: 120, tune: { eyes: { ...K.HIDUP.manusia.eyes, spread: [0.12, 0.06] } } });   // reading the phone: small glances
  const tick = (t, c = {}) => {
    for (const s of slides) { const v = V * st.d0 / s.d, off = ((v * t) % s.P + s.P) % s.P; s.pl.at[0] = s.home - off; }
    const b = br(t), bump = 2.2 * Math.sin(t * 7.3) * Math.sin(t * 1.1) + 1.2 * Math.sin(t * 13.1);   // the road under the wheels
    bust.bone.set({ x: fx + 1.5 * Math.sin(t * 0.7), y: fy - 4 * (b.fill ?? 0) + bump });
    const base = { lid: 0.45, gaze: [0.15, 0.95], ...c.face };
    face.pose(c.noBlink ? base : life.wajah(base, t), t);          // the pupil opening as an aperture: no blink, no glance
  };
  return { pic, st, face, bust, ap, tick, W, H, eye: () => face.eye(0), head: [fx, fy] };
}

// ---------------------------------------------------------------- what he sees: the phone
export function phonePlate() {
  const pic = picture('day', { shadows: false, scatter: 0, airGlow: 0, vignette: 0.45 }), R = rng(pic.seed, 'phone');
  pic.key = [-0.72, -0.69];
  // his lap and the floor, out of focus: soft wet shapes
  pic.shape({ points: rect(-200, -200, 1800, 1100, 8), color: '#5a6670', shade: null, round: 0, wash: 0.4, texture: { amount: 0.7 }, strokes: false, edge: { rough: 0 }, receive: 0 });
  for (const [x, y, rx, ry, c] of [[520, 760, 520, 260, '#34467c'], [1120, 780, 520, 250, '#2e3e70'], [820, 980, 900, 200, '#26325c']])
    pic.shape({ points: SH.blob(x, y, rx, ry, { seed: x, n: 14 }), ramp: [mx(c, '#ffffff', 0.15), c, mx(c, '#000000', 0.3)], rampVariety: 1, shade: { mode: 'soft', at: 0 }, round: 0.8, texture: { amount: 0.6 }, strokes: false, edge: { soft: 18, rough: 2 }, receive: 0.3 });
  // a bar of sun from the window across his knees, sliding (the bus moves): two soft pale shapes
  const sun = pic.bone({});
  for (const x of [0, 1900]) pic.shape({ bone: sun, points: [[x - 200, -200], [x + 260, -200], [x + 560, 1100], [x + 100, 1100]], color: '#b8c0a8', shade: null, round: 0, wash: 0.3, texture: { amount: 0.5 }, strokes: false, edge: { soft: 30, rough: 2 }, receive: 0 });
  const skin = BOY.paint.skin, skinS = BOY.paint.skinShade, shirt = BOY.paint.shirt, shirtS = BOY.paint.shirtShade;
  const flesh = { color: skin, shade: { mode: 'cut', at: 0.25, color: mx(skin, skinS, 0.7) }, round: 0.7, texture: { amount: 0.3 }, strokes: false, edge: { rough: 1, pool: 0.2 }, receive: 0.4, line: { width: 1.6, color: mx(skinS, '#24161c', 0.4) } };
  const cuff = { ramp: [mx(shirt, '#fff2dc', 0.15), shirt, mx(shirt, shirtS, 0.5), shirtS], rampVariety: 0.8, shade: null, round: 0.8, texture: { amount: 0.8 }, strokes: { flow: 'facet', size: 14, len: 1.8, straight: true }, edge: { rough: 1.6 }, receive: 0.4 };
  // sleeves coming in from the bottom corners, the palms under the phone
  pic.shape({ points: SH.ribbon([[230, 1060], [420, 860], [560, 760]], 190, { cap: { start: 'flat', end: 'round' } }), ...cuff });
  pic.shape({ points: SH.ribbon([[1400, 1060], [1180, 860], [1050, 760]], 190, { cap: { start: 'flat', end: 'round' } }), ...cuff });
  pic.shape({ points: SH.blob(600, 690, 120, 100, { seed: 3, n: 12, rot: -0.5 }), ...flesh });
  pic.shape({ points: SH.blob(1010, 700, 120, 100, { seed: 4, n: 12, rot: 0.5 }), ...flesh });
  // the phone (bones: everything on the screen moves on screen bones)
  const PX = 800, PY = 420, PW = 300, PH = 600, ph = pic.bone({ x: PX, y: PY });
  pic.shape({ bone: ph, points: rrect(-PW / 2, -PH / 2, PW / 2, PH / 2, 42), ramp: ['#4a4e58', '#2a2c34', '#16181e'], rampVariety: 0.5, shade: { mode: 'cut', at: 0.3 }, round: 0.5, texture: { amount: 0.3 }, strokes: false, edge: { rough: 0.8 }, receive: 0.3 });
  const sw = PW / 2 - 16, sh = PH / 2 - 18;
  pic.shape({ bone: ph, points: rrect(-sw, -sh, sw, sh, 30), color: '#f2f0ea', shade: null, round: 0, texture: { amount: 0.3 }, strokes: false, edge: { rough: 0.6 }, receive: 0, emissive: 0.18 });
  pic.shape({ bone: ph, points: rrect(-36, -sh + 6, 36, -sh + 22, 8), color: '#16181e', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.4, inner: 2 }, receive: 0 });
  const INK = '#2a2430', GREY = '#a8a6a8', RED = '#d23a2c';
  const flat = (color, o = {}) => ({ color, shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.5, inner: 2 }, receive: 0, emissive: 0.12, ...o });
  const bar = (bone, x, y, w, h = 7, c = GREY) => pic.shape({ bone, points: rrect(x, y, x + w, y + h, h / 2 - 0.5, 2), ...flat(c) });
  // three screens, each on its own bone, shown by scaling (no clipping: they grow and fold in place)
  // 1. the calls: Ibu, 23 missed (the row on its own bone, swiped), then the sponsor
  const calls = pic.bone({ parent: ph, x: 0, y: -sh + 40 });
  bar(calls, -sw + 22, 20, 150, 12, INK);
  const row = pic.bone({ parent: calls, x: 0, y: 110 });
  pic.shape({ bone: row, points: rrect(-sw + 8, -52, sw - 8, 52, 16), ...flat('#fbe4dc') });
  pic.shape({ bone: row, points: SH.blob(-sw + 52, 0, 30, 30, { seed: 7, n: 12, irregular: 0.02 }), ...flat('#e8c8a8') });       // her picture: a veiled head
  pic.shape({ bone: row, points: SH.blob(-sw + 52, 6, 20, 22, { seed: 8, n: 10 }), ...flat('#8c7a6a') });
  pic.shape({ bone: row, points: SH.blob(-sw + 52, 10, 11, 12, { seed: 9, n: 9 }), ...flat('#c08a64') });
  K.letters(pic, 'Ibu', -sw + 96, -6, 30, { bone: row, color: INK, w: 4 });
  K.ink(pic, [[-sw + 98, 22], [-sw + 112, 10]], { bone: row, w: 3.4, color: RED });        // the missed-call arrow
  K.ink(pic, [[-sw + 98, 22], [-sw + 98, 12]], { bone: row, w: 3, color: RED }); K.ink(pic, [[-sw + 98, 22], [-sw + 108, 22]], { bone: row, w: 3, color: RED });
  bar(row, -sw + 120, 14, 90, 8, '#d08a80');
  K.letters(pic, '23', sw - 22, 20, 40, { bone: row, color: RED, w: 5.5, align: 'right' });
  const rest = pic.bone({ parent: calls, x: 0, y: 230 });
  for (let i = 0; i < 4; i++) {
    pic.shape({ bone: rest, points: SH.blob(-sw + 52, i * 92, 26, 26, { seed: 20 + i, n: 10 }), ...flat(['#b8c8d8', '#d8c8b0', '#c0d0b8', '#d0b8c8'][i]) });
    bar(rest, -sw + 96, i * 92 - 14, 120 - i * 14, 9, '#5a5660'); bar(rest, -sw + 96, i * 92 + 6, 80, 7);
  }
  // 2. the mail: the sponsor's offer, the sum and the condition
  const mail = pic.bone({ parent: ph, x: 0, y: -sh + 30, sy: 0.001 });
  pic.shape({ bone: mail, points: rrect(-sw + 8, 0, sw - 8, 2 * sh - 70, 18), ...flat('#fbfaf4') });
  pic.shape({ bone: mail, points: rrect(-sw + 26, 22, -sw + 76, 58, 4), ...flat('#e8a23a') });                      // the envelope
  K.ink(pic, [[-sw + 26, 24], [-sw + 51, 44], [-sw + 76, 24]], { bone: mail, w: 3, color: '#7a4a14' });
  bar(mail, -sw + 92, 26, 140, 10, INK); bar(mail, -sw + 92, 46, 90, 7);
  for (let i = 0; i < 3; i++) bar(mail, -sw + 26, 96 + i * 22, 220 - i * 40, 8);
  K.letters(pic, 'Rp15.000.000', 0, 230, 34, { bone: mail, color: '#1e6a3a', w: 4.6, align: 'center', track: 0.98 });
  bar(mail, -sw + 26, 262, 230, 8); bar(mail, -sw + 26, 284, 160, 8);
  pic.shape({ bone: mail, points: rrect(-sw + 22, 316, sw - 22, 408, 14), ...flat('#fde6d8') });
  K.letters(pic, '10.000', 0, 384, 52, { bone: mail, color: RED, w: 6.5, align: 'center' });
  for (let i = 0; i < 3; i++) bar(mail, -sw + 26, 436 + i * 22, 200 - i * 50, 8);
  // 3. his last live: LIVE, an eye, 300
  const prof = pic.bone({ parent: ph, x: 0, y: -sh + 30, sy: 0.001 });
  pic.shape({ bone: prof, points: rrect(-sw + 8, 0, sw - 8, 2 * sh - 70, 18), ...flat('#f6f2ee') });
  pic.shape({ bone: prof, points: rrect(-sw + 26, 20, sw - 26, 200, 12), ...flat('#3a3448') });                         // the last live's thumbnail: him, at night
  pic.shape({ bone: prof, points: SH.blob(-10, 140, 50, 60, { seed: 30, n: 10 }), ...flat('#5c4a58') });
  pic.shape({ bone: prof, points: rrect(-sw + 36, 30, -sw + 106, 58, 6), ...flat(RED) });
  K.letters(pic, 'LIVE', -sw + 44, 52, 20, { bone: prof, color: '#fff8f0', w: 3 });
  pic.shape({ bone: prof, points: [[-72, 300], [-50, 284], [-28, 300], [-50, 316]], ...flat(GREY) });              // the eye
  pic.shape({ bone: prof, points: SH.blob(-50, 300, 7, 7, { seed: 31, n: 8 }), ...flat('#5a5660') });
  K.letters(pic, '300', -14, 322, 50, { bone: prof, color: '#5a5660', w: 6.5 });
  for (let i = 0; i < 4; i++) bar(prof, -sw + 26, 360 + i * 24, 210 - i * 30, 8);
  // the thumbs: the right one swipes and taps, the left one rests on the edge
  const thumbR = pic.bone({ parent: ph, x: 110, y: 150 }), thumbL = pic.bone({ parent: ph, x: -PW / 2 + 6, y: 120 });
  pic.shape({ bone: thumbL, points: SH.ribbon([[-90, 170], [-30, 60], [10, 0]], (t) => 52 - 14 * t, { cap: { start: 'flat', end: 'round' } }), ...flesh });
  pic.shape({ bone: thumbR, points: SH.ribbon([[170, 300], [70, 130], [0, 0]], (t) => 58 - 16 * t, { cap: { start: 'flat', end: 'round' } }), ...flesh });
  pic.shape({ bone: thumbR, points: SH.blob(-4, -6, 13, 16, { seed: 40, n: 8, rot: -0.5 }), color: mx(skin, '#fff2e0', 0.35), shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.6, inner: 2 }, receive: 0.3 });
  // the left hand's fingertips wrap round the phone's right edge
  for (let i = 0; i < 3; i++) pic.shape({ bone: ph, points: SH.blob(PW / 2 + 4, 60 + i * 52, 22, 20, { seed: 50 + i, n: 9 }), ...flesh });
  pic.light({ x: PX, y: PY, z: 120, color: '#e8f4ff', intensity: 0.5, range: 520, rim: 0.3, floor: 0 });

  const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  // s: the story time of the screen: { swipe 0..1, mail 0..1, prof 0..1, tap 0..1 }
  const tick = (t, s = {}) => {
    sun.set({ x: -((t * 520) % 1900) });
    const sw0 = ease(s.swipe ?? 0), gone = ease(((s.swipe ?? 0) - 0.7) / 0.3);
    row.set({ x: -80 * sw0, sy: 1 - 0.999 * gone }); rest.set({ y: 230 - 100 * gone });
    calls.set({ sy: 1 - 0.999 * ease(s.mail ?? 0) });
    mail.set({ sy: 0.001 + 0.999 * ease(s.mail ?? 0) * (1 - ease(s.prof ?? 0)) });
    prof.set({ sy: 0.001 + 0.999 * ease(s.prof ?? 0) });
    const tap = Math.sin(Math.PI * Math.max(0, Math.min(1, s.tap ?? 0)));
    thumbR.set({ x: 110 - 110 * sw0 * (1 - gone) + 12 * tap, y: 150 - 20 * sw0 * (1 - gone) - 30 * tap, rot: -0.2 * sw0 * (1 - gone) });
    ph.set({ x: PX + 3 * Math.sin(t * 7.3) * Math.sin(t * 1.1), y: PY + 2 * Math.sin(t * 13.1) + 3 * Math.sin(t * 0.8) });
  };
  return { pic, tick, W, H, phone: [PX, PY] };
}
