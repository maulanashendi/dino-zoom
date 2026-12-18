// The randu at maghrib as a plate: one painting on a stage (kit/stage.js) that the camera walks
// through (owner, 2026-12-18, after Kurzgesagt After Dark's "The Fall of the Last Zulu King",
// 0:10-0:59: one cut in 50 s, the rest is a camera crossing big layered paintings).
// Every thing has a distance: the sky (Infinity), hills, palms, the kampung with a mother taking her
// child home, the fields lying on the floor, the randu with the boy (d0), the tripod, leaves against
// a thicket the camera pushes through. She is on a limb over the hollow, her hair down the trunk (owner, 2026-12-18: shown in scene 1).
import { shapes as SH } from '../engine/index.js';
import * as K from '../kit/index.js';
import { picture, hills, randuBack, randuFront, house, pisang } from './sets.js';
import { rng } from '../engine/hash.js';
import { IBU, POSE, person, act, wewe, weweHair, curtain } from './cast.js';
import { sky, distance, childHand, paintedTripod, RANDU, BOY, HER as HER_PAINT, REACH } from './still.js';

const W = 1600, H = 900;
const HER_POSE = { face: { smile: 0.3, jaw: 0.1, lid: -1, brow: -0.5, tilt: -0.3, gaze: [0.5, 1] }, handN: { curl: 0.12, spread: 1, thumb: 0 }, handF: { curl: 0.2, spread: 1, thumb: 0 } };
// where her head is once she is posed (the hair hangs from it, the camera rises to it)
const HEAD = (ww) => K.poseHuman(ww, REACH, HER_POSE).head([ww.J.headBase[0], ww.J.headBase[1] - 0.5 * ww.J.u]);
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

export function randuPlate() {
  const pic = picture('maghrib', { scatter: 0.2, airGlow: 0.03, shadows: true }), flat = { stroke: 11, facet: true };
  const st = K.stage(pic, { horizon: 340, eye: 570, d0: 1.5, vp: 700, home: { x: W / 2, y: H / 2 } });
  const heaven = st.plane(Infinity, [-250, -488], 1.5); sky(pic);                 // a bigger sun, half behind the trunk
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
  const gy = st.at(st.d0).y, cx = 720, boughs = [];
  st.plane(2.1); K.canopy(pic, [-600, -640, 2100, 150], { paint: { leaf: ['#8494a2', '#74869a', '#66788e', '#566880'] }, n: 80, size: 170, stroke: 20, seed: 3, variety: 0.5, depth: 0.25 });   // the crown, behind the trunk: paler than her
  const subj = st.plane(st.d0);                                    // the subject: the randu, the boy in the hollow, her on the limb above him
  const B = randuBack(pic, 'maghrib', cx, gy, RANDU);
  childHand(pic, B, B.roots.slice(0, 2), true);
  // the trunk under the crown is in its shade: her pale face needs a dark ground
  const up = B.trunk.filter(([, y]) => y < gy - 470);
  if (up.length > 3) pic.shape({ points: up, ramp: ['#666e94', '#525a84', '#424a76', '#343c66'], rampVariety: 1, shade: null, round: 0, texture: { amount: 1.2 }, strokes: { flow: 'facet', straight: true, size: 26, len: 2.6, jitter: 0.1 },
    edge: { rough: 5 }, receive: 0.05 });
  const LY = gy - 318, limb = [[cx - 20, LY - 26], [cx + 190, LY - 6], [cx + 420, LY + 6], [cx + 640, LY - 30], [cx + 860, LY - 110]];
  pic.shape({ points: SH.ribbon(limb, (t) => 58 * (1 - 0.6 * t) + 6, { cap: { start: 'flat', end: 'point' } }), ramp: ['#a0a8b8', '#8088a4', '#666e94', '#4e5684', '#3a4070'], rampVariety: 1.1, shade: { mode: 'cut', at: 0.1, color: '#3a4070' },
    round: 0.8, texture: { amount: 1.3 }, strokes: { flow: 'facet', straight: true, size: 20, len: 2.4, jitter: 0.15 }, edge: { rough: 2 }, receive: 0.12, cast: true });
  boughs.push(K.bough(pic, [[cx + 700, LY - 50], [cx + 900, LY - 150], [cx + 1100, LY - 170]], { w: 16, paint: K.LEAVES.mid, leaf: 80, n: 7, seed: 71 }));
  const hp = [cx + 12, LY - 470];                                 // where her head comes to (HEAD() checks it below)
  const hang = curtain(pic, hp[0] - 10, hp[1] + 30, gy - 128, 130, 9, { color: '#1e2234', shade: '#0e1020', w: 11 });   // her hair, down the trunk to the hollow, behind her face
  const ww = wewe(pic, cx + 190, LY - 30, 400, { face: -1, pose: POSE.bend, line: 2.8, ...HER_PAINT, flat: { stroke: 22, facet: true, lift: 0.12, variety: 0.7 } });
  Object.assign(hp, HEAD(ww));
  const man = person(pic, BOY, B.hollow[0] - 6, gy - 4, 330, { phone: false, face: -1, pose: POSE.wary, flat, line: 3 });
  randuFront(pic, B); childHand(pic, B, B.roots.slice(2), false);
  const fall = K.leafFall(pic, 7, [cx - 380, -300, cx + 520, gy + 30], { paint: K.LEAVES.far, seed: 4 });
  // the tripod's phone, turned on its side, its screen to us (the back camera looks at the tree): the live
  // feed is a window onto this same plate, and scene 1 ends by flying into it (kit/screen.js)
  const tp = st.at(1.12, 340), tpl = st.plane(1.12), th = paintedTripod(pic, tp.x, tp.y, 1.1 * tp.s, { phone: false });
  const phone = K.screen(pic, { bone: tpl.b, at: [th[0], th[1] - 40 * tp.s], w: 96 * tp.s, kind: 'phone', seed: 2 });
  const feed = phone.live({ rows: 6, hot: [2, 5] });
  tufts(1.25, [80, 1250, 1620]); banana(1.0, 1780, 360); tufts(0.9, [330, 1100]);
  // the crown's near side: dark masses over the top of the frame, and the dark the camera rises into at the end
  const crown = st.plane(1.2); K.canopy(pic, [-700, -560, 2300, -300], { paint: K.LEAVES.near, n: 34, size: 260, stroke: 22, seed: 8 });
  pic.shape({ points: [[-1500, -2600], [3100, -2600], [3100, -450], [2300, -400], [1500, -440], [700, -395], [-100, -440], [-900, -400], [-1500, -450]], color: '#12182a', shade: null, round: 0, texture: { amount: 0.6 }, strokes: false, edge: { rough: 4 }, receive: 0 });
  boughs.push(K.bough(pic, [[1750, -420], [1420, -330], [1180, -200]], { w: 30, paint: K.LEAVES.near, leaf: 120, n: 9, vines: 4, seed: 72 }),
    K.bough(pic, [[-360, -380], [0, -300], [260, -160]], { w: 30, paint: K.LEAVES.near, leaf: 120, n: 9, vines: 4, seed: 73 }));
  // the thicket the camera pushes through: frames of boughs round a gap, each nearer one darker
  for (const [d, paint, seed, gap, trunks] of [[1.3, K.LEAVES.far, 9, [800, 520, 700, 430], []], [1.12, K.LEAVES.mid, 10, [800, 500, 620, 390], [[-420, 50]]], [0.92, K.LEAVES.mid, 11, [800, 470, 520, 330], [[-260, 60]]], [0.68, K.LEAVES.mid, 12, [800, 480, 480, 300], [[1900, 70]]], [0.5, K.LEAVES.near, 13, [800, 500, 450, 280], [[150, 90]]], [0.34, K.LEAVES.near, 14, [800, 500, 430, 270], [[1400, 110]]], [0.2, K.LEAVES.lens, 15, [800, 500, 420, 260], []]]) {
    const s = st.d0 / d; pic.plane(d, [700 * (1 - s), st.horizon * (1 - s)], s);
    boughs.push(...K.thicket(pic, { gap, paint, seed, n: d > 1 ? 9 : 6, turn: seed, trunks, open: d > 1 ? 'top' : null }));
    K.fireflies(pic, 2, [300, 250, 1300, 700], { color: '#d8f0b0', intensity: 0.5 });
  }
  // what is alive in every frame, whoever acts: the far walkers, her, hair and leaves
  const tick = (t) => {
    act(pic, ibu, { pose: POSE.wary, face: 'wary', handN: { curl: 0.5 } }); act(pic, anak, { pose: POSE.wary, face: 'calm' });
    { const k = 0.5 + 0.5 * Math.sin(t * 0.45); K.poseHuman(ww, { ...REACH, neck: REACH.neck + 0.06 * k, head: REACH.head + 0.1 * k }, { face: { smile: Math.min(1, 0.3 + t * 0.08), jaw: 0.1, lid: -1, brow: -0.5, tilt: -0.3, gaze: [0.5, 1] }, handN: { curl: 0.12 + 0.2 * k, spread: 1, thumb: 0 }, handF: { curl: 0.2 + 0.25 * (1 - k), spread: 1, thumb: 0 } }); weweHair(ww); }
    heaven.at[0] = -250 - 5 * t;                                   // the clouds drift
    hang(1, t); K.stir(boughs, t); fall(t); sways.forEach((f, i) => f(0.02 * Math.sin(t * 0.9 + i * 1.3))); K.animate(pic, t);
  };
  return { pic, st, man, B, tick, W, H, her: hp, boy: [B.hollow[0] - 40, gy - 150], crown: crown.b, phone, feed, phoneAt: [th[0], th[1] - 40 * tp.s],
    // the tripod's view for its screen: the trunk and the hollow, wherever this frame's camera has moved the subject's plane
    liveCam: () => { const m = subj.b.matrix(), p = [cx + 40, gy - 300]; return { x: m[0] * p[0] + m[2] * p[1] + m[4], y: m[1] * p[0] + m[3] * p[1] + m[5], zoom: 2.1 / Math.hypot(m[0], m[1]) }; } };
}

// The camera of scene 1, keyed on its narrator lines (L(i, f) = the time at fraction f of line i):
// through the thicket to the boy (line 0), a breath on him, then up the hair to her (line 1), and on
// back down to the live phone on the tripod, whose screen the next scene opens from.
export function walk(L, dur, P) {
  const st = P.st, A = { x: 0, y: 30, z: 0.5 }, C = { x: 0, y: -250, z: 0.42 }, E = { x: -40, y: 10, z: 0.3 };
  return K.M.keys([[0, { x: 60, y: 0, z: -1.0, zoom: 1, pan: [-40, -10] }], [L(0, 0.55), { x: 40, y: 10, z: -0.4, zoom: 1, pan: [-30, 60] }, 'cr'],
    [L(0, 1), { x: 15, y: 20, z: 0.2, zoom: 1, pan: st.aim(P.boy, { x: 15, y: 20, z: 0.2 }, [0.5, 0.52]) }, 'cr'], [L(1, 0.14), { ...A, zoom: 1, pan: st.aim(P.boy, A, [0.5, 0.42]) }, 'cr'],
    [L(1, 0.22), { ...A, z: 0.54, zoom: 1, pan: st.aim(P.boy, { ...A, z: 0.54 }, [0.5, 0.42]) }, 'io'],
    [L(1, 0.45), { ...C, zoom: 1, pan: st.aim(P.her, C, [0.56, 0.42]) }, 'io'], [L(1, 0.8), { ...E, zoom: 1, pan: st.aim(P.phoneAt, E, [0.3, 0.6], 1.12) }, 'io'],
    [dur, { ...E, z: 0.36, zoom: 1, pan: st.aim(P.phoneAt, { ...E, z: 0.36 }, [0.32, 0.6], 1.12) }]]);   // down to the tripod's phone: scene 1 flies into its screen (wewe/scenes.js, kit/screen.js)
}
// The solo page plays it on the film's own line times.
export function plate() {
  const P = randuPlate(), cam = { x: 800, y: 450, zoom: 1 }, T = [[0.3, 5.02], [5.27, 10.63]], go = walk((i, f = 0) => T[i][0] + f * (T[i][1] - T[i][0]), 10.88, P);
  const update = (t) => {
    Object.assign(cam, P.st.camera(go(t)));
    act(P.pic, P.man, { pose: POSE.squat, hip: [-0.35, 2.7], face: 'smile', headTurn: 0, handN: { curl: 0.6, thumb: 0.5 } });
    P.tick(t);
  };
  return { pic: P.pic, W, H, update, cam };
}
