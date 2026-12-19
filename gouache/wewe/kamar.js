// The two rooms of the tail (scenes 18 and 19), each a plate of the kit's walls and screens:
//   kamarPlate(feed)  morning in his room at the kampung: a plester wall, the window's sun, a table, the laptop (kit/screen.js)
//                     whose glass plays the live recording: `feed` is the randu plate the tripod saw (scenes.js)
//   kantorPlate()     three months later, the sponsor's office in the city: a pale wall, a big window onto a street tree,
//                     a long table, Bayu and the sponsor; his phone on the table rings "Ibu"; in the tree outside, long
//                     hair goes back up into the branches (kit/rope.js)
import { shapes as SH } from '../engine/index.js';
import * as K from '../kit/index.js';
import { picture } from './sets.js';
import { BOY } from './still.js';
import { POSE, person, act } from './cast.js';

const W = 1600, H = 900;
const flatFig = { stroke: 11, facet: true };
const wood = (ramp) => ({ ramp, rampVariety: 0.6, shade: { mode: 'cut', at: 0.25 }, round: 0.3, texture: { amount: 0.8, angle: 0 }, strokes: { flow: 'facet', straight: true, size: 16, len: 3.4 }, edge: { rough: 1.6 }, receive: 0.7 });
const DAYP = { wall: ['#e8e2d2', '#d4ccba', '#b8ae9c', '#948a7a'], wallDark: '#9a907e', wood: ['#a07a58', '#7a5a40', '#56402e'], roof: ['#a86a52', '#844e3e', '#5e3a30', '#3e2826'],
  glass: ['#e4f0f4', '#c8dce4', '#a8c0cc'], lamp: ['#fff0c8', '#f6d49a', '#c89a5c'] };

export function kamarPlate() {
  const pic = picture('day', { shadows: false, scatter: 0.1, airGlow: 0.02, vignette: 0.3 }), st = K.stage(pic, { horizon: 430, eye: 400, d0: 1.5, vp: 800, home: { x: W / 2, y: H / 2 } });
  pic.key = [-0.9, -0.4]; pic.fill = [0.82, 0.86, 0.9, 0.32];
  st.plane(2.2);
  K.wall(pic, [-700, -500, 2300, 720], { kind: 'plester', paint: DAYP, seed: 4, cracks: 2 });
  K.window(pic, [120, 120, 520, 470], { paint: DAYP, view: ['#f4f2e4', '#dce8e0', '#a8c4b0'], shutters: false });
  // the morning sun through it, a pale slant across the wall and the floor
  pic.shape({ points: [[540, 150], [700, 150], [980, 720], [760, 720]], color: '#f6eed6', shade: null, round: 0, wash: 0.4, texture: { amount: 0.4 }, strokes: false, edge: { soft: 20, rough: 2 }, receive: 0 });
  st.ground(2.2, 0, { ramp: ['#b49a7a', '#9a8064', '#806a52'], stroke: 26 });
  st.plane(st.d0);
  // the table, the laptop on it (its glass plays the recording), a glass of tea
  pic.shape({ points: K.rect(720, 690, 1500, 716, 8), ...wood(['#a07a58', '#7a5a40', '#56402e']) });
  for (const x of [760, 1460]) pic.shape({ points: K.rect(x - 12, 716, x + 12, 860, 4), ...wood(['#7a5a40', '#56402e']) });
  const lap = K.screen(pic, { at: [1080, 560], w: 300, kind: 'laptop', seed: 9 });
  pic.shape({ points: SH.slab(1390, 670, 34, 40, 0.3), ramp: ['#f2d8a0', '#c89a5c', '#8a5a30'], shade: { mode: 'cut', at: 0.3 }, round: 0.5, texture: { amount: 0.4 }, strokes: false, edge: { rough: 1 }, receive: 0.6 });
  pic.shape({ points: K.rect(560, 740, 720, 760, 6), ...wood(['#8a6a4c', '#6a4e38', '#4e3828']) });          // his stool
  for (const x of [575, 705]) pic.shape({ points: K.rect(x - 8, 760, x + 8, 860, 4), ...wood(['#6a4e38', '#4e3828']) });
  const man = person(pic, BOY, 700, 850, 330, { phone: false, face: 1, pose: POSE.wary, flat: flatFig, line: 3 });
  // a near chair back, cut by the frame
  st.plane(0.9);
  pic.shape({ points: K.rect(-140, 520, 160, 1100, 8), ...wood(['#6a4e38', '#4e3828', '#34261c']), receive: 0.3 });
  const life = K.hidup(null, { seed: 91, t1: 60 });
  const tick = (t, c = {}) => act(pic, man, life.badan({ pose: POSE.sit, hip: [-1.2, 2.3], face: c.face ?? { ...K.exprOf('calm'), gaze: [1, 0.3] }, handN: { curl: 0.4 } }, t));
  return { pic, st, tick, laptop: lap, lapAt: [1080, 560], head: [700, 560], W, H };
}

export function kantorPlate() {
  const pic = picture('day', { shadows: false, scatter: 0.1, airGlow: 0.02, vignette: 0.25 }), st = K.stage(pic, { horizon: 430, eye: 400, d0: 1.5, vp: 800, home: { x: W / 2, y: H / 2 } });
  pic.key = [0.8, -0.5]; pic.fill = [0.84, 0.88, 0.92, 0.32];
  // outside the window: the city's pale air, blocks, the street tree and her hair in it
  st.plane(8);
  pic.shape({ points: K.rect(300, -400, 2300, 900, 8), ramp: ['#dce6ea', '#dce6ea'], grade: { color: '#f2eee2', from: 0, to: 600 }, shade: null, round: 0, wash: 0.4, texture: { amount: 0.6 }, strokes: false, edge: { rough: 0 }, receive: 0 });
  for (const [x, w, h, c] of [[620, 220, 520, '#b4c0c6'], [930, 180, 640, '#a8b4bc'], [1420, 260, 560, '#b0bcc2'], [1760, 200, 700, '#a4b0b8']])
    pic.shape({ points: K.rect(x, 600 - h, x + w, 900, 6), color: c, shade: null, round: 0, wash: 0.3, texture: { amount: 0.5 }, strokes: false, edge: { rough: 1.5 }, receive: 0, depth: 0.4 });
  st.plane(4);
  const tq = st.at(4, 1250);
  K.plant(pic, 'spread', tq.x, tq.y + 160, 2000 * tq.s, { still: false, seed: 4 });
  const root = [tq.x - 40, tq.y - 950 * tq.s], HO = { root, n: 7, len: 420, spread: 90, w: 9, seed: 9, paint: { color: '#1e2234', alt: '#2a3048', shade: '#0e1020', light: '#4a5478' } };
  const hair = K.hair(pic, HO);
  // the room: a pale wall with the window cut in it (four wall pieces round the opening), its frame
  st.plane(2.2);
  const O = [520, 60, 1500, 560];
  for (const b of [[-700, -500, 2300, O[1]], [-700, O[1], O[0], 700], [O[2], O[1], 2300, 700], [-700, O[3], 2300, 700]]) K.wall(pic, b, { kind: 'plester', paint: DAYP, seed: b[0] + b[1], cracks: 0 });
  K.frame(pic, O, { paint: DAYP, w: 22, sill: 18 });
  pic.shape({ points: SH.ribbon([[(O[0] + O[2]) / 2, O[1]], [(O[0] + O[2]) / 2, O[3]]], 16, { cap: { start: 'flat', end: 'flat' } }), color: '#f2f0ea', shade: null, round: 0, texture: { amount: 0.4 }, strokes: false, edge: { rough: 1 }, receive: 0.5 });
  st.ground(2.2, 0, { ramp: ['#a8a4a0', '#94908c', '#807c78'], stroke: 26 });
  st.plane(st.d0);
  // the sponsor across the table, Bayu on this side; the table in front of both; his phone lying on it
  const w = K.warga(27, { peran: 'bapak' });
  for (const x0 of [300, 1140]) { pic.shape({ points: K.rect(x0, 740, x0 + 160, 760, 6), ...wood(['#5a5a64', '#3e3e48']) }); pic.shape({ points: K.rect(x0 + 72, 760, x0 + 88, 860, 4), ...wood(['#4a4a54', '#2e2e38']) }); }
  const sp = person(pic, { ...w.persona, top: { ...(w.persona.top ?? {}), sleeve: 1.95 } }, 1180, 850, 330, { phone: false, face: -1, pose: POSE.wary, flat: flatFig, line: 3, P: { shirt: '#e8ecf0', shirtShade: '#a0a8b8', sarong: '#2a3040', sarongShade: '#161a26' } });
  const man = person(pic, BOY, 420, 850, 330, { phone: false, face: 1, pose: POSE.wary, flat: flatFig, line: 3 });
  pic.shape({ points: K.rect(480, 690, 1120, 716, 8), ...wood(['#7a5a40', '#5a4230', '#3e2c20']) });
  for (const x of [520, 1080]) pic.shape({ points: K.rect(x - 14, 716, x + 14, 870, 4), ...wood(['#5a4230', '#3e2c20']) });
  // the phone on the table: tilted up on its case so its glass reads; "Ibu" and the two buttons
  const ph = pic.bone({ x: 800, y: 680, rot: -0.08 });
  const scr = K.screen(pic, { bone: ph, at: [0, -40], w: 46, aspect: 9 / 16, kind: 'phone', glass: '#f4efe6', seed: 11 });
  K.letters(pic, 'Ibu', 0, -60, 96, { bone: scr.bone, color: '#2a2430', w: 12, align: 'center' });
  for (const [x, c] of [[-150, '#d23a2c'], [150, '#2e9a4a']]) pic.shape({ bone: scr.bone, points: SH.blob(x, 190, 60, 60, { seed: x, n: 12 }), color: c, shade: null, round: 0, texture: null, strokes: false, edge: { rough: 1, inner: 3 }, receive: 0, emissive: 0.2 });
  const life = K.hidup(null, { seed: 95, t1: 60 }), ls = K.hidup(null, { seed: 96, t1: 60 });
  const tick = (t, c = {}) => {
    act(pic, sp, ls.badan({ pose: POSE.sit, hip: [1.2, 2.3], face: { ...K.exprOf('smile'), jaw: c.talk ?? 0 }, handN: { curl: 0.4 } }, t));
    act(pic, man, life.badan({ pose: c.up ? POSE.phone : POSE.sit, hip: c.up ? [0.4, 1.6] : [-1.2, 2.3], face: c.face ?? 'calm', handN: { curl: 0.5 } }, t));
    ph.set({ x: 800 + (c.ring ? 2.5 * Math.sin(t * 70) : 0), s: c.up ? 0 : 1 });
    const up = c.hairUp ?? 0;
    hair.pose((i, s, q) => { const r = [root[0] + q.dx, root[1]]; return K.HAIR.up((u) => K.HAIR.hang(r, t, { sway: 22 })(u, q), up, q.L + 30)(s); });
  };
  return { pic, st, tick, phone: [800, 650], tree: [tq.x, tq.y - 1150 * tq.s], W, H };
}
