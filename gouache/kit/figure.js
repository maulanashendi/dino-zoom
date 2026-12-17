// Figures built from a skeleton, the way dino-zoom builds its animals (src/kit/beast.js:
// tube, limb, spineRig), re-made for opaque gouache shapes:
//   1. a skeleton of joints posed by ANGLES on a line of action (forward kinematics), in head units
//   2. each body part a TUBE through its joints: per joint a radius on each side, so a back and a
//      belly, a calf and a shin differ. The tube is the silhouette AND a map of the body:
//      pointAt(t, v) puts ties, folds and colour zones on the form, never by eye
//   3. the same joints are the bones' pivots, so the figure bends where it is jointed
//   4. faces are value shapes on planes (brow, socket, cheekbone, hollow, jaw), not emoji blobs
//   5. o.notan paints every shape flat dark: the silhouette check before any colour
import { rng } from '../engine/hash.js';
import * as SH from '../engine/shapes.js';
import { mix } from '../engine/color.js';
import { pivot } from './rig.js';
import { place } from './motion.js';

const lerp = (a, b, t) => a + (b - a) * t;
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
const toHex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');

// A tube through joints [x, y, rLeft, rRight?] (left = left of the direction of travel on screen).
// Returns a raw closed outline (round caps unless o.capStart/o.capEnd === false) and the body map.
export function tube(J, o = {}) {
  const step = o.step ?? 4, n = J.length, at = (i) => J[Math.max(0, Math.min(n - 1, i))];
  const mid = [], rl = [], rr = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const m = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < m; k++) {
      const t = k / m, s = t * t * (3 - 2 * t);       // radii ease between joints: no overshoot
      mid.push([cr(p0[0], p1[0], p2[0], p3[0], t), cr(p0[1], p1[1], p2[1], p3[1], t)]);
      rl.push(lerp(p1[2], p2[2], s)); rr.push(lerp(p1[3] ?? p1[2], p2[3] ?? p2[2], s));
    }
  }
  const L = J[n - 1]; mid.push([L[0], L[1]]); rl.push(L[2]); rr.push(L[3] ?? L[2]);
  const m = mid.length, tan = [], left = [], right = [];
  for (let i = 0; i < m; i++) {
    const a = mid[Math.max(0, i - 1)], b = mid[Math.min(m - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    tan.push([tx, ty]);
    left.push([mid[i][0] + ty * rl[i], mid[i][1] - tx * rl[i]]);
    right.push([mid[i][0] - ty * rr[i], mid[i][1] + tx * rr[i]]);
  }
  const cap = (i, sgn) => {
    const [tx, ty] = tan[i], r = (rl[i] + rr[i]) / 2, k = o.capK ?? 0.85;
    const c = [mid[i][0] + ty * (rl[i] - r), mid[i][1] - tx * (rl[i] - r)], out = [];
    for (let j = 1; j < 6; j++) {
      const a = (j / 6) * Math.PI;
      out.push([c[0] + sgn * (ty * Math.cos(a) * r + tx * Math.sin(a) * r * k), c[1] + sgn * (-tx * Math.cos(a) * r + ty * Math.sin(a) * r * k)]);
    }
    return out;
  };
  const poly = [...left, ...(o.capEnd === false ? [] : cap(m - 1, 1)), ...right.slice().reverse(), ...(o.capStart === false ? [] : cap(0, -1))];
  poly.raw = true;
  // t along 0..1, v across: -1 = the left edge, +1 = the right edge
  const pointAt = (t, v = 0) => {
    const f = Math.max(0, Math.min(1, t)) * (m - 1), i = Math.min(m - 2, Math.floor(f)), u = f - i;
    const x = lerp(mid[i][0], mid[i + 1][0], u), y = lerp(mid[i][1], mid[i + 1][1], u);
    const tx = lerp(tan[i][0], tan[i + 1][0], u), ty = lerp(tan[i][1], tan[i + 1][1], u);
    const r = v < 0 ? lerp(rl[i], rl[i + 1], u) * -v : lerp(rr[i], rr[i + 1], u) * v, sg = v < 0 ? 1 : -1;
    return [x + ty * r * sg, y - tx * r * sg, Math.atan2(ty, tx)];
  };
  return { poly, mid, left, right, pointAt };
}

// The painter of one figure: shared defaults (a broken line in the shade family, cast shadows),
// and the notan switch that paints everything flat dark to judge the silhouette.
function painter(pic, o) {
  const notan = !!o.notan;
  return (s) => pic.shape(notan
    ? { points: s.points, bone: s.bone, bones: s.bones, weight: s.weight, color: '#0b0b0c', shade: null, texture: null, strokes: false, receive: 0, edge: { rough: 0.8 } }
    : { cast: true, line: s.noLine ? undefined : { width: o.line ?? 1.2 }, ...s });
}

// ------------------------------------------------------------------ the human skeleton
// Lengths in head units (u = head height). A gaunt adult of 8.5 heads.
export const HUMAN = { spine: [1.05, 1.25, 0.72], neck: 0.3, upperArm: 1.5, foreArm: 1.3, thigh: 2.05, shin: 2.0, foot: 0.95, ankleH: 0.2 };

// Poses are absolute angles (radians). Spine/neck: 0 = straight up, + = leaning toward the face.
// Limbs: 0 = straight down, + = swung toward the face (pi/2 = pointing forward). head: tilt.
export const POSES = {
  // frozen in fear: weight back on the far leg, chest caved, head pushed forward to see,
  // the lantern held out at arm's length, the other hand clutched at the chest
  recoil: { spine: [-0.16, -0.04, 0.42], neck: 0.85, head: 0.24, armN: [0.5, 1.62], armF: [0.15, 2.2], legN: [0.22, -0.02], legF: [-0.3, -0.2] },
  // wary: the build pose of the acting rig, in the middle of the range it will act in (every limb
  // a moderate turn away from any pose): a stoop, the lantern held low in front, the far arm loose
  wary: { spine: [-0.06, 0.04, 0.36], neck: 0.7, head: 0.12, armN: [0.3, 0.9], armF: [0.1, 0.9], legN: [0.16, -0.02], legF: [-0.22, -0.14] },
};

const down = (a, f) => [Math.sin(a) * f, Math.cos(a)];
const up = (a, f) => [Math.sin(a) * f, -Math.cos(a)];
const go = (p, d, len) => [p[0] + d[0] * len, p[1] + d[1] * len];

// joints of a posed human, feet on the ground at (x, y); face = +1 looks right, -1 left
export function skeleton(x, y, h, pose, face = 1, S = HUMAN) {
  const u = h / 8.5, P = pose;
  const hip = [0, 0];
  const waist = go(hip, up(P.spine[0], face), S.spine[0] * u);
  const chest = go(waist, up(P.spine[1], face), S.spine[1] * u);
  const neckBase = go(chest, up(P.spine[2], face), S.spine[2] * u);
  const headBase = go(neckBase, up(P.neck, face), S.neck * u);
  const shoulder = go(neckBase, [-0.12 * face, 0.32], u);
  const arm = (a) => { const e = go(shoulder, down(a[0], face), S.upperArm * u); return [shoulder, e, go(e, down(a[1], face), S.foreArm * u)]; };
  const leg = (a, dx) => { const h0 = [hip[0] + dx * u * face, hip[1]], k = go(h0, down(a[0], face), S.thigh * u); return [h0, k, go(k, down(a[1], face), S.shin * u)]; };
  const legN = leg(P.legN, 0.06), legF = leg(P.legF, -0.06);
  // plant: the lower ankle stands ankleH above the ground
  const ground = Math.max(legN[2][1], legF[2][1]) + S.ankleH * u, dx = x, dy = y - ground;
  const T = (p) => [p[0] + dx, p[1] + dy];
  const J = { u, face, ground: y, hip: T(hip), waist: T(waist), chest: T(chest), neckBase: T(neckBase), headBase: T(headBase), shoulder: T(shoulder),
    armN: arm(P.armN).map(T), armF: arm(P.armF).map(T), legN: legN.map(T), legF: legF.map(T), headTilt: P.head * face, neckAngle: P.neck };
  return J;
}

// ------------------------------------------------------------------ the man
// A village man in a sarong and a thin shirt, side-on, built on skeleton(). Paints: o.P with
// skin, skinShade, skinLit, hair, shirt, shirtShade, sarong, sarongShade. Returns the joints, the
// bones (head, for trembling) and where his near hand is (to hang a lantern from).
export function man(pic, x, y, h, o = {}) {
  const J = skeleton(x, y, h, o.pose ?? POSES.recoil, o.face ?? 1), u = J.u, f = J.face, P = o.P;
  const paint = painter(pic, o), R = rng(pic.seed, 'man', x, y);
  const far = (c) => toHex(mix(c, '#05080a', 0.35));
  const skin = (c = P.skin) => ({ color: c, shade: { mode: 'soft', at: 0.05, soft: 0.6, color: P.skinShade }, round: 0.9, family: { shadeCool: 0.15 },
    texture: { amount: 0.4 }, strokes: { flow: 'axis', contrast: 0.25, accent: 0.03 }, edge: { rough: 0.7, pool: 0.5 }, receive: 0.8 });
  const cloth = (c, sh) => ({ color: c, shade: { mode: 'soft', at: 0.1, soft: 0.6, color: sh }, round: 0.85, texture: { amount: 0.9 },
    strokes: { flow: 'axis', contrast: 0.6 }, edge: { rough: 1.1, pool: 0.5 }, receive: 0.85 });
  const r = (k) => k * u;
  // a limb segment: tube from a to b with radii at a, the middle (the muscle) and b
  const seg = (a, b, ra, rm, rb, bulge = 0.15) => {
    const d = [b[0] - a[0], b[1] - a[1]], m = [a[0] + d[0] * 0.45, a[1] + d[1] * 0.45];
    return tube([[...a, r(ra)], [...m, r(rm + bulge * 0.3), r(rm)], [...b, r(rb)]], { step: 3 }).poly;
  };
  // a bare foot: heel at the ankle, toes forward on the ground
  const foot = (ank, c) => {
    const toe = [ank[0] + f * r(0.85), J.ground - r(0.05)], heel = [ank[0] - f * r(0.08), J.ground - r(0.1)];
    return tube([[...heel, r(0.11)], [...[ank[0] + f * r(0.3), J.ground - r(0.12)], r(0.12)], [...toe, r(0.06)]], { step: 3 }).poly;
  };
  // a hand: a fist (clutching) as a squarish knot with the thumb over it
  const fist = (w, dir, c, bone) => {
    const a = Math.atan2(dir[1], dir[0]), pts = SH.blob(w[0] + Math.cos(a) * r(0.14), w[1] + Math.sin(a) * r(0.14), r(0.17), r(0.13), { seed: R() * 1e6, n: 8, irregular: 0.14, rot: a });
    paint({ points: pts, ...skin(c), bone });
  };
  // one bone per jointed part; poseMan() places them every frame (legs by IK, feet planted)
  const B = {}; for (const k of ['pelvis', 'skirt', 'chest', 'neck', 'head', 'uaN', 'faN', 'hN', 'uaF', 'faF', 'hF', 'thN', 'shN', 'thF', 'shF']) B[k] = pic.bone({});
  const hb = B.head;
  const sstep = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  const torsoW = { bones: [B.pelvis, B.chest], weight: (px, py) => sstep(J.waist[1] + 0.35 * u, J.waist[1] - 0.45 * u, py) };
  const skirtW = { bones: [B.pelvis, B.skirt], weight: (px, py) => sstep(J.hip[1] - 0.1 * u, (J.legN[1][1] + J.legF[1][1]) / 2, py) };
  // 1. the far arm, darker, its hand clutched at the chest
  const [sF, eF, wF] = J.armF;
  paint({ points: seg(sF, eF, 0.17, 0.14, 0.12), ...skin(far(P.skin)), receive: 0.35, bone: B.uaF });
  paint({ points: seg(sF, [sF[0] + (eF[0] - sF[0]) * 0.55, sF[1] + (eF[1] - sF[1]) * 0.55], 0.25, 0.23, 0.2, 0), ...cloth(far(P.shirt), far(P.shirtShade)), bone: B.uaF });
  paint({ points: seg(eF, wF, 0.14, 0.15, 0.1), ...skin(far(P.skin)), receive: 0.35, bone: B.faF });
  fist(wF, [wF[0] - eF[0], wF[1] - eF[1]], far(P.skin), B.hF);
  // 2. shins and feet below the sarong (far first)
  for (const [L, c, sb] of [[J.legF, far(P.skin), B.shF], [J.legN, P.skin, B.shN]]) {
    paint({ points: seg(L[1], L[2], 0.21, 0.24, 0.12, 0.4), ...skin(c), strokes: false, bone: sb });
    paint({ points: foot(L[2], c), ...skin(c), strokes: false });
  }
  // 3. the sarong: from the waist round both thighs to a hem below the knees, flaring
  const knees = [(J.legN[1][0] + J.legF[1][0]) / 2, (J.legN[1][1] + J.legF[1][1]) / 2];
  const spread = Math.abs(J.legN[1][0] - J.legF[1][0]) / 2 / u;
  const hem = [knees[0], knees[1] + r(0.75)];
  const sar = tube([[...J.waist, r(0.47)], [...J.hip, r(0.62), r(0.56)], [...knees, r(0.42 + spread), r(0.42 + spread)], [...hem, r(0.5 + spread)]], { step: 4, capEnd: false, capStart: false });
  paint({ points: sar.poly, ...cloth(P.sarong, P.sarongShade), ...skirtW });
  for (const v of [-0.55, 0.05, 0.6]) {                        // folds hang from the waist knot
    const pts = [0.08, 0.45, 0.9].map((t) => sar.pointAt(t, v + R.signed(0.12) + (t - 0.5) * 0.2).slice(0, 2));
    paint({ points: SH.ribbon(pts, (t) => r(0.045) * Math.sin(Math.PI * t) + 0.6, { cap: { start: 'point', end: 'point' } }), color: P.sarongShade, shade: null,
      texture: { amount: 0.5 }, strokes: false, edge: { rough: 0.7, inner: 2, soft: 1.5 }, noLine: true, ...skirtW });
  }
  // 4. the torso: a caved chest, a hunched back (left of the travel = the back when facing right)
  const back = (k) => (f > 0 ? [k[0], k[1]] : [k[1], k[0]]);   // [left, right] radii from [back, front]
  const torso = tube([[...J.hip, ...back([0.5, 0.46]).map(r)], [...J.waist, ...back([0.4, 0.36]).map(r)], [...J.chest, ...back([0.66, 0.46]).map(r)],
    [...J.neckBase, ...back([0.42, 0.2]).map(r)]], { step: 4 });
  paint({ points: torso.poly, ...cloth(P.shirt, P.shirtShade), ...torsoW });
  paint({ points: SH.ribbon([torso.pointAt(0.55, 0.5).slice(0, 2), torso.pointAt(0.75, 0.55).slice(0, 2), torso.pointAt(0.92, 0.3).slice(0, 2)],
    (t) => r(0.035) * Math.sin(Math.PI * t) + 0.6, { cap: { start: 'point', end: 'point' } }), color: P.shirtShade, shade: null, texture: { amount: 0.5 }, strokes: false,
    edge: { rough: 0.7, inner: 2, soft: 1.5 }, noLine: true, ...torsoW });
  // 5. the neck, thrust forward
  const ht = J.headTilt, c = Math.cos(ht), s = Math.sin(ht);
  const H = (pts) => pts.map(([a, b]) => { const X = (a - 0.02) * f * u, Y = (b - 0.86) * u; return [J.headBase[0] + X * c - Y * s, J.headBase[1] + X * s + Y * c]; });
  const nt = H([[0.06, 0.8]])[0];
  paint({ points: tube([[...J.neckBase, r(0.25)], [...nt, r(0.24)]], { step: 3, capStart: false }).poly, ...skin(toHex(mix(P.skin, P.skinShade, 0.4))), strokes: false, bone: B.neck });
  // 6. the head in profile, built like a drawing: Loomis thirds (crown 0, hairline .14, brow .42,
  // nose base .71, chin ~1.05 with the jaw dropped), x forward from the skull's middle. Under a
  // lamp held low in front, the LIT planes are the undersides (brow, nose, lips, chin, jaw) and
  // the dark ones face up and away (forehead top, temple, socket, the hollow under the cheekbone).
  const thin = (pts, w, color, recv = 0.5, soft = 0.8) => pic.shape({ points: SH.ribbon(H(pts), (t) => w * u * Math.sin(Math.PI * t) + 0.5, { cap: { start: 'point', end: 'point' } }),
    bone: hb, color, shade: null, round: 0, texture: { amount: 0.2 }, strokes: false, edge: { rough: 0.4, inner: 2, soft }, receive: recv });
  const plane = (pts, color, soft, recv = 0.5) => pic.shape({ points: H(pts), bone: hb, color, shade: null, round: 0, texture: { amount: 0.25 }, strokes: false,
    edge: { soft, rough: 0.5, inner: 4 }, receive: recv });
  const head = { ...skin(), bone: hb, strokes: { flow: 'axis', contrast: 0.15, accent: 0.02, size: 3.5 }, texture: { amount: 0.2, angle: 1.4 }, round: 1 };
  paint({ ...head, points: H([[0.0, 0.0], [0.26, 0.06], [0.37, 0.2], [0.42, 0.37], [0.39, 0.45], [0.46, 0.55], [0.555, 0.665], [0.5, 0.7], [0.44, 0.715],
    [0.455, 0.78], [0.43, 0.81], [0.4, 0.83], [0.42, 0.9], [0.42, 0.93], [0.38, 0.97], [0.41, 1.02], [0.36, 1.07], [0.2, 1.06], [0.06, 1.0], [-0.04, 0.88],
    [-0.2, 0.86], [-0.34, 0.78], [-0.5, 0.52], [-0.44, 0.2], [-0.22, 0.03]]) });
  if (!o.notan) {
    const sk = (k) => toHex(mix(P.skin, P.skinShade, k)), lit = (k) => toHex(mix(P.skin, P.skinLit, k));
    // dark planes: forehead top, temple, socket, the hollow cheek, the side of the jaw behind the lamp
    plane([[0.0, 0.02], [0.26, 0.07], [0.36, 0.2], [0.3, 0.28], [0.1, 0.26], [-0.1, 0.2]], sk(0.55), 9, 0.3);
    plane([[0.1, 0.36], [0.24, 0.38], [0.26, 0.5], [0.16, 0.56], [0.06, 0.5]], sk(0.45), 7, 0.35);
    plane([[0.24, 0.42], [0.36, 0.43], [0.4, 0.47], [0.38, 0.53], [0.28, 0.54], [0.22, 0.49]], sk(0.75), 3, 0.25);
    plane([[0.08, 0.65], [0.3, 0.645], [0.36, 0.72], [0.33, 0.85], [0.18, 0.88], [0.06, 0.78]], sk(0.72), 6, 0.25);
    thin([[0.26, 0.53], [0.32, 0.55], [0.38, 0.535]], 0.02, sk(0.65), 0.3, 2);                               // a dark bag under the eye
    // lit planes: under the brow, the cheekbone's underside, under the nose, the lips, chin and jaw
    plane([[0.3, 0.405], [0.41, 0.4], [0.4, 0.44], [0.32, 0.44]], lit(0.5), 2, 0.7);
    plane([[0.1, 0.595], [0.34, 0.595], [0.41, 0.635], [0.18, 0.648]], lit(0.5), 5, 0.6);
    plane([[0.44, 0.685], [0.54, 0.672], [0.5, 0.7], [0.44, 0.71]], lit(0.75), 1.5, 0.9);
    plane([[0.38, 0.9], [0.42, 0.9], [0.42, 0.935], [0.38, 0.94]], lit(0.55), 1.5, 0.9);
    plane([[0.16, 1.03], [0.34, 1.04], [0.4, 1.02], [0.36, 1.07], [0.2, 1.065]], lit(0.8), 2, 1);
    // the eye: wide open with fear, a wedge in profile, the white showing above the iris
    plane([[0.29, 0.468], [0.35, 0.462], [0.385, 0.48], [0.39, 0.5], [0.37, 0.518], [0.3, 0.512]], '#a89e8a', 0.8, 0.4);
    plane([[0.358, 0.49], [0.382, 0.492], [0.385, 0.508], [0.36, 0.512]], '#140e0c', 0.5, 0);
    thin([[0.28, 0.466], [0.34, 0.456], [0.39, 0.478]], 0.011, '#1a1110', 0.2);                              // upper lid
    thin([[0.3, 0.513], [0.36, 0.52], [0.38, 0.51]], 0.008, lit(0.3), 0.6);                                  // lower lid catches light
    thin([[0.2, 0.39], [0.3, 0.355], [0.41, 0.375]], 0.022, P.hair, 0.4);                                    // brow, raised in fear
    thin([[0.1, 0.33], [0.24, 0.3], [0.34, 0.31]], 0.008, sk(0.6), 0.3);                                     // a furrow
    // nose wing, nostril, the fold from nose to mouth, the open mouth and its lips
    thin([[0.44, 0.64], [0.425, 0.675], [0.45, 0.705]], 0.014, sk(0.7), 0.3);
    plane([[0.455, 0.695], [0.48, 0.693], [0.47, 0.705]], '#1d1210', 0.6, 0);
    thin([[0.43, 0.7], [0.37, 0.76], [0.35, 0.84], [0.36, 0.9]], 0.018, sk(0.7), 0.3, 2);
    plane([[0.44, 0.805], [0.4, 0.815], [0.355, 0.85], [0.37, 0.885], [0.42, 0.895], [0.43, 0.88]], '#180c0b', 1, 0);
    thin([[0.36, 0.83], [0.41, 0.8], [0.455, 0.785]], 0.014, toHex(mix(P.skin, '#6a2c26', 0.45)), 0.5);  // upper lip
    thin([[0.37, 0.895], [0.41, 0.9], [0.43, 0.893]], 0.013, toHex(mix(P.skinLit, '#7a3a30', 0.35)), 0.8); // lower lip
    // the ear: a rim and its dark bowl, behind the jaw's hinge
    const ear = [[-0.06, 0.46], [0.0, 0.43], [0.04, 0.48], [0.03, 0.58], [0.0, 0.66], [-0.04, 0.71], [-0.09, 0.66], [-0.1, 0.55]];
    paint({ points: H(ear), ...skin(sk(0.15)), bone: hb, strokes: false, round: 0.7, line: { width: 0.9 } });
    plane([[-0.04, 0.49], [0.01, 0.5], [0.0, 0.6], [-0.04, 0.64], [-0.06, 0.56]], sk(0.7), 1.5, 0.3);
  }
  // hair: lank and damp, a sideburn before the ear, strands fallen over the brow
  paint({ points: H([[0.3, 0.15], [0.2, 0.02], [-0.06, -0.04], [-0.38, 0.1], [-0.54, 0.42], [-0.46, 0.72], [-0.34, 0.86], [-0.24, 0.76], [-0.14, 0.72],
    [-0.12, 0.46], [-0.04, 0.4], [0.06, 0.42], [0.08, 0.56], [0.12, 0.42], [0.1, 0.3], [0.18, 0.24], [0.26, 0.26]]),
    bone: hb, color: P.hair, shade: { mode: 'cut', at: 0.2 }, round: 0.8, texture: { amount: 1, angle: 1.2 }, strokes: { flow: 'axis', contrast: 0.8 }, edge: { rough: 1.8 }, receive: 0.6, noLine: true });
  if (!o.notan) {
    for (const [pts, w] of [[[[0.12, 0.08], [0.26, 0.18], [0.3, 0.32]], 0.03], [[[0.02, 0.08], [0.16, 0.2], [0.2, 0.36]], 0.025], [[[0.2, 0.06], [0.32, 0.16], [0.36, 0.26]], 0.022]])
      thin(pts, w, P.hair, 0.5, 0.6);
  }
  // 7. the near arm: sleeve, a sinewy forearm, the fist that holds the lantern
  const [sN, eN, wN] = J.armN;
  // a bare, thin arm, then a short sleeve over its top half (the shoulder stays round)
  paint({ points: seg(sN, eN, 0.18, 0.15, 0.13), ...skin(), bone: B.uaN });
  const sl = [sN[0] + (eN[0] - sN[0]) * 0.55, sN[1] + (eN[1] - sN[1]) * 0.55];
  paint({ points: seg(sN, sl, 0.27, 0.25, 0.22, 0), ...cloth(P.shirt, P.shirtShade), bone: B.uaN });
  paint({ points: seg(eN, wN, 0.14, 0.16, 0.1), ...skin(), bone: B.faN });
  fist(wN, [wN[0] - eN[0], wN[1] - eN[1]], P.skin, B.hN);
  const hand = [wN[0] + f * r(0.12), wN[1] + r(0.05)];
  // rest points for acting: the lips, and the knuckles of the far fist (for hand-to-mouth)
  const mouth = H([[0.47, 0.85]])[0], dF = [wF[0] - eF[0], wF[1] - eF[1]], lF = Math.hypot(dF[0], dF[1]);
  const knuckF = [wF[0] + (dF[0] / lF) * r(0.28), wF[1] + (dF[1] / lF) * r(0.28)];
  const sternum = torso.pointAt(0.72, f > 0 ? 1.15 : -1.15).slice(0, 2);   // just in front of the chest
  return { J, B, hb, hand, mouth, knuckF, sternum, neck: J.headBase, pose: o.pose ?? POSES.recoil, h };
}

// Place the man's bones for a pose (absolute angles, as POSES) plus o.hip = [dx, dy] in head
// units (dy > 0 crouches: the knees bend, the feet stay planted by two-bone IK), o.wrist
// (extra hand turn) and o.breath (from kit/breath.js: chest swell, shoulder and head lift).
// Returns where things went: the grip of the near hand (to hang a lantern), the head, the hip.
export function poseMan(man, pose, o = {}) {
  const { J, B } = man, u = J.u, f = J.face, R = man.pose, S = HUMAN;
  const hipOff = o.hip ?? [0, 0], br = o.breath;
  const dA = (a, b) => (a - b) * f;                  // a change of an 'up' angle as a screen rotation
  const hip = [J.hip[0] + hipOff[0] * u * f, J.hip[1] + hipOff[1] * u];
  let pelM = place(B.pelvis, J.hip, hip, dA(pose.spine[0], R.spine[0]));
  // a hip pushed out of the legs' reach is lowered until both planted feet reach (never a slide)
  let drop = 0;
  for (const k of ['legN', 'legF']) {
    const [h0, k0, a0] = J[k], H = pelM(h0), Lm = (Math.hypot(k0[0] - h0[0], k0[1] - h0[1]) + Math.hypot(a0[0] - k0[0], a0[1] - k0[1])) * 0.999;
    const dx = a0[0] - H[0], dy = a0[1] - H[1];
    if (Math.hypot(dx, dy) > Lm && Math.abs(dx) < Lm) drop = Math.max(drop, dy - Math.sqrt(Lm * Lm - dx * dx));
  }
  if (drop > 0) { hip[1] += drop; pelM = place(B.pelvis, J.hip, hip, dA(pose.spine[0], R.spine[0])); }
  // the chest is rigid from the waist to the neck's base: its rotation is that of the whole run
  const v = (sp) => { const a = up(sp[1], f), b = up(sp[2], f); return Math.atan2(a[1] * S.spine[1] + b[1] * S.spine[2], a[0] * S.spine[1] + b[0] * S.spine[2]); };
  const waist = pelM(J.waist), cs = br ? br.chest : 1;
  const chM = place(B.chest, J.waist, waist, v(pose.spine) - v(R.spine), cs, 1);
  const lift = (br ? br.lift * u : 0) + (o.shrug ?? 0) * u, hl = br ? br.head * u : 0;   // shrug: shoulders up to the ears
  const nb = chM(J.neckBase);
  const nkM = place(B.neck, J.neckBase, [nb[0], nb[1] - hl * 0.5], dA(pose.neck, R.neck));
  const hbP = nkM(J.headBase);
  const hdM = place(B.head, J.headBase, [hbP[0], hbP[1] - hl * 0.5], dA(pose.head, R.head) + (o.headTurn ?? 0));
  // arms hang from the chest; the shoulder rides up with a high breath
  const arm = (k, ua, fa, hd, a, wrist = 0) => {
    const [s0, e0, w0] = J[k], sh = chM(s0);
    const uaM = place(ua, s0, [sh[0], sh[1] - lift], -dA(a[0], R[k][0]));
    const faM = place(fa, e0, uaM(e0), -dA(a[1], R[k][1]));
    return place(hd, w0, faM(w0), -dA(a[1], R[k][1]) + wrist * f);
  };
  const hN = arm('armN', B.uaN, B.faN, B.hN, pose.armN, o.wrist ?? 0);
  const hF = arm('armF', B.uaF, B.faF, B.hF, pose.armF, o.wristF ?? 0);
  // legs: two-bone IK from the moved hip joints to the planted ankles; the knee bends forward
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  const rots = [], knees = [];
  for (const [k, th, shb] of [['legN', B.thN, B.shN], ['legF', B.thF, B.shF]]) {
    const [h0, k0, a0] = J[k], H = pelM(h0), L1 = Math.hypot(k0[0] - h0[0], k0[1] - h0[1]), L2 = Math.hypot(a0[0] - k0[0], a0[1] - k0[1]);
    const d = Math.min(Math.hypot(a0[0] - H[0], a0[1] - H[1]), (L1 + L2) * 0.9995), base = ang(H, a0);
    const ca = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), al = Math.acos(ca);
    // the knee bends to the side it bends in the build pose (forward; a locked knee stays locked)
    const side = Math.sign((k0[0] - h0[0]) * (a0[1] - h0[1]) - (k0[1] - h0[1]) * (a0[0] - h0[0])) || -f;
    const th0 = base - al * side, kn = [H[0] + Math.cos(th0) * L1, H[1] + Math.sin(th0) * L1];
    const rT = ang(H, kn) - ang(h0, k0), rS = ang(kn, a0) - ang(k0, a0);
    place(th, h0, H, rT); place(shb, k0, kn, rS); rots.push(rT); knees.push(kn);
  }
  // the sarong turns with the thighs and widens when the knees part, so neither knee pokes through
  const span0 = Math.abs(J.legN[1][0] - J.legF[1][0]) + 0.9 * u, span = Math.abs(knees[0][0] - knees[1][0]) + 0.9 * u;
  const back = [J.hip[0] - f * 0.6 * u, J.hip[1]];
  place(B.skirt, back, pelM(back), (rots[0] + rots[1]) / 2, Math.min(1.3, Math.max(1, span / span0)), 1);
  return { grip: hN(man.hand), hand: hN, handF: hF, head: hdM, chest: chM, hip };
}

// IK for acting: the far arm's angles that put its knuckles on a point of the head (default the
// lips, `gap` head units in front of them) in a given pose. Grid search, then refine; the elbow
// stays below the shoulder (a protective arm, not a wave). Returns [upper, fore] for pose.armF.
export function reachMouth(man, pose, o = {}) {
  const u = man.J.u, f = man.J.face, gap = (o.gap ?? 0.12) * u;
  const err = (a) => {
    const r = poseMan(man, { ...pose, armF: a }, o), m = o.to === 'sternum' ? r.chest(man.sternum) : r.head(man.mouth), k = r.handF(man.knuckF);
    return Math.hypot(k[0] - (m[0] + f * gap), k[1] - m[1]) + (a[0] > 1.5 ? (a[0] - 1.5) * u : 0);
  };
  let best = [pose.armF[0], pose.armF[1]], be = err(best);
  for (let a0 = -0.6; a0 <= 1.6; a0 += 0.1) for (let a1 = 1.2; a1 <= 4.2; a1 += 0.1) { const e = err([a0, a1]); if (e < be) { be = e; best = [a0, a1]; } }
  for (let st = 0.05; st > 0.004; st /= 2) for (const d of [[st, 0], [-st, 0], [0, st], [0, -st]]) { const c = [best[0] + d[0], best[1] + d[1]], e = err(c); if (e < be) { be = e; best = c; } }
  best.err = be; return best;
}

// ------------------------------------------------------------------ the pocong
// A corpse bound in its shroud, facing us: a wrapped human, legs together, arms folded inside.
// Its line of action leans and bows a little; the head lolls on it. Ties at the feet, the knees,
// the waist and the neck pinch the tube; folds run tie to tie (constant v converges at each
// pinch), short wrinkles radiate from every tie, the spare cloth flares below the foot tie and
// is gathered into a knot on the head. Paints o.P: shroud, shroudShade, shroudLit, stain, tie,
// corpse, corpseShade, corpseLit, socket, ember, mouth.
export function pocong(pic, x, y, h, o = {}) {
  const u = h / 8.4, P = o.P, paint = painter(pic, o), R = rng(pic.seed, 'pocong', x, y);
  const lean = o.lean ?? 0.04, bow = o.bow ?? 0.12, tilt = o.tilt ?? -0.28;
  // three bones: the base (the bound feet: hops, squash and stretch about the ground), the upper
  // body (blended in by height, so it can lag behind the base: overlapping action) and the head
  const b = pic.bone({}), up = pic.bone({}), hb = pic.bone({});
  const sstep = (a, c, v) => { const k = Math.max(0, Math.min(1, (v - a) / (c - a))); return k * k * (3 - 2 * k); };
  const bodyW = { bones: [b, up], weight: (px, py) => sstep(y - 1.4 * u, y - 5.0 * u, py) };
  const spineAt = (k) => [x + (lean * k + bow * Math.sin((Math.PI * k) / 6.8)) * u, y - k * u];
  // [height, left, right] half-widths in u: bound feet, calves, knees, thighs, hips, folded hands, chest, shoulders, neck
  const W = [[0.0, 0.2, 0.2], [0.45, 0.34, 0.33], [1.5, 0.44, 0.42], [2.2, 0.38, 0.38], [3.1, 0.5, 0.49], [3.9, 0.62, 0.6], [4.8, 0.68, 0.72], [5.6, 0.7, 0.68],
    [6.05, 0.66, 0.68], [6.45, 0.48, 0.5], [6.78, 0.27, 0.27]];
  const body = tube(W.map(([k, l, rr]) => [...spineAt(k), l * u, rr * u]), { step: 4, capStart: false, capEnd: false });
  const tAt = (k) => k / 6.78;                                          // body height -> t (near enough on a gentle bow)
  const cloth = { ...bodyW, color: P.shroud, shade: { mode: 'soft', at: 0.05, soft: 0.75, color: P.shroudShade }, round: 0.9,
    texture: { amount: 0.75 }, drift: { color: P.stain, amount: 0.5 }, edge: { rough: 1.1, pool: 0.45 }, receive: 0.85,
    strokes: { flow: 'axis', contrast: 0.5, accent: 0.05 } };
  // the spare cloth below the foot tie: a flared fan of lobes on the ground
  const ft = spineAt(0.12), fan = [[ft[0] - 0.16 * u, ft[1]]];
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI * (0.95 - 0.9 * (i / 6)), rr = u * (i % 2 ? 0.36 : 0.48) * R.range(0.85, 1.1);
    fan.push([ft[0] + Math.cos(a) * rr * 1.15, Math.min(y + 0.04 * u, ft[1] + Math.sin(a) * rr * 0.55 + 0.08 * u)]);
  }
  fan.push([ft[0] + 0.16 * u, ft[1]]);
  paint({ ...cloth, bones: null, bone: b, points: fan });
  paint({ ...cloth, points: body.poly });
  if (!o.notan) {
    const line = (pts, w, color, soft = 1.5) => pic.shape({ points: SH.ribbon(pts, (t) => w * Math.sin(Math.PI * t) + 0.6, { cap: { start: 'point', end: 'point' } }),
      ...bodyW, color, shade: null, texture: { amount: 0.4 }, strokes: false, edge: { rough: 0.7, inner: 2, soft }, receive: 0.7 });
    const ties = [0.12, 2.2, 4.75, 6.72];
    // folds tie to tie: a dark trough with a lit ridge beside it
    for (let i = 0; i < ties.length - 1; i++) {
      const t0 = tAt(ties[i]) + 0.015, t1 = tAt(ties[i + 1]) - 0.015, nf = 2 + (R() < 0.5 ? 1 : 0);
      for (let j = 0; j < nf; j++) {
        const v = lerp(-0.75, 0.75, (j + R.range(0.2, 0.8)) / nf), sw = R.signed(0.35), q0 = R.range(0, 0.25), q1 = R.range(0.7, 1);
        const pts = [0, 0.35, 0.7, 1].map((q) => body.pointAt(lerp(t0, t1, lerp(q0, q1, q)), v + sw * Math.sin(Math.PI * q)).slice(0, 2));
        line(pts, u * R.range(0.04, 0.09), mix(P.shroud, P.shroudShade, 0.7), 5);
        if (R() < 0.5) line(pts.map(([px, py]) => [px + u * 0.09, py]), u * 0.05, P.shroudLit, 5);
      }
      // wrinkles radiating from the tie above and below
      for (const [tt, dir] of [[tAt(ties[i]), 1], [tAt(ties[i + 1]), -1]])
        for (const v of [-0.55, 0.05, 0.6]) {
          const a = body.pointAt(tt, v * 0.8), bb = body.pointAt(tt + dir * R.range(0.03, 0.06), v * 1.2 + R.signed(0.15));
          line([a.slice(0, 2), bb.slice(0, 2)], u * 0.035, mix(P.shroud, P.shroudShade, 0.6), 2.5);
        }
    }
    // the folded forearms push the cloth out: a lit ridge across the belly, a shadow under it
    const fa = [-0.85, -0.3, 0.3, 0.85].map((v, i) => body.pointAt(tAt(5.0 + (i === 1 || i === 2 ? 0.08 : 0)), v).slice(0, 2));
    line(fa.map(([px, py]) => [px, py + 0.16 * u]), u * 0.07, mix(P.shroud, P.shroudShade, 0.45), 9);
    // the ties: bands that wrap round (sag in the middle), each with its loose ends
    for (const k of ties) {
      const t = tAt(k), pts = [-0.97, -0.5, 0, 0.5, 0.97].map((v) => { const p = body.pointAt(t, v); return [p[0], p[1] + (1 - v * v) * 0.06 * u]; });
      pic.shape({ points: SH.ribbon(pts, u * 0.075), ...bodyW, color: P.tie, shade: { mode: 'cut', at: 0.2, color: P.shroudShade }, round: 0.7, texture: { amount: 0.9, angle: 0 },
        strokes: false, edge: { rough: 0.9, inner: 3 }, receive: 0.85, line: { width: 1 } });
    }
  }
  // the head: wrapped, lolling on the neck. Head units about the neck tie.
  const nk = spineAt(6.78), c = Math.cos(tilt), s = Math.sin(tilt);
  const H = ([a, bb]) => [nk[0] + (a * c - bb * s) * u, nk[1] + (a * s + bb * c) * u];
  const HP = (pts) => pts.map(H), HB = (cx, cy, rx, ry, seed, o2 = {}) => SH.blob(...H([cx, cy]), rx * u, ry * u, { seed, n: o2.n ?? 9, irregular: o2.irr ?? 0.06, rot: (o2.rot ?? 0) + tilt });
  const hc = { ...cloth, bones: null, bone: hb, strokes: { flow: 'contour', contrast: 0.45, accent: 0.05 }, round: 1 };
  // the knot: spare cloth gathered and tied, its ends falling to the sides
  paint({ ...hc, points: HP([[-0.11, -1.3], [-0.14, -1.48], [-0.3, -1.66], [-0.48, -1.72], [-0.36, -1.8], [-0.12, -1.78], [0.02, -1.88], [0.14, -1.72], [0.32, -1.68], [0.2, -1.52], [0.13, -1.3]]) });
  paint({ ...hc, points: HB(0, -0.68, 0.64, 0.7, 31) });
  const rig = { b, up, hb, neck: nk, u, feet: [x, y], chest: spineAt(4.6) };
  if (o.notan) return rig;
  pic.shape({ points: SH.ribbon(HP([[-0.15, -1.33], [0, -1.3], [0.15, -1.33]]), u * 0.09), bone: hb, color: P.tie, shade: null, texture: { amount: 0.8 }, strokes: false, edge: { inner: 2 } });
  for (const pts of [[[-0.42, -1.0], [-0.55, -0.6], [-0.44, -0.2]], [[0.4, -1.05], [0.56, -0.66], [0.46, -0.24]], [[-0.1, -1.2], [-0.3, -1.08], [-0.42, -0.98]]])
    pic.shape({ points: SH.ribbon(HP(pts), (t) => u * 0.035 * Math.sin(Math.PI * t) + 0.6, { cap: { start: 'point', end: 'point' } }), bone: hb, color: P.shroudShade,
      shade: null, texture: { amount: 0.4 }, strokes: false, edge: { rough: 0.7, inner: 2, soft: 1.5 }, receive: 0.7 });
  // the face, sunk in the cloth: the hood's dark rim, then the planes of a dead face
  const fx = 0.02, fy = -0.62, fw = 0.36, fh = 0.48;
  const F = (a, bb) => [fx + a * fw, fy + bb * fh];
  const face = (pts, color, soft, recv = 0.5) => pic.shape({ points: HP(pts.map(([a, bb]) => F(a, bb))), bone: hb, color, shade: null, round: 0, texture: { amount: 0.3 },
    strokes: false, edge: { soft, rough: 0.6, inner: 3 }, receive: recv });
  pic.shape({ points: HB(fx, fy, fw * 1.2, fh * 1.12, 7), bone: hb, color: P.corpseShade, shade: null, round: 0.3, texture: { amount: 0.5 }, strokes: false,
    edge: { rough: 1.3, pool: 0.8, soft: 2.5 }, receive: 0.4 });
  // a long, narrow face: wide at the cheekbones, pinched at the temples, a long jaw
  pic.shape({ points: HP([F(-0.62, -0.92), F(0, -1.0), F(0.62, -0.9), F(0.9, -0.3), F(0.82, 0.25), F(0.5, 0.78), F(0, 1.0), F(-0.5, 0.8), F(-0.84, 0.25), F(-0.92, -0.32)]),
    bone: hb, color: P.corpse, shade: { mode: 'soft', at: 0.15, soft: 0.8, color: P.corpseShade }, round: 1, family: { shadeCool: 0.2 }, texture: { amount: 0.45 },
    strokes: { flow: 'contour', contrast: 0.2, accent: 0.02, density: 1.2 }, edge: { rough: 0.6, pool: 0.7 }, receive: 0.6 });
  face([[-1, -1.05], [1, -1.05], [0.9, -0.55], [0.3, -0.62], [0, -0.5], [-0.3, -0.62], [-0.9, -0.55]], mix(P.corpse, P.corpseShade, 0.7), 8, 0.3);            // the hood shades the brow
  for (const sx of [-1, 1]) {
    const dy = sx > 0 ? 0.06 : 0;                                                                                  // one eye sits lower
    face([[0.12 * sx, -0.32 + dy], [0.44 * sx, -0.37 + dy], [0.7 * sx, -0.28 + dy], [0.58 * sx, -0.22 + dy], [0.34 * sx, -0.21 + dy], [0.15 * sx, -0.25 + dy]], P.socket, 2, 0.05);
    face([[0.1 * sx, -0.42 + dy], [0.5 * sx, -0.5 + dy], [0.74 * sx, -0.36 + dy], [0.6 * sx, -0.3 + dy], [0.3 * sx, -0.36 + dy]], mix(P.corpse, P.socket, 0.55), 6, 0.1); // the sunken lid above the slit // sunken, drooping sockets
    face([[0.46 * sx, -0.02], [0.8 * sx, -0.08], [0.8 * sx, 0.08], [0.56 * sx, 0.12]], mix(P.corpse, P.corpseLit, 0.5), 6, 0.6);                                       // cheekbone
    face([[0.48 * sx, 0.22], [0.8 * sx, 0.18], [0.7 * sx, 0.55], [0.46 * sx, 0.5]], mix(P.corpse, P.socket, 0.35), 8, 0.4);                     // hollow
    pic.shape({ points: HB(...F(0.42 * sx, -0.27 + (sx > 0 ? 0.06 : 0)), 0.026, 0.02, 60 + sx), bone: hb, color: P.eye ?? P.ember, emissive: 0.7, shade: null, round: 0, texture: null, strokes: false,
      edge: { soft: 1, rough: 0.3, inner: 1 }, receive: 0 });
  }
  face([[-0.06, -0.1], [0.06, -0.1], [0.1, 0.16], [-0.1, 0.16]], P.corpseLit, 2, 0.8);                                                         // the nose ridge
  for (const sx of [-1, 1]) face([[0.04 * sx, 0.18], [0.14 * sx, 0.16], [0.12 * sx, 0.24]], P.socket, 0.8, 0);                                // nostrils
  // the jaw hangs slack and crooked (dropped further on one side), not a round cartoon 'O'
  face([[-0.3, 0.44], [-0.05, 0.42], [0.22, 0.47], [0.24, 0.53], [0.02, 0.56], [-0.26, 0.52]], P.mouth, 1.0, 0);   // lips barely parted, crooked
  face([[-0.26, 0.58], [0.2, 0.6], [0.12, 0.66], [-0.18, 0.64]], mix(P.corpse, P.corpseLit, 0.4), 3, 0.5);           // a pale lower lip
  face([[-0.5, -0.12], [-0.42, -0.1], [-0.38, 0.45], [-0.44, 0.7], [-0.5, 0.4]], '#24130f', 1.2, 0.2);                                         // a dark run from the eye
  return rig;
}

// Place the pocong's bones. o: x, y (feet offset, px), rot (lean about the feet), sq (stretch
// along its height: < 1 squash, > 1 stretch, area kept), lag = [dx, dy] px the upper body trails
// the base by (follow-through), bend (extra upper rotation), head (head rotation on the neck).
export function posePocong(pg, o = {}) {
  // sq is the height factor; the width answers so the bound body keeps its volume (a cylinder)
  const sq = o.sq ?? 1, sx = sq ** -0.75, sy = sq, rot = o.rot ?? 0;
  const feet = [pg.feet[0] + (o.x ?? 0), pg.feet[1] + (o.y ?? 0)];
  const bM = place(pg.b, pg.feet, feet, rot, sx, sy);
  const lag = o.lag ?? [0, 0], ch = bM(pg.chest);
  const uM = place(pg.up, pg.chest, [ch[0] + lag[0], ch[1] + lag[1]], rot + (o.bend ?? 0), sx * (o.swell ?? 1), sy);   // swell: a breath
  const nk = uM(pg.neck);
  // nod (0..1): a head bowed toward us drops on the neck and foreshortens (a turn out of the picture plane)
  const nod = o.nod ?? 0;
  const hl = o.headLag ?? [0, 0];
  const hM = place(pg.hb, pg.neck, [nk[0] + hl[0], nk[1] + hl[1] + nod * 0.75 * pg.u], rot + (o.bend ?? 0) + (o.head ?? 0), Math.sqrt(sx), Math.sqrt(sy) * (1 - 0.4 * nod));
  return { feet, neck: nk, head: hM, chest: uM(pg.chest) };
}
