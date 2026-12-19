// The places of the film, each a plate (gouache/CLAUDE.md "Staging and camera"): one painting the camera walks along.
//   lorongPlate(o)  the corridor of eyang's house seen from the side: a long wall of family photos, a pale gap between
//                   two of them, the small door to the well at the right end, the kitchen's light past it.
import { shapes as SH } from '../engine/index.js';
import { rng } from '../engine/hash.js';
import * as K from '../kit/index.js';
import { W, H, sm, mx, rect, picture, lasPersona, ibuPersona, eyangPersona, LAS_HAIR, LAS_HAIR_PAINT, lasClose, ibuClose, eyangClose, rebo, rt, WALK, PAINT as PEOPLE } from './look.js';

const PAINT = {
  wall: ['#cdbf9e', '#b3a686', '#958a70', '#746a58'], wallDark: '#3a3028', wood: ['#8a6a4a', '#6a4e36', '#4a3626', '#32241a'],
  glass: ['#3a4256', '#2c3244', '#1c2030'], lamp: ['#fff0c8', '#ffd488', '#e8a858', '#a8683a'], roof: ['#6a5048', '#52403a', '#3a2c28', '#28201e'],
};

// o: { time: 'sore' | 'malam' | 'dingin', lamp: 0..1 (the hanging bulb), who: ['las', 'ibu', 'eyang'], tied, baby }
export function lorongPlate(o = {}) {
  const pic = picture(o.time ?? 'malam', { scatter: 0.3, airGlow: 0.05, shadows: false }), R = rng(pic.seed, 'lorong'), flat = { stroke: 11, facet: true };
  const st = K.stage(pic, { horizon: 360, eye: 540, d0: 1.5, vp: 800, home: { x: W / 2, y: H / 2 } });
  const gy = st.at(st.d0).y, top = gy - 560;                              // the floor line, the ceiling's line (about 1.7 figures tall)
  pic.key = [0.2, -0.9];
  st.plane(Infinity);
  pic.shape({ points: rect(-2000, -1200, 5200, 1400, 6), color: '#1c2236', shade: null, round: 0, texture: { amount: 0.6 }, strokes: false, edge: { rough: 0 }, receive: 0 });
  st.plane(st.d0);
  const X0 = -900, X1 = 3500;
  // the wall: plaster painted pale, aged, with a darker dado below
  K.wall(pic, [X0, top, X1, gy], { kind: 'plester', paint: PAINT, seed: 3, cracks: 4 });
  pic.shape({ points: rect(X0, gy - 150, X1, gy, 8), ramp: ['#6a5c48', '#544838', '#3c3428'], rampVariety: 0.8, shade: null, round: 0, texture: { amount: 0.9, angle: 0 }, strokes: { flow: 'facet', straight: true, size: 16, len: 3 }, edge: { rough: 1.6 }, receive: 0.7 });
  pic.shape({ points: rect(X0, gy - 156, X1, gy - 146, 8), color: '#3a3026', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 1.4 }, receive: 0.6 });
  // the ceiling beam and the floor
  pic.shape({ points: rect(X0, top - 120, X1, top + 14, 8), ramp: PAINT.wood, rampVariety: 0.8, shade: null, round: 0, texture: { amount: 1, angle: 0 }, strokes: { flow: 'facet', straight: true, size: 20, len: 3.2 }, edge: { rough: 2 }, receive: 0.5 });
  st.plane(st.d0);
  pic.shape({ points: rect(X0, gy, X1, gy + 420, 8), ramp: ['#8a7456', '#6e5a42', '#54443a', '#3c3028'], rampVariety: 1.1, shade: null, round: 0, texture: { amount: 1, angle: 0 }, strokes: { flow: 'facet', straight: true, size: 24, len: 4 }, edge: { rough: 2 }, receive: 0.5 });
  for (let x = X0 + 40; x < X1; x += 120 + R.range(0, 40)) K.ink(pic, [[x, gy + 8], [x - 30, gy + 400]], { w: 2.2, color: '#2c2218', seed: x });
  // the family: portraits in frames along the wall, an empty place between two of them (x of the gap: GAP)
  const GAP = 1560, P = ['#a8a090', '#8a8478', '#6c685e'], cloth = ['#3c4a58', '#5a3a3a', '#4a4a3a', '#2e2e3a'];
  const frames = [];
  for (let i = 0, x = -760; x < 3000; i++) {
    const w = R.pick([130, 150, 170]), h = R.pick([170, 200, 230]), wide = i % 5 === 3;
    const ww0 = wide ? w * 1.5 : w;
    if (x < GAP + 110 && x + ww0 > GAP - 110) { x = GAP + 110 + 40; continue; }
    const ww = ww0, y0 = top + 130 + R.range(-14, 14);
    frames.push([x, y0, x + ww, y0 + (wide ? h * 0.8 : h)]);
    x += ww + R.range(70, 120);
  }
  for (const f of frames) {
    const [x0, y0, x1, y1] = f, cx = (x0 + x1) / 2, w = x1 - x0, h = y1 - y0;
    pic.shape({ points: rect(x0, y0, x1, y1, 5), ramp: ['#d8ccb0', '#bcae92', '#9a8c74'], rampVariety: 0.8, grade: { color: '#6a604c', from: y0, to: y1 }, shade: null, round: 0, texture: { amount: 0.8 }, strokes: false, edge: { rough: 1 }, receive: 0.7 });
    const n = 1 + (R() < 0.5 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const px = cx + (n === 2 ? (k - 0.5) * w * 0.4 : 0), c = R.pick(cloth);
      pic.shape({ points: SH.blob(px, y1 - h * 0.18, w * 0.2, h * 0.24, { seed: i0(f) + k, n: 10 }), color: c, shade: null, round: 0.3, texture: { amount: 0.5 }, strokes: false, edge: { rough: 1 }, receive: 0.6 });
      pic.shape({ points: SH.blob(px, y0 + h * 0.42, w * 0.11, h * 0.13, { seed: i0(f) + 7 + k, n: 10 }), color: R.pick(['#b88e6c', '#a87c5c']), shade: null, round: 0.5, texture: { amount: 0.4 }, strokes: false, edge: { rough: 0.8 }, receive: 0.6 });
    }
    K.frame(pic, f, { paint: PAINT, w: 12, sill: 0, ramp: ['#7a5a3a', '#5a4028', '#3e2a1a'] });
  }
  function i0(f) { return Math.round(f[0]); }
  // the empty place: a rectangle of cleaner wall where a frame once hung, a nail, a faint shadow of the frame's edge
  const gw = 150, gh = 200, gx0 = GAP - gw / 2, gy0 = top + 130;
  pic.shape({ points: rect(gx0, gy0, gx0 + gw, gy0 + gh, 5), ramp: ['#e2d6b8', '#d4c8a8'], shade: null, round: 0, texture: { amount: 0.5 }, strokes: false, edge: { rough: 1.4, soft: 1 }, receive: 0.7 });
  pic.shape({ points: SH.blob(GAP, gy0 + 12, 4, 4, { seed: 2, n: 7 }), color: '#4a4034', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.4 }, receive: 0.6 });
  K.ink(pic, [[gx0, gy0 + gh], [gx0 + gw, gy0 + gh]], { w: 2, color: '#8a7c60', seed: 4 });
  // the small door to the well at the right end, and the kitchen's lit opening past it
  const DX = 2640, door = K.door(pic, [DX, gy - 330, DX + 150, gy], { paint: PAINT, hinge: 'left', inside: ['#2a2230', '#181420', '#0c0a12'], lit: false, open: o.door ?? 0 });
  const KX = 3000, kit = K.door(pic, [KX, gy - 470, KX + 330, gy], { paint: PAINT, hinge: 'right', lit: true, open: 1, glow: 1.0 });
  pic.shape({ points: [[KX, gy], [KX + 330, gy], [KX + 700, gy + 330], [KX - 300, gy + 330]], color: '#f2c880', emissive: 0.15, shade: null, round: 0, wash: 0.5, texture: { amount: 0.4 }, strokes: false, edge: { soft: 14, rough: 2 }, receive: 0 });
  // the hanging bulb
  const bulb = pic.light({ x: 1100, y: top + 70, z: 120, color: '#ffd9a0', intensity: 0, range: 900, rim: 1, bloom: 24, floor: gy });
  pic.shape({ points: SH.ribbon([[1100, top - 60], [1100, top + 60]], 3, { cap: { start: 'flat', end: 'flat' } }), color: '#2a2218', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.6 }, receive: 0 });
  const bulbShape = pic.shape({ points: SH.blob(1100, top + 72, 15, 18, { seed: 3, n: 10 }), color: '#fff2c8', emissive: 0.9, shade: null, round: 0, texture: null, strokes: false, edge: { soft: 2 }, receive: 0 });
  const lit = [pic.light({ x: KX + 160, y: gy - 250, z: 160, color: '#ffc070', intensity: 1.4, range: 1400, rim: 1, bloom: 40, floor: gy })];
  // wangi: pale jasmine motes drifting by the small door (a sparkle each), more when it is strong
  const motes = [...Array(9)].map((_, i) => pic.sparkle({ x: DX + 60 + R.signed(160), y: gy - 120 - R.range(0, 280), size: 9, kind: 'firefly', color: '#f6f4e6', intensity: 0 }));
  // people, all built facing right; a scene gives each a path (x(t) from where it was built)
  const A = {}, life = (seed, preset) => K.hidup(null, { seed, preset, t1: 400 });
  const who = o.who ?? [];
  const FH = 330;
  if (who.includes('las')) {
    A.las = K.figure(pic, WALK(lasPersona(o.tied)), o.lasAt ?? 600, gy, FH, { face: 1, flat, ...LAS_HAIR_PAINT });
    A.lasGo = K.mover(A.las, { x: o.lasX ?? (() => 0), t1: 400 }); A.lasLife = life(41);
  }
  if (who.includes('ibu')) { A.ibu = K.figure(pic, WALK(ibuPersona()), o.ibuAt ?? 200, gy, FH, { face: 1, flat }); A.ibuGo = K.mover(A.ibu, { x: o.ibuX ?? (() => 0), t1: 400 }); A.ibuLife = life(42, null); }
  if (who.includes('eyang')) { A.eyang = K.figure(pic, WALK(eyangPersona(), 'shuffle'), o.eyangAt ?? 100, gy, FH * 0.92, { face: 1, flat }); A.eyangGo = K.mover(A.eyang, { x: o.eyangX ?? (() => 0), t1: 400 }); A.eyangLife = life(43); }
  // a bundle in the arm: the baby, wrapped, never seen (the blanket's end only)
  if (o.baby && A.las) {
    const bone = A.las.B.hN, [gx, gy2] = A.las.hand, u = A.las.J.u;
    A.baby = pic.shape({ bone, points: SH.blob(gx + 0.1 * u, gy2 - 0.5 * u, 0.55 * u, 0.28 * u, { seed: 5, n: 12, rot: -0.4 }), ramp: ['#f4ecd8', '#e0d4bc', '#c0b49c'], rampVariety: 0.6, shade: { mode: 'cut', at: 0.2 }, round: 0.7, texture: { amount: 0.6 },
      strokes: { flow: 'facet', size: 9, len: 2, straight: true }, edge: { rough: 1.2 }, receive: 0.7 });
  }
  const tick = (t, c = {}) => {
    const k = c.time ?? 0;
    pic.moveLight(bulb, 1100, top + 70, (c.lamp ?? o.lamp ?? 0) * (1 + 0.04 * K.M.noise1(t * 9, 5)));
    pic.lights[bulb].intensity = 2.0 * (c.lamp ?? o.lamp ?? 0);
    door.open(c.door ?? o.door ?? 0);
    pic.lights[lit[0]].intensity = 1.4 * (c.kitchen ?? o.kitchen ?? 1);
    const w = c.wangi ?? 0;
    motes.forEach((m, i) => pic.moveSparkle(m, DX + 60 + 90 * Math.sin(t * 0.4 + i * 1.7), gy - 130 - (i * 31) % 260 - 25 * Math.sin(t * 0.6 + i), w * (0.5 + 0.5 * Math.sin(t * 1.1 + i))));
    if (A.las) { A.lasGo(t, A.lasLife.badan({ face: c.lasFace ?? 'calm', diam: 0, ...(c.las ?? {}) }, t)); A.las.tick?.(0); }
    if (A.ibu) { A.ibuGo(t, A.ibuLife.badan({ face: c.ibuFace ?? 'wary', diam: 0, ...(c.ibu ?? {}) }, t)); A.ibu.tick?.(0); }
    if (A.eyang) { A.eyangGo(t, A.eyangLife.badan({ face: 'wary', diam: 0 }, t)); A.eyang.tick?.(0); }
  };
  return { pic, st, tick, A, W, H, gy, top, GAP, DX, KX, frames };
}

// ---------------------------------------------------------------------------------------------------------------
//   dapurPlate(o)  a kitchen at the end of the afternoon: warm plaster, a window with the low sun, a table with a board,
//                  Mbak Las (tied or loose) cutting at it side-on, Ibu at the door. o: { tied, time }
export function dapurPlate(o = {}) {
  const pic = picture(o.time ?? 'sore', { scatter: 0.25, airGlow: 0.04 }), R = rng(pic.seed, 'dapur'), flat = { stroke: 11, facet: true };
  const st = K.stage(pic, { horizon: 360, eye: 540, d0: 1.5, vp: 800, home: { x: W / 2, y: H / 2 } });
  const gy = st.at(st.d0).y, top = gy - 600;
  pic.key = [-0.8, -0.5];
  st.plane(st.d0);
  K.wall(pic, [-900, top, 2500, gy], { kind: 'plester', paint: { ...PAINT, wall: ['#e2c89a', '#cfae7e', '#b08e62', '#8a6c48'] }, seed: 8, cracks: 2 });
  pic.shape({ points: rect(-900, top - 100, 2500, top + 10, 8), ramp: PAINT.wood, rampVariety: 0.8, shade: null, round: 0, texture: { amount: 1, angle: 0 }, strokes: { flow: 'facet', straight: true, size: 20, len: 3.2 }, edge: { rough: 2 }, receive: 0.5 });
  pic.shape({ points: rect(-900, gy, 2500, gy + 420, 8), ramp: ['#a88a66', '#8a7052', '#6a5440', '#4a3a2c'], rampVariety: 1.1, shade: null, round: 0, texture: { amount: 1, angle: 0 }, strokes: { flow: 'facet', straight: true, size: 24, len: 4 }, edge: { rough: 2 }, receive: 0.5 });
  const win = K.window(pic, [980, top + 110, 1320, top + 360], { paint: { ...PAINT, glass: ['#f4e4b8', '#f0cc88', '#d89a5a'] }, view: ['#fcecc0', '#f6d48c', '#e8a860'], lit: true, shutters: true, shut: 0 });
  pic.shape({ points: [[980, top + 360], [1320, top + 360], [1000, gy + 140], [520, gy + 140]], color: '#f6dca0', emissive: 0.1, shade: null, round: 0, wash: 0.5, texture: { amount: 0.4 }, strokes: false, edge: { soft: 30, rough: 2 }, receive: 0, depth: 0 });
  const sun = pic.light({ x: 1150, y: top + 240, z: 120, color: '#ffc878', intensity: 1.5, range: 1300, rim: 1, bloom: 44, floor: gy });
  // the table, the board, the meat, a pot on the stove behind
  const tx = 560, ty = gy - 250;
  pic.shape({ points: rect(tx - 330, ty, tx + 330, ty + 26, 8), ramp: ['#a8845a', '#86643e', '#644828'], rampVariety: 0.7, shade: { mode: 'cut', at: 0.3 }, round: 0.2, texture: { amount: 0.9, angle: 0 }, strokes: { flow: 'facet', straight: true, size: 14, len: 3.4 }, edge: { rough: 1.4 }, receive: 0.6 });
  for (const dx of [-300, 290]) pic.shape({ points: rect(tx + dx - 14, ty + 26, tx + dx + 14, gy, 4), ramp: ['#86643e', '#644828', '#442e1a'], rampVariety: 0.6, shade: null, round: 0.5, texture: { amount: 0.8 }, strokes: false, edge: { rough: 1.2 }, receive: 0.5 });
  pic.shape({ points: rect(tx - 120, ty - 14, tx + 120, ty, 6), ramp: ['#d8b078', '#b88e58', '#8a6a3c'], shade: { mode: 'cut', at: 0.4 }, round: 0.2, texture: { amount: 0.7 }, strokes: false, edge: { rough: 1.2 }, receive: 0.7 });
  pic.shape({ points: SH.blob(tx - 20, ty - 34, 62, 24, { seed: 3, n: 12, irregular: 0.12 }), ramp: ['#e0707a', '#b8404e', '#8a2a3a'], rampVariety: 1, shade: { mode: 'cut', at: 0.2 }, round: 0.6, texture: { amount: 0.5 }, strokes: false, edge: { rough: 1.4 }, receive: 0.6 });
  pic.shape({ points: SH.blob(tx + 210, ty - 40, 44, 38, { seed: 4, n: 12 }), ramp: ['#8a8a92', '#62626c', '#3e3e48'], shade: { mode: 'cut', at: 0.2 }, round: 0.8, texture: { amount: 0.5 }, strokes: false, edge: { rough: 1 }, receive: 0.5 });
  // Mbak Las at the table facing right (toward the board); Ibu in the door at the left
  const A = {}, life = (s) => K.hidup(null, { seed: s, t1: 400 });
  A.las = K.figure(pic, WALK({ ...lasPersona(o.tied), hair: o.tied ? 'short' : 'lank' }), tx - 40, gy, 330, { face: 1, flat, ...LAS_HAIR_PAINT });   // her loose hair is in the close-ups: the figure's own long hair stretched across the table here
  A.lasGo = K.mover(A.las, { x: () => 0, t1: 400 }); A.lasLife = life(51); A.lasGo = K.mover(A.las, { x: () => 0, t1: 400 }); A.lasLife = life(51);
  const knife = pic.bone({});
  A.board = [tx + 10, ty - 14];
  A.ibu = K.figure(pic, WALK(ibuPersona()), o.ibuAt ?? -300, gy, 330, { face: 1, flat }); A.ibuGo = K.mover(A.ibu, { x: o.ibuX ?? (() => 0), t1: 400 }); A.ibuLife = life(52);
  A.pregnant = true;
  const tick = (t, c = {}) => {
    const chop = c.chop ?? 1, ph = Math.max(0, Math.sin(t * 2 * Math.PI * 2.2));             // tok tok tok: even, never hurrying
    A.lasGo(t, A.lasLife.badan({ face: c.lasFace ?? 'smile', diam: 0, hip: [0, -0.12 * ph * chop], handN: { curl: 0.7 } }, t)); A.las.tick?.(0);
    A.ibuGo(t, A.ibuLife.badan({ face: 'calm', diam: 0 }, t)); A.ibu.tick?.(0);
    win.shut(0);
  };
  return { pic, st, tick, A, W, H, gy, top };
}

// ---------------------------------------------------------------------------------------------------------------
//   dekatPlate(o)  one person from the waist up in front of a wall, in the light of a window or a lamp (K.upper).
//   o: { who: 'las' | 'ibu' | 'eyang' | 'rebo' | 'rt', tied, time, wall: 'dapur' | 'lorong' | 'ruang' | 'teras', lock: true (a strand of her hair that can lift) }
//   D.tick(t, { yaw, body, face, L, R, lift (0..1: the lock rises), hand: 'mouth', cold })
const WALLS = {
  dapur: { ramp: ['#e2c89a', '#cfae7e', '#b08e62'], glow: '#ffc878' }, lorong: { ramp: ['#8c8672', '#6e6a5a', '#524e44'], glow: '#ffd090' },
  ruang: { ramp: ['#c8b68c', '#a89870', '#7e7052'], glow: '#ffd8a0' }, teras: { ramp: ['#98a8a0', '#7a8c88', '#5a6c68'], glow: '#f0e0b0' },
};
export function dekatPlate(o = {}) {
  const pic = picture(o.time ?? 'sore', { scatter: 0.25, airGlow: 0.04, vignette: 0.45 }), R = rng(pic.seed, 'dekat'), WL = WALLS[o.wall ?? 'dapur'];
  const who = o.who ?? 'las', H0 = o.H ?? 270, cx = o.cx ?? 800, cy = o.cy ?? 350;
  pic.key = [-0.7, -0.6];
  pic.shape({ points: rect(-300, -300, W + 300, H + 300, 8), ramp: WL.ramp, rampVariety: 0.8, grade: { color: WL.ramp[2], from: 100, to: 900 }, shade: null, round: 0, wash: 0.4, texture: { amount: 0.9 }, strokes: false, edge: { rough: 0 }, receive: 0.7 });
  for (let i = 0; i < 9; i++) pic.shape({ points: SH.blob(R.range(-100, W + 100), R.range(-100, H + 100), R.range(160, 320), R.range(120, 240), { seed: i, n: 12, irregular: 0.15 }), ramp: WL.ramp, rampVariety: 1.2, shade: null, round: 0, wash: 0.5, texture: { amount: 0.8 }, strokes: false, edge: { soft: 30, rough: 4 }, receive: 0.7 });
  const glow = pic.light({ x: o.lampX ?? 260, y: 200, z: 160, color: WL.glow, intensity: o.lamp ?? 1.3, range: 1600, rim: 1.2, bloom: 36, floor: 1000 });
  const close = who === 'las' ? lasClose(o.tied) : who === 'ibu' ? ibuClose() : who === 'eyang' ? eyangClose() : who === 'rebo' ? rebo.close : rt.close;
  // a strand of Las's loose hair on her shoulder: it can lift by itself (built behind her, drawn first)
  let lock = null, root = [cx + 0.7 * H0, cy + 0.15 * H0];
  if (o.lock) lock = K.hair(pic, { root, n: 3, len: 1.1 * H0, spread: 18, w: 9, seed: 7, paint: { color: '#1a1220', alt: '#241830', shade: '#0a0610', light: '#4a4058' } });
  const up = K.upper(pic, cx, cy, H0, { ...close, sleeve: close.sleeve ?? 0.4 });
  const life = K.hidup(null, { seed: 60 + (o.seed ?? 0), t1: 400, fear: o.fear, kaget: o.kaget, look: o.look });
  const ARM = { down: { L: { at: [-0.7, 2.6, 0.5], elbow: [-0.8, 1.4, 0], hand: { curl: 0.4 } }, R: { at: [0.7, 2.6, 0.5], elbow: [0.8, 1.4, 0], hand: { curl: 0.4 } } },
    mouth: { L: { at: [-0.7, 2.6, 0.5], elbow: [-0.8, 1.4, 0], hand: { curl: 0.4 } }, R: { at: [-0.3, 0.52, 1.4], elbow: [0.7, 1.4, 0.2], hand: { curl: 0.5, up: 1 } } } };
  const mixA = (a, b, e) => ({ at: a.at.map((v, i) => v + (b.at[i] - v) * e), elbow: a.elbow.map((v, i) => v + (b.elbow[i] - v) * e), hand: e < 0.5 ? a.hand : b.hand });
  const tick = (t, c = {}) => {
    const e = sm(c.mouth ?? 0);
    up.pose(life.wajah({ ...(c.face ?? {}), yaw: c.yaw ?? 0, body: c.body ?? 0.2, L: c.L ?? ARM.down.L, R: c.R ?? mixA(ARM.down.R, ARM.mouth.R, e) }, t), t);
    pic.moveLight(glow, o.lampX ?? 260, 200, (c.lamp ?? 1) * (1 + 0.03 * K.M.noise1(t * 5, 2)));
    if (lock) { const l = c.lift ?? 0; lock.pose((i, s, st) => { const L = st.L ?? 400, q = s / L, a = -2.4 * sm(l) * Math.min(1, q * 1.6 + 0.2) - 0.05 * Math.sin(t * 2.2 + i), side = i ? -1 : 1;
      const base = K.HAIR.hang(root, t, { sway: 8 })(s, st); return [base[0] + (Math.sin(a) * s * 0.9 - 0) * sm(l) * side * 0 + Math.sin(a) * s * sm(l), root[1] + (base[1] - root[1]) * (1 - sm(l)) + Math.cos(a) * s * sm(l)]; }); }
  };
  return { pic, up, tick, W, H, head: [cx, cy], H0 };
}

// ---------------------------------------------------------------------------------------------------------------
//   terasPlate(o)  eyang's house from the yard: a plank house with its teras, the well at the right in bare ground where the
//                  plants were pulled up. o: { time: 'pagi' | 'sore', who: ['las','ibu','eyang','rebo','rt'], at: { id: x }, to: { id: (t) => dx } }
export function terasPlate(o = {}) {
  const pic = picture(o.time ?? 'pagi', { scatter: 0.2, airGlow: 0.03 }), R = rng(pic.seed, 'teras'), flat = { stroke: 11, facet: true };
  const st = K.stage(pic, { horizon: 380, eye: 520, d0: 1.5, vp: 800, home: { x: W / 2, y: H / 2 } });
  const gy = st.at(st.d0).y;
  pic.key = [-0.7, -0.6];
  const day = o.time !== 'sore';
  st.plane(Infinity);
  pic.shape({ points: rect(-2000, -1200, 5200, gy - 100, 6), ramp: day ? ['#8aa8c0', '#b4ccd4'] : ['#6a6a98', '#d8a890'], grade: { color: day ? '#d8e4e0' : '#e8b898', from: 0, to: 480 }, shade: null, round: 0, wash: 0.5, texture: { amount: 0.8 }, strokes: false, edge: { rough: 0 }, receive: 0 });
  st.plane(30);
  { const pts = [[-1400, 900]]; for (let i = 0; i <= 18; i++) pts.push([-1400 + 4600 * i / 18, 382 - 60 * Math.abs(Math.sin(i * 0.9 + 0.4))]); pts.push([3200, 900]);
    pic.shape({ points: pts, color: day ? '#8aa49c' : '#7a7090', shade: null, round: 0, wash: 0.4, texture: { amount: 0.6 }, strokes: false, edge: { soft: 5, rough: 3 }, receive: 0, depth: 0.3 }); }
  st.ground(30, 3, { ramp: day ? ['#9ab498', '#86a084', '#748c72'] : ['#7a8470', '#687460', '#58624e'], stroke: 28 });
  st.ground(3, 0, { ramp: day ? ['#b8a888', '#a29072', '#887860', '#6c5e4c'] : ['#8c7c64', '#746650', '#5a4e3e'], stroke: 28 });
  // the house: a plank house with a teras along its front
  st.plane(st.d0);
  const hx0 = -260, hw = 1180, hh = 520;
  const h = K.house(pic, hx0 + hw / 2, gy, hw, hh, { paint: day ? 'day' : 'maghrib', wall: 'papan', roof: 'genteng', lit: !day, doorAt: 0.5, windows: [0.18, 0.82], seed: 3 });
  pic.shape({ points: rect(hx0 - 30, gy - 14, hx0 + hw + 30, gy + 14, 8), ramp: ['#a89878', '#8a7a5c', '#6a5c44'], shade: { mode: 'cut', at: 0.3 }, round: 0.3, texture: { amount: 0.9 }, strokes: false, edge: { rough: 1.6 }, receive: 0.6 });   // the step
  // the well: a ring of stone, a dark mouth, a beam and bucket; bare ground round it with the cut stumps of what was pulled up
  const wx = 1330, wy = gy + 60;
  pic.shape({ floor: true, points: SH.blob(wx, wy + 30, 260, 40, { seed: 2, n: 14, irregular: 0.1 }), ramp: ['#a89878', '#928264', '#786a52'], rampVariety: 1, shade: null, round: 0, texture: { amount: 1, angle: 0 }, strokes: { flow: 'facet', straight: true, size: 22, len: 3, dry: 0.3 }, edge: { rough: 3 }, receive: 0.2 });
  for (const [dx, dy] of [[-190, 36], [-110, 54], [150, 46], [225, 30], [-250, 20]]) pic.shape({ floor: true, points: SH.blob(wx + dx, wy + dy, 14, 6, { seed: dx, n: 8 }), ramp: ['#7a5a3a', '#5a4028'], shade: null, round: 0, texture: { amount: 0.8 }, strokes: false, edge: { rough: 1.4 }, receive: 0.4 });
  pic.shape({ points: SH.blob(wx, wy - 40, 120, 58, { seed: 5, n: 16, irregular: 0.05 }), ramp: ['#b4a8a0', '#948884', '#6e6662', '#4a4442'], rampVariety: 1, shade: { mode: 'cut', at: 0.2 }, round: 0.8, texture: { amount: 1 }, strokes: { flow: 'facet', size: 16, len: 2.2 }, edge: { rough: 2 }, receive: 0.5 });
  pic.shape({ points: SH.blob(wx, wy - 52, 92, 34, { seed: 6, n: 16, irregular: 0.04 }), color: '#12141c', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 1.6 }, receive: 0 });
  for (const dx of [-120, 120]) pic.shape({ points: SH.ribbon([[wx + dx, wy - 40], [wx + dx, wy - 230]], 14, { cap: { start: 'flat', end: 'flat' } }), ramp: ['#8a6a4a', '#5e4630', '#3e2c1c'], shade: { mode: 'cut', at: 0.1 }, round: 0.8, texture: { amount: 0.8 }, strokes: false, edge: { rough: 1.2 }, receive: 0.5 });
  pic.shape({ points: SH.ribbon([[wx - 140, wy - 228], [wx + 140, wy - 228]], 14, { cap: { start: 'flat', end: 'flat' } }), ramp: ['#8a6a4a', '#5e4630'], shade: null, round: 0.5, texture: { amount: 0.8 }, strokes: false, edge: { rough: 1.2 }, receive: 0.5 });
  // trees far off, a mist
  const A = {}, life = (s) => K.hidup(null, { seed: s, t1: 400 });
  const make = { las: () => WALK(lasPersona(false)), ibu: () => WALK(ibuPersona()), eyang: () => WALK(eyangPersona(), 'shuffle'), rebo: () => WALK(rebo.persona, 'shuffle'), rt: () => WALK(rt.persona) };
  (o.who ?? []).forEach((id, i) => {
    A[id] = K.figure(pic, make[id](), (o.at ?? {})[id] ?? 400 + 120 * i, gy + 30, 330 * (id === 'eyang' ? 0.92 : 1), { face: (o.face ?? {})[id] ?? -1, flat, ...(id === 'las' ? LAS_HAIR_PAINT : {}) });
    A[id + 'Go'] = K.mover(A[id], { x: (o.to ?? {})[id] ?? (() => 0), t1: 400 }); A[id + 'Life'] = life(70 + i);
  });
  const tick = (t, c = {}) => {
    for (const id of o.who ?? []) { A[id + 'Go'](t, A[id + 'Life'].badan({ face: (c.face ?? {})[id] ?? 'calm', diam: 0, ...((c.x ?? {})[id] ?? {}) }, t)); A[id].tick?.(0); }
  };
  return { pic, st, tick, A, W, H, gy, house: h, well: [wx, wy - 50] };
}
