// Scene 3, the kitchen in the late afternoon, as a plate: Ibu faces us (kit/face.js, her kerudung),
// winnowing rice on the old bamboo tampah. The scene opens out of Bayu's pupil (scene 2) onto the
// tampah's round, pulls back to her, her hands stop; she draws the tampah to her chest and warns him.
// Woven bamboo wall (gedek), the window's low sun and its beam, a clay stove with a fire and smoke.
import { shapes as SH } from '../engine/index.js';
import { rng } from '../engine/hash.js';
import { mix } from '../engine/color.js';
import * as K from '../kit/index.js';
import { picture } from './sets.js';

const W = 1600, H = 900;
const hx = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
const mx = (a, b, t) => hx(mix(a, b, t));
const rect = (x0, y0, x1, y1, n = 6) => { const p = []; for (let i = 0; i < n; i++) p.push([x0 + (x1 - x0) * i / n, y0]); for (let i = 0; i < n; i++) p.push([x1, y0 + (y1 - y0) * i / n]);
  for (let i = 0; i < n; i++) p.push([x1 - (x1 - x0) * i / n, y1]); for (let i = 0; i < n; i++) p.push([x0, y1 - (y1 - y0) * i / n]); return p; };
const ell = (cx, cy, rx, ry, n = 28, a0 = 0, a1 = Math.PI * 2) => { const p = []; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; };

export const IBU_FACE = { skin: '#b67e5a', skinShade: '#6e4640', lip: '#8e4a44', blush: '#c86a58', iris: '#4a2e22', irisDark: '#1e120e', veil: '#7e9488', veilShade: '#3a4a4c',
  shirt: '#7a4a5e', shirtShade: '#3c2234', hair: '#1a1214', lash: '#22141a' };
const STRAW = ['#f2dca0', '#dcbc78', '#b8955a', '#8a6a3c'], RICE = '#f4eedc';

export function kitchenPlate() {
  const pic = picture('room', { shadows: false, scatter: 0.35, airGlow: 0.06, vignette: 0.35, bloomTint: '#ffd8a0' }), R = rng(pic.seed, 'dapur');
  pic.key = [-0.85, -0.5];
  pic.fill = [...mix('#e0c8a8', '#e0c8a8', 0), 0.32];
  const st = K.stage(pic, { horizon: 430, eye: 300, d0: 1.5, vp: 800, home: { x: W / 2, y: H / 2 } });
  // ---- the back wall: woven bamboo, the window with the low sun
  st.plane(2.3);
  pic.shape({ points: rect(-900, -700, 2500, 1500, 10), ramp: ['#d2aa76', '#b48a58', '#946c42', '#6e4e30'], rampVariety: 1.1, shade: null, round: 0, texture: { amount: 1, angle: 0 },
    strokes: { flow: 'facet', straight: true, size: 18, len: 2.2, jitter: 0.08 }, edge: { rough: 2 }, receive: 0.6, drift: { color: '#a8945c', amount: 0.3 } });
  for (let y = -400; y < 1300; y += 46) for (let x = -800 + ((y / 46) % 2) * 40; x < 2400; x += 80)   // the weave: short strips, alternately across and along
    if (!(x > -80 && x < 470 && y > 40 && y < 560)) K.ink(pic, [[x, y], [x + 34, y + (R() - 0.5) * 3]], { w: 3.2, color: '#7a5634', seed: x + y });
  const win = [-60, 60, 460, 540];
  pic.shape({ points: rect(...win, 6), ramp: ['#fffbe8', '#fff2cc', '#fbe4a8'], rampVariety: 0.6, shade: null, round: 0, texture: { amount: 0.3 }, strokes: false, edge: { rough: 2 }, receive: 0, emissive: 0.9 });
  for (const [x, y, w] of [[60, 420, 160], [300, 380, 120]]) pic.shape({ points: SH.blob(x, y, w, 40, { seed: x, n: 10 }), color: '#cfd8a0', shade: null, round: 0, texture: { amount: 0.4 }, strokes: false, edge: { soft: 10, rough: 2 }, receive: 0, emissive: 0.5 });   // the garden in the sun outside
  for (const [x, w] of [[130, 14], [270, 14]]) pic.shape({ points: SH.ribbon([[x, win[1]], [x + 2, win[3]]], w, { cap: { start: 'flat', end: 'flat' } }), color: '#4a3020', shade: null, round: 0, texture: { amount: 0.5 }, strokes: false, edge: { rough: 1 }, receive: 0.3 });
  for (const bar of [[[win[0] - 30, win[1]], [win[2] + 30, win[1]]], [[win[0] - 30, win[3]], [win[2] + 30, win[3]]], [[win[0], win[1]], [win[0], win[3]]], [[win[2], win[1]], [win[2], win[3]]]])   // four bars: a closed ribbon fills its inside
    pic.shape({ points: SH.ribbon(bar, 26, { cap: { start: 'flat', end: 'flat' } }), ramp: ['#6a4a30', '#4a3020', '#2e1c12'], rampVariety: 0.6, shade: null, round: 0, texture: { amount: 0.8 }, strokes: false, edge: { rough: 1.4 }, receive: 0.4 });
  pic.light({ x: 200, y: 300, z: 200, color: '#ffd49a', intensity: 1.3, range: 1700, rim: 1.2, bloom: 0, floor: 900 });
  // the shelf: a plank with clay jars and a kettle
  pic.shape({ points: SH.ribbon([[1080, 260], [1560, 254]], 22, { cap: { start: 'flat', end: 'flat' } }), ramp: ['#8a6440', '#6a4a2e', '#4a321e'], rampVariety: 0.6, shade: { mode: 'cut', at: 0.2 }, round: 0.4, texture: { amount: 0.8 }, strokes: false, edge: { rough: 1.2 }, receive: 0.6 });
  for (const [x, r, h, c] of [[1140, 42, 70, '#b86a44'], [1240, 34, 90, '#9a5236'], [1330, 50, 60, '#c47c50'], [1450, 40, 76, '#2e2826']])
    pic.shape({ points: [...ell(x, 250 - h * 0.5, r, h * 0.5, 16, 0, Math.PI), [x - r * 0.5, 250 - h], [x + r * 0.5, 250 - h]], ramp: [mx(c, '#ffe8c0', 0.3), c, mx(c, '#1a0c08', 0.4), mx(c, '#1a0c08', 0.7)], rampVariety: 0.8,
      shade: { mode: 'cut', at: 0.15 }, round: 0.9, texture: { amount: 0.7 }, strokes: { flow: 'facet', size: 10, len: 1.6 }, edge: { rough: 1.2 }, receive: 0.7, line: { width: 1.4 } });
  // the beam of the low sun through the window, in the smoky air
  st.plane(1.9);
  const quad = (q, n = 6) => q.flatMap((a, i) => { const b = q[(i + 1) % q.length]; return [...Array(n)].map((_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });   // corners with points between: never splined round
  pic.shape({ points: quad([[150, 130], [330, 110], [900, 1000], [620, 1020]]), color: '#e8c890', shade: null, round: 0, texture: { amount: 0.3 }, strokes: false, edge: { soft: 30, rough: 3, pool: 0 }, receive: 0, emissive: 0.05 });
  // the clay stove (tungku) with its fire, a black pot, smoke going up
  const tk = [1180, 640];
  pic.shape({ points: [...ell(tk[0] + 150, tk[1] + 40, 190, 70, 14, Math.PI, Math.PI * 2), [tk[0] + 350, tk[1] + 400], [tk[0] - 50, tk[1] + 400]], ramp: ['#d0905c', '#a8683e', '#7e4a2c', '#4e2c1a'], rampVariety: 1,
    shade: { mode: 'cut', at: 0.1 }, round: 0.8, texture: { amount: 1 }, strokes: { flow: 'facet', size: 16, len: 1.8 }, edge: { rough: 2 }, receive: 0.6 });
  pic.shape({ points: ell(tk[0] + 150, tk[1] + 170, 70, 58, 16, Math.PI, Math.PI * 2).concat([[tk[0] + 220, tk[1] + 230], [tk[0] + 80, tk[1] + 230]]), ramp: ['#fff0a0', '#ffb848', '#e86a20'], rampVariety: 1.2, shade: null, round: 0, texture: { amount: 0.6 },
    strokes: false, edge: { rough: 2.4 }, receive: 0, emissive: 0.9 });
  pic.light({ x: tk[0] + 150, y: tk[1] + 170, z: 60, color: '#ff9a40', intensity: 1.1, range: 520, rim: 1, bloom: 30, floor: 1040 });
  pic.shape({ points: [...ell(tk[0] + 150, tk[1] - 20, 120, 90, 16, 0, Math.PI), [tk[0] + 60, tk[1] - 110], [tk[0] + 240, tk[1] - 110]], ramp: ['#5a5658', '#3a3638', '#242022', '#141214'], rampVariety: 0.6, shade: { mode: 'cut', at: 0.2 }, round: 0.9, texture: { amount: 0.6 }, strokes: false, edge: { rough: 1.4 }, receive: 0.8 });
  const smoke = [];
  for (let i = 0; i < 5; i++) { const b = pic.bone({ x: tk[0] + 150, y: tk[1] - 120 });
    pic.shape({ bone: b, points: SH.blob(0, 0, 60 + i * 10, 36 + i * 6, { seed: 60 + i, n: 12, irregular: 0.25 }), color: '#d8cab4', shade: null, round: 0, wash: 0.6, texture: { amount: 0.5 }, strokes: false, edge: { soft: 24, rough: 3 }, receive: 0.2, depth: 0.4 });
    smoke.push({ b, ph: i / 5 }); }
  // ---- Ibu, facing us, the tampah in her hands
  st.plane(st.d0);
  const fx = 800, fy = 250, FH = 210;
  const bust = K.bust(pic, fx, fy, FH, { veil: true, P: IBU_FACE });
  const face = K.face(pic, 0, 0, FH, { bone: bust.bone, P: IBU_FACE, hair: 'veil', age: 0.7, eye: 0.85 });
  const sleeve = { ramp: [mx(IBU_FACE.shirt, '#fff2dc', 0.15), IBU_FACE.shirt, mx(IBU_FACE.shirt, IBU_FACE.shirtShade, 0.5), IBU_FACE.shirtShade], rampVariety: 0.8, shade: null, round: 0.8, texture: { amount: 0.8 },
    strokes: { flow: 'facet', size: 12, len: 1.8, straight: true }, edge: { rough: 1.6 }, receive: 0.5 };
  const tb = pic.bone({ x: fx, y: fy + 400 }), armB = pic.bone({ x: fx, y: fy }), TR = [250, 120];   // armB: the bust's frame moved as the tampah moves (the forearms' hand ends)
  for (const s of [-1, 1]) pic.shape({ bones: [bust.bone, armB], weight: (px, py) => Math.max(0, Math.min(1, (py - 230) / 160)), points: SH.ribbon([[fx + s * 200, fy + 200], [fx + s * 240, fy + 330], [fx + s * 235, fy + 400]].map(([x, y]) => [x - fx, y - fy]), 64, { cap: { start: 'round', end: 'round' } }), ...sleeve });
  // the tampah: a round of woven bamboo tilted toward us, its rim bound, rice heaped in the middle
  pic.shape({ bone: tb, points: ell(0, 0, TR[0], TR[1], 32), ramp: STRAW, rampVariety: 1, shade: { mode: 'cut', at: 0.55, color: STRAW[2] }, round: 0.6, texture: { amount: 0.9 },
    strokes: { flow: 'facet', size: 14, len: 1.6, jitter: 0.25 }, edge: { rough: 1.6 }, receive: 0.7 });
  for (const a of [0.62, -0.62]) for (let k = -10; k <= 10; k++) {      // the weave: two families of strips, cut at the round
    const c = Math.cos(a), s = Math.sin(a), off = k * 24, pts = [];
    for (let j = -14; j <= 14; j++) { const x = c * j * 20 - s * off, y = (s * j * 20 + c * off) * TR[1] / TR[0]; if ((x / TR[0]) ** 2 + (y / TR[1]) ** 2 < 0.86) pts.push([x, y]); }
    if (pts.length > 1) K.ink(pic, pts, { bone: tb, w: 3.4, color: '#8a6232', seed: k * 3 + (a > 0 ? 1 : 0), wobble: 0.01 });
  }
  pic.shape({ bone: tb, points: SH.blob(-10, 14, 130, 52, { seed: 70, n: 14, irregular: 0.12 }), ramp: ['#fffaf0', RICE, '#d8cdb0', '#b0a07c'], rampVariety: 1, shade: { mode: 'cut', at: 0.25, color: '#b0a07c' }, round: 0.8, texture: { amount: 0.6 },
    strokes: { flow: 'facet', size: 8, len: 1.2, jitter: 0.4 }, edge: { rough: 2.4, pool: 0.4 }, receive: 0.3, line: { width: 1.4, color: '#8a7a5a' } });
  const ring = ell(0, 0, TR[0], TR[1], 40);
  pic.shape({ bone: tb, points: SH.ribbon([...ring, ring[0], ring[1]], 14, { cap: { start: 'flat', end: 'flat' } }), ramp: ['#c8a064', '#9a7440', '#6e5028'], rampVariety: 0.7, shade: null, round: 0.4, texture: { amount: 0.8 }, strokes: false, edge: { rough: 1.2 }, receive: 0.6 });
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; K.ink(pic, [[Math.cos(a) * (TR[0] - 7), Math.sin(a) * (TR[1] - 7)], [Math.cos(a + 0.05) * (TR[0] + 7), Math.sin(a + 0.05) * (TR[1] + 7)]], { bone: tb, w: 2.4, color: '#5a3e22', seed: i }); }
  // grains in the air when she tosses, and chaff that drifts off
  const grains = [];
  for (let i = 0; i < 26; i++) { const b = pic.bone({ parent: tb }), x0 = R.range(-110, 100), y0 = R.range(-20, 30);
    pic.shape({ bone: b, points: SH.blob(0, 0, 4.5, 2.6, { seed: 80 + i, n: 6, rot: R.range(0, 3) }), color: i % 5 ? RICE : '#b08a5a', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.4, inner: 1.5 }, receive: 0.5 });
    grains.push({ b, x0, y0, ph: R.range(0, 1), h: R.range(30, 90), chaff: i % 5 === 0 }); }
  // her hands on the rim: the fingers over the edge
  for (const s of [-1, 1]) {
    pic.shape({ bone: tb, points: SH.blob(s * (TR[0] - 8), -6, 34, 44, { seed: 90 + s, n: 11, rot: s * 0.3 }), color: IBU_FACE.skin, shade: { mode: 'cut', at: 0.2, color: mx(IBU_FACE.skin, IBU_FACE.skinShade, 0.7) }, round: 0.7, texture: { amount: 0.3 }, strokes: false,
      edge: { rough: 1 }, receive: 0.6, line: { width: 1.6, color: mx(IBU_FACE.skinShade, '#22141a', 0.4) } });
    for (let j = 0; j < 3; j++) K.ink(pic, [[s * (TR[0] - 28 + j * 3), -30 + j * 15], [s * (TR[0] - 6), -26 + j * 15]], { bone: tb, w: 2, color: mx(IBU_FACE.skinShade, '#22141a', 0.3), seed: j });
  }
  // ---- near: a bamboo post by the door, a hanging basket
  st.plane(1.0);
  pic.shape({ points: SH.ribbon([[-120, -900], [-110, 1800]], 70, { cap: { start: 'flat', end: 'flat' } }), ramp: ['#8a7048', '#6a5232', '#4a3620', '#2e2012'], rampVariety: 0.7, shade: { mode: 'cut', at: 0.1 }, round: 0.9, texture: { amount: 1 }, strokes: { flow: 'axis', size: 12, len: 8 }, edge: { rough: 1.5 }, receive: 0.4 });
  for (const y of [-200, 120, 440, 760]) K.ink(pic, [[-160, y], [-60, y + 4]], { w: 5, color: '#2e2012' });
  pic.shape({ points: [...ell(1700, -40, 220, 140, 16, 0, Math.PI)], ramp: ['#7a5a34', '#5a4024', '#3a2816'], rampVariety: 0.8, shade: { mode: 'cut', at: 0.1 }, round: 0.8, texture: { amount: 0.9 }, strokes: { flow: 'facet', size: 16, len: 1.6 }, edge: { rough: 1.8 }, receive: 0.4 });

  const br = K.breath({ rate: () => 0.24, depth: () => 1, fear: () => 0, t1: 120 });
  // c: { winnow 0..1 (how hard she tosses), hold 0..1 (the tampah drawn to her chest), face: face.pose controls }
  const tick = (t, c = {}) => {
    const b = br(t), w = c.winnow ?? 0, hold = c.hold ?? 0;
    bust.bone.set({ x: fx, y: fy - 3 * (b.fill ?? 0) + 4 * w * Math.max(0, Math.sin(t * 9.4)) });
    const toss = Math.max(0, Math.sin(t * 9.4)), u = (t * 9.4) / (Math.PI * 2);
    tb.set({ x: fx + 6 * w * Math.sin(t * 4.7), y: fy + 400 - 18 * w * toss - 150 * hold, rot: 0.05 * w * Math.sin(t * 9.4 + 1) - 0.04 * hold, sy: 1 - 0.25 * hold, sx: 1 - 0.12 * hold });
    armB.set({ x: tb.x, y: tb.y - 400 });
    for (const g of grains) {
      const f = (u + g.ph) % 1, up = w * Math.sin(Math.PI * f) * g.h;
      g.b.set({ x: g.x0 + (g.chaff ? w * f * 160 : 0), y: g.y0 - up - (g.chaff ? w * f * 40 : 0), sx: w > 0.05 ? 1 : 0.001 });
    }
    for (const s of smoke) { const f = (t * 0.07 + s.ph) % 1; s.b.set({ x: tk[0] + 150 + 40 * Math.sin(f * 5 + s.ph * 6) - 30 * f, y: tk[1] - 120 - f * 700, s: 0.6 + f * 1.6 }); }
    const blink = (((t + 1.3) % 4.3) < 0.13 ? 1 : 0);
    face.pose({ ...c.face, blink: Math.max(blink, c.face?.blink ?? 0) }, t);
  };
  return { pic, st, face, bust, tick, W, H, tampah: [fx, fy + 400], head: [fx, fy] };
}
