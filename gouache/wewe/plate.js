// The randu at maghrib as a plate: one painting on a stage (kit/stage.js) that the camera walks
// through (owner, 2026-12-18, after Kurzgesagt After Dark's "The Fall of the Last Zulu King",
// 0:10-0:59: one cut in 50 s, the rest is a camera crossing big layered paintings).
// Every thing has a distance: the sky (Infinity), hills, palms, the kampung with a mother taking her
// child home, the fields lying on the floor, the randu with the boy (d0), the tripod, leaves against
// the lens. o.her: the wewe near and cut by the frame (the look frame; the film hides her until scene 12).
import { shapes as SH } from '../engine/index.js';
import * as K from '../kit/index.js';
import { picture, hills, randuBack, randuFront, house, pisang } from './sets.js';
import { rng } from '../engine/hash.js';
import { IBU, POSE, person, act, wewe, weweHair, curtain } from './cast.js';
import { sky, distance, near, childHand, paintedTripod, RANDU, BOY, HER, REACH } from './still.js';

const W = 1600, H = 900;
const FAR = { skin: '#b88868', skinShade: '#6a4650', shirt: '#4e5a84', shirtShade: '#323c64', sarong: '#3c4668', sarongShade: '#262e50', veil: '#dfe2dc', veilShade: '#8e98ac' };

// The fields: bands whose brush shrinks with distance, flooded paddies that hold the sky, dykes.
function fields(pic, st) {
  st.ground(60, 4.4, { ramp: ['#b4c0bc', '#a2b0b0', '#94a2a8'], stroke: 30 });
  st.ground(5, 2.0, { ramp: ['#94a89c', '#80968c', '#6e8684'], stroke: 28 });
  st.ground(2.15, 0, { ramp: ['#7c9484', '#6a8274', '#5a7066', '#4a5e5c'], stroke: 30 });
  const dyke = '#40545a';
  for (const d of [7.5, 4.8, 3.3, 2.4]) {
    st.ground(d * 1.32, d, { color: d > 4 ? '#c8d2d6' : '#b2c0c8', ramp: undefined, wash: 0.35, texture: { amount: 0.7, angle: 0 }, strokes: false, edge: { rough: 3, pool: 0.2 }, receive: 0 });
    st.row(d, 20, { color: dyke });
  }
  for (const X of [-1700, -520, 60, 1260, 2050, 3200]) st.lane(X, 9.9, 2.4, 16, { color: dyke });
  // the rise the randu stands on, and its long shadow thrown toward us
  const g = st.at(st.d0).y;
  pic.shape({ floor: true, points: SH.blob(760, g + 80, 1050, 175, { seed: 9, n: 18, irregular: 0.06 }), ramp: ['#8aa08c', '#748c7c', '#62786c', '#506660'], rampVariety: 1.2, shade: null, round: 0,
    texture: { amount: 1, angle: 0 }, strokes: { flow: 'facet', straight: true, size: 26, len: 3.4, jitter: 0.1, dry: 0.3 }, edge: { rough: 4, pool: 0 }, receive: 0.15 });
  pic.shape({ floor: true, points: [[640, g + 14], [880, g + 6], [1250, g + 40], [1750, g + 110], [1750, g + 200], [1300, g + 170], [940, g + 90]], ramp: ['#46606a', '#384e62', '#2e405a'], rampVariety: 1.3, shade: null, round: 0,
    texture: { amount: 1, angle: 0.1 }, strokes: { flow: 'facet', straight: true, size: 26, len: 3, jitter: 0.1, dry: 0.4 }, edge: { rough: 4 }, receive: 0.05 });
}

export function randuPlate(o = {}) {
  const pic = picture('maghrib', { scatter: 0.2, airGlow: 0.03, shadows: true }), flat = { stroke: 11, facet: true };
  const st = K.stage(pic, { horizon: 340, eye: 570, d0: 1.5, vp: 700, home: { x: W / 2, y: H / 2 } });
  st.plane(Infinity, [-250, -488], 1.5); sky(pic);                 // a bigger sun, half behind the trunk
  pic.light({ x: 560, y: 190, z: 260, color: '#e4ecf4', intensity: 0.9, range: 2400, rim: 1.6, bloom: 60, floor: st.at(st.d0).y });
  st.plane(60, [0, st.horizon - 606]); hills(pic, 'maghrib', 610);
  for (const [x, y, rx, ry] of [[420, 354, 620, 13], [1280, 360, 560, 15]])      // mist where the fields end
    pic.shape({ points: SH.blob(x, y, rx, ry, { seed: x, n: 14, irregular: 0.2 }), color: '#c8d2d6', shade: null, round: 0, depth: 0.3, wash: 0.5, texture: { amount: 0.6, angle: 0 }, strokes: false,
      edge: { soft: 20, rough: 3, pool: 0 }, receive: 0 });
  st.set(12, 660, { s: 0.42, x: 330 }); distance(pic);             // the still's palms, far off now
  fields(pic, st);
  // the kampung side of the fields: home with a lamp lit, a mother taking her child in before dark
  const hs = st.at(7.5, -1100); st.plane(7.5);
  house(pic, hs.x, hs.y - 4, 76, 40, 'maghrib', { depth: 0.4, door: 0, glow: 0, receive: 0.15, wallRamp: ['#98a0a8', '#78829a', '#5c6484', '#444a6c'], roofRamp: ['#8890a0', '#687090', '#4e5678', '#3a4064'],
    strokes: { flow: 'facet', straight: true, size: 7, len: 2.2, jitter: 0.15 } });
  pic.shape({ points: SH.blob(hs.x + 14, hs.y - 20, 5, 7, { seed: 5, n: 8 }), color: '#ffe2a0', emissive: 0.7, shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.4, inner: 1.5 }, receive: 0 });
  const m = st.at(4.8, 220); st.plane(4.8);
  const ibu = person(pic, IBU, m.x, m.y - 6, 330 * m.s, { face: -1, pose: POSE.wary, flat: { stroke: 9 }, P: FAR });
  const anak = person(pic, K.PERSONAS.anak, m.x - 26, m.y - 5, 330 * m.s, { face: -1, pose: POSE.wary, flat: { stroke: 9 }, P: { ...FAR, shirt: '#d8c8a0', shirtShade: '#8a8478' } });
  // what the camera passes on its way in: banana plants and grass at every distance, far ones pale,
  // near ones in shade; all off the middle of the path, so they leave by the frame's edges
  const sways = [], R = rng(pic.seed, 'way');
  const banana = (d, X, h = 380) => st.put(d, X, (x, y, s) => sways.push(pisang(pic, x, y, h * s, 'maghrib', { depth: 0, receive: 0.15, n: 7,
    leafRamp: d < st.d0 ? ['#3f6a5e', '#2f5250', '#27424a', '#1f3340', '#182838'] : ['#6c8c7c', '#4e726c', '#3a5a60', '#2c4656', '#22364c'],
    trunkRamp: d < st.d0 ? ['#5a6a66', '#445458', '#34424e', '#283444'] : ['#8c9484', '#6c7a74', '#4e5e62', '#384654'],
    strokes: { flow: 'facet', straight: true, size: Math.max(9, Math.min(20, 18 * s)), len: 2.4, jitter: 0.2 } })));
  const tufts = (d, Xs) => Xs.forEach((X) => st.put(d, X + R.signed(40), (x, y, s) => K.grassTuft(pic, x, y, R.range(46, 80) * s, { still: true,
    colors: d < st.d0 ? ['#1f3340', '#27424a', '#35584a', '#2f5250'] : ['#4a5e5c', '#5a7066', '#6a8274', '#7c9484'] })));
  banana(5.6, 2300, 420); banana(4.1, -900, 460); banana(3.1, 1900); banana(2.5, -250, 430); tufts(2.2, [-300, 300, 1500, 2100]); banana(1.9, 1560, 400);
  tufts(1.7, [100, 1350, 1800]);
  const gy = st.at(st.d0).y; st.plane(st.d0);                      // the subject: the randu, the boy in the hollow
  const B = randuBack(pic, 'maghrib', 720, gy, RANDU);
  childHand(pic, B, B.roots.slice(0, 2), true);
  const hang = curtain(pic, B.hollow[0] - 10, gy - 710, gy - 124, 190, 9, { color: '#1e2234', shade: '#0e1020', w: 11 });   // her hair, down the trunk
  const man = person(pic, BOY, B.hollow[0] - 6, gy - 4, 330, { phone: false, face: -1, pose: POSE.wary, flat, line: 3 });
  randuFront(pic, B); childHand(pic, B, B.roots.slice(2), false);
  const tp = st.at(1.12, 340); st.plane(1.12); paintedTripod(pic, tp.x, tp.y, 1.1 * tp.s);
  let ww = null;
  if (o.her) {                                                     // her: near, in shade, cut by the frame; we look over her shoulder
    const h = st.at(0.72); st.plane(1.1);
    ww = wewe(pic, 1330, h.y + 60, 400 * h.s, { face: -1, pose: POSE.bend, line: 5, ...HER, flat: { stroke: 24, facet: true, lift: 0.1, variety: 0.7 },
      hairStrokes: { flow: 'facet', straight: true, size: 24, len: 2.6, jitter: 0.15 } });
  }
  tufts(1.25, [80, 1250, 1620]); banana(1.0, 1780, 360); tufts(0.9, [330, 1100]);
  st.plane(0.75, [-60, -40]); const sway = near(pic);              // leaves and grass against the lens
  banana(0.62, 60, 340); tufts(0.55, [420, 1010, 1240]); banana(0.45, 1330, 330); tufts(0.36, [470, 960]); banana(0.3, 330, 300); tufts(0.24, [520, 890]);
  // what is alive in every frame, whoever acts: the far walkers, her, hair and leaves
  const tick = (t) => {
    act(pic, ibu, { pose: POSE.wary, face: 'wary', handN: { curl: 0.5 } }); act(pic, anak, { pose: POSE.wary, face: 'calm' });
    if (ww) { K.poseHuman(ww, REACH, { face: { smile: 1, jaw: 0.1, lid: -1, brow: -0.5, tilt: -0.3, gaze: [0.5, 1] }, handN: { curl: 0.12, spread: 1, thumb: 0 }, handF: { curl: 0.2, spread: 1, thumb: 0 } }); weweHair(ww); }
    hang(1, t); sway(t); sways.forEach((f, i) => f(0.02 * Math.sin(t * 0.9 + i * 1.3))); K.animate(pic, t);
  };
  return { pic, st, man, B, tick, W, H };
}

// The solo page: the look frame with her in it, and a walk in (t 0 wide, t 8 at the boy).
export const SHOTS = K.M.keys([[0, { x: 0, y: 0, z: 0, zoom: 1, pan: [0, 0] }], [8, { x: -60, y: 40, z: 0.55, zoom: 1, pan: [-40, 90] }, 'io']]);
export function plate() {
  const P = randuPlate({ her: true }), cam = { x: 800, y: 450, zoom: 1 };
  const update = (t) => {
    Object.assign(cam, P.st.camera(SHOTS(t)));
    act(P.pic, P.man, { pose: POSE.squat, hip: [-0.35, 2.7], face: 'fear', headTurn: 0, handN: { curl: 0.6, thumb: 0.5 } });
    P.tick(t);
  };
  return { pic: P.pic, W, H, update, cam };
}
