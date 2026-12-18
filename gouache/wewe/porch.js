// Scene 3's second place: the porch of Ibu's house at the end of the afternoon, as a plate. Bayu faces
// us (kit/face.js) behind his tripod, laughing off her warning; through the open door the kitchen's
// lamp and Ibu, small, the tampah held to her chest. The sky going orange behind the palms.
import { shapes as SH } from '../engine/index.js';
import { rng } from '../engine/hash.js';
import { mix } from '../engine/color.js';
import * as K from '../kit/index.js';
import { picture } from './sets.js';
import { BOY } from './still.js';
import { IBU_FACE } from './kitchen.js';

const W = 1600, H = 900;
const hx = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
const mx = (a, b, t) => hx(mix(a, b, t));
const quad = (q, n = 6) => q.flatMap((a, i) => { const b = q[(i + 1) % q.length]; return [...Array(n)].map((_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
const rect = (x0, y0, x1, y1, n = 6) => quad([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], n);
const FACE_P = { skin: BOY.paint.skin, skinShade: BOY.paint.skinShade, hair: BOY.paint.hair, hairShade: '#140e16', iris: '#5a3a28', irisDark: '#24140f', lip: '#9a5048' };

export function porchPlate() {
  const pic = picture('dusk', { shadows: false, scatter: 0.3, airGlow: 0.05, vignette: 0.3, bloomTint: '#ffc890' }), R = rng(pic.seed, 'teras');
  pic.bg = mix('#c89080', '#c89080', 0); pic.key = [0.8, -0.45];                     // the low sun is behind the palms on the right
  pic.fill = [...mix('#d8a890', '#d8a890', 0), 0.32];
  const st = K.stage(pic, { horizon: 560, eye: 300, d0: 1.5, vp: 800, home: { x: W / 2, y: H / 2 } });
  st.plane(Infinity);
  pic.shape({ points: rect(-900, -700, 2600, 700, 8), color: '#d49a80', shade: null, round: 0, wash: 0.45, grade: { color: '#f6cf94', from: 120, to: 560 }, drift: { color: '#9a86a8', amount: 0.45 },
    texture: { amount: 0.8, angle: 0 }, strokes: false, edge: { rough: 0 }, receive: 0 });
  pic.shape({ points: SH.blob(1250, 470, 70, 70, { seed: 2, n: 14, irregular: 0.02 }), ramp: ['#fff6dc', '#fde8b8', '#f6d49a'], rampVariety: 1, emissive: 0.8, shade: null, round: 0.6, texture: { amount: 0.4 }, strokes: false, edge: { rough: 2 }, receive: 0 });
  for (let i = 0; i < 5; i++) { const x = R.range(-300, 1900), y = R.range(80, 380), len = R.range(260, 560), pts = []; for (let j = 0; j <= 5; j++) pts.push([x + len * j / 5, y + R.signed(6)]);
    pic.shape({ points: SH.ribbon(pts, (t) => R.range(12, 22) * Math.sin(Math.PI * t) + 2, { cap: { start: 'point', end: 'point' } }), ramp: ['#f4c8a0', '#d89a90', '#a87a96'], rampVariety: 1.2, shade: { mode: 'cut', at: -0.1 }, round: 0.4,
      texture: { amount: 0.7, angle: 0 }, strokes: { flow: 'facet', straight: true, size: 12, len: 3.4, dry: 0.3 }, edge: { rough: 3 }, receive: 0 }); }
  st.plane(30);
  { const pts = [[-900, 900]]; for (let i = 0; i <= 16; i++) pts.push([-900 + 3400 * i / 16, 520 - 70 * Math.abs(Math.sin(i * 0.8 + 0.6)) - R.range(0, 30)]); pts.push([2500, 900]);
    pic.shape({ points: pts, color: '#9a7e9a', shade: null, round: 0, wash: 0.35, texture: { amount: 0.6 }, strokes: false, edge: { soft: 5, rough: 3 }, receive: 0, depth: 0.2 }); }
  st.plane(8);
  { const pts = [[-900, 900]]; for (let i = 0; i <= 50; i++) pts.push([-900 + 3400 * i / 50, 548 - 20 * Math.abs(Math.sin(i * 1.7 + 0.5)) - R.range(0, 24)]); pts.push([2500, 900]);
    pic.shape({ points: pts, color: '#5a4a64', shade: null, round: 0, texture: { amount: 0.8 }, strokes: false, edge: { soft: 2, rough: 3 }, receive: 0 }); }
  for (const [x, h, a] of [[1040, 300, 0.1], [1330, 360, -0.08], [1480, 260, 0.18], [-120, 280, -0.1]]) {   // palms against the sky
    const top = [x + Math.sin(a) * h, 540 - h];
    pic.shape({ points: SH.ribbon([[x, 548], [x + Math.sin(a) * h * 0.5, 540 - h * 0.5], top], (t) => 9 - 4 * t, { cap: { start: 'flat', end: 'round' } }), color: '#4a3a52', shade: null, round: 0, texture: { amount: 0.6 }, strokes: false, edge: { rough: 1 }, receive: 0 });
    for (let j = 0; j < 8; j++) { const b = -Math.PI / 2 + (j - 3.5) * 0.42, len = R.range(70, 110), pts = [];
      for (let k = 0; k <= 5; k++) { const q = k / 5, bb = b + Math.sign(Math.cos(b) || 1) * 1.2 * q * q; pts.push([top[0] + Math.cos(bb) * len * q, top[1] + Math.sin(bb) * len * q + len * 0.2 * q * q]); }
      pic.shape({ points: SH.ribbon(pts, (t) => 9 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + 1, { cap: { start: 'point', end: 'point' } }), color: '#4a3a52', shade: null, round: 0, texture: { amount: 0.5 }, strokes: false, edge: { rough: 1.4 }, receive: 0 }); }
  }
  // ---- the house: plank wall, the open door onto the lamp-lit kitchen and Ibu in it, the eave
  st.plane(2.1);
  const wall = { ramp: ['#c08a64', '#9a6a4a', '#7a5038', '#563624'], rampVariety: 0.9, shade: null, round: 0, texture: { amount: 1, angle: Math.PI / 2 }, strokes: { flow: 'facet', straight: true, size: 16, len: 3, jitter: 0.06 }, edge: { rough: 1.6 }, receive: 0.8 };
  pic.shape({ points: rect(-900, 60, 760, 1300, 8), ...wall });
  for (let x = -880; x < 760; x += 62) K.ink(pic, [[x, 70], [x + 2, 1200]], { w: 3, color: '#4a2e1e', seed: x, wobble: 0.004 });
  const door = [200, 220, 470, 900];
  pic.shape({ points: rect(...door, 6), ramp: ['#ffe0a0', '#f2b868', '#c87e40', '#7a4a28'], rampVariety: 0.6, shade: null, round: 0, grade: { color: '#5a3420', from: 300, to: 900 }, texture: { amount: 0.5 }, strokes: false, edge: { rough: 1.4 }, receive: 0, emissive: 0.45 });
  pic.light({ x: 330, y: 380, z: 120, color: '#ffbe70', intensity: 1.1, range: 900, rim: 1, bloom: 20, floor: 900 });
  // Ibu in the door, small and dark against the lamp, the tampah held to her chest
  const ib = pic.bone({ x: 335, y: 900 });
  pic.shape({ bone: ib, points: [[-40, 0], [-36, -300], [-60, -420], [-48, -520], [0, -600], [48, -520], [60, -420], [36, -300], [40, 0]], color: '#4a3030', shade: null, round: 0, texture: { amount: 0.4 }, strokes: false, edge: { rough: 1.2 }, receive: 0.2 });
  pic.shape({ bone: ib, points: SH.blob(0, -560, 44, 56, { seed: 3, n: 10 }), color: mx(IBU_FACE.veil, '#2a2a30', 0.55), shade: null, round: 0, texture: { amount: 0.4 }, strokes: false, edge: { rough: 1 }, receive: 0.2 });
  pic.shape({ bone: ib, points: SH.blob(0, -400, 62, 52, { seed: 4, n: 14, irregular: 0.03 }), color: '#9a7a4a', shade: null, round: 0, texture: { amount: 0.4 }, strokes: false, edge: { rough: 1 }, receive: 0.4 });
  pic.shape({ points: SH.ribbon([[door[0] - 16, door[3]], [door[0] - 16, door[1] - 16], [door[2] + 16, door[1] - 16], [door[2] + 16, door[3]]], 26, { cap: { start: 'flat', end: 'flat' } }), ramp: ['#7a5034', '#5a3824', '#3a2214'], rampVariety: 0.6, shade: null, round: 0, texture: { amount: 0.8 }, strokes: false, edge: { rough: 1.2 }, receive: 0.6 });
  pic.shape({ points: rect(-900, -700, 2600, 70, 8), ramp: ['#7a5a5a', '#5a3e44', '#3e2a32'], rampVariety: 0.8, shade: null, round: 0, texture: { amount: 0.8 }, strokes: { flow: 'facet', straight: true, size: 18, len: 2.4 }, edge: { rough: 2 }, receive: 0.3 });
  for (let x = -880; x < 2600; x += 90) pic.shape({ points: SH.ribbon([[x, 40], [x + 6, 100]], 26, { cap: { start: 'flat', end: 'round' } }), color: '#3e2a32', shade: null, round: 0, texture: { amount: 0.5 }, strokes: false, edge: { rough: 1.4 }, receive: 0.3 });
  // the porch floor in perspective
  st.ground(2.15, 0, { x: [-1400, 3000], ramp: ['#d8b494', '#bc9478', '#9a7660', '#76584a'], stroke: 26 });
  // ---- Bayu, the tripod and his hands on the phone
  st.plane(st.d0);
  const fx = 930, fy = 330, FH = 190;
  const bust = K.bust(pic, fx, fy, FH, { len: 3.4, turn: -0.3, P: { ...FACE_P, shirt: BOY.paint.shirt, shirtShade: BOY.paint.shirtShade } });
  const face = K.face(pic, 0, 0, FH, { turn: -0.3, P: FACE_P, bone: bust.bone, locks: 11, part: -0.3 });
  const tp = [760, 560];
  const legs = { ramp: ['#5a5a66', '#36363e', '#1e1e24'], rampVariety: 0.5, shade: null, round: 0.5, texture: { amount: 0.4 }, strokes: false, edge: { rough: 0.8 }, receive: 0.5 };
  for (const dx of [-170, 30, 190]) pic.shape({ points: SH.ribbon([[tp[0] + dx, 1100], [tp[0], tp[1] + 40]], 12, { cap: { start: 'flat', end: 'flat' } }), ...legs });
  pic.shape({ points: rect(tp[0] - 24, tp[1] + 10, tp[0] + 24, tp[1] + 60, 3), ...legs });
  const phone = pic.bone({ x: tp[0], y: tp[1] - 40 });
  pic.shape({ bone: phone, points: rect(-44, -82, 44, 82, 4), ramp: ['#4a4e58', '#2a2c34', '#16181e'], rampVariety: 0.5, shade: { mode: 'cut', at: 0.3 }, round: 0.5, texture: { amount: 0.3 }, strokes: false, edge: { rough: 0.8 }, receive: 0.4 });
  pic.shape({ bone: phone, points: SH.blob(-22, -58, 10, 10, { seed: 5, n: 9 }), color: '#22242a', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.4, inner: 2 }, receive: 0 });
  const dot = pic.sparkle({ x: tp[0] + 26, y: tp[1] - 112, size: 12, kind: 'firefly', color: '#ff3a30', intensity: 1 });
  const skin = { color: BOY.paint.skin, shade: { mode: 'cut', at: 0.25, color: mx(BOY.paint.skin, BOY.paint.skinShade, 0.7) }, round: 0.7, texture: { amount: 0.3 }, strokes: false, edge: { rough: 1 }, receive: 0.6, line: { width: 1.6, color: mx(BOY.paint.skinShade, '#24161c', 0.4) } };
  const sleeve = { ramp: [mx(BOY.paint.shirt, '#fff2dc', 0.15), BOY.paint.shirt, mx(BOY.paint.shirt, BOY.paint.shirtShade, 0.5), BOY.paint.shirtShade], rampVariety: 0.8, shade: null, round: 0.8, texture: { amount: 0.8 }, strokes: { flow: 'facet', size: 12, len: 1.8, straight: true }, edge: { rough: 1.6 }, receive: 0.5 };
  const handB = pic.bone({ x: fx, y: fy });   // the bust's frame, moved with the hands
  pic.shape({ bones: [bust.bone, handB], weight: (px, py) => Math.max(0, Math.min(1, (py - 200) / 140)), points: SH.ribbon([[-170, 200], [-200, 300], [tp[0] - fx + 40, tp[1] - fy - 30]], 60, { cap: { start: 'round', end: 'round' } }), ...sleeve });
  pic.shape({ bone: phone, points: SH.blob(44, -10, 30, 40, { seed: 6, n: 10, rot: 0.3 }), ...skin });
  pic.shape({ bone: phone, points: SH.blob(-44, 6, 26, 36, { seed: 7, n: 10, rot: -0.3 }), ...skin });
  // ---- near: a porch post and a potted sansevieria
  st.plane(0.95);
  pic.shape({ points: SH.ribbon([[1560, -900], [1556, 1800]], 80, { cap: { start: 'flat', end: 'flat' } }), ramp: ['#8a6448', '#64462e', '#422c1c', '#2a1a10'], rampVariety: 0.7, shade: { mode: 'cut', at: 0.1 }, round: 0.9, texture: { amount: 1, angle: Math.PI / 2 }, strokes: { flow: 'axis', size: 14, len: 8 }, edge: { rough: 1.5 }, receive: 0.4 });
  pic.shape({ points: [[-80, 1100], [-60, 860], [260, 860], [280, 1100]], ramp: ['#b87050', '#904e34', '#6a3422'], rampVariety: 0.7, shade: { mode: 'cut', at: 0.1 }, round: 0.8, texture: { amount: 0.8 }, strokes: false, edge: { rough: 1.5 }, receive: 0.4 });
  for (let j = 0; j < 7; j++) { const x = -30 + j * 42 + R.signed(10), h = R.range(260, 420), lean = R.signed(0.25);
    pic.shape({ points: SH.ribbon([[x, 870], [x + Math.sin(lean) * h * 0.5, 870 - h * 0.5], [x + Math.sin(lean) * h, 870 - h]], (t) => 26 * Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.9)) + 1, { cap: { start: 'flat', end: 'point' } }),
      ramp: ['#7a8a4a', '#566a38', '#3a4c2a', '#26341e'], rampVariety: 0.9, shade: { mode: 'cut', at: 0 }, round: 0.6, texture: { amount: 0.8 }, strokes: false, edge: { rough: 1.2 }, receive: 0.4 }); }

  const br = K.breath({ rate: () => 0.3, depth: () => 1, fear: () => 0, t1: 120 });
  // c: { laugh 0..1, face }
  const tick = (t, c = {}) => {
    const b = br(t), lg = c.laugh ?? 0, shake = lg * (Math.abs(Math.sin(t * 9)) * 4);
    bust.bone.set({ x: fx, y: fy - 3 * (b.fill ?? 0) - shake });
    handB.set({ x: fx, y: fy - shake * 0.3 + 2 * Math.sin(t * 2.3) });
    phone.set({ y: tp[1] - 40 + 1.5 * Math.sin(t * 2.3) });
    ib.set({ x: 335 + 3 * Math.sin(t * 0.4), y: 900 });
    pic.moveSparkle(dot, tp[0] + 26, tp[1] - 112 + 1.5 * Math.sin(t * 2.3), 0.6 + 0.4 * (Math.sin(t * 6) > 0 ? 1 : 0));
    const blink = (((t + 2.1) % 3.6) < 0.13 ? 1 : 0);
    face.pose({ ...c.face, blink: Math.max(blink, c.face?.blink ?? 0), hairLean: 0.02 * Math.sin(t * 1.7) }, t);
  };
  return { pic, st, face, tick, W, H, head: [fx, fy], tripod: tp };
}
