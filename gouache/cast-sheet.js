// The cast sheet: every figure of kit/cast.js in the look, people above, setan below, each moving
// in its own gait on the spot (?t=: the ground runs under them; ?notan=1: the silhouettes;
// ?walk=0: standing). The proof that a new entry reads and moves before any scene uses it.
import { Picture, shapes as SH } from './engine/index.js';
import { rng } from './engine/hash.js';
import * as K from './kit/index.js';

export const W = 2600, H = 1500, ROWS = [
  { cls: 'manusia', ground: 590, h: 420, names: ['bapak', 'kakek', 'ibu', 'pemuda', 'anak'] },
  { cls: 'setan', ground: 1410, h: 420, names: ['pocong', 'wewe', 'kunti', 'genderuwo', 'tuyul'] },
];
export const xOf = (i) => 290 + i * 500;

// a band of paint across the sheet with a hand-dragged top edge
function band(pic, y0, y1, o) {
  const R = rng(pic.seed, 'band', y0), pts = [];
  for (let i = 0; i <= 18; i++) pts.push([-60 + (W + 120) * i / 18, y0 + R.signed(o.wob ?? 6)]);
  for (let i = 18; i >= 0; i--) pts.push([-60 + (W + 120) * i / 18, y1]);
  pic.shape({ points: pts, shade: null, round: 0, texture: { amount: 0.9, angle: 0 }, edge: { rough: 3 }, receive: o.receive ?? 0.5, ...o });
}

export function cast(o = {}) {
  const notan = !!o.notan, walk = o.walk !== false;
  const pic = new Picture({ seed: 33, bg: '#e6e4d8', haze: '#c8d0d4', hazeAmt: 0.4, key: [-0.5, -1], bloom: 0.5, lightWarm: 0.12, paper: 1, scatter: 0.1, airGlow: 0.02, vignette: 0.08,
    fill: { color: '#a8b8d0', amount: 0.3 }, shadows: true });
  // people: a pale day wall and a warm ground; setan: a deep dusk wall, so pale and dark shapes both read
  band(pic, -60, 600, { wash: 0.55, color: '#dcdccc', drift: { color: '#c4ccd0', amount: 0.5 }, strokes: false, wob: 0 });
  band(pic, ROWS[0].ground - 34, 720, { ramp: ['#c4b48e', '#b0a082', '#968a78'], rampVariety: 1.2, ground: true, strokes: { flow: 'facet', straight: true, size: 22, len: 3.4, jitter: 0.08, dry: 0.4 } });
  band(pic, 700, 1420, { ramp: ['#7c88a4', '#6c7898', '#5c688c', '#525c82'], rampVariety: 1.1, depth: 0.2, strokes: { flow: 'facet', straight: true, size: 30, len: 3, jitter: 0.1, dry: 0.3 }, wob: 9, receive: 0.2 });
  band(pic, ROWS[1].ground - 40, H + 60, { ramp: ['#8e9c98', '#74848a', '#5c6c7c'], rampVariety: 1.2, ground: true, strokes: { flow: 'facet', straight: true, size: 24, len: 3.4, jitter: 0.08, dry: 0.4 } });
  const figs = [];
  for (const row of ROWS) row.names.forEach((n, i) => {
    const E = K.CAST[n], hh = row.h * (E.persona?.tall ?? E.tall ?? 1), u = hh / (E.persona?.heads ?? 8.4);
    const flat = { stroke: Math.max(9, 0.27 * u), facet: true, ...(n === 'wewe' || n === 'genderuwo' ? { lift: 0.12, variety: 0.7 } : {}) };
    // what it stands on: a dragged shadow under the feet (under the kuntilanak a small pale one: she does not touch)
    const fl = n === 'kunti', sw = (n === 'genderuwo' ? 5 : n === 'wewe' ? 4.4 : 2.6) * u * (fl ? 0.6 : 1);
    if (!notan) pic.shape({ points: SH.blob(xOf(i) - 0.3 * u, row.ground + 0.1 * u, sw, 0.24 * u, { seed: i, n: 12, irregular: 0.15 }), color: row.cls === 'setan' ? (fl ? '#66767e' : '#3e4c62') : '#8a7a6c', shade: null, round: 0,
      texture: { amount: 1.1, angle: 0 }, strokes: { flow: 'facet', straight: true, size: Math.max(8, 0.2 * u), len: 4, dry: 0.5, jitter: 0.05 }, edge: { rough: 3, pool: 0 }, receive: 0.1 });
    const fig = K.figure(pic, n, xOf(i), row.ground, row.h, { face: 1, flat, line: 2.4, notan });
    const go = K.mover(fig, { treadmill: true, x: (t) => (walk ? SPEED[n] * K.legUnit(fig) * t : 0), t1: 20 });
    figs.push({ n, fig, go, br: K.breath({ rate: () => fig.alive.breath || 0.25, depth: () => (fig.alive.breath ? 1 : 0), t1: 20 }) });
  });
  pic.light({ x: -200, y: 200, z: 500, color: '#fff4dc', intensity: 0.7, range: 5200, rim: 1.2, bloom: 0, floor: 1410 });
  const update = (t) => {
    for (const F of figs) {
      const blink = F.fig.alive.blink && (t % 3.1) > 2.95 ? 1 : 0;
      const r = F.go(t, F.fig.rig === 'pocong' ? {} : { breath: F.br(t), face: { ...K.exprOf(FACE[F.n] ?? 'calm'), ...(blink ? { lid: 1 } : {}) }, handN: HAND[F.n] ?? { curl: 0.35 }, handF: HAND[F.n] ?? { curl: 0.35 } });
      F.fig.tick(r.trail ?? 0.5);
    }
  };
  update(o.t ?? 0.4);
  return { pic, W, H, update, figs, dur: 8 };
}
// how fast each one covers ground (head units per second), its face and its hands
const SPEED = { bapak: 5.6, kakek: 2.2, ibu: 4.6, pemuda: 6.2, anak: 6.6, wewe: 2.3, genderuwo: 2.6, tuyul: 9, kunti: 1.6, pocong: 0 };
const FACE = { kakek: 'smile', anak: 'smile', wewe: { smile: 1, jaw: 0.1, lid: -1, brow: -0.5, tilt: -0.3, gaze: [0.6, 0.6] }, genderuwo: { jaw: 0.14, smile: -0.5, brow: -1, tilt: -0.6, lid: -0.4 },
  tuyul: { lid: -1, smile: 0.6, brow: 0.6, gaze: [0.8, 0] }, kunti: { lid: -0.6, gaze: [0.7, 0.4] } };
const HAND = { wewe: { curl: 0.12, spread: 1, thumb: 0 }, genderuwo: { curl: 0.5, spread: 0.3 }, tuyul: { curl: 0.15, spread: 0.8, thumb: 0 }, kunti: { curl: 0.2, spread: 0.2 } };

// An encounter (?meet=1): the proof of how the two classes meet. Ibu walks, sees, stops with both
// feet down, backs away; the kuntilanak is carried toward her and a hand comes up for her. Each
// only follows a path in its own gait; the looks and the reaching hand are solved every frame
// against where the other one is (extra.look, extra.reach).
export function meet(o = {}) {
  const MW = 1600, MH = 900, G = 770, { keys } = K.M;
  const pic = new Picture({ seed: 34, bg: '#e6e4d8', haze: '#c8d0d4', hazeAmt: 0.4, key: [-0.5, -1], bloom: 0.5, lightWarm: 0.12, paper: 1, scatter: 0.1, airGlow: 0.02, vignette: 0.1, fill: { color: '#a8b8d0', amount: 0.3 }, shadows: true });
  const bandM = (y0, y1, q) => { const pts = []; for (let i = 0; i <= 14; i++) pts.push([-60 + (MW + 120) * i / 14, y0 + 6 * Math.sin(i * 1.7)]); for (let i = 14; i >= 0; i--) pts.push([-60 + (MW + 120) * i / 14, y1]);
    pic.shape({ points: pts, shade: null, round: 0, texture: { amount: 0.9, angle: 0 }, edge: { rough: 3 }, receive: 0.2, ...q }); };
  bandM(-60, G, { ramp: ['#8490a8', '#74809c', '#647090', '#586486'], rampVariety: 1.1, depth: 0.2, strokes: { flow: 'facet', straight: true, size: 30, len: 3, jitter: 0.1, dry: 0.3 } });
  bandM(G - 46, MH + 60, { ramp: ['#98a49c', '#7e8c8e', '#667680'], rampVariety: 1.2, ground: true, strokes: { flow: 'facet', straight: true, size: 24, len: 3.4, jitter: 0.08, dry: 0.4 } });
  const flat = { stroke: 11, facet: true }, ibu = K.figure(pic, 'ibu', 330, G, 330, { face: 1, flat, line: 2.6, notan: o.notan }), kun = K.figure(pic, 'kunti', 1420, G, 330, { face: -1, flat, line: 2.6, notan: o.notan });
  const stop = K.stepsToDist(ibu, ibu.gait, 6), away = K.stepsToDist(ibu, ibu.gait, 2);                    // both are places where her two feet are down
  const goI = K.mover(ibu, { x: keys([[0, 0], [3.4, stop, 'io'], [5.0, stop], [9.5, away, 'io']]), t1: 14 });
  const goK = K.mover(kun, { x: keys([[0, 0], [2.4, 0], [10, -520, 'io'], [13, -560]]), t1: 14 });
  const fear = keys([[0, 0], [3.3, 0], [3.9, 0.6, 'out'], [5.0, 1], [13, 1]]), hand = keys([[0, 0], [5.6, 0], [9.5, 1, 'io']]);
  const br = K.breath({ rate: keys([[0, 0.28], [3.5, 0.3], [5, 1.2], [13, 1.4]]), depth: keys([[0, 1], [5, 0.55]]), fear, gasps: [3.6], holds: [[3.7, 4.9]], t1: 14 });
  const E = (a, b, k) => { const A = K.exprOf(a), B = K.exprOf(b), r = {}; for (const key in A) r[key] = Array.isArray(A[key]) ? A[key].map((v, i) => v + (B[key][i] - v) * k) : A[key] + (B[key] - A[key]) * k; return r; };
  const GUARD = { spine: [-0.22, -0.12, 0.2], neck: 0.5, head: 0.1, armN: [-0.45, -0.2], armF: [1.1, 3.2] };   // pulled back, a hand up before the face
  const update = (t) => {
    const fr = fear(t), kHead = kun.B.head.matrix(), kh = [kHead[0] * kun.J.headBase[0] + kHead[2] * (kun.J.headBase[1] - 0.5 * kun.J.u) + kHead[4], kHead[1] * kun.J.headBase[0] + kHead[3] * (kun.J.headBase[1] - 0.5 * kun.J.u) + kHead[5]];
    const blink = fr < 0.2 && (t % 2.3) > 2.18;
    const ri = goI(t, { breath: br(t), face: { ...E('calm', fr > 0.8 ? 'terror' : 'fear', Math.min(1, fr * 1.3)), ...(blink ? { lid: 1 } : {}) }, blend: { pose: GUARD, k: fr }, hip: [0, 0.25 * fr], shrug: 0.14 * fr,
      look: { at: kh, k: Math.min(1, fr * 3) }, handN: { curl: 0.35 + 0.5 * fr, thumb: 0.5 }, handF: { curl: 0.35 - 0.2 * fr, spread: 0.5 * fr } });
    const ih = ri.head([ibu.J.headBase[0], ibu.J.headBase[1] - 0.5 * ibu.J.u]);
    const rk = goK(t, { face: { lid: -0.7, smile: 0.5 * hand(t), jaw: 0.08 * hand(t) }, look: { at: ih, head: 0.7 }, reach: { N: { at: [ih[0] + 0.9 * ibu.J.u, ih[1]], k: hand(t) } }, handN: { curl: 0.1, spread: 0.9 * hand(t), thumb: 0 }, handF: { curl: 0.25 } });
    kun.tick(rk.trail);
  };
  update(o.t ?? 0); update(o.t ?? 0);
  return { pic, W: MW, H: MH, update, dur: 12, rig: { ibu, kun, goI, goK } };
}
