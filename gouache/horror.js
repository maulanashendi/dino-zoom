// A horror picture: a graveyard at night, a man frozen with an oil lantern, and a pocong
// (a corpse bound in its shroud) standing among the graves. Dark, cold paints; the only warm
// light is the man's lantern, the pocong takes a cold moon and a sick green glow.
// Built from the engine and the kit; the figures are painted here, shape by shape.
import { Picture, shapes as SH } from './engine/index.js';
import * as K from './kit/index.js';
import { rng } from './engine/hash.js';

// Paints for the night of fear: deep blue-black, moss green-grey, a dirty shroud.
export const DREAD = {
  bg: '#070d0f', sky: '#0e1b20', skyDeep: '#05090b', haze: '#1c302f', moon: '#d9dcc4',
  cloud: '#0b1417', far: '#102024', far2: '#0d191c', ground: '#121e1c', groundShade: '#080f0e',
  earth: '#2b241d', earthDark: '#17130f', stone: '#4c5049', stoneDark: '#2e322f', moss: '#23332a',
  wood: '#1a201f', woodDark: '#0c1011',
  shroud: '#545a58', shroudShade: '#2a3130', shroudLit: '#6d7470', stain: '#5d5340', tie: '#76786b',
  corpse: '#5f6a5a', corpseShade: '#2c362d', corpseLit: '#7f8b77', socket: '#070505', ember: '#c0281c', eye: '#c8d6b4', mouth: '#0e0808',
  skin: '#7a665a', skinShade: '#3e2e2a', skinLit: '#b48a68', hair: '#141110', shirt: '#3c3a33', shirtShade: '#1f1f1c',
  sarong: '#2e2522', sarongShade: '#171211',
  lamp: '#ff9a4a', sick: '#8fbf9a', wisp: '#a7e3b0',
};
const P = DREAD;

// cloth fold: a thin darker stroke down a body, thin at both ends
function fold(pic, bone, pts, w, color, o = {}) {
  pic.shape({ points: SH.ribbon(pts, (t) => w * Math.sin(Math.PI * t) + 0.6, { cap: { start: 'point', end: 'point' } }), bone, color,
    shade: null, texture: { amount: 0.5 }, strokes: false, edge: { rough: 0.7, inner: 2, soft: o.soft ?? 1.5 }, receive: o.receive ?? 0.8 });
}

// A bare, twisted tree: branches grown by a few forks, each a tapering ribbon.
function deadTree(pic, x, y, h, w, o = {}) {
  const R = rng(pic.seed, 'dead', x, y), depth = o.depth ?? 0;
  const paint = { color: o.color ?? P.wood, depth, shade: { mode: 'cut', at: 0.25, color: P.woodDark }, texture: { amount: 1.2 }, round: 0.9,
    edge: { rough: 1.4, pool: 0.5 }, cast: o.cast };
  pic.shape({ points: SH.trunk(x, y, h, w, w * 0.45, { seed: R() * 1e6, lean: o.lean ?? 0.06, flare: 0.7 }), ...paint });
  const grow = (x0, y0, a, len, wd, n) => {
    const pts = [[x0, y0]];
    let px = x0, py = y0, aa = a;
    for (let i = 0; i < 4; i++) { aa += R.signed(0.45); px += Math.cos(aa) * len / 4; py += Math.sin(aa) * len / 4; pts.push([px, py]); }
    pic.shape({ points: SH.ribbon(pts, (t) => wd * (1 - 0.8 * t) + 1, { cap: { start: 'flat', end: 'point' } }), ...paint, round: 0.6 });
    if (n <= 0) return;
    const k = 2 + (R() < 0.4 ? 1 : 0);
    for (let j = 0; j < k; j++) {
      const t = R.range(0.45, 0.95), q = pts[Math.round(t * 4)];
      grow(q[0], q[1], aa + R.signed(0.9), len * R.range(0.5, 0.75), wd * 0.5, n - 1);
    }
  };
  const tx = x + (o.lean ?? 0.06) * h, ty = y - h;
  for (const a of o.arms ?? [-2.4, -1.5, -0.7]) grow(tx, ty + 10, a + R.signed(0.2), h * R.range(0.45, 0.6), w * 0.28, 2);
}

// A grave: an earth mound with two upright headstones (nisan), tilted, mossy.
function grave(pic, x, y, s, o = {}) {
  const R = rng(pic.seed, 'grave', x, y), depth = o.depth ?? 0;
  pic.shape({ points: SH.blob(x, y - 16 * s, 100 * s, 36 * s, { seed: R() * 1e6, n: 9, irregular: 0.1 }).map(([px, py]) => [px, Math.min(py, y + 4)]),
    color: P.earth, depth, shade: { mode: 'soft', at: 0.3, color: P.earthDark }, round: 0.6, texture: { amount: 1.2 }, edge: { rough: 1.5 },
    drift: { color: P.moss, amount: 0.3 } });
  for (const side of [-1, 1]) {
    const hx = x + side * 84 * s, hh = (side < 0 ? 104 : 80) * s * R.range(0.85, 1.15), tilt = R.signed(0.14) + (o.tilt ?? 0) * side;
    const c = Math.cos(tilt), sn = Math.sin(tilt);
    const w2 = 18 * s, pts = [[-w2, 0], [-w2 * 0.92, -hh * 0.62], [-w2 * 1.08, -hh * 0.66], [-w2 * 1.02, -hh * 0.7], [-w2 * 0.6, -hh * 0.78], [-w2 * 0.35, -hh * 0.92], [0, -hh],
      [w2 * 0.35, -hh * 0.92], [w2 * 0.6, -hh * 0.78], [w2 * 1.02, -hh * 0.7], [w2 * 1.08, -hh * 0.66], [w2 * 0.92, -hh * 0.62], [w2, 0]].map(([u, v]) => [hx + u * c - v * sn, y - 8 * s + u * sn + v * c]);
    pic.shape({ points: pts, color: P.stone, depth, cast: o.cast, shade: { mode: 'cut', at: 0.12, color: P.stoneDark }, round: 0.85,
      texture: { amount: 1.3 }, edge: { rough: 1.1, pool: 0.5 }, drift: { color: P.moss, amount: 0.45 } });
  }
}

// A low bank of ground fog: a long pale shape, wet edge, far (so mostly haze).
function fog(pic, x0, x1, y, h, o = {}) {
  const R = rng(pic.seed, 'fog', x0, y), pts = [];
  const n = 10;
  for (let i = 0; i <= n; i++) pts.push([x0 + (x1 - x0) * (i / n), y - h * (0.5 + R.range(0, 0.5))]);
  for (let i = n; i >= 0; i--) pts.push([x0 + (x1 - x0) * (i / n), y + h * 0.3]);
  pic.shape({ points: pts, color: o.color ?? '#2a3d3b', depth: o.depth ?? 0.75, shade: null, round: 0, texture: { amount: 0.4, angle: 0 },
    strokes: false, edge: { soft: o.soft ?? 14, rough: 3 }, receive: 0.6 });
}

export function horror(o = {}) {
  const W = 1600, H = 900;
  const pic = new Picture({ seed: 666, bg: P.bg, haze: P.haze, hazeAmt: 0.78, key: [0.55, -1], bloom: 1.1, bloomTint: '#ff9a5a',
    lightWarm: 0.2, scatter: 0.35, airGlow: 0.04, vignette: 0.72, fill: { color: '#34504e', amount: 0.08 }, boil: o.boil ?? 1 });
  // sky, a sick moon behind torn cloud
  K.sky(pic, W, H, { color: P.sky, deep: P.skyDeep, depth: 0.3 });
  pic.shape({ points: SH.blob(1270, 150, 70, 70, { seed: 2, n: 12, irregular: 0.02 }), color: P.moon, emissive: 0.55, shade: { mode: 'soft', at: 0.4, color: '#a9ad96' },
    round: 0, texture: { amount: 1.2, angle: 0.4 }, strokes: false, edge: { soft: 3, rough: 1.5 }, receive: 0 });
  pic.sparkle({ x: 1270, y: 150, size: 150, kind: 'core', color: '#7f8a78', intensity: 0.35 });
  for (const [cx, cy, rx, ry, s] of [[1180, 190, 190, 26, 1], [1390, 118, 150, 18, 2], [1250, 232, 260, 22, 3], [300, 120, 260, 20, 4]])
    pic.shape({ points: SH.blob(cx, cy, rx, ry, { seed: s, n: 11, irregular: 0.2 }), color: P.cloud, shade: null, round: 0, depth: 0.25,
      texture: { amount: 0.8, angle: 0.1 }, strokes: false, edge: { soft: 7, rough: 2 }, receive: 0.2 });
  K.stars(pic, 6, [60, 30, W - 60, 300], { color: '#c9d2b0', intensity: 0.45 });
  // far woods (bamboo-thin and dark), fog, the bank
  K.forest(pic, W, { n: 14, depth: 0.9, width: 26, color: P.far, y: 560, seed: 1 });
  fog(pic, -40, W + 40, 585, 46, { depth: 0.93, soft: 20 });
  K.forest(pic, W, { n: 8, depth: 0.62, width: 44, color: P.far2, y: 600, seed: 2 });
  K.bank(pic, W, 580, { color: '#14211f', depth: 0.5 });
  deadTree(pic, 1430, 640, 470, 56, { depth: 0.35, lean: -0.08, arms: [-2.6, -1.7, -1.0, -0.4], cast: true });
  // the ground
  K.meadow(pic, W, H, 600, { color: P.ground, shade: P.groundShade, tufts: 0 });
  const TR = rng(pic.seed, 'tufts'), dark = ['#0b1513', '#13211d', '#1b2c26', '#253a31'];
  for (const y of [...Array(30)].map(() => TR.range(620, H)).sort((a, b) => a - b))
    K.grassTuft(pic, TR.range(-20, W + 20), y, TR.range(26, 58) * (0.6 + 0.6 * (y - 600) / 300), { colors: dark, still: true, depth: 0.3 * (1 - (y - 600) / 300) });
  // graves, back to front
  grave(pic, 220, 640, 0.55, { depth: 0.45 });
  grave(pic, 760, 650, 0.6, { depth: 0.4, tilt: 0.15 });
  grave(pic, 1300, 700, 0.85, { depth: 0.2, cast: true, tilt: -0.1 });
  grave(pic, 620, 760, 1.0, { depth: 0.05, cast: true, tilt: 0.2 });
  // the pocong among the graves, the man in front
  const notan = o.notan;
  const pg = K.pocong(pic, 1110, 712, 450, { P, notan, bow: 0.12, tilt: -0.28 });
  pic.light({ x: 1270, y: 150, z: 260, color: '#9fb4c8', intensity: 0.35, range: 900, rim: 2.2, floor: 712 });   // the moon: a cold rim
  pic.light({ x: 1180, y: 380, z: 140, color: P.sick, intensity: 0.38, range: 480, rim: 1.2, floor: 712 });
  const ps = K.personaOf(o.persona ?? 'villager'), mh = 610 * (ps.tall ?? 1);
  const mn = K.human(pic, 300, 880, mh, { P, notan, persona: ps, pose: K.POSES.wary });
  // the lantern hangs from the fist on its own bone: a pendulum driven by the hand
  const ls = 0.42 * mh / 560, lb = pic.bone({});
  const lx = mn.hand[0], ly = mn.hand[1] + 242 * ls;
  const lamp = K.lantern(pic, lx, ly, ls, { light: P.lamp, glass: '#d8662a', intensity: 1.7, range: 560, floor: 880, bone: lb });
  const glass = [lx, ly - 100 * ls];
  K.grassTuft(pic, 140, 890, 70, { colors: dark, still: true }); K.grassTuft(pic, 1480, 880, 60, { colors: dark, still: true });
  K.fireflies(pic, 7, [700, 420, 1500, 760], { color: P.wisp, intensity: 0.5 });
  mn.lantern = lb;
  const act = acting(mn, pg, { glass, lx, ly, ls });
  const update = (t) => {
    const a = act(t);
    if (a.lamp) pic.moveLight(lamp, a.lamp[0], a.lamp[1], a.flicker);
  };
  return { pic, W, H, update, dur: FILM, rig: { mn, pg, lb } };
}

// ------------------------------------------------------------------ the acting
// The story in 12 s: a man stands watch in a graveyard with a lantern; the pocong among the
// graves lifts its head, then HOPS; he startles (a gasp, a take, the lantern raised to see),
// holds his breath; two more hops close the gap; he recoils and cowers; the pocong's head
// snaps sideways and he flinches. Timing: keys (poses on a timeline) -> follow() per body part
// (overlapping action: the hips lead, the chest, head and arms follow, each later and looser)
// -> breath (kit/breath.js) and a fear tremor on top -> the lantern swings from the moving hand.
export const FILM = 12;
const { keys, follow, pendulum, tremor, noise1, place } = K.M;

// man poses (absolute angles, as K.POSES): see kit/figure.js
export const MP = {
  wary: K.POSES.wary,
  look: { ...K.POSES.wary, spine: [-0.04, 0.1, 0.46], neck: 0.95, head: 0.45, armN: [0.38, 0.98] },
  look2: { ...K.POSES.wary, spine: [-0.05, 0.07, 0.42], neck: 0.85, head: 0.3, armN: [0.22, 0.85] },                                         // eyes on the ground ahead
  up: { ...K.POSES.wary, neck: 0.55, head: -0.12 },                                           // looks up, toward the graves
  dip: { spine: [0.06, 0.22, 0.56], neck: 0.9, head: 0.32, armN: [0.26, 0.86], armF: [0.12, 0.95], legN: [0.16, -0.02], legF: [-0.2, -0.28] }, // anticipation: a duck
  take: { spine: [-0.38, -0.3, 0.02], neck: 0.3, head: -0.05, armN: [-0.7, -0.4], armF: [1.2, 3.5], legN: [0.16, -0.02], legF: [-0.2, -0.28] }, // the startle: up and back, hand to the mouth
  peer: { spine: [-0.12, 0.0, 0.4], neck: 0.9, head: 0.12, armN: [1.05, 1.5], armF: [0.25, 2.15], legN: [0.16, -0.02], legF: [-0.2, -0.28] }, // lantern out, straining to see
  crouch: { spine: [0.04, 0.18, 0.55], neck: 1.0, head: 0.38, armN: [0.55, 1.15], armF: [0.15, 1.2], legN: [0.16, -0.02], legF: [-0.2, -0.28] },  // anticipation of the recoil
  recoil: { spine: [-0.46, -0.38, -0.04], neck: 0.36, head: 0.04, armN: [-0.75, -0.45], armF: [1.25, 3.45], legN: [0.16, -0.02], legF: [-0.2, -0.28] }, // flinch back, arm up to the face
  // flinch: a jolt inside the cower (head jerks back, chest pulls away), never a new pose
  flinch: { spine: [-0.38, -0.22, 0.18], neck: 0.45, head: -0.08, armN: [-0.9, -0.55], armF: [1.2, 3.45], legN: [0.16, -0.02], legF: [-0.2, -0.28] },
  cower: { spine: [-0.26, -0.08, 0.32], neck: 0.62, head: 0.5, armN: [-0.85, -0.5], armF: [1.1, 3.35], legN: [0.16, -0.02], legF: [-0.2, -0.28] },     // shrinking behind the lantern
};
const flat = (p, hip) => [...p.spine, p.neck, p.head, ...p.armN, ...p.armF, ...hip];
// a breakdown between two keys: the body (spine, head) is `kb` of the way, the arms only `ka` (the
// elbows lead, the hands trail): the drawing an animator adds so a fast move does not pop
const breakdown = (a, b, kb, ka, hip) => {
  const A = flat(a, [0, 0]), B = flat(b, [0, 0]);
  // far arm: the forearm folds first (index 8), the upper arm lags (7): the hand rises along the chest
  return A.map((v, i) => (i >= 9 ? hip[i - 9] : v + (B[i] - v) * (i === 8 ? 0.8 : i === 7 ? 0.25 : i >= 5 ? ka : kb)));
};
const unflat = (v) => ({ spine: v.slice(0, 3), neck: v[3], head: v[4], armN: v.slice(5, 7), armF: v.slice(7, 9), legN: MP.wary.legN, legF: MP.wary.legF, hip: v.slice(9, 11) });

function acting(mn, pg, L) {
  // the far hand goes to the mouth: solved, not eyeballed (knuckles at the lips in each pose)
  for (const [k, hip] of [['take', [-0.26, -0.02]], ['recoil', [-0.2, 0.08]], ['cower', [-0.12, 0.42]], ['flinch', [-0.16, 0.36]]]) {
    MP[k].armF = K.reachMouth(mn, { ...MP[k], legN: MP.wary.legN, legF: MP.wary.legF }, { hip, gap: 0.03 });
  }
  // the breakdowns: body most of the way, the far hand pulled in to the sternum on its way up
  for (const [k, a, b, hip] of [['takeB', 'dip', 'take', [-0.1, 0.12]], ['recoilB', 'crouch', 'recoil', [-0.06, 0.22]]]) {
    const p = unflat(breakdown(MP[a], MP[b], 0.6, 0.45, hip));
    p.armF = K.reachMouth(mn, { ...p }, { hip, to: 'sternum', gap: 0.05 });
    MP[k] = p; MP[k].hip = hip;
  }
  const T1 = FILM + 2;
  // ---- the pocong: three hops, each anticipation (squash) -> launch (stretch) -> air -> land (squash) -> settle
  // [t0, dx px, height (u)]; a hop: squash 0..0.34, push-off (stretch, feet still down) ..0.46, air ..0.86, land
  const hops = [[3.3, -85, 1.0], [6.4, -95, 1.6], [7.9, -100, 1.6]];
  const AIR0 = 0.46, AIR1 = 0.86;
  const hx = [[0, 0]], hsq = [[0, 1]], hrot = [[0, 0]];
  let x0 = 0;
  for (const [t0, dx] of hops) {
    hx.push([t0 + AIR0 - 0.08, x0], [t0 + AIR0, x0 + dx * 0.04, 'in'], [t0 + AIR1, x0 + dx, 'linear'], [t0 + AIR1 + 0.1, x0 + dx * 1.02, 'out'], [t0 + AIR1 + 0.3, x0 + dx]);
    hsq.push([t0, 1], [t0 + 0.32, 0.84], [t0 + AIR0, 1.14], [t0 + 0.66, 1.06], [t0 + AIR1 - 0.03, 1.06], [t0 + AIR1 + 0.08, 0.82, 'out'], [t0 + AIR1 + 0.15, 0.83],
      [t0 + AIR1 + 0.3, 1.05], [t0 + AIR1 + 0.45, 0.98], [t0 + AIR1 + 0.65, 1]);
    hrot.push([t0, 0], [t0 + 0.34, 0.03], [t0 + 0.56, -0.06], [t0 + AIR1, -0.02], [t0 + AIR1 + 0.2, 0.025], [t0 + AIR1 + 0.7, 0]);
    x0 += dx;
  }
  const pX = keys(hx), pSq = keys(hsq), pRot = keys(hrot);
  const pY = (t) => { for (const [t0, , hh] of hops) { const u = (t - t0 - AIR0) / (AIR1 - AIR0); if (u > 0 && u < 1) return -hh * pg.u * 4 * u * (1 - u); } return 0; };
  // the dead breathe too: one slow, heavy swell of the shroud every ~7 s, and a hanging sway
  const pBr = K.breath({ rate: () => 0.26, depth: () => 1, t1: T1 });
  // the upper body trails the base (a spring on the base's path): it sinks on landing, then rebounds
  const base = (t) => [pX(t), pY(t)], trail = follow(base, { f: 2.6, z: 0.42, t1: T1 });
  const headTrail = follow(base, { f: 1.6, z: 0.5, t1: T1 });
  // head: bowed, lifts slowly (2.0-3.1), lolls; snaps sideways at 10.0 (fast in, overshoot)
  const pNod = keys([[0, 1], [1.7, 1], [2.3, 0.5, 'io'], [2.55, 0.47], [3.05, 0, 'in']]);   // two beats, a stall between   // a late lift that starts slow and stops dead
  const pHead = keys([[0, 0.16], [1.3, 0.16], [3.0, -0.04, 'io'], [10.0, 0.0, 'io'], [10.12, -0.56, 'back'], [12, -0.54]]);
  // ---- the man: pose keys
  const W = MP.wary, z = [0, 0];
  const mk = keys([
    [0, flat(W, z)], [0.7, flat(MP.look, z), 'io'], [1.35, flat(MP.up, [0, -0.01]), 'cr'], [1.95, flat(MP.look2, [0.02, 0.02]), 'cr'], [2.6, flat(MP.up, z), 'io'],
    [4.16, flat(MP.up, z)], [4.34, flat(MP.dip, [0.03, 0.28]), 'io'], [4.6, flat(MP.takeB, MP.takeB.hip), 'cr'], [5.0, flat(MP.take, [-0.26, -0.02]), 'io'],
    [5.25, flat(MP.take, [-0.24, 0.01]), 'io'], [6.2, flat(MP.peer, [0.02, 0.04]), 'io'], [7.26, flat(MP.peer, [0.03, 0.05]), 'io'],
    [7.46, flat(MP.crouch, [0.08, 0.3]), 'io'], [7.7, flat(MP.recoilB, MP.recoilB.hip), 'cr'], [8.08, flat(MP.recoil, [-0.2, 0.08]), 'io'],
    [8.5, flat(MP.recoil, [-0.2, 0.1]), 'io'], [8.8, flat(MP.recoil, [-0.2, 0.1]), 'io'], [9.25, flat(MP.cower, [-0.12, 0.42]), 'io'], [10.08, flat(MP.cower, [-0.12, 0.42]), 'io'],
    [10.16, flat(MP.flinch, [-0.16, 0.36]), 'out'], [10.7, flat(MP.cower, [-0.12, 0.43]), 'io'],
  ]);
  // overlapping action: the hips lead, the spine follows, then the head, then the heavy arms
  const pick = (ix, lag = 0) => (t) => { const v = mk(t - lag); return ix.map((i) => v[i]); };
  const fHip = follow(pick([9, 10], -0.06), { f: 3.6, z: 0.8, t1: T1 }), fSp = follow(pick([0, 1, 2], 0.02), { f: 3.0, z: 0.55, t1: T1 });
  const fHd = follow(pick([3, 4], 0.06), { f: 2.6, z: 0.6, t1: T1 }), fArm = follow(pick([5, 6, 7, 8], 0.06), { f: 2.5, z: 0.6, t1: T1 });
  const br = K.breath({
    rate: keys([[0, 0.27], [4.2, 0.3], [6.6, 0.32], [8.9, 1.5], [12, 1.5]]), depth: keys([[0, 1], [6.6, 1], [8.9, 0.55]]),
    fear: keys([[0, 0.1], [4.16, 0.15], [4.5, 0.85], [12, 1]]), gasps: [4.3, 7.36], holds: [[4.55, 6.3], [7.6, 8.9]], t1: T1,
  });
  const fearAt = keys([[0, 0.1], [4.16, 0.15], [4.5, 0.85], [12, 1]]);
  const manPose = (t) => {
    const v = [...fSp(t), ...fHd(t), ...fArm(t), ...fHip(t)], fr = fearAt(t);
    v[4] += fr * 0.02 * tremor(t, 7, 1);                      // the head trembles
    v[9] += 0.05 * noise1(t * 0.7, 11); v[10] += 0.03 * noise1(t * 0.6, 12) + fr * 0.012 * tremor(t, 5, 13);  // weight never settles: a moving hold
    v[5] += fr * 0.015 * tremor(t, 6, 2); v[6] += fr * 0.03 * tremor(t, 8, 4);   // and the lantern arm
    return { p: unflat(v), b: br(t), fr };
  };
  const shrug = keys([[0, 0], [8.8, 0], [9.25, 0.18], [12, 0.18]]);   // cowering: shoulders up to the ears
  // the face acts too (K.EXPR as keys): watchful with blinks, a gasp, the held breath (lips pressed),
  // a scream choked at the second gasp, eyes squeezed shut in the flinch, then wide and staring
  const E = (n, g) => ({ ...K.exprOf(n), ...(g ? { gaze: g } : {}) });
  const fk = [[0, E('wary', [0.6, 0])], [1.2, E('wary', [0.4, -0.8])], [1.8, E('wary', [0.6, 0.7])], [2.5, E('wary', [0.5, -0.6])], [4.16, E('wary', [0.8, -0.2])],
    [4.3, E('fear')], [4.42, { ...E('terror'), jaw: 0.2 }, 'out'], [4.6, E('held'), 'io'], [6.3, E('held')], [6.45, E('fear'), 'io'], [7.26, E('fear')],
    [7.36, { ...E('terror'), jaw: 0.18 }, 'out'], [7.6, E('terror'), 'io'], [8.1, E('terror')], [8.9, { ...E('fear'), jaw: 0.08 }, 'io'],
    [10.08, E('fear')], [10.14, E('shut'), 'out'], [10.4, E('shut')], [10.6, { ...E('fear'), lid: -1, gaze: [0.9, 0] }, 'io']];
  for (const t0 of [0.95, 2.25, 3.55]) {                       // blinks while still calm
    const i = fk.findIndex(([t]) => t > t0), base = fk[i - 1][1];
    fk.splice(i, 0, [t0 - 0.06, base], [t0 + 0.02, { ...base, lid: 1 }, 'in'], [t0 + 0.13, base, 'out']);
  }
  const faceK = keys(fk);
  // hands: the near one grips the lantern; the far one hangs loose, clutches on its way up, covers the mouth
  const H3 = (curl, spread = 0, thumb = 0.3) => ({ curl, spread, thumb });
  const handFK = keys([[0, H3(0.4)], [4.34, H3(0.45)], [4.6, H3(0.75, 0, 0.7)], [5.0, H3(0.15, 0.3, 0.2), 'cr'], [6.2, H3(0.15, 0.3, 0.2)], [6.5, H3(0.55), 'io'],
    [7.46, H3(0.6)], [7.7, H3(0.8, 0, 0.7)], [8.08, H3(0.15, 0.3, 0.2), 'cr'], [10.08, H3(0.15, 0.3, 0.2)], [10.16, H3(0.05, 0.6, 0), 'out'], [10.7, H3(0.15, 0.35, 0.2), 'io']]);
  const at = (t) => {
    const m = manPose(t), fc = faceK(t);
    const face = { ...fc, jaw: fc.jaw + m.fr * 0.012 * (1 + tremor(t, 9, 5)) * (fc.lid < 0.5 ? 1 : 0) };   // the jaw trembles in fear
    return K.poseHuman(mn, m.p, { hip: m.p.hip, breath: m.b, shrug: shrug(t), face, handN: { curl: 0.85 + 0.05 * m.fr, thumb: 0.8 }, handF: handFK(t) });
  };
  const grip0 = mn.hand;
  const swing = pendulum((t) => at(t).grip, { L: L.glass[1] - grip0[1], damp: 3.2, dampAt: (t) => (t > 10.1 && t < 10.7 ? 2 : (t > 4.4 && t < 6.3) || (t > 7.5 && t < 9.2) ? 1.6 : 1), limit: 0.42, t1: T1 });
  return (t) => {
    // pocong
    const bx = pX(t), by = pY(t), tr = trail(t), ht = headTrail(t), pb = pBr(t);
    K.posePocong(pg, { x: bx, y: by, sq: pSq(t) * (1 + 0.012 * pb.fill), swell: 1 + 0.05 * pb.fill, rot: pRot(t) + 0.008 * noise1(t * 0.35, 7),
      lag: [(tr[0] - bx) * 0.9, (tr[1] - by) * 0.9],
      bend: (tr[0] - bx) * -0.0012 + 0.012 * noise1(t * 0.5, 17) + 0.006 * noise1(t * 1.3, 18), nod: pNod(t), head: pHead(t) + (ht[0] - bx) * -0.0015 + (t < 10 ? 0.035 * noise1(t * 0.6, 9) + 0.02 * noise1(t * 0.25, 19) : 0), headLag: [0, by === 0 ? Math.max(0, ht[1] - by) * 1.2 : 0] });   // sinks past rest after landing   // after the snap: dead still
    // man and lantern
    const r = at(t), lm = place(mn.lantern, grip0, r.grip, swing(t));
    return { lamp: lm(L.glass), flicker: 1 + 0.07 * noise1(t * 9, 2) + 0.04 * noise1(t * 23, 3) };
  };
}
