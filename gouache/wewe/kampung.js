// The kampung street as a plate (scenes 5 and 11): one painting on a stage (kit/stage.js) whose hour runs from maghrib
// into night on the same paint (kit/cahaya.js). Houses of the kit (kit/build.js) down both sides of a lane, the musala
// at its end; people of the kit (kit/cast.js, kit/warga.js) who walk in their gaits (kit/gait.js) and stay alive
// (kit/hidup.js).
//   const S = kampungPlate({ who: 'pintu' | 'gang', hour: (t) => k })
//   pintu: Ibu at her door taking her child in with the small sandals, an old man who stops at the kebun's edge,
//          looks long and walks home; S.shut(t, [t0, step]) shuts the doors one after another
//   gang:  the jemaah coming home from the musala, Bayu in the lane calling them; a bapak walks through him
//   S.tick(t, c) per frame; S.st, S.at: where the actors are for the camera (st.aim)
import { shapes as SH } from '../engine/index.js';
import * as K from '../kit/index.js';
import { picture } from './sets.js';
import { BOY } from './still.js';
import { POSE, person, act } from './cast.js';

const W = 1600, H = 900;
const sm = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const FAR = { skin: '#b88868', skinShade: '#6a4650' };

export function kampungPlate(o = {}) {
  const pic = picture('maghrib', { shadows: false, scatter: 0.3, airGlow: 0.04 }), flat = { stroke: 10, facet: true };
  const st = K.stage(pic, { horizon: 380, eye: 520, d0: 1.5, vp: 800, home: { x: W / 2, y: H / 2 } });
  // the sky: one graded wash, the evening's pale band low; stars and a moon for the night
  st.plane(Infinity);
  pic.shape({ points: K.rect(-1200, -900, 2800, 520, 8), ramp: ['#6f8098', '#6f8098'], grade: { color: '#c4c8c4', from: 0, to: 470 }, shade: null, round: 0, wash: 0.5, texture: { amount: 0.8 }, strokes: false, edge: { rough: 0 }, receive: 0 });
  const stars = K.stars(pic, 40, [-400, -300, 2000, 300], { intensity: 1.1 });
  const moon = K.bulan(pic, 1180, 120, 30, { sky: '#4a5478' });
  st.plane(40);
  { const pts = [[-1200, 900]]; for (let i = 0; i <= 18; i++) pts.push([-1200 + 4000 * i / 18, 372 - 60 * Math.abs(Math.sin(i * 0.9 + 0.4))]); pts.push([2800, 900]);
    pic.shape({ points: pts, color: '#8a98ac', shade: null, round: 0, wash: 0.4, texture: { amount: 0.6 }, strokes: false, edge: { soft: 5, rough: 3 }, receive: 0, depth: 0.3 }); }
  // the ground and the lane down the middle
  st.ground(40, 3.5, { ramp: ['#9aa8a4', '#8a9a98', '#7c8c8c'], stroke: 26 });
  st.ground(3.6, 0, { ramp: ['#7c8c84', '#6a7c74', '#5a6c66', '#4c5c5a'], stroke: 28 });
  st.lane(800, 30, 0.25, 260, { ramp: ['#b8b4a4', '#a8a494', '#948e80'], rampVariety: 0.8, shade: null, round: 0, texture: { amount: 1, angle: 0 }, strokes: { flow: 'facet', straight: true, size: 22, len: 3, dry: 0.4 }, edge: { rough: 4 }, receive: 0.5 });
  // houses down both sides, far to near; the musala closes the lane
  const lit = [], houses = [];
  const at = (d, X) => { st.plane(d); return st.at(d, X); };
  { const q = at(12, 800); const h = K.house(pic, q.x, q.y, 900 * q.s, 520 * q.s, { paint: 'maghrib', wall: 'plester', roof: 'seng', lit: true, doorAt: 0.5, windows: [0.2, 0.8], depth: 0.25 });
    pic.shape({ points: SH.blob(q.x, q.y - 600 * q.s, 90 * q.s, 80 * q.s, { seed: 3, n: 12 }).map(([x, y]) => [x, Math.min(y, q.y - 560 * q.s)]), ramp: ['#d0d4cc', '#a8b0ac'], shade: { mode: 'cut', at: 0.2 }, round: 0.6,
      texture: { amount: 0.5 }, strokes: false, edge: { rough: 1.5 }, receive: 0.3, depth: 0.25 });                       // the musala's small dome
    lit.push(h.door.light); }
  for (const [d, X, wall, roof, seed] of [[6, -500, 'papan', 'genteng', 1], [6, 2100, 'gedek', 'genteng', 2], [3.4, -320, 'gedek', 'genteng', 3], [3.4, 1950, 'papan', 'seng', 4], [2.1, -150, 'papan', 'genteng', 5], [2.1, 1800, 'plester', 'genteng', 6]]) {
    const q = at(d, X), h = K.house(pic, q.x, q.y, 760 * q.s, 430 * q.s, { paint: 'maghrib', wall, roof, lit: true, doorAt: X < 800 ? 0.72 : 0.28, hinge: X < 800 ? 'right' : 'left', windows: [X < 800 ? 0.3 : 0.72], seed });
    houses.push({ h, d, X, q });
  }
  lit.push(houses[4].h.door.light, houses[5].h.door.light);
  // a post with a lamp on the near left, a bale on the near right, tufts where the walls meet the ground
  { const q = at(1.25, 120); pic.shape({ points: SH.ribbon([[q.x, q.y], [q.x + 4, q.y - 520 * q.s]], 9 * q.s, { cap: { start: 'flat', end: 'round' } }), ramp: ['#5a5660', '#3e3c48'], shade: null, round: 0.5, texture: { amount: 0.6 }, strokes: false, edge: { rough: 1 }, receive: 0.3 });
    pic.shape({ points: SH.blob(q.x + 4, q.y - 525 * q.s, 14 * q.s, 18 * q.s, { seed: 5, n: 9 }), color: '#ffe2a0', emissive: 0.9, shade: null, round: 0, texture: null, strokes: false, edge: { soft: 3 }, receive: 0 });
    lit.push(pic.light({ x: q.x + 4, y: q.y - 525 * q.s, z: 80, color: '#ffc880', intensity: 1.0, range: 700, rim: 1, bloom: 22, floor: q.y })); }
  const life = (seed, preset) => K.hidup(null, { seed, preset, t1: 120 });
  const who = o.who ?? 'pintu', A = {};
  if (who === 'pintu') {
    // Ibu at the near left house's door, her child out in the lane; the sandals on the step
    const hs = houses[4], dq = hs.h.door.at;
    A.ibu = K.figure(pic, 'ibu', dq[0] + 40 * hs.q.s, dq[1], 330 * hs.q.s * 0.95, { face: 1, flat });
    A.anak = K.figure(pic, 'anak', dq[0] + 220 * hs.q.s, dq[1] + 4, 330 * hs.q.s * 0.95, { face: -1, flat });
    A.anakGo = K.mover(A.anak, { x: (t) => -180 * hs.q.s * sm((t - (o.pull ?? 999)) / 1.6), t1: 80 });
    A.sandal = pic.bone({});
    for (const dx of [0, 16]) pic.shape({ bone: A.sandal, points: SH.slab(dq[0] + 120 * hs.q.s + dx, dq[1] - 3, 14, 5, 0.5), color: '#d23a2c', shade: { mode: 'cut', at: 0.3 }, round: 0.3, texture: { amount: 0.4 }, strokes: false, edge: { rough: 0.6, inner: 2 }, receive: 0.4 });
    A.door = dq;
    // the old man at the kebun's edge, near right: comes in, stops, looks long, walks home
    const kq = at(1.7, 1450);
    A.kakek = K.figure(pic, 'kakek', kq.x, kq.y, 330 * kq.s, { face: -1, flat });
    A.kakekGo = K.mover(A.kakek, { x: o.kakekX ?? (() => 0), t1: 80 });
    A.kakekAt = [kq.x, kq.y - 300 * kq.s];
    A.lives = { ibu: life(81), anak: life(82), kakek: life(83) };
  } else {
    // the jemaah home from the musala: three of the kit's warga walking toward the near left on Bayu's plane and behind
    const bq = at(st.d0, 640);
    A.bayu = person(pic, BOY, bq.x, bq.y, 330, { phone: false, face: 1, pose: POSE.wary, flat: { stroke: 11, facet: true }, line: 3 });
    A.bayuAt = [bq.x, bq.y - 280];
    A.jem = [[2.6, 1500, 'kakek', 7], [st.d0, 1250, 'bapak', 3], [2.0, 1700, 'pemuda', 11]].map(([d, X, peran, seed]) => {
      const q = at(d, X), w = K.warga(seed, { peran }), fig = K.figure(pic, { persona: w.persona, gait: peran === 'kakek' ? 'shuffle' : 'walk', cls: 'manusia' }, q.x, q.y, 330 * q.s, { face: -1, flat });
      return { fig, go: K.mover(fig, { x: (t) => -(o.walk ?? 40) * q.s * t, t1: 80 }), life: life(90 + seed), q };
    });
    A.bapak = A.jem[1];
  }
  const tick = (t, c = {}) => {
    const k = o.hour ? o.hour(t) : 0;
    K.waktu(pic, k, { lamps: lit.filter((i) => i != null), stars });
    moon.rise(Math.min(1, k * 1.2), 360); moon.tick(t);
    if (who === 'pintu') {
      houses.forEach(({ h }, i) => { const s = c.shut ? sm((t - c.shut[0] - [4, 5, 2, 3, 0, 1][i] * c.shut[1]) / 0.7) : 0; h.door.open(1 - s); h.windows.forEach((w) => w.shut(s)); });
      K.poseHuman(A.ibu, K.POSES.wary, A.lives.ibu.badan({ face: 'wary', handN: { curl: 0.3 } }, t));
      A.anakGo(t, A.lives.anak.badan({ face: 'calm', diam: 0 }, t));
      A.sandal.set({ x: -110 * houses[4].q.s * sm((t - (o.pull ?? 999) - 0.3) / 1.2) });
      A.kakekGo(t, A.lives.kakek.badan({ face: c.kakekFace ?? 'sad', diam: 0, headTurn: c.kakekTurn ?? 0 }, t));
      for (const f of [A.ibu, A.anak, A.kakek]) f.tick?.(0);
    } else {
      for (const j of A.jem) { j.go(t, j.life.badan({ face: 'calm', diam: 0, shrug: j === A.bapak ? c.shrug ?? 0 : 0 }, t)); j.fig.tick?.(0); }
    }
  };
  return { pic, st, tick, A, W, H };
}
