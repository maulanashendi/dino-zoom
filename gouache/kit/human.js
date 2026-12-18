// The standard human: one rig for every person; who they are is data (a persona).
//   body:  a skeleton posed by angles (head units), every limb ONE tube through its joints,
//          skinned per vertex across its bones (pelvis -> thigh -> shin, chest -> upper arm ->
//          forearm), so a limb bends at its joints and never comes apart
//   clothes: layers on the same skin (a sleeve or a trouser leg bends with the limb), or a skirt
//          that hangs from the pelvis and is fitted over the knees every frame (poseHuman)
//   persona: proportions (heads tall), build, posture (stoop), face, hair, cap, veil, beard,
//          clothes and their paints (PERSONAS)
// The same pose drives every persona: poses are intent (absolute angles), the persona's posture
// is added on top, IK keeps the feet planted, reachMouth() solves contacts per body.
import { rng } from '../engine/hash.js';
import * as SH from '../engine/shapes.js';
import { mix } from '../engine/color.js';
import { place } from './motion.js';
import { tube, painter, toHex } from './figure.js';

// Lengths in head units of a gaunt adult of 8.5 heads; other proportions scale everything below
// the head by (heads - 1) / 7.5 (a child of 5.6 heads: short limbs under a big head).
export const HUMAN = { spine: [1.05, 1.25, 0.72], neck: 0.3, upperArm: 1.5, foreArm: 1.3, thigh: 2.05, shin: 2.0, foot: 0.95, ankleH: 0.2,
  shoulderDrop: 0.32, shoulderBack: 0.12, hipW: 0.06 };

// Poses are absolute angles (radians). Spine/neck: 0 = straight up, + = leaning toward the face.
// Limbs: 0 = straight down, + = swung toward the face (pi/2 = pointing forward). head: tilt.
export const POSES = {
  // frozen in fear: weight back on the far leg, chest caved, head pushed forward to see
  recoil: { spine: [-0.16, -0.04, 0.42], neck: 0.85, head: 0.24, armN: [0.5, 1.62], armF: [0.15, 2.2], legN: [0.22, -0.02], legF: [-0.3, -0.36] },
  // wary: the build pose of the acting rig, in the middle of the range it will act in
  wary: { spine: [-0.06, 0.04, 0.36], neck: 0.7, head: 0.12, armN: [0.3, 0.9], armF: [0.1, 0.9], legN: [0.16, -0.02], legF: [-0.2, -0.28] },
  // standing at ease
  stand: { spine: [0, 0.02, 0.12], neck: 0.25, head: 0, armN: [0.08, 0.3], armF: [-0.06, 0.2], legN: [0.1, -0.02], legF: [-0.1, -0.16] },
};

// Personas. Paint keys: skin skinShade skinLit hair shirt shirtShade (top), sarong sarongShade
// (bottom: sarong, skirt or trousers), veil veilShade, cap. Paints here override the scene's.
//   top: { sleeve: 0 bare .. 1 to the elbow .. 2 to the wrist, hem: below the hip (u), loose }
//   bottom: { kind: sarong | skirt | trousers | shorts, hem: sarong/skirt/trousers: fraction of
//     the shin below the knee; shorts: fraction of the thigh }
//   hunch: the back's depth at the shoulder blades (u); tall: height relative to the adult the scene was laid out for; build: girth; stoop: an old back (radians, spread up the spine); belly, bust, hips (u)
//   face: nose (length), soft (no gaunt planes), age (wrinkles); hair: lank short bald none;
//   cap: peci; veil: kerudung; beard: goatee
export const PERSONAS = {
  villager: { heads: 8.5, tall: 1, build: 1, hunch: 0.66, hair: 'lank', top: { sleeve: 0.55 }, bottom: { kind: 'sarong', hem: 0.38 } },
  kakek: { heads: 8, tall: 0.95, build: 0.92, stoop: 0.5, hunch: 0.62, hair: 'bald', cap: 'peci', beard: 'goatee', age: 1, top: { sleeve: 1.9, hem: 0.55, loose: 0.05 },
    bottom: { kind: 'sarong', hem: 0.8 },
    paint: { skin: '#6b5a4e', hair: '#8f8b80', shirt: '#4d4d45', shirtShade: '#26261f', sarong: '#262b36', sarongShade: '#11141a', cap: '#0d0c0c' } },
  ibu: { heads: 7.8, tall: 0.92, build: 1.06, bust: 0.1, hips: 0.1, hair: 'none', veil: 'kerudung', nose: 0.82, soft: 1, top: { sleeve: 1.95, hem: 1.35, loose: 0.06 },
    bottom: { kind: 'skirt', hem: 0.9 },
    paint: { skin: '#7d6658', shirt: '#4b3741', shirtShade: '#251a20', sarong: '#3a2a1d', sarongShade: '#1a120c', veil: '#57584e', veilShade: '#2a2c26' } },
  pemuda: { heads: 7.6, tall: 1.0, build: 1.3, belly: 0.06, hair: 'short', nose: 1.05, top: { sleeve: 0.45, hem: 0.35, loose: 0.03 }, bottom: { kind: 'trousers', hem: 0.97 },
    paint: { skin: '#6f5646', shirt: '#2a3a45', shirtShade: '#131c22', sarong: '#1f2329', sarongShade: '#0d0f12' } },
  anak: { heads: 5.6, tall: 0.66, build: 1.05, hair: 'short', nose: 0.6, soft: 1, top: { sleeve: 0.4, hem: 0.3, loose: 0.04 }, bottom: { kind: 'shorts', hem: 0.6 },
    paint: { skin: '#80695a', shirt: '#5b3b2a', shirtShade: '#2c1c13', sarong: '#2b302b', sarongShade: '#131613', hair: '#100d0c' } },
};
export const personaOf = (p) => (typeof p === 'string' ? PERSONAS[p] : p) ?? PERSONAS.villager;

const sstep = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const down = (a, f) => [Math.sin(a) * f, Math.cos(a)];
const up = (a, f) => [Math.sin(a) * f, -Math.cos(a)];
const go = (p, d, len) => [p[0] + d[0] * len, p[1] + d[1] * len];

// the persona's lengths, and its posture added to a pose (an old back: the stoop rises up the spine,
// the head pushed forward and tipped back to keep looking ahead)
export function lengths(ps) {
  const k = ((ps.heads ?? 8.5) - 1) / 7.5, S = {};
  for (const key in HUMAN) S[key] = Array.isArray(HUMAN[key]) ? HUMAN[key].map((v) => v * k) : HUMAN[key] * k;
  for (const key of ['upperArm', 'foreArm']) S[key] *= ps.arms ?? 1;      // arms/legs: a limb's length against the standard (an ape's arms: 1.3)
  for (const key of ['thigh', 'shin']) S[key] *= ps.legs ?? 1;
  return S;
}
export function posture(p, ps) {
  const s = ps.stoop ?? 0;
  return s ? { ...p, spine: [p.spine[0] + 0.05 * s, p.spine[1] + 0.4 * s, p.spine[2] + 0.75 * s], neck: p.neck + 0.35 * s, head: p.head - 0.55 * s } : p;
}

// joints of a posed human, feet on the ground at (x, y); face = +1 looks right, -1 left
export function skeleton(x, y, h, pose, face = 1, S = HUMAN, heads = 8.5) {
  const u = h / heads, P = pose;
  const hip = [0, 0];
  const waist = go(hip, up(P.spine[0], face), S.spine[0] * u);
  const chest = go(waist, up(P.spine[1], face), S.spine[1] * u);
  const neckBase = go(chest, up(P.spine[2], face), S.spine[2] * u);
  const headBase = go(neckBase, up(P.neck, face), S.neck * u);
  const shoulder = go(neckBase, [-S.shoulderBack * face, S.shoulderDrop], u);
  const arm = (a) => { const e = go(shoulder, down(a[0], face), S.upperArm * u); return [shoulder, e, go(e, down(a[1], face), S.foreArm * u)]; };
  const leg = (a, dx) => { const h0 = [hip[0] + dx * u * face, hip[1]], k = go(h0, down(a[0], face), S.thigh * u); return [h0, k, go(k, down(a[1], face), S.shin * u)]; };
  const legN = leg(P.legN, S.hipW), legF = leg(P.legF, -S.hipW);
  const ground = Math.max(legN[2][1], legF[2][1]) + S.ankleH * u, dx = x, dy = y - ground;
  const T = (p) => [p[0] + dx, p[1] + dy];
  return { u, face, ground: y, hip: T(hip), waist: T(waist), chest: T(chest), neckBase: T(neckBase), headBase: T(headBase), shoulder: T(shoulder),
    armN: arm(P.armN).map(T), armF: arm(P.armF).map(T), legN: legN.map(T), legF: legF.map(T), headTilt: P.head * face, neckAngle: P.neck };
}

// A limb A -> M -> C (hip, knee, ankle) skinned over three bones: b0 -> b1 blends round the root
// joint (over +-root), b1 -> b2 round the middle one (over +-bend). Arclength of the nearest point
// on the bones' line decides: so one tube bends at both joints and never splits.
function limbSkin([A, M, C], [b0, b1, b2], root, bend) {
  const L1 = dist(A, M), L2 = dist(M, C);
  const proj = (P, Q, p) => { const dx = Q[0] - P[0], dy = Q[1] - P[1], l2 = dx * dx + dy * dy, t = ((p[0] - P[0]) * dx + (p[1] - P[1]) * dy) / l2;
    const tc = Math.max(0, Math.min(1, t)); return [t, Math.hypot(p[0] - P[0] - dx * tc, p[1] - P[1] - dy * tc)]; };
  return (x, y) => {
    const [t1, d1] = proj(A, M, [x, y]), [t2, d2] = proj(M, C, [x, y]);
    const s = d1 <= d2 ? Math.min(1, t1) * L1 : L1 + Math.max(0, Math.min(1, t2)) * L2;
    return s < L1 - bend ? [b0, b1, sstep(-root, root, s)] : [b1, b2, sstep(L1 - bend, L1 + bend, s)];
  };
}

// The outline of a limb A -> M -> C from a radius profile [[t, front, back]] (t: 0..1 along A-M,
// 1..2 along M-C; radii in head units), cut at tCut (a sleeve, a trouser leg) and loosened.
// face: front/back are the sides toward/away from where the figure looks.
function limbOutline([A, M, C], prof, f, o = {}) {
  const at = (t) => (t <= 1 ? lerp2(A, M, t) : lerp2(M, C, t - 1));
  const cut = o.cut ?? 2, ls = o.loose ?? 0, u = o.u, g = o.g ?? 1;
  const rad = (t) => { let i = 0; while (i < prof.length - 2 && prof[i + 1][0] < t) i++; const [ta, fa, ba] = prof[i], [tb, fb, bb] = prof[i + 1], k = Math.max(0, Math.min(1, (t - ta) / (tb - ta)));
    return [lerp(fa, fb, k), lerp(ba, bb, k)]; };
  const ts = [...prof.map((p) => p[0]).filter((t) => t < cut - 1e-3), cut];
  // a limb hangs down: its left (of travel) is the front when facing right
  return tube(ts.map((t) => { const [fr, bk] = rad(t).map((r) => (r * g + ls) * u); return [...at(t), ...(f > 0 ? [fr, bk] : [bk, fr])]; }),
    { step: 3, capEnd: o.cut === undefined ? true : false });
}
const LEG = [[0, 0.44, 0.44], [0.45, 0.37, 0.39], [1, 0.24, 0.25], [1.3, 0.2, 0.3], [1.7, 0.15, 0.17], [2, 0.12, 0.12]];
const ARM = [[0, 0.2, 0.2], [0.45, 0.16, 0.17], [1, 0.13, 0.13], [1.35, 0.15, 0.16], [2, 0.1, 0.1]];

// ------------------------------------------------------------------ the human
// human(pic, x, y, h, { persona, P (the scene's paints), pose, face, notan }); the face is built calm
// -> { J, B (bones), hand (near grip), mouth, knuckF, sternum, persona, S, skirt }
export function human(pic, x, y, h, o = {}) {
  const ps = personaOf(o.persona), heads = ps.heads ?? 8.5, S = lengths(ps);
  const pose = posture(o.pose ?? POSES.wary, ps);
  const J = skeleton(x, y, h, pose, o.face ?? 1, S, heads), u = J.u, f = J.face;
  const P = { veil: '#57584e', veilShade: '#2a2c26', cap: '#0d0c0c', ...o.P, ...(ps.paint ?? {}) };
  const kk = (heads - 1) / 7.5, g = (ps.build ?? 1) * (0.55 + 0.45 * kk);
  const paint = painter(pic, o), R = rng(pic.seed, 'human', x, y);
  const far = (c) => toHex(mix(c, '#05080a', 0.35));
  const skin = (c = P.skin) => ({ color: c, shade: { mode: 'soft', at: 0.05, soft: 0.6, color: P.skinShade }, round: 0.9, family: { shadeCool: 0.15 },
    texture: { amount: 0.4 }, strokes: o.flat ? false : { flow: 'axis', contrast: 0.25, accent: 0.03 }, edge: { rough: 0.7, pool: 0.5 }, receive: 0.8 });
  const cloth = (c, sh) => ({ color: c, shade: { mode: 'soft', at: 0.1, soft: 0.6, color: sh }, round: 0.85, texture: { amount: 0.9 },
    strokes: { flow: 'axis', contrast: 0.6 }, edge: { rough: 1.1, pool: 0.5 }, receive: 0.85 });
  const r = (k) => k * u;
  const B = {}; for (const k of ['pelvis', 'skirt', 'chest', 'neck', 'head', 'jaw', 'corner', 'lid', 'brow', 'iris', 'uaN', 'faN', 'hN', 'uaF', 'faF', 'hF', 'thN', 'shN', 'ftN', 'thF', 'shF', 'ftF']) B[k] = pic.bone({});
  const hb = B.head;
  const torsoW = { bones: [B.pelvis, B.chest], weight: (px, py) => sstep(J.waist[1] + 0.35 * u, J.waist[1] - 0.45 * u, py) };
  const legSkin = { N: limbSkin(J.legN, [B.pelvis, B.thN, B.shN], 0.3 * u * kk, 0.35 * u * kk), F: limbSkin(J.legF, [B.pelvis, B.thF, B.shF], 0.3 * u * kk, 0.35 * u * kk) };
  const armSkin = { N: limbSkin(J.armN, [B.chest, B.uaN, B.faN], 0.22 * u * kk, 0.28 * u * kk), F: limbSkin(J.armF, [B.chest, B.uaF, B.faF], 0.22 * u * kk, 0.28 * u * kk) };
  const top = ps.top ?? {}, bot = ps.bottom ?? { kind: 'sarong', hem: 0.38 };
  const skirtish = bot.kind === 'sarong' || bot.kind === 'skirt';
  // A hand: a palm and four fingers and a thumb, seen from the side, the fingers stacked a little apart
  // so each tip reads. Each finger is one tube skinned over the palm and two finger bones (knuckle,
  // middle joint), so poseHuman curls, spreads and closes it: open, relaxed, a fist, a grip, splayed.
  // Hand frame: x along the forearm from the wrist, y toward the thumb (the front of a hanging hand).
  const hs = u * (0.62 + 0.38 * kk) * (0.92 + 0.08 * g), hands = {};
  const FINGERS = [[-0.075, 0.27, 1.15], [-0.025, 0.34, 1.07], [0.025, 0.37, 1.0], [0.075, 0.34, 0.95]];   // [y, length, curl factor]: pinky .. index
  const hand = (side, c, recv, wear) => {
    const L = J['arm' + side], W = L[2], dl = Math.hypot(W[0] - L[1][0], W[1] - L[1][1]), d = [(W[0] - L[1][0]) / dl, (W[1] - L[1][1]) / dl], n = [f * d[1], -f * d[0]];
    const Q = (x, y) => [W[0] + (d[0] * x + n[0] * y) * hs, W[1] + (d[1] * x + n[1] * y) * hs];
    const palm = B['h' + side], hk = { palm, Q, fingers: [] };
    paint({ points: [Q(-0.06, 0.1), Q(0.1, 0.165), Q(0.28, 0.15), Q(0.41, 0.115), Q(0.45, 0.02), Q(0.43, -0.09), Q(0.28, -0.12), Q(0.08, -0.115), Q(-0.06, -0.09)],
      ...skin(c), receive: recv, strokes: false, bone: palm, line: { width: 0.8 } });
    FINGERS.forEach(([y, len, cf], i) => {
      const K = Q(0.4, y), M = Q(0.4 + 0.48 * len, y), T = Q(0.4 + len, y), prox = pic.bone({}), dist = pic.bone({});
      const shadeK = (FINGERS.length - 1 - i) * 0.09;              // the fingers further back are darker
      paint({ points: tube([[...K, 0.058 * hs], [...M, 0.052 * hs], [...T, 0.042 * hs]], { step: 2 }).poly, ...skin(toHex(mix(c, P.skinShade, shadeK))), receive: recv,
        strokes: false, line: { width: 0.7 }, skin: limbSkin([K, M, T], [palm, prox, dist], 0.03 * hs, 0.04 * hs) });
      hk.fingers.push({ K, M, prox, dist, cf, spread: [0.3, 0.1, -0.08, -0.26][i] });
    });
    // the thumb: from the heel of the hand, angled to the front
    const tb = [0.08, 0.13], td = [Math.cos(0.75), Math.sin(0.75)], tK = Q(...tb), tM = Q(tb[0] + td[0] * 0.13, tb[1] + td[1] * 0.13), tT = Q(tb[0] + td[0] * 0.24, tb[1] + td[1] * 0.24);
    const t1 = pic.bone({}), t2 = pic.bone({});
    paint({ points: tube([[...tK, 0.085 * hs], [...tM, 0.068 * hs], [...tT, 0.05 * hs]], { step: 2 }).poly, ...skin(c), receive: recv, strokes: false, line: { width: 0.7 },
      skin: limbSkin([tK, tM, tT], [palm, t1, t2], 0.03 * hs, 0.04 * hs) });
    hk.thumb = { K: tK, M: tM, prox: t1, dist: t2 };
    if (wear) wear();
    hands[side] = hk;
  };
  // a bare foot: heel at the ankle, toes forward on the ground
  const foot = (ank, c, bone) => {
    const toe = [ank[0] + f * r(0.85 * kk), J.ground - r(0.05)], heel = [ank[0] - f * r(0.08), J.ground - r(0.1 * g)];
    paint({ points: tube([[...heel, r(0.11 * g)], [...[ank[0] + f * r(0.3 * kk), J.ground - r(0.12 * g)], r(0.12 * g)], [...toe, r(0.06 * g)]], { step: 3 }).poly, ...skin(c), strokes: false, bone });
  };
  // an arm: one skinned tube (bare), its sleeve on the same skin, the fist on the hand bone
  const arm = (side, c, sc, ssh, recv) => {
    const L = J['arm' + side], sk = armSkin[side];
    paint({ points: limbOutline(L, ARM, f, { u, g }).poly, ...skin(c), receive: recv, skin: sk });
    if (top.sleeve) paint({ points: limbOutline(L, ARM, f, { u, g, cut: top.sleeve, loose: top.loose ?? 0.08 }).poly, ...cloth(sc, ssh), receive: recv, skin: sk });
    hand(side, c, recv);
  };
  // a leg: one skinned tube from the hip joint to the ankle, the foot, the trouser leg over it
  const leg = (side, c, tc, tsh) => {
    const L = J['leg' + side], sk = legSkin[side];
    paint({ points: limbOutline(L, LEG, f, { u, g }).poly, ...skin(c), strokes: false, skin: sk });
    if (ps.feet !== false) foot(L[2], c, B['ft' + side]);
    if (bot.kind === 'trousers' || bot.kind === 'shorts') {
      const cut = bot.kind === 'shorts' ? bot.hem ?? 0.6 : 1 + (bot.hem ?? 0.95);
      paint({ points: limbOutline(L, LEG, f, { u, g, cut, loose: 0.07 }).poly, ...cloth(tc, tsh), skin: sk });
    }
  };
  const back = (k) => (f > 0 ? [k[0], k[1]] : [k[1], k[0]]);   // [left, right] radii of an upward tube from [back, front]
  // 1. the far arm, 2. the far leg (darker)
  arm('F', far(P.skin), far(P.shirt), far(P.shirtShade), 0.35);
  leg('F', far(P.skin), far(P.sarong), far(P.sarongShade));
  // 3. trousers: the seat; then the near leg
  if (!skirtish) paint({ points: tube([[J.hip[0], J.hip[1] + r(0.25), ...back([0.5, 0.47]).map((v) => r(v * g + (ps.hips ?? 0)))], [...J.waist, ...back([0.42, 0.38 + (ps.belly ?? 0)]).map((v) => r(v * g))]],
    { step: 4 }).poly, ...cloth(P.sarong, P.sarongShade), ...torsoW });
  leg('N', P.skin, P.sarong, P.sarongShade);
  // 4. a sarong or skirt: from the waist round both thighs to the hem, fitted over the knees each frame
  let skirt = null;
  if (skirtish) {
    const knees = lerp2(J.legN[1], J.legF[1], 0.5), ank = lerp2(J.legN[2], J.legF[2], 0.5);
    const spread = Math.abs(J.legN[1][0] - J.legF[1][0]) / 2 / u, rk = (0.42 * g + spread + (ps.hips ?? 0) * 0.6);
    const hem = lerp2(knees, ank, bot.hem ?? 0.38), rh = rk + 0.08 + 0.12 * (bot.hem ?? 0.38);
    const sar = tube([[...J.waist, r(0.47 * g + (ps.belly ?? 0))], [...J.hip, ...back([0.62 * g + (ps.hips ?? 0), 0.56 * g]).map(r)], [...knees, r(rk), r(rk)], [...hem, r(rh)]],
      { step: 4, capEnd: false, capStart: false });
    const skirtW = { bones: [B.pelvis, B.skirt], weight: (px, py) => sstep(J.hip[1] - 0.1 * u, knees[1], py) };
    paint({ points: sar.poly, ...cloth(P.sarong, P.sarongShade), ...skirtW });
    for (const v of [-0.55, 0.05, 0.6]) {                        // folds hang from the waist knot
      const pts = [0.08, 0.45, 0.9].map((t) => sar.pointAt(t, v + R.signed(0.12) + (t - 0.5) * 0.2).slice(0, 2));
      paint({ points: SH.ribbon(pts, (t) => r(0.045) * Math.sin(Math.PI * t) + 0.6, { cap: { start: 'point', end: 'point' } }), color: P.sarongShade, shade: null,
        texture: { amount: 0.5 }, strokes: false, edge: { rough: 0.7, inner: 2, soft: 1.5 }, noLine: true, ...skirtW });
    }
    skirt = { back: knees[0] - f * r(rk), front: knees[0] + f * r(rk), hemY: hem[1], margin: r(0.27 * g + 0.04) };
  }
  // 5. the torso (the shirt), down past the hip by top.hem
  const sh0 = top.hem ? [[J.hip[0] - f * r(0.04), J.hip[1] + r(top.hem), ...back([0.56 * g + (ps.hips ?? 0) + 0.06, 0.52 * g + 0.06]).map(r)]] : [];
  const torso = tube([...sh0, [...J.hip, ...back([0.5 * g + (ps.hips ?? 0), 0.46 * g]).map(r)], [...J.waist, ...back([0.4 * g, 0.36 * g + (ps.belly ?? 0)]).map(r)],
    [...J.chest, ...back([(ps.hunch ?? 0.56) * g, 0.46 * g + (ps.bust ?? 0)]).map(r)], [...J.neckBase, ...back([0.42 * g, 0.2 * g]).map(r)]], { step: 4, capStart: !top.hem });
  paint({ points: torso.poly, ...cloth(P.shirt, P.shirtShade), ...torsoW });
  paint({ points: SH.ribbon([torso.pointAt(0.55, 0.5).slice(0, 2), torso.pointAt(0.75, 0.55).slice(0, 2), torso.pointAt(0.92, 0.3).slice(0, 2)],
    (t) => r(0.035) * Math.sin(Math.PI * t) + 0.6, { cap: { start: 'point', end: 'point' } }), color: P.shirtShade, shade: null, texture: { amount: 0.5 }, strokes: false,
    edge: { rough: 0.7, inner: 2, soft: 1.5 }, noLine: true, ...torsoW });
  // 6. the neck and the head (kit: a constructed profile, see headProfile)
  const H = headFrame(J);
  const nt = H([[0.06, 0.8]])[0];
  paint({ points: tube([[...J.neckBase, r(0.25 * g)], [...nt, r(0.24 * Math.min(1, g))]], { step: 3, capStart: false }).poly, ...skin(toHex(mix(P.skin, P.skinShade, 0.4))), strokes: false, bone: B.neck });
  headProfile(pic, paint, H, hb, { jaw: B.jaw, corner: B.corner, lid: B.lid, brow: B.brow, iris: B.iris }, P, skin, { ps, notan: o.notan, u, flat: !!o.flat });
  // the veil (kerudung): frames the face, falls over the shoulders onto the chest (head -> chest skin)
  if (ps.veil) {
    const chinY = H([[0.3, 1.05]])[0][1], vb = -f, vf = f;
    const pts = [...H([[0.36, 0.2], [0.28, 0.0], [0.02, -0.1], [-0.36, -0.02], [-0.58, 0.28], [-0.62, 0.7], [-0.56, 1.05]]),
      torso.pointAt(0.8, vb * 1.18).slice(0, 2), torso.pointAt(0.62, vb * 1.15).slice(0, 2), torso.pointAt(0.58, 0).slice(0, 2), torso.pointAt(0.6, vf * 1.16).slice(0, 2),
      torso.pointAt(0.78, vf * 1.25).slice(0, 2), ...H([[0.36, 1.16], [0.24, 0.98], [0.2, 0.75], [0.21, 0.52], [0.27, 0.36]])];
    paint({ points: pts, ...cloth(P.veil, P.veilShade), round: 0.9, skin: (px, py) => [hb, B.chest, sstep(chinY - 0.2 * u, chinY + 0.6 * u, py)] });
    if (!o.notan) {
      const vs = [H([[0.0, 0.02], [-0.3, 0.3], [-0.42, 0.85]]), H([[0.18, 0.1], [-0.06, 0.5], [-0.12, 1.1]])];
      for (const pp of vs) paint({ points: SH.ribbon(pp, (t) => r(0.03) * Math.sin(Math.PI * t) + 0.6, { cap: { start: 'point', end: 'point' } }), color: P.veilShade, shade: null,
        texture: { amount: 0.5 }, strokes: false, edge: { rough: 0.7, inner: 2, soft: 1.5 }, noLine: true, bone: hb });
    }
  }
  // 7. the near arm
  arm('N', P.skin, P.shirt, P.shirtShade, 0.8);
  const grip = hands.N.Q(0.42, -0.04);
  // rest points for acting: the lips, the far knuckles (hand-to-mouth), the sternum
  const mouth = H([[0.47, 0.85]])[0], knuckF = hands.F.Q(0.62, 0);   // the far fingers' middle: they, not the palm, cover the mouth
  const sternum = torso.pointAt(0.72, f > 0 ? 1.15 : -1.15).slice(0, 2);
  return { J, B, hb, hand: grip, hands, H, mouth, knuckF, sternum, neck: J.headBase, pose, h, persona: ps, S, skirt };
}
// the man of the horror film: the villager persona
export const man = (pic, x, y, h, o = {}) => human(pic, x, y, h, { persona: 'villager', ...o });

// head coordinates (x forward from the skull's middle, y down from the crown, in heads) -> world;
// H.inv: world -> head coordinates (to skin face parts by where they sit on the head)
function headFrame(J) {
  const u = J.u, f = J.face, c = Math.cos(J.headTilt), s = Math.sin(J.headTilt);
  const H = (pts) => pts.map(([a, b]) => { const X = (a - 0.02) * f * u, Y = (b - 0.86) * u; return [J.headBase[0] + X * c - Y * s, J.headBase[1] + X * s + Y * c]; });
  H.inv = (x, y) => { const dx = x - J.headBase[0], dy = y - J.headBase[1], X = dx * c + dy * s, Y = -dx * s + dy * c; return [X / (f * u) + 0.02, Y / u + 0.86]; };
  return H;
}

// Expressions: the face's controls, all 0 at rest (the face is built calm, mouth closed).
//   jaw: open (rad), smile: mouth corners up (+) or pulled down and back (-), brow: raise (+1) or
//   knit (-1), tilt: inner end of the brow up (worry, fear) or down (anger), lid: upper lid from wide
//   (-1, white above the iris) to shut (1), gaze: [x, y] of the iris (-1..1)
export const EXPR = {
  calm: {}, wary: { brow: -0.2, tilt: 0.15, lid: -0.35, gaze: [0.6, 0] },
  fear: { jaw: 0.12, smile: -0.5, brow: 0.8, tilt: 0.45, lid: -1 },
  terror: { jaw: 0.3, smile: -0.8, brow: 1, tilt: 0.5, lid: -1 },
  held: { jaw: 0, smile: -0.9, brow: 0.6, tilt: 0.5, lid: -0.8 },   // breath held: lips pressed, eyes wide
  sad: { smile: -0.6, brow: 0.2, tilt: 0.6, lid: 0.35, gaze: [0, 0.8] },
  smile: { jaw: 0.03, smile: 1, brow: 0.2, lid: 0.25 },
  angry: { jaw: 0.04, smile: -0.4, brow: -1, tilt: -0.5, lid: 0.15 },
  shut: { smile: -0.5, brow: -0.6, tilt: 0.2, lid: 1 },            // eyes squeezed shut (a flinch)
};
export const exprOf = (e) => ({ jaw: 0, smile: 0, brow: 0, tilt: 0, lid: 0, gaze: [0, 0], ...(typeof e === 'string' ? EXPR[e] : e) });

// The head in profile, built like a drawing: Loomis thirds (crown 0, hairline .14, brow .42, nose
// base .71, chin ~1.05), lit from below by a lamp (the undersides are the lit planes). The persona
// changes the nose, the gaunt planes (soft), age lines, hair, cap and beard. The face is rigged:
// jaw (lower face, chin, lower lip), corner (the mouth's corners), lid, brow and iris bones, so an
// expression is a pose of bones (poseHuman's o.face), never a different drawing.
function headProfile(pic, paint, H, hb, F, P, skin, { ps, notan, u, flat }) {
  const nose = ps.nose ?? 1, nz = (pts) => pts.map(([a, b]) => (a > 0.4 && b > 0.56 && b < 0.74 ? [0.4 + (a - 0.4) * nose, b] : [a, b]));
  // where a point of the head goes: the lower face below the line hinge -> lips rides the jaw
  const jawW = (a, b) => sstep(-0.12, -0.04, a) * sstep(-0.012, 0.012, b - (0.64 + (a + 0.04) * 0.33));
  const cornerW = (a) => sstep(0.44, 0.37, a) * 0.85;
  const headJaw = (x, y) => { const [a, b] = H.inv(x, y); return [hb, F.jaw, jawW(a, b)]; };
  const mouthSkin = (x, y) => { const [a, b] = H.inv(x, y); return [b > 0.812 ? F.jaw : hb, F.corner, cornerW(a)]; };
  const ribbon = (pts, w) => SH.ribbon(H(pts), (t) => w * u * Math.sin(Math.PI * t) + 0.5, { cap: { start: 'point', end: 'point' } });
  const thin = (pts, w, color, recv = 0.5, soft = 0.8, rig = { bone: hb }) => pic.shape({ points: ribbon(pts, w), ...rig, color, shade: null, round: 0, texture: { amount: 0.2 }, strokes: false,
    edge: { rough: 0.4, inner: 2, soft }, receive: recv });
  const plane = (pts, color, soft, recv = 0.5, rig = { bone: hb }) => pic.shape({ points: H(pts), ...rig, color, shade: null, round: 0, texture: { amount: 0.25 }, strokes: false,
    edge: { soft, rough: 0.5, inner: 4 }, receive: recv });
  const head = { ...skin(), strokes: { flow: 'axis', contrast: 0.15, accent: 0.02, size: 3.5 }, texture: { amount: 0.2, angle: 1.4 }, round: 1 };
  paint({ ...head, skin: headJaw, points: H(nz([[0.0, 0.0], [0.26, 0.06], [0.37, 0.2], [0.42, 0.37], [0.39, 0.45], [0.46, 0.55], [0.555, 0.665], [0.5, 0.7],
    [0.44, 0.715], [0.455, 0.77], [0.44, 0.8], [0.445, 0.84], [0.43, 0.88], [0.41, 0.93], [0.37, 0.98], [0.3, 1.0], [0.18, 0.99],
    [0.06, 0.96], [-0.04, 0.88], [-0.2, 0.86], [-0.34, 0.78], [-0.5, 0.52], [-0.44, 0.2], [-0.22, 0.03]])) });
  if (!notan) {
  const sk = (k) => toHex(mix(P.skin, P.skinShade, k)), lit = (k) => toHex(mix(P.skin, P.skinLit, k)), soft = ps.soft ? 0.55 : 1, age = ps.age ?? 0;
  const J = { skin: headJaw };
  // dark planes: forehead top, temple, socket, the hollow cheek (gaunt faces only); a flat figure has none
  if (!flat) {
  plane([[0.0, 0.02], [0.26, 0.07], [0.36, 0.2], [0.3, 0.28], [0.1, 0.26], [-0.1, 0.2]], sk(0.55 * soft), 9, 0.3);
  plane([[0.1, 0.36], [0.24, 0.38], [0.26, 0.5], [0.16, 0.56], [0.06, 0.5]], sk(0.45 * soft), 7, 0.35);
  plane([[0.24, 0.42], [0.36, 0.43], [0.4, 0.47], [0.38, 0.53], [0.28, 0.54], [0.22, 0.49]], sk(0.75 * soft), 3, 0.25);
  if (!ps.soft) { plane([[0.08, 0.65], [0.3, 0.645], [0.36, 0.72], [0.33, 0.85], [0.18, 0.88], [0.06, 0.78]], sk(0.72), 6, 0.25, J); thin([[0.26, 0.53], [0.32, 0.55], [0.38, 0.535]], 0.02, sk(0.65), 0.3, 2); }
  // lit planes: under the brow, the cheekbone's underside, under the nose, the chin and jaw (on the jaw)
  plane([[0.3, 0.405], [0.41, 0.4], [0.4, 0.44], [0.32, 0.44]], lit(0.5), 2, 0.7);
  plane([[0.1, 0.595], [0.34, 0.595], [0.41, 0.635], [0.18, 0.648]], lit(0.5), 5, 0.6);
  plane(nz([[0.44, 0.685], [0.54, 0.672], [0.5, 0.7], [0.44, 0.71]]), lit(0.75), 1.5, 0.9);
  plane([[0.36, 0.86], [0.42, 0.86], [0.42, 0.9], [0.36, 0.9]], lit(0.55), 1.5, 0.9, { bone: F.jaw });
  plane([[0.16, 0.96], [0.32, 0.97], [0.38, 0.95], [0.3, 1.0], [0.18, 0.99]], lit(0.8), 2, 1, { bone: F.jaw });
  }
  if (age) {                                                    // age: forehead lines, a fold under the eye
    thin([[0.06, 0.24], [0.2, 0.21], [0.32, 0.24]], 0.008, sk(0.6), 0.3); thin([[0.08, 0.3], [0.22, 0.27], [0.33, 0.3]], 0.007, sk(0.6), 0.3);
    thin([[0.3, 0.56], [0.27, 0.62], [0.3, 0.66]], 0.01, sk(0.6), 0.3);
  }
  // the eye: the white, the iris (gazes), the upper lid that comes down over it (lid bone) with
  // its lash line, the lower lid catching the light
  const es = ps.eye ?? 1, ey = (pts) => pts.map(([a, b]) => [0.35 + (a - 0.35) * es, 0.487 + (b - 0.487) * es]);
  plane(ey([[0.29, 0.462], [0.35, 0.455], [0.385, 0.474], [0.392, 0.5], [0.37, 0.518], [0.3, 0.512]]), P.eyeWhite ?? '#a89e8a', 0.8, 0.4);
  pic.shape({ points: H(ey([[0.352, 0.482], [0.38, 0.484], [0.386, 0.506], [0.356, 0.51]])), bone: F.iris, color: P.iris ?? '#140e0c', shade: null, round: 0, texture: { amount: 0.25 }, strokes: false,
    edge: { soft: 0.5, rough: 0.5, inner: 4 }, receive: 0, emissive: ps.eyeGlow ?? 0 });
  const lidSkin = (x, y) => { const [, b] = H.inv(x, y); return [hb, F.lid, sstep(0.452, 0.462, b)]; };
  plane(ey([[0.27, 0.43], [0.4, 0.43], [0.402, 0.466], [0.392, 0.48], [0.34, 0.474], [0.28, 0.478]]), sk(0.38), 0.7, 0.4, { skin: lidSkin });
  thin(ey([[0.28, 0.478], [0.34, 0.472], [0.396, 0.484]]), 0.012 * es, '#1a1110', 0.2, 0.8, { bone: F.lid });
  thin(ey([[0.3, 0.513], [0.36, 0.52], [0.38, 0.51]]), 0.008, lit(0.3), 0.6);
  // the brow (brow bone: raised, knitted, its inner end tilted) and the furrow above it
  thin([[0.2, 0.395], [0.3, 0.375], [0.41, 0.39]], 0.022, P.hair ?? '#141110', 0.4, 0.8, { bone: F.brow });
  if (!ps.soft) thin([[0.1, 0.33], [0.24, 0.3], [0.34, 0.31]], 0.008, sk(0.6), 0.3, 0.8, { bone: F.brow });
  // nose wing, nostril, the fold from nose to mouth
  thin(nz([[0.44, 0.64], [0.425, 0.675], [0.45, 0.705]]), 0.014, sk(0.7), 0.3);
  plane(nz([[0.455, 0.695], [0.48, 0.693], [0.47, 0.705]]), '#1d1210', 0.6, 0);
  thin([[0.43, 0.7], [0.37, 0.76], [0.35, 0.84], [0.36, 0.9]], 0.018 * (ps.soft ? 0.5 : 1) + 0.01 * age, sk(0.7), 0.3, 2, { skin: headJaw });
  // the mouth: a dark gap whose top rides the head and bottom the jaw (it opens with the jaw), the
  // upper lip on the head, the lower on the jaw; the corners on the corner bone (smile, grimace)
  plane([[0.36, 0.806], [0.41, 0.801], [0.447, 0.796], [0.448, 0.818], [0.41, 0.824], [0.36, 0.822]], '#180c0b', 0.8, 0, { skin: mouthSkin });
  thin([[0.36, 0.8], [0.42, 0.795], [0.452, 0.787]], 0.016, toHex(mix(P.skin, '#6a2c26', 0.45)), 0.5, 0.8, { skin: mouthSkin });
  thin([[0.37, 0.828], [0.41, 0.836], [0.44, 0.826]], 0.014, toHex(mix(P.skinLit, '#7a3a30', 0.35)), 0.8, 0.8, { skin: mouthSkin });
  if (!ps.veil) {                                               // the ear (under a veil it is covered)
    const ear = [[-0.06, 0.46], [0.0, 0.43], [0.04, 0.48], [0.03, 0.58], [0.0, 0.66], [-0.04, 0.71], [-0.09, 0.66], [-0.1, 0.55]];
    paint({ points: H(ear), ...skin(sk(0.15)), bone: hb, strokes: false, round: 0.7, line: { width: 0.9 } });
    plane([[-0.04, 0.49], [0.01, 0.5], [0.0, 0.6], [-0.04, 0.64], [-0.06, 0.56]], sk(0.7), 1.5, 0.3);
  }
  }
  const hairPaint = { bone: hb, color: P.hair, shade: { mode: 'cut', at: 0.2 }, round: 0.8, texture: { amount: 1, angle: 1.2 }, strokes: { flow: 'axis', contrast: 0.8 }, edge: { rough: 1.8 }, receive: 0.6, noLine: true };
  const HAIR = {
    // lank and damp, a sideburn before the ear, strands fallen over the brow
    lank: [[0.3, 0.15], [0.2, 0.02], [-0.06, -0.04], [-0.38, 0.1], [-0.54, 0.42], [-0.46, 0.72], [-0.34, 0.86], [-0.24, 0.76], [-0.14, 0.72], [-0.12, 0.46], [-0.04, 0.4], [0.06, 0.42],
      [0.08, 0.56], [0.12, 0.42], [0.1, 0.3], [0.18, 0.24], [0.26, 0.26]],
    short: [[0.32, 0.17], [0.25, 0.02], [0.0, -0.05], [-0.3, 0.02], [-0.5, 0.3], [-0.5, 0.56], [-0.38, 0.66], [-0.22, 0.6], [-0.14, 0.46], [-0.02, 0.4], [0.08, 0.42], [0.12, 0.3], [0.24, 0.25]],
    bald: [[-0.26, 0.34], [-0.44, 0.32], [-0.52, 0.5], [-0.46, 0.7], [-0.3, 0.78], [-0.2, 0.62], [-0.14, 0.46]],
  };
  if (HAIR[ps.hair ?? 'lank']) paint({ ...hairPaint, points: H(HAIR[ps.hair ?? 'lank']) });
  if (!notan && (ps.hair ?? 'lank') === 'lank')
    for (const [pts, w] of [[[[0.12, 0.08], [0.26, 0.18], [0.3, 0.32]], 0.03], [[[0.02, 0.08], [0.16, 0.2], [0.2, 0.36]], 0.025], [[[0.2, 0.06], [0.32, 0.16], [0.36, 0.26]], 0.022]]) thin(pts, w, P.hair, 0.5, 0.6);
  if (ps.beard) {                                                 // a sparse grey goatee and moustache
    paint({ ...hairPaint, bone: F.jaw, shade: { mode: 'soft', at: 0.2 }, points: H([[0.24, 0.98], [0.36, 0.97], [0.43, 0.93], [0.45, 1.02], [0.4, 1.16], [0.32, 1.2], [0.26, 1.1]]) });
    if (!notan) thin([[0.37, 0.77], [0.42, 0.765], [0.47, 0.775]], 0.02, P.hair, 0.6, 0.6);
  }
  if (ps.cap === 'peci')                                          // a black velvet cap, a lit rim on its top
    paint({ bone: hb, points: H([[-0.46, 0.22], [-0.47, -0.08], [-0.2, -0.16], [0.12, -0.17], [0.33, -0.1], [0.36, 0.17], [0.0, 0.12]]), color: P.cap, shade: { mode: 'soft', at: 0.2 },
      light: { amount: 0.4 }, round: 0.7, texture: { amount: 0.6 }, strokes: { flow: 'axis', contrast: 0.4 }, edge: { rough: 0.8 }, receive: 0.7 });
}

// Place the bones for a pose (absolute angles, as POSES; the persona's posture is added) plus o.hip
// = [dx, dy] in head units (dy > 0 crouches: the knees bend, the feet stay planted by two-bone IK),
// o.wrist/o.wristF (hand turn), o.breath (kit/breath.js), o.shrug, o.headTurn, o.face (an EXPR name
// or controls), o.handN/o.handF ({ curl, spread, thumb }). A skirt is fitted
// over the knees. Returns where things went: the near grip, maps of the hands, head, chest; the hip.
export function poseHuman(man, pose0, o = {}) {
  const { J, B } = man, u = J.u, f = J.face, R = man.pose, S = man.S ?? HUMAN, pose = posture(pose0, man.persona ?? {});
  const hipOff = o.hip ?? [0, 0], br = o.breath;
  const dA = (a, b) => (a - b) * f;                  // a change of an 'up' angle as a screen rotation
  const root = o.root ?? [0, 0], ft = o.feet ?? {};
  // where each ankle stands: its rest place, or moved by o.feet (px, world; a step, a float)
  const ankle = { legN: [J.legN[2][0] + (ft.N?.[0] ?? 0), J.legN[2][1] + (ft.N?.[1] ?? 0)], legF: [J.legF[2][0] + (ft.F?.[0] ?? 0), J.legF[2][1] + (ft.F?.[1] ?? 0)] };
  const hip = [J.hip[0] + hipOff[0] * u * f + root[0], J.hip[1] + hipOff[1] * u + root[1]];
  let pelM = place(B.pelvis, J.hip, hip, dA(pose.spine[0], R.spine[0]));
  // a hip pushed out of the legs' reach is lowered until both planted feet reach (never a slide)
  let drop = 0;
  for (const k of ['legN', 'legF']) {
    const [h0, k0, a00] = J[k], a0 = ankle[k], H = pelM(h0), Lm = (dist(h0, k0) + dist(k0, a00)) * 0.999;
    const dx = a0[0] - H[0], dy = a0[1] - H[1];
    if (Math.hypot(dx, dy) > Lm && Math.abs(dx) < Lm) drop = Math.max(drop, dy - Math.sqrt(Lm * Lm - dx * dx));
  }
  if (drop > 0) { hip[1] += drop; pelM = place(B.pelvis, J.hip, hip, dA(pose.spine[0], R.spine[0])); }
  // the chest is rigid from the waist to the neck's base: its rotation is that of the whole run
  const v = (sp) => { const a = up(sp[1], f), b = up(sp[2], f); return Math.atan2(a[1] * S.spine[1] + b[1] * S.spine[2], a[0] * S.spine[1] + b[0] * S.spine[2]); };
  const waist = pelM(J.waist), cs = br ? br.chest : 1;
  const chM = place(B.chest, J.waist, waist, v(pose.spine) - v(R.spine), cs, 1);
  const lift = (br ? br.lift * u : 0) + (o.shrug ?? 0) * u, hl = br ? br.head * u : 0;
  const nb = chM(J.neckBase);
  const nkM = place(B.neck, J.neckBase, [nb[0], nb[1] - hl * 0.5], dA(pose.neck, R.neck));
  const hbP = nkM(J.headBase);
  const hdM = place(B.head, J.headBase, [hbP[0], hbP[1] - hl * 0.5], dA(pose.head, R.head) + (o.headTurn ?? 0));
  // the face: an expression is a pose of the face's bones (EXPR), in head coordinates
  if (man.H) {
    const e = exprOf(o.face ?? 'calm'), H = man.H, hr = B.head.rot, at = (a, b) => H([[a, b]])[0];
    const hinge = at(-0.02, 0.66), jM = place(B.jaw, hinge, hdM(hinge), hr + f * e.jaw);
    const c1 = at(0.37 - 0.014 * Math.abs(e.smile), 0.815 - (e.smile > 0 ? 0.034 : 0.022) * e.smile), hc = hdM(c1), jc = jM(c1);
    place(B.corner, at(0.37, 0.815), [(hc[0] + jc[0]) / 2, (hc[1] + jc[1]) / 2], hr);
    place(B.lid, at(0.34, 0.47), hdM(at(0.34, 0.47 + (e.lid < 0 ? 0.016 : 0.046) * e.lid)), hr);
    place(B.brow, at(0.3, 0.385), hdM(at(0.3, 0.385 - 0.045 * e.brow)), hr - f * 0.35 * e.tilt);
    place(B.iris, at(0.37, 0.495), hdM(at(0.37 + 0.01 * e.gaze[0], 0.495 + 0.008 * e.gaze[1])), hr);
  }
  const arm = (k, ua, fa, hd, a, wrist = 0) => {
    const [s0, e0, w0] = J[k], sh = chM(s0);
    const uaM = place(ua, s0, [sh[0], sh[1] - lift], -dA(a[0], R[k][0]));
    const faM = place(fa, e0, uaM(e0), -dA(a[1], R[k][1]));
    return place(hd, w0, faM(w0), -dA(a[1], R[k][1]) + wrist * f);
  };
  const hN = arm('armN', B.uaN, B.faN, B.hN, pose.armN, o.wrist ?? 0);
  const hF = arm('armF', B.uaF, B.faF, B.hF, pose.armF, o.wristF ?? 0);
  // the hands: curl 0 open .. 1 a fist, spread (fingers fanned), thumb 0 out .. 1 across the palm
  const poseHand = (hk, hm, hp = {}) => {
    const hr = hk.palm.rot, c = hp.curl ?? 0.35, sp = hp.spread ?? 0, th = hp.thumb ?? 0.3;
    for (const F of hk.fingers) {
      const a1 = hr + f * (c * 1.35 * F.cf + sp * F.spread), pm = place(F.prox, F.K, hm(F.K), a1);
      place(F.dist, F.M, pm(F.M), a1 + f * c * 1.6 * F.cf);
    }
    const T = hk.thumb, b1 = hr + f * th * 0.9, tm = place(T.prox, T.K, hm(T.K), b1);
    place(T.dist, T.M, tm(T.M), b1 + f * th * 0.7);
  };
  if (man.hands) { poseHand(man.hands.N, hN, o.handN); poseHand(man.hands.F, hF, o.handF); }
  // legs: two-bone IK from the moved hip joints to the planted ankles
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  const rots = [], knees = [];
  for (const [k, th, shb, fb, fk] of [['legN', B.thN, B.shN, B.ftN, ft.N], ['legF', B.thF, B.shF, B.ftF, ft.F]]) {
    const [h0, k0, a00] = J[k], a0 = ankle[k], H = pelM(h0), L1 = dist(h0, k0), L2 = dist(k0, a00);
    const d = Math.min(dist(H, a0), (L1 + L2) * 0.9995), base = ang(H, a0);
    const ca = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), al = Math.acos(ca);
    // a knee only ever bends forward (toward the face), whatever the build pose
    const side = f;
    const th0 = base - al * side, kn = [H[0] + Math.cos(th0) * L1, H[1] + Math.sin(th0) * L1];
    const end = [H[0] + Math.cos(base) * d, H[1] + Math.sin(base) * d];             // the ankle the leg can reach
    const rT = ang(H, kn) - ang(h0, k0), rS = ang(kn, end) - ang(k0, a00);
    place(th, h0, H, rT); place(shb, k0, kn, rS); place(fb, a00, end, (fk?.[2] ?? 0) * f); rots.push(rT); knees.push(kn);
  }
  // the skirt turns with the thighs and is widened (both ways) so it always covers the knees; a
  // crouch bunches it up so the hem stays off the ground
  if (man.skirt) {
    const sk = man.skirt, rr = (rots[0] + rots[1]) / 2, c = Math.cos(-rr), s = Math.sin(-rr);
    const q = knees.map((kn) => J.hip[0] + c * (kn[0] - hip[0]) - s * (kn[1] - hip[1]));   // knee x in the skirt's frame
    const lo = Math.min(sk.back * f, ...q.map((x) => x * f - sk.margin)), hi = Math.max(sk.front * f, ...q.map((x) => x * f + sk.margin));
    const sx = (hi - lo) / ((sk.front - sk.back) * f), B0 = lo * f;
    const sy = Math.min(1, (J.ground - 0.15 * u - hip[1]) / Math.max(1, sk.hemY - J.hip[1]));
    const cr = Math.cos(rr), sr = Math.sin(rr), dx0 = B0 - J.hip[0];
    place(B.skirt, [sk.back, J.hip[1]], [hip[0] + cr * dx0, hip[1] + sr * dx0], rr, sx, sy);
  }
  return { grip: hN(man.hand), hand: hN, handF: hF, head: hdM, chest: chM, hip, knees, ankle };
}
export const poseMan = poseHuman;

// IK for acting: the far arm's angles that put its knuckles on a point of the head (default the
// lips, `gap` head units in front of them) in a given pose. Grid search, then refine; the elbow
// stays below the shoulder (a protective arm, not a wave). Returns [upper, fore] for pose.armF.
export function reachMouth(man, pose, o = {}) {
  const u = man.J.u, f = man.J.face, gap = (o.gap ?? 0.03) * u;
  const err = (a) => {
    const r = poseHuman(man, { ...pose, armF: a }, o), m = o.to === 'sternum' ? r.chest(man.sternum) : r.head(man.mouth), k = r.handF(man.knuckF);
    return Math.hypot(k[0] - (m[0] + f * gap), k[1] - m[1]) + (a[0] > 1.5 ? (a[0] - 1.5) * u : 0);
  };
  let best = [pose.armF[0], pose.armF[1]], be = err(best);
  for (let a0 = -0.6; a0 <= 1.6; a0 += 0.1) for (let a1 = 1.2; a1 <= 4.2; a1 += 0.1) { const e = err([a0, a1]); if (e < be) { be = e; best = [a0, a1]; } }
  for (let st = 0.05; st > 0.004; st /= 2) for (const d of [[st, 0], [-st, 0], [0, st], [0, -st]]) { const c = [best[0] + d[0], best[1] + d[1]], e = err(c); if (e < be) { be = e; best = c; } }
  best.err = be; return best;
}

// IK for interaction: the arm angles that put a hand on a point of the picture (a shoulder, a door,
// a child's head) in a given pose. o.arm: 'N' (near, the grip) or 'F' (far, the knuckles); the rest
// of o is poseHuman's (hip, root, feet). Returns [upper, fore] for pose.armN / pose.armF, with
// .err (px left when the point is out of reach: the arm then points at it, fully stretched).
export function reach(man, pose, target, o = {}) {
  const k = o.arm === 'F' ? 'armF' : 'armN';
  const err = (a) => { const r = poseHuman(man, { ...pose, [k]: a }, o), h = k === 'armF' ? r.handF(man.knuckF) : r.grip; return Math.hypot(h[0] - target[0], h[1] - target[1]); };
  let best = [pose[k][0], pose[k][1]], be = err(best);
  for (let a0 = -1.2; a0 <= 3.0; a0 += 0.15) for (let a1 = a0 - 0.1; a1 <= a0 + 2.6; a1 += 0.15) { const e = err([a0, a1]); if (e < be) { be = e; best = [a0, a1]; } }   // an elbow only folds forward
  for (let st = 0.08; st > 0.003; st /= 2) for (let i = 0; i < 4; i++) for (const d of [[st, 0], [-st, 0], [0, st], [0, -st]]) {
    const c = [best[0] + d[0], best[1] + d[1]]; if (c[1] < c[0] - 0.1) continue; const e = err(c); if (e < be) { be = e; best = c; } }
  best.err = be; return best;
}
// Where a figure looks: the head's extra turn and the iris for a point of the picture (the eyes go
// most of the way, the head a part of it: `head` 0..1). -> { headTurn, gaze } for poseHuman
export function lookAt(man, target, o = {}) {
  const f = man.J.face, eye = o.from ?? man.J.headBase, a = Math.atan2(target[1] - eye[1], (target[0] - eye[0]) * f);   // 0 = straight ahead, + = down
  const c = Math.max(-1.1, Math.min(1.1, a));
  return { headTurn: c * (o.head ?? 0.45) * f, gaze: [0.6, Math.max(-1, Math.min(1, c * 1.6))] };
}
