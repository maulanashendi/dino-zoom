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
import { place } from './motion.js';

const lerp = (a, b, t) => a + (b - a) * t;
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
export const toHex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');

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
export function painter(pic, o) {
  const notan = !!o.notan;
  const flat = o.flat ? { stroke: 9, ...(o.flat === true ? {} : o.flat) } : null;
  // flat: a figure as designed shapes, not modelled volume: one base and one hard-cut shade per shape,
  // strokes broad enough to see in a small frame
  // flat.facet: cloth and hair in facets of a four-paint ramp (lit, base, half shade, shade) instead of one cut
  const rampOf = (s) => flat.facet && s.strokes && s.color && s.shade?.color
    ? { ramp: [toHex(mix(s.color, '#fff2dc', flat.lift ?? 0.3)), s.color, toHex(mix(s.color, s.shade.color, 0.55)), s.shade.color], rampVariety: flat.variety ?? 0.9, round: 0.7 } : null;
  // skin (no strokes): three paints in bands, lit side to shade, so a limb or a face has planes too
  const skinRamp = (s) => flat.facet && !s.strokes && s.color && s.shade?.color && (s.round ?? 0) >= 0.7
    ? { ramp: [toHex(mix(s.color, '#fff2dc', (flat.lift ?? 0.3) * 0.6)), s.color, toHex(mix(s.color, s.shade.color, 0.6)), s.shade.color], rampVariety: 0.35 } : null;
  const flatten0 = (s) => ({ ...s, round: Math.min(s.round ?? 0.8, 0.3), line: s.line && { ...s.line, width: Math.max(s.line.width ?? 1.6, (o.line ?? 1.2) * 0.75) },   // small parts (fingers) keep a line that reads
    shade: s.shade ? { ...s.shade, mode: 'cut', at: flat.at ?? s.shade.at } : s.shade,
    strokes: s.strokes ? { ...s.strokes, size: Math.max(s.strokes.size ?? 0, flat.stroke), len: 4, contrast: Math.max(s.strokes.contrast ?? 1, 0.9),
      ...(rampOf(s) ? { flow: 'facet', len: 1.7, straight: true, jitter: 0.3 } : {}) } : s.strokes, ...rampOf(s) });
  // a shape painted smooth in the modelled style (a head: stroke contrast under 0.3) is skin here: bands, no facets
  const flatten = (s0) => { const s = s0.strokes && (s0.strokes.contrast ?? 1) < 0.3 ? { ...s0, strokes: false } : s0, k = skinRamp(s), f = flatten0(s); return k ? { ...f, ...k, round: 0.8 } : f; };
  return (s) => pic.shape(notan
    ? { points: s.points, bone: s.bone, bones: s.bones, weight: s.weight, skin: s.skin, color: '#0b0b0c', shade: null, texture: null, strokes: false, receive: 0, edge: { rough: 0.8 } }
    : flat ? flatten({ cast: true, line: s.noLine ? undefined : { width: o.line ?? 1.2 }, ...s })
    : { cast: true, line: s.noLine ? undefined : { width: o.line ?? 1.2 }, ...s });
}

// The human (skeleton, man, personas, poseHuman, reachMouth) lives in kit/human.js.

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
  paint({ ...hc, points: HP([[-0.2, -1.2], [-0.16, -1.48], [-0.3, -1.66], [-0.48, -1.72], [-0.36, -1.8], [-0.12, -1.78], [0.02, -1.88], [0.14, -1.72], [0.32, -1.68], [0.2, -1.52], [0.22, -1.2]]) });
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
  face([[-0.32, 0.42], [-0.05, 0.4], [0.24, 0.45], [0.26, 0.56], [0.02, 0.62], [-0.28, 0.56]], P.mouth, 1.0, 0);   // lips barely parted, crooked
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
  const hM = place(pg.hb, pg.neck, [nk[0] + hl[0], nk[1] + hl[1] + nod * 0.3 * pg.u], rot + (o.bend ?? 0) + (o.head ?? 0), Math.sqrt(sx), Math.sqrt(sy) * (1 - 0.2 * nod));
  return { feet, neck: nk, head: hM, chest: uM(pg.chest) };
}
