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
export function lengths(ps) { const k = ((ps.heads ?? 8.5) - 1) / 7.5, S = {}; for (const key in HUMAN) S[key] = Array.isArray(HUMAN[key]) ? HUMAN[key].map((v) => v * k) : HUMAN[key] * k; return S; }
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
// human(pic, x, y, h, { persona, P (the scene's paints), pose, face, expr: 'fear' | 'calm', notan })
// -> { J, B (bones), hand (near grip), mouth, knuckF, sternum, persona, S, skirt }
export function human(pic, x, y, h, o = {}) {
  const ps = personaOf(o.persona), heads = ps.heads ?? 8.5, S = lengths(ps);
  const pose = posture(o.pose ?? POSES.wary, ps);
  const J = skeleton(x, y, h, pose, o.face ?? 1, S, heads), u = J.u, f = J.face;
  const P = { veil: '#57584e', veilShade: '#2a2c26', cap: '#0d0c0c', ...o.P, ...(ps.paint ?? {}) };
  const kk = (heads - 1) / 7.5, g = (ps.build ?? 1) * (0.55 + 0.45 * kk), fear = (o.expr ?? 'fear') === 'fear';
  const paint = painter(pic, o), R = rng(pic.seed, 'human', x, y);
  const far = (c) => toHex(mix(c, '#05080a', 0.35));
  const skin = (c = P.skin) => ({ color: c, shade: { mode: 'soft', at: 0.05, soft: 0.6, color: P.skinShade }, round: 0.9, family: { shadeCool: 0.15 },
    texture: { amount: 0.4 }, strokes: { flow: 'axis', contrast: 0.25, accent: 0.03 }, edge: { rough: 0.7, pool: 0.5 }, receive: 0.8 });
  const cloth = (c, sh) => ({ color: c, shade: { mode: 'soft', at: 0.1, soft: 0.6, color: sh }, round: 0.85, texture: { amount: 0.9 },
    strokes: { flow: 'axis', contrast: 0.6 }, edge: { rough: 1.1, pool: 0.5 }, receive: 0.85 });
  const r = (k) => k * u;
  const B = {}; for (const k of ['pelvis', 'skirt', 'chest', 'neck', 'head', 'uaN', 'faN', 'hN', 'uaF', 'faF', 'hF', 'thN', 'shN', 'ftN', 'thF', 'shF', 'ftF']) B[k] = pic.bone({});
  const hb = B.head;
  const torsoW = { bones: [B.pelvis, B.chest], weight: (px, py) => sstep(J.waist[1] + 0.35 * u, J.waist[1] - 0.45 * u, py) };
  const legSkin = { N: limbSkin(J.legN, [B.pelvis, B.thN, B.shN], 0.3 * u * kk, 0.35 * u * kk), F: limbSkin(J.legF, [B.pelvis, B.thF, B.shF], 0.3 * u * kk, 0.35 * u * kk) };
  const armSkin = { N: limbSkin(J.armN, [B.chest, B.uaN, B.faN], 0.22 * u * kk, 0.28 * u * kk), F: limbSkin(J.armF, [B.chest, B.uaF, B.faF], 0.22 * u * kk, 0.28 * u * kk) };
  const top = ps.top ?? {}, bot = ps.bottom ?? { kind: 'sarong', hem: 0.38 };
  const skirtish = bot.kind === 'sarong' || bot.kind === 'skirt';
  // a fist: a squarish knot with the thumb over it
  const fist = (w, dir, c, bone) => {
    const a = Math.atan2(dir[1], dir[0]), pts = SH.blob(w[0] + Math.cos(a) * r(0.14), w[1] + Math.sin(a) * r(0.14), r(0.17 * g), r(0.13 * g), { seed: R() * 1e6, n: 8, irregular: 0.14, rot: a });
    paint({ points: pts, ...skin(c), bone });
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
    fist(L[2], [L[2][0] - L[1][0], L[2][1] - L[1][1]], c, B['h' + side]);
  };
  // a leg: one skinned tube from the hip joint to the ankle, the foot, the trouser leg over it
  const leg = (side, c, tc, tsh) => {
    const L = J['leg' + side], sk = legSkin[side];
    paint({ points: limbOutline(L, LEG, f, { u, g }).poly, ...skin(c), strokes: false, skin: sk });
    foot(L[2], c, B['ft' + side]);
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
  headProfile(pic, paint, H, hb, P, skin, { ps, fear, notan: o.notan, u });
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
  const wN = J.armN[2], hand = [wN[0] + f * r(0.12), wN[1] + r(0.05)];
  // rest points for acting: the lips, the far knuckles (hand-to-mouth), the sternum
  const [, eF, wF] = J.armF, dF = [wF[0] - eF[0], wF[1] - eF[1]], lF = Math.hypot(dF[0], dF[1]);
  const mouth = H([[0.47, 0.85]])[0], knuckF = [wF[0] + (dF[0] / lF) * r(0.28), wF[1] + (dF[1] / lF) * r(0.28)];
  const sternum = torso.pointAt(0.72, f > 0 ? 1.15 : -1.15).slice(0, 2);
  return { J, B, hb, hand, mouth, knuckF, sternum, neck: J.headBase, pose, h, persona: ps, S, skirt };
}
// the man of the horror film: the villager persona
export const man = (pic, x, y, h, o = {}) => human(pic, x, y, h, { persona: 'villager', ...o });

// head coordinates (x forward from the skull's middle, y down from the crown, in heads) -> world
function headFrame(J) {
  const u = J.u, f = J.face, c = Math.cos(J.headTilt), s = Math.sin(J.headTilt);
  return (pts) => pts.map(([a, b]) => { const X = (a - 0.02) * f * u, Y = (b - 0.86) * u; return [J.headBase[0] + X * c - Y * s, J.headBase[1] + X * s + Y * c]; });
}

// The head in profile, built like a drawing: Loomis thirds (crown 0, hairline .14, brow .42, nose
// base .71, chin ~1.05), lit from below by a lamp (the undersides are the lit planes). The persona
// changes the nose, the gaunt planes (soft), age lines, hair, cap and beard; expr the eye and mouth.
function headProfile(pic, paint, H, hb, P, skin, { ps, fear, notan, u }) {
  const nose = ps.nose ?? 1, nz = (pts) => pts.map(([a, b]) => (a > 0.4 && b > 0.56 && b < 0.74 ? [0.4 + (a - 0.4) * nose, b] : [a, b]));
  const thin = (pts, w, color, recv = 0.5, soft = 0.8) => pic.shape({ points: SH.ribbon(H(pts), (t) => w * u * Math.sin(Math.PI * t) + 0.5, { cap: { start: 'point', end: 'point' } }),
    bone: hb, color, shade: null, round: 0, texture: { amount: 0.2 }, strokes: false, edge: { rough: 0.4, inner: 2, soft }, receive: recv });
  const plane = (pts, color, soft, recv = 0.5) => pic.shape({ points: H(pts), bone: hb, color, shade: null, round: 0, texture: { amount: 0.25 }, strokes: false,
    edge: { soft, rough: 0.5, inner: 4 }, receive: recv });
  const head = { ...skin(), bone: hb, strokes: { flow: 'axis', contrast: 0.15, accent: 0.02, size: 3.5 }, texture: { amount: 0.2, angle: 1.4 }, round: 1 };
  // the jaw: dropped open in fear, closed when calm
  const jaw = fear ? [[0.44, 0.715], [0.455, 0.78], [0.43, 0.81], [0.4, 0.83], [0.42, 0.9], [0.42, 0.93], [0.38, 0.97], [0.41, 1.02], [0.36, 1.07], [0.2, 1.06]]
    : [[0.44, 0.715], [0.455, 0.77], [0.44, 0.8], [0.445, 0.84], [0.43, 0.88], [0.41, 0.93], [0.37, 0.98], [0.3, 1.0], [0.18, 0.99]];
  paint({ ...head, points: H(nz([[0.0, 0.0], [0.26, 0.06], [0.37, 0.2], [0.42, 0.37], [0.39, 0.45], [0.46, 0.55], [0.555, 0.665], [0.5, 0.7], ...jaw,
    [0.06, 0.96], [-0.04, 0.88], [-0.2, 0.86], [-0.34, 0.78], [-0.5, 0.52], [-0.44, 0.2], [-0.22, 0.03]])) });
  if (!notan) {
    const sk = (k) => toHex(mix(P.skin, P.skinShade, k)), lit = (k) => toHex(mix(P.skin, P.skinLit, k)), soft = ps.soft ? 0.55 : 1, age = ps.age ?? 0;
    // dark planes: forehead top, temple, socket, the hollow cheek (gaunt faces only)
    plane([[0.0, 0.02], [0.26, 0.07], [0.36, 0.2], [0.3, 0.28], [0.1, 0.26], [-0.1, 0.2]], sk(0.55 * soft), 9, 0.3);
    plane([[0.1, 0.36], [0.24, 0.38], [0.26, 0.5], [0.16, 0.56], [0.06, 0.5]], sk(0.45 * soft), 7, 0.35);
    plane([[0.24, 0.42], [0.36, 0.43], [0.4, 0.47], [0.38, 0.53], [0.28, 0.54], [0.22, 0.49]], sk(0.75 * soft), 3, 0.25);
    if (!ps.soft) { plane([[0.08, 0.65], [0.3, 0.645], [0.36, 0.72], [0.33, 0.85], [0.18, 0.88], [0.06, 0.78]], sk(0.72), 6, 0.25); thin([[0.26, 0.53], [0.32, 0.55], [0.38, 0.535]], 0.02, sk(0.65), 0.3, 2); }
    // lit planes: under the brow, the cheekbone's underside, under the nose, lips, chin and jaw
    plane([[0.3, 0.405], [0.41, 0.4], [0.4, 0.44], [0.32, 0.44]], lit(0.5), 2, 0.7);
    plane([[0.1, 0.595], [0.34, 0.595], [0.41, 0.635], [0.18, 0.648]], lit(0.5), 5, 0.6);
    plane(nz([[0.44, 0.685], [0.54, 0.672], [0.5, 0.7], [0.44, 0.71]]), lit(0.75), 1.5, 0.9);
    plane(fear ? [[0.38, 0.9], [0.42, 0.9], [0.42, 0.935], [0.38, 0.94]] : [[0.36, 0.86], [0.42, 0.86], [0.42, 0.9], [0.36, 0.9]], lit(0.55), 1.5, 0.9);
    plane(fear ? [[0.16, 1.03], [0.34, 1.04], [0.4, 1.02], [0.36, 1.07], [0.2, 1.065]] : [[0.16, 0.96], [0.32, 0.97], [0.38, 0.95], [0.3, 1.0], [0.18, 0.99]], lit(0.8), 2, 1);
    // the eye: in fear wide open, the white showing above the iris; calm, the lid half over it
    plane([[0.29, 0.468], [0.35, 0.462], [0.385, 0.48], [0.39, 0.5], [0.37, 0.518], [0.3, 0.512]], '#a89e8a', 0.8, 0.4);
    plane([[0.358, 0.49], [0.382, 0.492], [0.385, 0.508], [0.36, 0.512]], '#140e0c', 0.5, 0);
    if (!fear) plane([[0.28, 0.462], [0.35, 0.455], [0.395, 0.478], [0.39, 0.49], [0.34, 0.482], [0.29, 0.484]], sk(0.35), 0.6, 0.4);
    thin(fear ? [[0.28, 0.466], [0.34, 0.456], [0.39, 0.478]] : [[0.28, 0.478], [0.34, 0.474], [0.395, 0.49]], 0.011, '#1a1110', 0.2);
    thin([[0.3, 0.513], [0.36, 0.52], [0.38, 0.51]], 0.008, lit(0.3), 0.6);
    thin(fear ? [[0.2, 0.39], [0.3, 0.355], [0.41, 0.375]] : [[0.2, 0.4], [0.3, 0.385], [0.41, 0.405]], 0.022, ps.hair === 'bald' ? P.hair : P.hair ?? '#141110', 0.4);
    if (fear && !ps.soft) thin([[0.1, 0.33], [0.24, 0.3], [0.34, 0.31]], 0.008, sk(0.6), 0.3);
    if (age) {                                                    // age: forehead lines, a deep fold, a sunken cheek
      thin([[0.06, 0.24], [0.2, 0.21], [0.32, 0.24]], 0.008, sk(0.6), 0.3); thin([[0.08, 0.3], [0.22, 0.27], [0.33, 0.3]], 0.007, sk(0.6), 0.3);
      thin([[0.3, 0.56], [0.27, 0.62], [0.3, 0.66]], 0.01, sk(0.6), 0.3);
    }
    // nose wing, nostril, the fold from nose to mouth, the mouth and its lips
    thin(nz([[0.44, 0.64], [0.425, 0.675], [0.45, 0.705]]), 0.014, sk(0.7), 0.3);
    plane(nz([[0.455, 0.695], [0.48, 0.693], [0.47, 0.705]]), '#1d1210', 0.6, 0);
    thin([[0.43, 0.7], [0.37, 0.76], [0.35, 0.84], [0.36, 0.9]], 0.018 * (ps.soft ? 0.5 : 1) + 0.01 * age, sk(0.7), 0.3, 2);
    if (fear) {
      plane([[0.44, 0.805], [0.4, 0.815], [0.355, 0.85], [0.37, 0.885], [0.42, 0.895], [0.43, 0.88]], '#180c0b', 1, 0);
      thin([[0.36, 0.83], [0.41, 0.8], [0.455, 0.785]], 0.014, toHex(mix(P.skin, '#6a2c26', 0.45)), 0.5);
      thin([[0.37, 0.895], [0.41, 0.9], [0.43, 0.893]], 0.013, toHex(mix(P.skinLit, '#7a3a30', 0.35)), 0.8);
    } else {
      thin([[0.38, 0.8], [0.42, 0.795], [0.45, 0.785]], 0.016, toHex(mix(P.skin, '#6a2c26', 0.45)), 0.5);
      thin([[0.37, 0.81], [0.41, 0.812], [0.445, 0.805]], 0.006, '#2a1614', 0.2);
      thin([[0.38, 0.825], [0.41, 0.835], [0.435, 0.825]], 0.014, toHex(mix(P.skinLit, '#7a3a30', 0.35)), 0.8);
    }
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
    paint({ ...hairPaint, shade: { mode: 'soft', at: 0.2 }, points: H([[0.24, 0.98], [0.36, 0.97], [0.43, 0.93], [0.45, 1.02], [0.4, 1.16], [0.32, 1.2], [0.26, 1.1]]) });
    if (!notan) thin([[0.37, 0.77], [0.42, 0.765], [0.47, 0.775]], 0.02, P.hair, 0.6, 0.6);
  }
  if (ps.cap === 'peci')                                          // a black velvet cap, a lit rim on its top
    paint({ bone: hb, points: H([[-0.46, 0.22], [-0.47, -0.08], [-0.2, -0.16], [0.12, -0.17], [0.33, -0.1], [0.36, 0.17], [0.0, 0.12]]), color: P.cap, shade: { mode: 'soft', at: 0.2 },
      light: { amount: 0.4 }, round: 0.7, texture: { amount: 0.6 }, strokes: { flow: 'axis', contrast: 0.4 }, edge: { rough: 0.8 }, receive: 0.7 });
}

// Place the bones for a pose (absolute angles, as POSES; the persona's posture is added) plus o.hip
// = [dx, dy] in head units (dy > 0 crouches: the knees bend, the feet stay planted by two-bone IK),
// o.wrist/o.wristF (hand turn), o.breath (kit/breath.js), o.shrug, o.headTurn. A skirt is fitted
// over the knees. Returns where things went: the near grip, maps of the hands, head, chest; the hip.
export function poseHuman(man, pose0, o = {}) {
  const { J, B } = man, u = J.u, f = J.face, R = man.pose, S = man.S ?? HUMAN, pose = posture(pose0, man.persona ?? {});
  const hipOff = o.hip ?? [0, 0], br = o.breath;
  const dA = (a, b) => (a - b) * f;                  // a change of an 'up' angle as a screen rotation
  const hip = [J.hip[0] + hipOff[0] * u * f, J.hip[1] + hipOff[1] * u];
  let pelM = place(B.pelvis, J.hip, hip, dA(pose.spine[0], R.spine[0]));
  // a hip pushed out of the legs' reach is lowered until both planted feet reach (never a slide)
  let drop = 0;
  for (const k of ['legN', 'legF']) {
    const [h0, k0, a0] = J[k], H = pelM(h0), Lm = (dist(h0, k0) + dist(k0, a0)) * 0.999;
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
  const arm = (k, ua, fa, hd, a, wrist = 0) => {
    const [s0, e0, w0] = J[k], sh = chM(s0);
    const uaM = place(ua, s0, [sh[0], sh[1] - lift], -dA(a[0], R[k][0]));
    const faM = place(fa, e0, uaM(e0), -dA(a[1], R[k][1]));
    return place(hd, w0, faM(w0), -dA(a[1], R[k][1]) + wrist * f);
  };
  const hN = arm('armN', B.uaN, B.faN, B.hN, pose.armN, o.wrist ?? 0);
  const hF = arm('armF', B.uaF, B.faF, B.hF, pose.armF, o.wristF ?? 0);
  // legs: two-bone IK from the moved hip joints to the planted ankles
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  const rots = [], knees = [];
  for (const [k, th, shb] of [['legN', B.thN, B.shN], ['legF', B.thF, B.shF]]) {
    const [h0, k0, a0] = J[k], H = pelM(h0), L1 = dist(h0, k0), L2 = dist(k0, a0);
    const d = Math.min(dist(H, a0), (L1 + L2) * 0.9995), base = ang(H, a0);
    const ca = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), al = Math.acos(ca);
    // a knee only ever bends forward (toward the face), whatever the build pose
    const side = f;
    const th0 = base - al * side, kn = [H[0] + Math.cos(th0) * L1, H[1] + Math.sin(th0) * L1];
    const rT = ang(H, kn) - ang(h0, k0), rS = ang(kn, a0) - ang(k0, a0);
    place(th, h0, H, rT); place(shb, k0, kn, rS); rots.push(rT); knees.push(kn);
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
  return { grip: hN(man.hand), hand: hN, handF: hF, head: hdM, chest: chM, hip, knees };
}
export const poseMan = poseHuman;

// IK for acting: the far arm's angles that put its knuckles on a point of the head (default the
// lips, `gap` head units in front of them) in a given pose. Grid search, then refine; the elbow
// stays below the shoulder (a protective arm, not a wave). Returns [upper, fore] for pose.armF.
export function reachMouth(man, pose, o = {}) {
  const u = man.J.u, f = man.J.face, gap = (o.gap ?? 0.12) * u;
  const err = (a) => {
    const r = poseHuman(man, { ...pose, armF: a }, o), m = o.to === 'sternum' ? r.chest(man.sternum) : r.head(man.mouth), k = r.handF(man.knuckF);
    return Math.hypot(k[0] - (m[0] + f * gap), k[1] - m[1]) + (a[0] > 1.5 ? (a[0] - 1.5) * u : 0);
  };
  let best = [pose.armF[0], pose.armF[1]], be = err(best);
  for (let a0 = -0.6; a0 <= 1.6; a0 += 0.1) for (let a1 = 1.2; a1 <= 4.2; a1 += 0.1) { const e = err([a0, a1]); if (e < be) { be = e; best = [a0, a1]; } }
  for (let st = 0.05; st > 0.004; st /= 2) for (const d of [[st, 0], [-st, 0], [0, st], [0, -st]]) { const c = [best[0] + d[0], best[1] + d[1]], e = err(c); if (e < be) { be = e; best = c; } }
  best.err = be; return best;
}
