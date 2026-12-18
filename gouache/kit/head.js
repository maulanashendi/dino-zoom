// A head that turns: from a profile through three quarters to the front and on to the other profile,
// in one shot, with the face rig of kit/face.js on it (owner, 2026-12-18: one rig for every direction,
// for manusia and setan). The mesh is built once, front on; every frame only bones move.
//   const h = K.head(pic, x, y, H, { P, hair, cap, beard, veil, age, eye, sockets, cover, nose, bone })
//   h.pose({ yaw, blink, lid, low, gaze: [x, y], brow, tilt, smile, open, pupil, nod, roll, hairLean }, t)
//     yaw: -1 profile looking left .. 0 front .. 1 profile looking right
//   h.pupil(i), h.eye(i) as K.face; h.at(X, y, Z) -> [x, y] of a point of the head this frame (a hand on the cheek)
// (x, y) = the middle of the head (eye level), H = crown to chin; in o.bone's frame when given.
//
// How it turns (head units, x right, y down, z toward the viewer at yaw 0). Seen from above the skull
// is an ellipse; the face is a relief on its front. Turning by a = yaw * pi / 2 sends a point (X, y, Z)
// to x = X cos a + Z sin a. That is linear in X and Z, so two bones do it exactly for any shape built
// front on: Fm = { sx: cos a, x: -K sin a } and Fp = { sx: cos a, x: +K sin a }, the vertex blended
// between them by w = (Z / K + 1) / 2 (its depth, from the head's depth field). Three kinds of part:
//   depth-skinned  the face mask, the shade plane, the beard, a veil's wrap: their outlines are
//                  points of the surface (hairline, jaw, chin), so the relief turns
//   silhouettes    the skull, the hair mass behind it, a cap: ellipses seen from any side, so they
//                  are scaled to the ellipse's width this frame and moved with its centre
//   features       eyes, brows, mouth, nostrils, ears, locks: each flat on the surface, on an anchor
//                  bone at its turned place, narrowed by how much it faces the viewer and folded
//                  away when it faces away (the far eye goes behind the nose, never through it)
//   the profile    forehead, brow, nose, lips and chin are drawn once as seen from the side (x = Z),
//                  on a bone scaled by sin a: nothing at the front, the full profile at the side,
//                  sticking out past the far cheek at three quarters
// The look as kit/face.js: flat designed shapes, one base and one hard-cut shade per shape.
import { shapes as SH } from '../engine/index.js';
import { rng } from '../engine/hash.js';
import { mix } from '../engine/color.js';
import { FACE_PAINT } from './face.js';

const hx = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
const mx = (a, b, t) => hx(mix(a, b, t));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sstep = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const table = (T) => (y) => { if (y <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (y <= T[i][0]) { const [y0, a] = T[i - 1], [y1, b] = T[i]; return a + (b - a) * (y - y0) / (y1 - y0); } return T[T.length - 1][1]; };

// the head, in head units. The skull seen from above: half width SKW, half depth SKD, centre SKZ
// (behind the middle: the back of the head is bigger than the face). Front on: the half width at
// each height (an egg: round cranium, jaw narrowing to the chin) and the face's depth on its middle line.
const SKW = 0.385, SKD = 0.47, SKZ = -0.07, K = 1;
const WIDTH = table([[-0.5, 0.12], [-0.42, 0.27], [-0.3, 0.35], [-0.15, 0.38], [0.05, 0.38], [0.2, 0.36], [0.3, 0.315], [0.4, 0.24], [0.47, 0.15], [0.52, 0.05]]);
const FRONT = table([[-0.5, 0.05], [-0.38, 0.3], [-0.25, 0.37], [-0.1, 0.4], [0, 0.38], [0.2, 0.4], [0.35, 0.4], [0.45, 0.37], [0.52, 0.3]]);
// the profile's line, front edge (Z, y), from the hairline to under the chin: brow, nose, lips, chin
const PROFILE = [[0.3, -0.36], [0.36, -0.28], [0.395, -0.17], [0.415, -0.08], [0.405, -0.04], [0.375, 0.0], [0.405, 0.07], [0.45, 0.14], [0.51, 0.2], [0.515, 0.222],
  [0.485, 0.242], [0.43, 0.248], [0.415, 0.27], [0.425, 0.3], [0.418, 0.325], [0.405, 0.335], [0.418, 0.355], [0.41, 0.385], [0.385, 0.41], [0.37, 0.425], [0.385, 0.455],
  [0.385, 0.485], [0.35, 0.51], [0.28, 0.52]];
export const depth = (X, y) => { const W = WIDTH(y), q = clamp(Math.abs(X) / W); return SKZ + (FRONT(y) - SKZ) * Math.pow(1 - q * q, 0.42); };

export function head(pic, x, y, H, o = {}) {
  const P = { ...FACE_PAINT, ...(o.P ?? {}) }, R = rng(pic.seed, 'head', Math.round(x), Math.round(y));
  const E = o.eye ?? 1, hairKind = o.hair ?? 'short', veil = hairKind === 'veil' || !!o.veil, long = hairKind === 'long';
  const u = (v) => v * H, sd = o.shadeSide ?? (pic.key[0] > 0 ? -1 : 1);
  const hb = pic.bone({ x, y, parent: o.bone });
  const flat = (color, shade, at = 0.25) => ({ color, shade: shade ? { mode: 'cut', at, color: shade } : null, round: 0.6, texture: { amount: 0.5 }, strokes: false, edge: { rough: 1.1, pool: 0.25 }, receive: 0.3 });
  const plain = (color, o2 = {}) => ({ color, shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.5, inner: 1.5 }, receive: 0, ...o2 });
  const hairPaint = { ramp: [mx(P.hair, '#ffffff', 0.12), P.hair, mx(P.hair, P.hairShade, 0.6), P.hairShade], rampVariety: 0.8, round: 0.7, shade: null, texture: { amount: 0.7 },
    strokes: { flow: 'facet', size: Math.max(9, u(0.05)), len: 2.4, jitter: 0.2 }, edge: { rough: 1.8, pool: 0.2 }, receive: 0.25 };
  const V = P.veil ?? '#8a9a8c', VS = P.veilShade ?? '#4a5450';
  const veilPaint = { ramp: [mx(V, '#fff4e0', 0.12), V, mx(V, VS, 0.4)], rampVariety: 0.35, round: 0.7, shade: null, texture: { amount: 0.6 },
    strokes: { flow: 'facet', size: Math.max(12, u(0.07)), len: 2.6, jitter: 0.2, contrast: 0.35 }, edge: { rough: 1.6, pool: 0.25 }, receive: 0.3 };

  // ---- the turning machinery
  const pairs = [];                       // depth-skin pairs: [Fm, Fp], optionally hidden by a facing test
  const pair = (hide) => { const p = { m: pic.bone({ parent: hb }), p: pic.bone({ parent: hb }), hide }; pairs.push(p); return p; };
  const main = pair();
  const zOf = (px, py) => depth(px / H, py / H);
  // a shape built front on whose vertices take their depth from the field (or zf(X, y) in head units)
  const turned = (sh, pr = main, zf) => pic.shape({ ...sh, bones: [pr.m, pr.p], weight: (px, py) => clamp(((zf ? zf(px / H, py / H) : zOf(px, py)) / K + 1) / 2) });
  const sils = [];                        // ellipses seen from above: { b, w, d, z } (head units)
  const sil = (w, d, z) => { const b = pic.bone({ parent: hb }); sils.push({ b, w, d, z }); return b; };
  const anchors = [];                     // features: { b, X, y, Z, n (the normal's longitude), min (narrowest), abs (both sides face out: an ear), round (keeps its width: a lock), fold (the facing below which it is gone), shift }
  const anchor = (X, yy, Z, n, a = {}) => { const b = pic.bone({ x: u(X), y: u(yy), parent: hb }); anchors.push({ b, X, y: yy, Z, n, ...a }); return b; };
  const side = pic.bone({ parent: hb });  // the profile, drawn with x = Z

  // ---- behind the skull: the hair mass (seen round the crown and behind, down to the nape), or a
  // long curtain, or a veil that falls to the shoulders
  if (veil) pic.shape({ bone: sil(0.46, 0.54, -0.1), points: [...arc(0, -0.05, 0.46, 0.53, Math.PI, 2 * Math.PI, 14).map(([a, b]) => [u(a), u(b)]), [u(0.47), u(0.4)], [u(0.55), u(0.9)], [u(0.2), u(0.98)], [u(-0.2), u(0.98)], [u(-0.55), u(0.9)], [u(-0.47), u(0.4)]], ...veilPaint });
  else if (long) {
    const pts = arc(0, -0.04, 0.47, 0.52, Math.PI, 2 * Math.PI, 10).map(([a, b]) => [u(a), u(b)]);
    const hem = (a, b) => { for (let i = 0; i <= 4; i++) { const q = a + (b - a) * i / 4; pts.push([u(q), u(1.2 + (i % 2 ? 0.1 : 0) + R.range(0, 0.08))]); } };
    pts.push([u(0.5), u(0.4)], [u(0.56), u(1.0)]); hem(0.56, 0.2); pts.push([u(0.19), u(0.62)], [u(0.1), u(0.42)], [u(-0.1), u(0.42)], [u(-0.19), u(0.62)]);
    hem(-0.2, -0.56); pts.push([u(-0.56), u(1.0)], [u(-0.5), u(0.4)]);
    pic.shape({ bone: sil(0.5, 0.42, -0.2), points: pts, ...hairPaint, strokes: { flow: 'axis', angle: Math.PI / 2, size: Math.max(9, u(0.04)), len: 5, jitter: 0.08 } });
  } else if (hairKind !== 'bald' && hairKind !== 'none')
    pic.shape({ bone: sil(0.41, 0.52, -0.1), points: [...arc(0, -0.08, 0.41, 0.45, Math.PI * 0.92, Math.PI * 2.08, 16), [0.3, 0.3], [0, 0.36], [-0.3, 0.3]].map(([a, b]) => [u(a), u(b)]), ...hairPaint });

  // ---- ears, behind the skull's edge (seen front on, sticking out) ...
  const ears = !veil && !long;
  const EAR = (sc = 1) => SH.blob(0, 0, u(0.05) * sc, u(0.1), { seed: 21, n: 9 });
  if (ears) for (const s of [-1, 1]) pic.shape({ bone: anchor(s * (SKW + 0.012), 0.06, -0.02, s * Math.PI / 2, { abs: true, min: 0.35, fold: -0.3 }), points: EAR(), ...flat(P.skin, P.skinShade, 0.1) });

  // ---- the skull: hair over it, or skin when bald, or the veil
  const skullPaint = veil ? veilPaint : hairKind === 'bald' || hairKind === 'none' ? { ...flat(P.skin, P.skinShade, 0.42), shade: null, round: 0.7 } : { ...hairPaint, step: Math.max(2, u(0.01)) };
  const crown = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, c = Math.cos(a), s2 = Math.sin(a);
    const tuft = s2 < -0.5 && hairKind === 'short' ? (i % 2 ? 1.05 : 0.99) : 1;
    crown.push([u(c * SKW * tuft), u(-0.08 + s2 * (s2 < 0 ? 0.42 : 0.36) * tuft)]); }
  pic.shape({ bone: sil(SKW, SKD, SKZ), points: crown, ...skullPaint });

  // ---- the face: a mask of skin from the hairline to the chin, its outline points of the surface
  const hairline = veil ? -0.24 : hairKind === 'bald' || hairKind === 'none' ? -0.42 : -0.27;
  const mask = [];
  const right = [[0.1, hairline - 0.005], [0.22, hairline + 0.02], [0.31, hairline + 0.07], [0.355, -0.12], [0.37, 0.0], [0.365, 0.12], [0.335, 0.24], [0.28, 0.35], [0.19, 0.44], [0.09, 0.5]];
  if (hairKind === 'bald' || hairKind === 'none') right.splice(0, 3, [0.16, -0.45], [0.3, -0.35], [0.36, -0.2]);
  mask.push([0, hairline - 0.012], ...right, [0, 0.515], ...right.slice().reverse().map(([a, b]) => [-a, b]));
  const lineC = mx(P.skinShade, P.lash, 0.4);
  // (bald, the mask's back edge lies on skin: no line, or it shows as a seam down the cheek)
  turned({ points: mask.map(([a, b]) => [u(a), u(b)]), ...flat(P.skin, null), round: 0.7, texture: { amount: 0.18, angle: 0.3 }, ...(hairKind === 'bald' || hairKind === 'none' ? {} : { line: { width: Math.max(1.2, u(0.006)), color: lineC } }) });
  // the profile: forehead, brow, nose, lips, chin as seen from the side, its back edge inside the face
  const NS = o.nose ?? 1, nz = ([a, b]) => (b > 0.0 && b < 0.26 && a > 0.37 ? [0.37 + (a - 0.37) * NS, b] : [a, b]);
  const prof = [...PROFILE.map(nz), [0.24, 0.5], [0.24, 0.3], [0.26, 0.0], [0.24, -0.3]];
  pic.shape({ bone: side, points: prof.map(([a, b]) => [u(a), u(b)]), ...flat(P.skin, null), round: 0.5, texture: { amount: 0.18 }, edge: { rough: 0.8, pool: 0 } });
  // the nose's edge and its wing, under it the shade (on the side bone: they come with the profile)
  ribbon(pic, [[0.375, 0.0], [0.425, 0.1], [0.48, 0.17], [0.512, 0.215], [0.485, 0.24]].map(nz).map(([a, b]) => [u(a), u(b)]), (t) => Math.max(1, u(0.008)) * (0.4 + 0.6 * Math.sin(Math.PI * t)), { bone: side, ...plain(lineC) });
  pic.shape({ bone: side, points: SH.blob(u(0.37 + 0.085 * NS), u(0.225), u(0.02), u(0.011), { seed: 3, n: 8 }), ...plain(mx(P.skinShade, P.lash, 0.35)) });
  ribbon(pic, [[0.405, 0.335], [0.37, 0.338], [0.345, 0.335]].map(([a, b]) => [u(a), u(b)]), (t) => Math.max(1, u(0.008)) * (0.3 + 0.7 * Math.sin(Math.PI * t)), { bone: side, ...plain(mx(P.lip, P.lash, 0.45)) });

  // ---- the shade plane on the side away from the key (a painter's plane: temple, under the cheekbone,
  // the jaw), depth-skinned; it folds away with the cheek it lies on
  {
    const sp = pair({ n: sd * 1.1, cy: 0.15, key: true }), out = [], inn = [];
    for (let i = 0; i <= 10; i++) { const yy = -0.24 + i / 10 * 0.74; out.push([sd * (WIDTH(yy) - 0.004), yy]); }
    for (const [k, yy] of [[0.55, 0.46], [0.42, 0.33], [0.3, 0.18], [0.42, 0.07], [0.3, -0.04], [0.26, -0.15], [0.34, -0.24]]) inn.push([sd * WIDTH(yy) * (1 - k), yy]);
    turned({ points: [...out, ...inn].map(([a, b]) => [u(a), u(b)]), color: mx(P.skin, P.skinShade, 0.62), shade: null, round: 0, texture: { amount: 0.25, angle: 1.2 }, strokes: false, edge: { rough: 1.0, pool: 0.15 }, receive: 0.3 }, sp);
  }
  // ---- ears seen from the side, over the face's edge when they face the viewer
  if (ears) for (const s of [-1, 1]) {
    const b = anchor(s * SKW, 0.06, -0.03, s * Math.PI / 2, { fold: 0.25 });
    pic.shape({ bone: b, points: EAR(1.15), ...flat(P.skin, P.skinShade, 0.1) });
    pic.shape({ bone: b, points: SH.blob(u(0.008), u(0.01), u(0.022), u(0.05), { seed: 22, n: 8 }), ...plain(mx(P.skin, P.skinShade, 0.6), { edge: { rough: 0.6, soft: 1.5 } }) });
  }
  // cheeks: a soft blush; marks; deep sockets (a setan)
  for (const s of [-1, 1]) pic.shape({ bone: anchor(s * 0.22, 0.16, depth(0.22, 0.16), s * 0.6, { fold: 0.3 }), points: SH.blob(0, 0, u(0.075), u(0.045), { seed: 30 + s, n: 10 }), color: mx(P.skin, P.blush, 0.45), shade: null, round: 0,
    texture: { amount: 0.3 }, strokes: false, edge: { soft: Math.max(3, u(0.02)), rough: 0.8, pool: 0 }, receive: 0.3 });
  for (const [mxu, myu, r] of o.marks ?? []) pic.shape({ bone: anchor(mxu, myu, depth(mxu, myu), Math.asin(clamp(mxu / 0.38, -1, 1))), points: SH.blob(0, 0, u(r), u(r), { seed: Math.round(mxu * 100), n: 7 }), ...plain(mx(P.skinShade, P.lash, 0.3), { edge: { rough: 0.6, inner: 2 } }) });
  if (o.sockets) for (const s of [-1, 1]) pic.shape({ bone: anchor(s * 0.17, -0.005, depth(0.17, 0), s * 0.45), points: SH.blob(0, 0, u(0.115 * E), u(0.085 * E), { seed: 70 + s, n: 12, irregular: 0.08 }),
    color: mx(P.skin, mx(P.skinShade, '#000000', 0.35), o.sockets), shade: null, round: 0, texture: { amount: 0.3 }, strokes: false, edge: { soft: Math.max(2, u(0.012)), rough: 1, pool: 0.3 }, receive: 0.2 });

  // ---- the eyes (as kit/face.js, built round the anchor)
  const eyes = [];
  for (const s of [-1, 1]) {
    const ab = anchor(s * 0.165, 0, depth(0.165, 0), s * 0.42, { eye: true });
    const hw = u(0.078 * E), hh = u(0.05 * E);
    const top = (xx) => { const q = clamp(xx / hw, -1, 1); return -hh * Math.pow(1 - q * q, 0.62) - 0.12 * hh * q * s; };
    const bot = (xx) => { const q = clamp(xx / hw, -1, 1); return hh * 0.78 * Math.pow(1 - q * q, 0.9) - 0.12 * hh * q * s; };
    const n = 14, almond = [];
    for (let i = 0; i <= n; i++) { const xx = -hw + 2 * hw * i / n; almond.push([xx, top(xx)]); }
    for (let i = n - 1; i > 0; i--) { const xx = -hw + 2 * hw * i / n; almond.push([xx, bot(xx)]); }
    pic.shape({ bone: ab, points: almond, color: P.white, shade: { mode: 'cut', at: 0.35, color: mx(P.white, P.skinShade, 0.45) }, round: 0.5, texture: { amount: 0.25 }, strokes: false, edge: { rough: 0.5, inner: 2, pool: 0.15 }, receive: 0.2 });
    const ri = hh * 0.95, ib = pic.bone({ x: 0, y: hh * 0.05, parent: ab }), pb = pic.bone({ parent: ib });
    if (o.iris !== false) {
      pic.shape({ bone: ib, points: SH.blob(0, 0, ri, ri, { seed: 40 + s, n: 14, irregular: 0.02 }), ramp: [mx(P.iris, '#fff0d0', 0.25), P.iris, mx(P.iris, P.irisDark, 0.5), P.irisDark], rampVariety: 0.5,
        round: 0.9, shade: null, texture: { amount: 0.4 }, strokes: false, edge: { rough: 0.5, inner: 2, pool: 0.5 }, receive: 0.2, emissive: o.glow ?? 0 });
      for (let j = 0; j < 9; j++) { const a = j / 9 * Math.PI * 2 + R.signed(0.2), r0 = ri * 0.42, r1 = ri * R.range(0.7, 0.9);
        ribbon(pic, [[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a) * r1, Math.sin(a) * r1]], () => Math.max(0.8, ri * 0.07), { bone: ib, ...plain(mx(P.irisDark, P.iris, 0.3)) }); }
    }
    pic.shape({ bone: pb, points: SH.blob(0, 0, ri * 0.4, ri * 0.4, { seed: 50 + s, n: 10, irregular: 0.02 }), ...plain(mx(P.irisDark, '#000000', 0.3), { edge: { rough: 0.4, inner: 2 }, emissive: o.glow ? o.glow * 0.5 : 0 }) });
    const cl = pic.bone({ x: -ri * 0.32, y: -ri * 0.35, parent: ib });
    pic.shape({ bone: cl, points: SH.blob(0, 0, ri * 0.2, ri * 0.17, { seed: 60 + s, n: 8 }), ...plain('#fbf6ec', { edge: { rough: 0.3, inner: 1.5 }, emissive: 0.15 }) });
    // the lower lid rides lb (a smile, a squint lifts it); the upper lid ub scales about the eye's line (a blink)
    const eyeAt = pic.bone({ parent: ab }), lb = pic.bone({ parent: ab }), lowPts = [];
    const botC = (xx) => bot(clamp(xx, -hw, hw));
    for (let i = 0; i <= n; i++) { const xx = -hw * 1.08 + 2.16 * hw * i / n; lowPts.push([xx, botC(xx) + 0.5]); }
    for (let i = n; i >= 0; i--) { const xx = -hw * 1.08 + 2.16 * hw * i / n; lowPts.push([xx, botC(xx) + hh * 0.75]); }
    pic.shape({ bones: [eyeAt, lb], weight: (px, py) => (py < botC(px) + hh * 0.3 ? 1 : 0), points: lowPts, ...plain(P.skin, { edge: { rough: 0.25, inner: 1, pool: 0.05 }, receive: 0.3 }) });
    ribbon(pic, [[-hw * 0.7, botC(-hw * 0.7) + 1.5], [0, botC(0) + 2], [hw * 0.8, botC(hw * 0.8) + 1]], (t) => Math.max(0.8, hh * 0.06) * Math.sin(Math.PI * t) + 0.3, { bone: lb, ...plain(mx(P.skinShade, P.lash, 0.3)) });
    const ub = pic.bone({ parent: ab }), lid = [], crease = (xx) => top(xx) - hh * 0.38;
    for (let i = 0; i <= n; i++) { const xx = -hw * 1.1 + 2.2 * hw * i / n; lid.push([xx, crease(clamp(xx, -hw, hw))]); }
    for (let i = n; i >= 0; i--) { const xx = -hw * 1.1 + 2.2 * hw * i / n; lid.push([xx, top(clamp(xx, -hw, hw)) + 0.4]); }
    pic.shape({ bones: [eyeAt, ub], weight: (px, py) => (py > crease(clamp(px, -hw, hw)) + hh * 0.2 ? 1 : 0), points: lid, ...plain(mx(P.skin, P.skinShade, 0.25), { edge: { rough: 0.25, inner: 1, pool: 0.05 }, receive: 0.3 }) });
    const lash = []; for (let i = 0; i <= 8; i++) { const xx = -hw * 0.98 + 1.96 * hw * i / 8; lash.push([xx, top(xx) + 0.6]); }
    const flick = [s * hw * 1.18, top(s * hw) - hh * 0.22];
    const lashPts = s > 0 ? [...lash, flick] : [...lash.slice().reverse(), flick];
    pic.shape({ bone: ub, points: SH.ribbon(lashPts, (t) => Math.max(1.2, hh * 0.22) * (0.35 + 0.65 * Math.sin(Math.PI * clamp(t * 1.1))), { cap: { start: 'round', end: 'point' } }), ...plain(P.lash, { edge: { rough: 0.6, inner: 1.5 } }) });
    ribbon(pic, [[-hw * 0.8, crease(-hw * 0.8) + hh * 0.1], [0, crease(0) + hh * 0.05], [hw * 0.85, crease(hw * 0.85) + hh * 0.12]], (t) => Math.max(0.7, hh * 0.05) * Math.sin(Math.PI * t) + 0.3, { bone: eyeAt, ...plain(mx(P.skinShade, P.lash, 0.2)) });
    eyes.push({ ab, ib, pb, ub, lb, hw, hh, ri, s });
  }
  // ---- brows: tapered strokes from their inner ends (raise, tilt)
  const brows = [];
  for (const s of [-1, 1]) {
    const ab = anchor(s * 0.14, -0.1, depth(0.14, -0.1), s * 0.38), bb = pic.bone({ x: -s * u(0.07), parent: ab }), L = u(0.15);
    pic.shape({ bone: bb, points: SH.ribbon([[0, 0], [s * L * 0.5, -u(0.018)], [s * L, u(0.008)]], (t) => u(0.024) * (1 - 0.6 * t) + 0.8, { cap: { start: 'round', end: 'point' } }),
      color: mx(o.brow ?? P.hair, P.skinShade, 0.15), shade: null, round: 0, texture: { amount: 0.6 }, strokes: false, edge: { rough: 0.9, inner: 2 }, receive: 0.2 });
    brows.push({ bb, s });
  }
  // ---- the nose seen front on: its shade plane and nostrils (they narrow away as the profile comes)
  {
    const nb = anchor(0, 0, 0.47, 0, { fold: 0.5 }), ns = pic.key[0] > 0 ? -1 : 1;
    pic.shape({ bone: nb, points: [[ns * u(0.012), u(0.04)], [ns * u(0.045), u(0.17)], [ns * u(0.06), u(0.22)], [ns * u(0.02), u(0.23)], [0, u(0.2)]],
      color: mx(P.skin, P.skinShade, 0.55), shade: null, round: 0, texture: { amount: 0.4 }, strokes: false, edge: { rough: 0.8, inner: 2, pool: 0.2 }, receive: 0.3 });
    for (const s of [-1, 1]) pic.shape({ bone: nb, points: SH.blob(s * u(0.03), u(0.215), u(0.014), u(0.008), { seed: 70 + s, n: 7 }), ...plain(mx(P.skinShade, P.lash, 0.35), { edge: { rough: 0.4, inner: 1.5 } }) });
  }
  // ---- age: folds from the nose's wings, bags under the eyes, a line on the brow (o.age 0..1)
  const age = o.age ?? 0;
  if (age > 0) {
    const lw = Math.max(0.8, u(0.006) * (0.6 + age)), c1 = mx(P.skin, P.skinShade, 0.8), c2 = mx(P.skin, P.skinShade, 0.6);
    for (const s of [-1, 1]) {
      ribbon(pic, [[s * 0.06, 0.2], [s * 0.1, 0.28], [s * 0.115, 0.35]].map(([a, b]) => [u(a), u(b)]), (t) => lw * 1.3 * Math.sin(Math.PI * t) + 0.3, { pair: main, depthOf: zOf, ...plain(c1) });
      ribbon(pic, [[-0.07, 0.075], [0, 0.088], [0.08, 0.072]].map(([a, b]) => [u(a), u(b)]), (t) => lw * Math.sin(Math.PI * t) + 0.3, { bone: eyes[s < 0 ? 0 : 1].ab, ...plain(c2) });
    }
    ribbon(pic, [[-0.12, -0.2], [0, -0.215], [0.12, -0.2]].map(([a, b]) => [u(a), u(b)]), (t) => lw * 0.8 * Math.sin(Math.PI * t) + 0.3, { pair: main, depthOf: zOf, ...plain(mx(P.skin, P.skinShade, 0.5)) });
  }
  // ---- the mouth (as kit/face.js): the inside opens on mb, the lower lip on the jaw, the lip line on
  // the corners' bones; at the side it narrows only to a third (the lips turn round the teeth)
  const mA = anchor(0, 0.33, 0.4, 0, { min: 0.3, shift: 0.1, fold: -1 }), mw = u(0.085) * (o.mouth ?? 1);
  const mb = pic.bone({ parent: mA, sy: 0.05 }), jb = pic.bone({ parent: mA });
  const cL = pic.bone({ parent: mA }), cR = pic.bone({ parent: mA }), cM = pic.bone({ parent: mA });   // no bind pose: they rest at 0 and move by offsets
  const cornerSkin = (px) => { const q = px / mw; return q < 0 ? [cM, cL, clamp(-q) ** 1.5] : [cM, cR, clamp(q) ** 1.5]; };
  const inside = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; inside.push([Math.cos(a) * mw * 0.9, (Math.sin(a) > 0 ? 1 : 0.35) * Math.sin(a) * u(0.07)]); }
  pic.shape({ bone: mb, points: inside, ...plain(o.maw ?? '#4a2028', { texture: { amount: 0.3 }, edge: { rough: 0.6, inner: 2 } }) });
  if (o.teeth === 'sharp') for (const top of [true, false]) {   // a row of points, upper and lower
    const row = [], n = 7, yb = top ? -u(0.05) : u(0.06), dir = top ? 1 : -1;
    for (let i = 0; i <= n * 2; i++) { const xx = -mw * 0.8 + 1.6 * mw * i / (n * 2); row.push([xx, yb + (i % 2 ? dir * u(0.05) : 0)]); }
    row.push([mw * 0.8, yb - dir * u(0.02)], [-mw * 0.8, yb - dir * u(0.02)]);
    pic.shape({ bone: mb, points: row, ...plain('#e6dcc4', { edge: { rough: 0.4, inner: 1.2 } }) });
  } else pic.shape({ bone: mb, points: inside.filter(([, yy]) => yy <= 0.001).map(([xx, yy]) => [xx * 0.85, yy * 0.7]).concat([[mw * 0.7, u(0.012)], [-mw * 0.7, u(0.012)]]), ...plain(o.teeth ?? '#efe8de', { edge: { rough: 0.4, inner: 1.5 } }) });
  pic.shape({ bone: jb, points: SH.blob(0, u(0.028), mw * 0.62, u(0.02), { seed: 80, n: 10 }), color: mx(P.skin, P.lip, 0.4), shade: null, round: 0, texture: { amount: 0.3 }, strokes: false, edge: { rough: 0.7, soft: 1.5 }, receive: 0.3 });
  const lipPath = []; for (let i = 0; i <= 10; i++) { const q = -1 + 2 * i / 10; lipPath.push([q * mw, u(0.006) * (1 - q * q) - u(0.004)]); }
  // a torn grin: the mouth's line carries on up into the cheeks, a cut that was never a mouth
  if (o.torn) for (const s of [-1, 1]) pic.shape({ bone: s < 0 ? cL : cR, points: SH.ribbon([[s * mw * 0.9, 0], [s * mw * 1.5, -u(0.03)], [s * mw * 2.1, -u(0.09)]], (t) => Math.max(1.2, u(0.012)) * (1 - t) + 0.5, { cap: { start: 'round', end: 'point' } }), ...plain(mx(P.lip, P.lash, 0.6)) });
  pic.shape({ skin: (px) => cornerSkin(px), points: SH.ribbon(lipPath, (t) => Math.max(1.4, u(0.011)) * (0.45 + 0.55 * Math.sin(Math.PI * t)), { cap: { start: 'point', end: 'point' } }), ...plain(mx(P.lip, P.lash, 0.45)) });
  // ---- a goatee and moustache, depth-skinned (they turn with the chin)
  if (o.beard) {
    const bc = o.beardColor ?? P.hair;
    turned({ points: [[-0.08, 0.42], [0, 0.4], [0.08, 0.42], [0.1, 0.5], [0.05, 0.6], [0, 0.63], [-0.05, 0.6], [-0.1, 0.5]].map(([a, b]) => [u(a), u(b)]), ...hairPaint, ramp: [mx(bc, '#ffffff', 0.15), bc, mx(bc, P.hairShade, 0.4)] }, main, (X, yy) => FRONT(Math.min(yy, 0.5)) - 1.6 * X * X + 0.01);
    turned({ points: SH.ribbon([[-0.1, 0.3], [-0.04, 0.285], [0, 0.29], [0.04, 0.285], [0.1, 0.3]].map(([a, b]) => [u(a), u(b)]), (t) => u(0.022) * Math.sin(Math.PI * t) + 0.6, { cap: { start: 'point', end: 'point' } }),
      color: bc, shade: null, round: 0, texture: { amount: 0.5 }, strokes: false, edge: { rough: 0.8 }, receive: 0.3 }, main, (X, yy) => FRONT(yy) - 1.6 * X * X + 0.02);
  }

  // ---- hair in front: a fringe of locks from the hairline (short or lank), a cap of tufts; a peci;
  // a veil's wrap round the face; long hair's locks over the face (kunti)
  const locks = [];
  if (veil) {
    // the kerudung round the face: over the forehead, down the cheeks, under the chin; depth-skinned
    // two halves meeting at the forehead and under the chin (one closed ring cannot be a shape)
    for (const s of [-1, 1]) {
      const band = [[0, -0.31], [s * 0.2, -0.3], [s * 0.37, -0.22], [s * 0.42, -0.05], [s * 0.43, 0.15], [s * 0.4, 0.36], [s * 0.3, 0.55], [s * 0.13, 0.66], [0, 0.69], [0, 0.6], [s * 0.1, 0.55], [s * 0.2, 0.46], [s * 0.3, 0.33], [s * 0.345, 0.15], [s * 0.35, -0.05], [s * 0.3, -0.19], [s * 0.15, -0.235], [0, -0.245]];
      turned({ points: band.map(([a, b]) => [u(a), u(b)]), ...veilPaint }, pair({ n: s * 1.0, cy: 0.2 }), (X, yy) => Math.max(depth(X, Math.min(yy, 0.5)), SKZ) + 0.03);
    }
  } else if (hairKind === 'short' || hairKind === 'lank') {
    const nL = o.locks ?? 9;
    for (let i = 0; i < nL; i++) {
      const q = -1 + 2 * (i + 0.5) / nL, X = q * 0.3, yy = hairline - 0.05 + 0.05 * q * q;
      const b = anchor(X, yy, depth(X, yy) + 0.02, Math.asin(clamp(X / 0.4, -1, 1)), { fold: 0.05, round: true }), lb = pic.bone({ parent: b });
      const len = u((hairKind === 'lank' ? 0.34 : 0.2) * R.range(0.85, 1.15)), dir = q * 0.9 + R.signed(0.15) + (o.part ?? 0.2);
      const tip = [Math.sin(dir) * len * 0.7, len * (Math.abs(q) > 0.6 ? 1 : 0.75)];
      locks.push({ bone: lb, phase: R.range(0, 6.28) });
      pic.shape({ bone: lb, points: SH.ribbon([[0, -u(0.04)], [tip[0] * 0.4, tip[1] * 0.35], [tip[0] * 0.8, tip[1] * 0.75], tip], (t) => u(0.07) * (1 - t) ** 0.8 + 1, { cap: { start: 'round', end: 'point' } }), ...hairPaint,
        strokes: { flow: 'axis', size: Math.max(7, u(0.03)), len: 4, jitter: 0.2 } });
    }
  }
  if (o.cap === 'peci') {
    const cb = sil(0.4, 0.44, -0.06), C = P.cap ?? '#2a2238';
    pic.shape({ bone: cb, points: [[-0.4, -0.2], [-0.41, -0.46], [-0.2, -0.53], [0.2, -0.53], [0.41, -0.46], [0.4, -0.2], [0.2, -0.17], [-0.2, -0.17]].map(([a, b]) => [u(a), u(b)]),
      color: C, shade: { mode: 'cut', at: 0.3, color: mx(C, '#000000', 0.4) }, round: 0.7, texture: { amount: 0.5 }, strokes: false, edge: { rough: 0.8, pool: 0.2 }, receive: 0.4 });
    pic.shape({ bone: cb, points: SH.ribbon([[-0.38, -0.47], [0, -0.52], [0.38, -0.47]].map(([a, b]) => [u(a), u(b)]), () => Math.max(1, u(0.01)), { cap: { start: 'point', end: 'point' } }), ...plain(mx(C, '#ffffff', 0.25)) });
  }
  // long hair over the face: locks from the crown down past the chin, on the shade side first
  for (let i = 0; i < (o.cover ?? 0); i++) {
    const s2 = sd * (i % 3 === 2 ? -1 : 1), X = s2 * (0.05 + 0.08 * (i % 4) + R.range(0, 0.04));
    const b = anchor(X, -0.42, depth(X, -0.3) + 0.03, Math.asin(clamp(X / 0.4, -1, 1)), { fold: 0.15, round: true }), lb = pic.bone({ parent: b }), len = u(R.range(0.95, 1.25));
    locks.push({ bone: lb, phase: R.range(0, 6.28) });
    pic.shape({ bone: lb, points: SH.ribbon([[0, 0], [s2 * u(0.03), len * 0.3], [s2 * u(R.range(0.02, 0.06)), len * 0.65], [s2 * u(R.range(-0.01, 0.05)), len]], (t) => u(0.05) * (1 - t) ** 0.6 + 1, { cap: { start: 'round', end: 'point' } }), ...hairPaint,
      strokes: { flow: 'axis', size: Math.max(7, u(0.025)), len: 6, jitter: 0.1 } });
  }
  // long hair at the sides of the face, in front of the ears (they hang by the cheeks at every turn)
  if (long) for (const s of [-1, 1]) {
    const b = anchor(s * 0.36, -0.3, 0.02, s * Math.PI / 2, { fold: -0.35, abs: true, min: 0.35 }), lb = pic.bone({ parent: b });
    locks.push({ bone: lb, phase: R.range(0, 6.28) });
    pic.shape({ bone: lb, points: SH.ribbon([[0, 0], [s * u(0.04), u(0.4)], [s * u(0.06), u(0.9)], [s * u(0.04), u(1.35)]], (t) => u(0.08) * (1 - t) ** 0.5 + 1, { cap: { start: 'round', end: 'point' } }), ...hairPaint,
      strokes: { flow: 'axis', angle: Math.PI / 2, size: Math.max(9, u(0.035)), len: 5, jitter: 0.1 } });
  }

  // ---- per frame
  const rest = { x, y }, kx = pic.key[0] / Math.hypot(pic.key[0], pic.key[1]);
  let yaw = 0;
  const api = {
    hb, eyes, brows, H,
    pupil: (i) => eyes[i].pb,
    eye: (i) => { const m = eyes[i].pb.matrix(); return [m[4], m[5]]; },
    at: (X, yy, Z = depth(X, yy)) => { const a = yaw * Math.PI / 2, px = u(X * Math.cos(a) + Z * Math.sin(a)), py = u(yy), m = hb.matrix(); return [m[0] * px + m[2] * py + m[4], m[1] * px + m[3] * py + m[5]]; },
    pose(c = {}, t = 0) {
      yaw = clamp(c.yaw ?? 0, -1, 1);
      const a = yaw * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      for (const p of pairs) {
        let sy = 1, dy = 0;
        if (p.hide) {
          const f = Math.cos(a + p.hide.n), dark = p.hide.key ? sstep(0.15, 0.4, -Math.sin(a + p.hide.n) * kx) : 1;
          sy = sstep(0.08, 0.35, f) * dark; dy = u(p.hide.cy) * (1 - sy);
        }
        if (sy < 0.02) { p.m.set({ x: 0, y: u(p.hide.cy), sx: 0, sy: 0 }); p.p.set({ x: 0, y: u(p.hide.cy), sx: 0, sy: 0 }); continue; }
        p.m.set({ x: -u(K) * sa, sx: Math.max(0.02, ca), sy, y: dy }); p.p.set({ x: u(K) * sa, sx: Math.max(0.02, ca), sy, y: dy });
      }
      for (const S of sils) { const w = Math.hypot(S.w * ca, S.d * sa); S.b.set({ x: u(S.z * sa), sx: w / S.w }); }
      side.set({ sx: Math.abs(sa) < 1e-3 ? 1e-3 : sa });
      for (const A of anchors) {
        const f = Math.cos(a + A.n), px = u(A.X * ca + A.Z * sa - (A.shift ?? 0) * sa);
        const sx = A.round ? 1 : Math.max(A.min ?? 0, A.abs ? Math.abs(f) : f), gone = f < (A.fold ?? 0.08);
        A.b.set(gone ? { x: px, y: u(A.y), sx: 0, sy: 0 } : { x: px, y: u(A.y), sx, sy: 1 });
      }
      const shut = clamp(Math.max(c.blink ?? 0, (c.lid ?? 0) * 0.55 + 0.1 * clamp(c.smile ?? 0)), -0.4, 1);
      for (const e of eyes) {
        e.ub.set({ sy: 1 - 1.8 * shut });
        e.lb.set({ y: -e.hh * 0.9 * clamp((c.low ?? 0) + 0.35 * clamp(c.smile ?? 0)) });
        // the eyeball is round: turned, the iris moves toward the way the face looks
        e.ib.set({ x: ((c.gaze?.[0] ?? 0) * 0.42 + sa * 0.35) * e.hw, y: e.hh * 0.05 + (c.gaze?.[1] ?? 0) * e.hh * 0.35 });
        e.pb.set({ s: c.pupil ?? 1 });
      }
      for (const b of brows) b.bb.set({ x: -b.s * u(0.07), y: -u(0.03) * (c.brow ?? 0) + u(0.012) * clamp(c.smile ?? 0), rot: -b.s * (c.tilt ?? 0) * 0.35 });
      const sm = c.smile ?? 0, op = clamp(c.open ?? 0);
      cL.set({ x: -mw * 0.12 * sm, y: -u(0.03) * sm }); cR.set({ x: mw * 0.12 * sm, y: -u(0.03) * sm });
      cM.set({ y: u(0.006) * Math.max(0, sm) });
      mb.set({ sy: 0.05 + op, sx: 1 + 0.1 * sm }); jb.set({ y: u(0.07) * op });
      hb.set({ x: rest.x, y: rest.y + u(0.03) * (c.nod ?? 0), rot: c.roll ?? 0, sx: o.wide ?? 1, sy: 1 - 0.06 * (c.nod ?? 0) });
      for (const L of locks) L.bone.set({ rot: 0.05 * Math.sin(t * 1.3 + L.phase) + (c.hairLean ?? 0) });
      return this;
    },
  };
  api.pose({});
  return api;
}

// points of an ellipse arc (head units)
function arc(cx, cy, rx, ry, a0, a1, n) { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
// a pointed band along a path, on a bone or depth-skinned (o.pair + o.depthOf(px, py) in px)
function ribbon(pic, path, w, o) {
  const { pair: pr, depthOf, bone, ...paint } = o;
  const rig = pr ? { bones: [pr.m, pr.p], weight: (px, py) => clamp((depthOf(px, py) / K + 1) / 2) } : { bone };
  return pic.shape({ ...rig, points: SH.ribbon(path, w, { cap: { start: 'point', end: 'point' } }), ...paint });
}

// The neck and shoulders under a turning head (head units of the head's H; (x, y) = the head's middle).
// The chest is wide front on and narrow from the side; it turns by `body` of the head's yaw.
export function torso(pic, x, y, H, o = {}) {
  const P = { ...FACE_PAINT, shirt: '#d8402c', shirtShade: '#8a2238', ...(o.P ?? {}) }, u = (v) => v * H;
  const b = pic.bone({ x, y, parent: o.bone }), nk = pic.bone({ parent: b }), ch = pic.bone({ parent: b }), fr = pic.bone({ parent: ch });
  const cloth = (c, sh) => ({ ramp: [mx(c, '#fff2dc', 0.18), c, mx(c, sh, 0.55), sh], rampVariety: 0.8, round: 0.7, shade: null, texture: { amount: 0.8 },
    strokes: { flow: 'facet', size: Math.max(10, u(0.06)), len: 1.8, straight: true, jitter: 0.3 }, edge: { rough: 1.6, pool: 0.3 }, receive: 0.3 });
  pic.shape({ bone: nk, points: [[u(-0.13), u(0.25)], [u(0.13), u(0.25)], [u(0.16), u(0.8)], [u(-0.16), u(0.8)]], color: P.skin, shade: { mode: 'cut', at: -0.2, color: P.skinShade }, round: 0.5, texture: { amount: 0.4 }, strokes: false, edge: { rough: 1 }, receive: 0.3 });
  pic.shape({ bone: nk, points: SH.blob(0, u(0.47), u(0.15), u(0.07), { seed: 3, n: 10 }), color: mx(P.skin, P.skinShade, 0.7), shade: null, round: 0, texture: { amount: 0.3 }, strokes: false, edge: { rough: 1, soft: 2 }, receive: 0.2 });
  const L = o.len ?? 1.95;
  // the chest: the slope from the neck to the shoulder, the deltoid's round, the side tapering to the waist
  const wst = (yy) => 0.9 - 0.2 * Math.max(0, Math.min(1, (yy - 1.3) / 1.1));
  const half = [[0.15, 0.69], [0.42, 0.74], [0.72, 0.86], [0.88, 0.98], [0.93, 1.18], [0.9, 1.45], ...[1.8, 2.2, 2.6, 3.0].filter((v) => v < L).map((v) => [wst(v), v]), [wst(L), L]];
  pic.shape({ bone: ch, points: [...half, [0, L + 0.01], ...half.slice().reverse().map(([a, c]) => [-a, c])].map(([a, c]) => [u(a), u(c)]), ...cloth(P.shirt, P.shirtShade) });
  clothes(pic, ch, half, L, u, P, o.top ?? {});
  if (o.veil) pic.shape({ bone: ch, points: [[-0.5, 0.3], [-0.66, 0.8], [-0.8, 1.3], [-0.3, 1.42], [0, 1.5], [0.3, 1.42], [0.8, 1.3], [0.66, 0.8], [0.5, 0.3]].map(([a, c]) => [u(a), u(c)]), ...cloth(P.veil ?? '#8a9a8c', P.veilShade ?? '#4a5450') });
  else if (o.hood !== false) {   // a hoodie: the neckline and its strings
    pic.shape({ bone: fr, points: SH.ribbon([[-0.3, 0.74], [0, 0.84], [0.3, 0.74]].map(([a, c]) => [u(a), u(c)]), () => Math.max(2, u(0.02)), { cap: { start: 'round', end: 'round' } }), color: mx(P.shirtShade, '#000000', 0.15), shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.5 }, receive: 0 });
    for (const s of [-1, 1]) pic.shape({ bone: fr, points: SH.ribbon([[s * 0.12, 0.95], [s * 0.14, 1.2], [s * 0.12, 1.42]].map(([a, c]) => [u(a), u(c)]), () => Math.max(2, u(0.022)), { cap: { start: 'round', end: 'round' } }), color: '#efe4d4', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.5 }, receive: 0 });
  }
  return { bone: b, pose(yaw = 0, body = 0.45) {
    const a = yaw * body * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
    nk.set({ sx: Math.hypot(ca, 1.05 * sa) });
    ch.set({ sx: (o.build ?? 1) * Math.hypot(ca, 0.42 * sa) });
    fr.set({ x: u(0.3 * sa), sx: Math.max(0, ca) });
  } };
}

// What a shirt adds over the chest's shape (head units, front on, on the chest's bone): a motif inside the
// silhouette (`half`: its right edge, top to bottom) and the neck of its kind.
//   top: { kind: 'kaos' | 'kemeja' | 'koko' | 'daster' | 'hoodie', motif: 'polos' | 'garis' | 'kotak' | 'batik', color2 }
export const TOPS = ['kaos', 'kemeja', 'koko', 'daster', 'hoodie'], MOTIFS = ['polos', 'garis', 'kotak', 'batik'];
function clothes(pic, ch, half, L, u, P, top) {
  const W = (yy) => { for (let i = 1; i < half.length; i++) if (half[i][1] >= yy) { const [a0, b0] = half[i - 1], [a1, b1] = half[i]; return a0 + (a1 - a0) * (yy - b0) / ((b1 - b0) || 1); } return half[half.length - 1][0]; };
  const c2 = top.color2 ?? mx(P.shirt, '#f4ecdc', 0.55), flat = (color) => ({ color, shade: null, round: 0, texture: { amount: 0.4 }, strokes: false, edge: { rough: 0.9, pool: 0.15 }, receive: 0.3 });
  const band = (y0, y1, x0 = null, x1 = null) => {   // a band across the chest between y0 and y1, kept inside it
    const pts = [], n = 4; for (let i = 0; i <= n; i++) { const yy = y0 + (y1 - y0) * i / n, w = W(yy) - 0.03; pts.push([x1 === null ? w : Math.min(x1, w), yy]); }
    for (let i = n; i >= 0; i--) { const yy = y0 + (y1 - y0) * i / n, w = W(yy) - 0.03; pts.push([x0 === null ? -w : Math.max(x0, -w), yy]); }
    return pts.map(([a, b]) => [u(a), u(b)]);
  };
  const m = top.motif ?? 'polos';
  if (m === 'garis') for (let yy = 1.0; yy < L - 0.1; yy += 0.32) pic.shape({ bone: ch, points: band(yy, yy + 0.12), ...flat(c2) });
  if (m === 'kotak') {
    for (let yy = 1.0; yy < L - 0.1; yy += 0.4) pic.shape({ bone: ch, points: band(yy, yy + 0.16), ...flat(mx(P.shirt, c2, 0.6)) });
    for (let xx = -0.8; xx < 0.8; xx += 0.4) pic.shape({ bone: ch, points: band(0.95, L - 0.04, xx, xx + 0.16), ...flat(mx(P.shirt, c2, 0.45)) });
  }
  if (m === 'batik') for (let yy = 1.05; yy < L - 0.15; yy += 0.3) for (let xx = -0.75; xx < 0.8; xx += 0.3) {
    const ox = xx + ((Math.round(yy / 0.3) % 2) ? 0.15 : 0); if (Math.abs(ox) > W(yy) - 0.12) continue;
    pic.shape({ bone: ch, points: SH.blob(u(ox), u(yy), u(0.07), u(0.05), { seed: Math.round((xx + 2) * 50 + yy * 9), n: 8 }), ...flat(c2) });
    pic.shape({ bone: ch, points: SH.blob(u(ox), u(yy), u(0.025), u(0.025), { seed: 3, n: 6 }), ...flat(mx(P.shirtShade, '#000000', 0.2)) });
  }
  const k = top.kind ?? 'kaos', dk = mx(P.shirtShade, '#000000', 0.2);
  const line = (pts, w) => pic.shape({ bone: ch, points: SH.ribbon(pts.map(([a, b]) => [u(a), u(b)]), () => Math.max(1.5, u(w)), { cap: { start: 'round', end: 'round' } }), ...flat(dk) });
  if (k === 'kaos') line([[-0.22, 0.72], [0, 0.82], [0.22, 0.72]], 0.025);
  if (k === 'kemeja' || k === 'koko') {
    line([[0, 0.8], [0, L - 0.05]], 0.012);                               // the placket
    for (let yy = 1.0; yy < L - 0.2; yy += 0.35) pic.shape({ bone: ch, points: SH.blob(u(0.04), u(yy), u(0.018), u(0.018), { seed: 5, n: 6 }), ...flat(c2) });
    if (k === 'kemeja') for (const s of [-1, 1]) pic.shape({ bone: ch, points: [[s * 0.06, 0.8], [s * 0.26, 0.7], [s * 0.3, 0.92], [s * 0.1, 0.98]].map(([a, b]) => [u(a), u(b)]), ...flat(mx(P.shirt, '#fff4e4', 0.15)), line: { width: Math.max(1, u(0.006)), color: dk } });
    else pic.shape({ bone: ch, points: SH.ribbon([[-0.2, 0.72], [0, 0.78], [0.2, 0.72]].map(([a, b]) => [u(a), u(b)]), () => u(0.06), { cap: { start: 'round', end: 'round' } }), ...flat(mx(P.shirt, '#fff4e4', 0.2)) });
  }
  if (k === 'daster') line([[-0.3, 0.72], [0, 0.95], [0.3, 0.72]], 0.02);
}
