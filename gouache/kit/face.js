// A face seen from the front (or turned up to three quarters), for close-ups the side-view rig of
// human.js cannot carry (owner, 2026-12-18, after dino-zoom's front-face kit). Built calm and rigged,
// like the profile: an expression is a pose of bones, never a new mesh.
//   const f = K.face(pic, x, y, H, { P, turn, eye, hair, marks, bone })   // (x, y) = middle of the head, H = crown to chin
//   f.pose({ blink, lid, low, gaze: [x, y], brow, tilt, smile, open, pupil, nod, roll }, t)   // per frame
//   f.pupil(i) -> the bone of eye i's pupil (0 = picture left): an aperture can sit on it (kit/aperture.js)
//   K.bust(pic, x, y, H, { P, hood, veil, len, turn }) the neck, shoulders and a hoodie under a face of head height H
// Paints P: skin, skinShade, lip, blush, hair, hairShade, iris, irisDark, white, lash (a deep colour,
// never black).
// The look (../CLAUDE.md): flat designed shapes, one base and one hard-cut shade per shape, no value
// planes on the face. The eye is the exception that carries the close-up: white, iris with fibres,
// pupil, catchlight, an upper lid that comes down over it (blink), a lower lid that rises (smile).
// The iris is a full disc smaller than the opening; the lid's crescent covers its top. A lid that
// shuts is the same shape mirrored by its bone (sy 1 -> -0.8), so a blink needs no second mesh.
import { shapes as SH } from '../engine/index.js';
import { ink } from './ink.js';
import { rng } from '../engine/hash.js';
import { mix } from '../engine/color.js';

const hx = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
const mx = (a, b, t) => hx(mix(a, b, t));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export const FACE_PAINT = { skin: '#c88a5c', skinShade: '#8a5448', lip: '#a45848', blush: '#d87a68', hair: '#2a1c26', hairShade: '#140e16',
  iris: '#6a4632', irisDark: '#2e1c18', white: '#ece6dc', lash: '#24161c' };

// Setan in close-up (owner, 2026-12-18: the cast's setan are side-view figures; a close-up needs a front
// face). Each breaks a person's face in one way: the kuntilanak has no iris (white eyes, a pinhole
// pupil) and her hair hangs over the face; the wewe's eyes sit deep in dark sockets.
//   K.face(pic, x, y, H, { ...K.FACES.kunti, turn })
export const FACES = {
  kunti: { P: { skin: '#e2e4de', skinShade: '#9aa2a8', lip: '#7a5c66', blush: '#cfd2d4', hair: '#16141c', hairShade: '#0a090e', iris: '#eeeae2', irisDark: '#b8b4ac', white: '#f6f4ec', lash: '#1a1418' },
    hair: 'long', cover: 5, sockets: 0.35 },
  wewe: { P: { skin: '#aeb0b8', skinShade: '#5e5e72', lip: '#3a2a34', blush: '#a2a2b0', hair: '#1c1a22', hairShade: '#0a090e', iris: '#d0c07a', irisDark: '#2a2418', white: '#ddd8c4', lash: '#16121a' },
    hair: 'long', cover: 2, sockets: 0.9, eye: 0.85, age: 0.6 },
};

export function face(pic, x, y, H, o = {}) {
  const P = { ...FACE_PAINT, ...(o.P ?? {}) }, tn = o.turn ?? 0, R = rng(pic.seed, 'face', Math.round(x), Math.round(y));
  const E = o.eye ?? 1;                                     // eye size (a child's are bigger)
  const hb = pic.bone({ x, y, parent: o.bone });
  const u = (v) => v * H;
  // a feature's x on a head turned by tn: the middle line moves toward the turn, the far side narrows
  const fx = (xu) => u(xu * (1 - 0.18 * Math.abs(tn)) + tn * 0.1 * (1 - xu * xu * 2.2) + (Math.sign(xu) === -Math.sign(tn) ? xu * -0.16 * Math.abs(tn) : 0));
  const flat = (color, shade, at = 0.25) => ({ color, shade: shade ? { mode: 'cut', at, color: shade } : null, round: 0.6, texture: { amount: 0.5 }, strokes: false, edge: { rough: 1.1, pool: 0.25 }, receive: 0.3 });
  const shapes = { hairBack: [], locks: [] };

  // ---- hair behind the head
  const hairPaint = { ramp: [mx(P.hair, '#ffffff', 0.12), P.hair, mx(P.hair, P.hairShade, 0.6), P.hairShade], rampVariety: 0.8, round: 0.7, shade: null, texture: { amount: 0.7 },
    strokes: { flow: 'facet', size: Math.max(9, u(0.05)), len: 2.4, jitter: 0.2 }, edge: { rough: 1.8, pool: 0.2 }, receive: 0.25 };
  const long = o.hair === 'long', veil = o.hair === 'veil';
  const veilPaint = { ramp: [mx(P.veil ?? '#8a9a8c', '#fff4e0', 0.12), P.veil ?? '#8a9a8c', mx(P.veil ?? '#8a9a8c', P.veilShade ?? '#4a5450', 0.4)], rampVariety: 0.35, round: 0.7, shade: null,
    texture: { amount: 0.6 }, strokes: { flow: 'facet', size: Math.max(12, u(0.07)), len: 2.6, jitter: 0.2, contrast: 0.35 }, edge: { rough: 1.6, pool: 0.25 }, receive: 0.3 };
  if (veil) shapes.hairBack.push(pic.shape({ bone: hb, points: SH.blob(fx(0) * 0.6, u(0.12), u(0.5), u(0.68), { seed: 7, n: 16, irregular: 0.03 }), ...veilPaint }));
  else if (long) {
    // long hair hangs: a curtain from the crown, straight down past the shoulders, its hem in strands
    const c0 = fx(0) * 0.6, pts = [];
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 + i / 10); pts.push([c0 + Math.cos(a) * u(0.47), u(-0.04) + Math.sin(a) * u(0.52)]); }
    // two falls, one each side of the neck (it shows between them, under the jaw)
    const hem = (a, b) => { for (let i = 0; i <= 4; i++) { const q = a + (b - a) * i / 4; pts.push([c0 + q * u(1), u(1.2 + (i % 2 ? 0.1 : 0) + R.range(0, 0.08))]); } };
    pts.push([c0 + u(0.5), u(0.4)], [c0 + u(0.56), u(1.0)]); hem(0.56, 0.2); pts.push([c0 + u(0.19), u(0.62)], [c0 + u(0.1), u(0.42)], [c0 - u(0.1), u(0.42)], [c0 - u(0.19), u(0.62)]);
    hem(-0.2, -0.56); pts.push([c0 - u(0.56), u(1.0)], [c0 - u(0.5), u(0.4)]);
    shapes.hairBack.push(pic.shape({ bone: hb, points: pts, ...hairPaint, strokes: { flow: 'axis', angle: Math.PI / 2, size: Math.max(9, u(0.04)), len: 5, jitter: 0.08 } }));
  } else shapes.hairBack.push(pic.shape({ bone: hb, points: SH.blob(fx(0) * 0.6, u(0.0), u(0.43), u(0.4), { seed: 7, n: 14, irregular: 0.05 }), ...hairPaint }));
  // ---- ears, the head
  if (!veil) for (const s of [-1, 1]) {
    const ex = fx(s * 0.37) + s * u(0.012), sc = Math.sign(s) === -Math.sign(tn) ? 1 - 0.5 * Math.abs(tn) : 1;
    pic.shape({ bone: hb, points: SH.blob(ex, u(0.06), u(0.055) * sc, u(0.1), { seed: 20 + s, n: 9 }), ...flat(P.skin, P.skinShade, 0.1) });
  }
  const head = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const wTop = 0.37, wJaw = 0.3 - 0.08 * Math.max(0, s);                    // the cranium round, the jaw narrowing to the chin
    const hw = s < 0 ? wTop : wJaw + (0.37 - wJaw) * (1 - s), yy = s < 0 ? s * 0.5 : s * 0.5;
    const far = Math.sign(c) === -Math.sign(tn) ? 1 - 0.22 * Math.abs(tn) : 1 + 0.04 * Math.abs(tn);
    head.push([u(c * hw * far + tn * 0.03 * (1 - s * s)), u(yy + (s > 0.8 ? 0.02 * (s - 0.8) : 0))]);
  }
  shapes.head = pic.shape({ bone: hb, points: head, ...flat(P.skin, P.skinShade, 0.42), shade: null, round: 0.7, texture: { amount: 0.18, angle: 0.3 },
    line: { width: Math.max(1.2, u(0.006)), color: mx(P.skinShade, P.lash, 0.4) } });
  // the side plane away from the light, designed like a painter's (temple, under the cheekbone, the jaw),
  // not the dome's cut, which split the face along a ragged diagonal and read as a stain
  {
    const sd = o.shadeSide ?? 1, out = [], inn = [];
    for (let i = 0; i <= 12; i++) { const a = -1.25 + i / 12 * (1.25 + 1.45), c = Math.cos(a), s2 = Math.sin(a);
      const wTop = 0.37, wJaw = 0.3 - 0.08 * Math.max(0, s2), hw = s2 < 0 ? wTop : wJaw + (0.37 - wJaw) * (1 - s2);
      const far = Math.sign(c * sd) === -Math.sign(tn) ? 1 - 0.22 * Math.abs(tn) : 1 + 0.04 * Math.abs(tn);
      out.push([u(sd * c * hw * far + tn * 0.03 * (1 - s2 * s2)) - sd * u(0.004), u(s2 * 0.5)]); }
    // the inner edge, from the chin up: jaw, the hollow under the cheekbone, the socket, the temple
    // (as a share of the way from the contour to the face's middle line, so it turns with the head)
    const at = (yy) => { for (let i = 1; i < out.length; i++) if (out[i][1] >= yy) { const a = out[i - 1], b = out[i], k = (yy - a[1]) / (b[1] - a[1] || 1); return a[0] + (b[0] - a[0]) * k; } return out[out.length - 1][0]; };
    for (const [k, yu] of [[0.55, 0.46], [0.42, 0.33], [0.3, 0.18], [0.42, 0.07], [0.3, -0.04], [0.26, -0.2], [0.34, -0.36]]) { const ox = at(u(yu)); inn.push([ox + (fx(0) - ox) * k, u(yu)]); }
    shapes.shadePlane = pic.shape({ bone: hb, points: [...out, ...inn], color: mx(P.skin, P.skinShade, 0.62), shade: null, round: 0, texture: { amount: 0.25, angle: 1.2 },
      strokes: false, edge: { rough: 1.0, pool: 0.15 }, receive: 0.3 });
  }
  // cheeks: a soft blush, wet into the skin
  for (const s of [-1, 1]) pic.shape({ bone: hb, points: SH.blob(fx(s * 0.22), u(0.16), u(0.075), u(0.045), { seed: 30 + s, n: 10 }), color: mx(P.skin, P.blush, 0.45), shade: null, round: 0,
    texture: { amount: 0.3 }, strokes: false, edge: { soft: Math.max(3, u(0.02)), rough: 0.8, pool: 0 }, receive: 0.3 });
  // marks under the eyes (o.marks: [[xu, yu, r], ...] in head units)
  for (const [mxu, myu, r] of o.marks ?? []) pic.shape({ bone: hb, points: SH.blob(fx(mxu), u(myu), u(r), u(r), { seed: Math.round(mxu * 100), n: 7 }), color: mx(P.skinShade, P.lash, 0.3), shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.6, inner: 2 }, receive: 0 });

  // ---- deep sockets (a setan): a dark hollow round each eye, deepest above it
  if (o.sockets) for (const sg of [-1, 1]) pic.shape({ bone: hb, points: SH.blob(fx(sg * 0.17), u(-0.005), u(0.115 * (o.eye ?? 1)), u(0.085 * (o.eye ?? 1)), { seed: 70 + sg, n: 12, irregular: 0.08 }),
    color: mx(P.skin, mx(P.skinShade, '#000000', 0.35), o.sockets), shade: null, round: 0, texture: { amount: 0.3 }, strokes: false, edge: { soft: Math.max(2, u(0.012)), rough: 1, pool: 0.3 }, receive: 0.2 });
  // ---- the eyes
  const eyes = [];
  for (const s of [-1, 1]) {
    const far = Math.sign(s) === -Math.sign(tn), k = far ? 1 - 0.3 * Math.abs(tn) : 1 + 0.06 * Math.abs(tn);
    const cx = fx(s * 0.165), cy = u(0.0), hw = u(0.078 * E) * k, hh = u(0.05 * E);
    const top = (xx) => { const q = clamp((xx - cx) / hw, -1, 1); return cy - hh * Math.pow(1 - q * q, 0.62) - 0.12 * hh * q * s; };
    const bot = (xx) => { const q = clamp((xx - cx) / hw, -1, 1); return cy + hh * 0.78 * Math.pow(1 - q * q, 0.9) - 0.12 * hh * q * s; };
    const n = 14, almond = [];
    for (let i = 0; i <= n; i++) { const xx = cx - hw + 2 * hw * i / n; almond.push([xx, top(xx)]); }
    for (let i = n - 1; i > 0; i--) { const xx = cx - hw + 2 * hw * i / n; almond.push([xx, bot(xx)]); }
    const eb = pic.bone({ x: cx, y: cy, parent: hb });
    pic.shape({ bone: hb, points: almond, color: P.white, shade: { mode: 'cut', at: 0.35, color: mx(P.white, P.skinShade, 0.45) }, round: 0.5, texture: { amount: 0.25 }, strokes: false, edge: { rough: 0.5, inner: 2, pool: 0.15 }, receive: 0.2 });
    // the iris on its own bone (gaze), the pupil on a child bone (it dilates), the catchlight stays put
    const ri = hh * 0.95, ib = pic.bone({ x: 0, y: hh * 0.05, parent: eb }), pb = pic.bone({ x: 0, y: 0, parent: ib });
    pic.shape({ bone: ib, points: SH.blob(0, 0, ri * k ** 0.3 * (far ? 0.9 : 1), ri, { seed: 40 + s, n: 14, irregular: 0.02 }), ramp: [mx(P.iris, '#fff0d0', 0.25), P.iris, mx(P.iris, P.irisDark, 0.5), P.irisDark], rampVariety: 0.5,
      round: 0.9, shade: null, texture: { amount: 0.4 }, strokes: false, edge: { rough: 0.5, inner: 2, pool: 0.5 }, receive: 0.2 });
    for (let j = 0; j < 9; j++) {                                    // fibres: short spokes of the dark paint round the pupil
      const a = j / 9 * Math.PI * 2 + R.signed(0.2), r0 = ri * 0.42, r1 = ri * R.range(0.7, 0.9);
      ink(pic, [[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a) * r1, Math.sin(a) * r1]], { bone: ib, w: Math.max(0.8, ri * 0.07), color: mx(P.irisDark, P.iris, 0.3), seed: j });
    }
    pic.shape({ bone: pb, points: SH.blob(0, 0, ri * 0.4, ri * 0.4, { seed: 50 + s, n: 10, irregular: 0.02 }), color: mx(P.irisDark, '#000000', 0.3), shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.4, inner: 2 }, receive: 0 });
    const cl = pic.bone({ x: -ri * 0.32, y: -ri * 0.35, parent: ib });
    pic.shape({ bone: cl, points: SH.blob(0, 0, ri * 0.2, ri * 0.17, { seed: 60 + s, n: 8 }), color: '#fbf6ec', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.3, inner: 1.5 }, receive: 0, emissive: 0.15 });
    // the lower lid: its top edge (the eye's bottom curve) rides lb, which rises for a smile or a squint
    const eyeAt = pic.bone({ x: cx, y: cy, parent: hb }), lb = pic.bone({ x: cx, y: cy, parent: hb }), lowPts = [];
    const botC = (xx) => bot(clamp(xx, cx - hw, cx + hw)) - cy;
    for (let i = 0; i <= n; i++) { const xx = cx - hw * 1.08 + 2.16 * hw * i / n; lowPts.push([xx - cx, botC(xx) + 0.5]); }
    for (let i = n; i >= 0; i--) { const xx = cx - hw * 1.08 + 2.16 * hw * i / n; lowPts.push([xx - cx, botC(xx) + hh * 0.75]); }
    pic.shape({ bones: [eyeAt, lb], weight: (px, py) => (py < botC(px + cx) + hh * 0.3 ? 1 : 0), points: lowPts, color: P.skin, shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.25, inner: 1, pool: 0.05 }, receive: 0.3 });
    ink(pic, [[-hw * 0.7, botC(cx - hw * 0.7) + 1.5], [0, botC(cx) + 2], [hw * 0.8, botC(cx + hw * 0.8) + 1]], { bone: lb, w: Math.max(0.8, hh * 0.06), color: mx(P.skinShade, P.lash, 0.3) });
    // the upper lid: a crescent of lid skin from the crease (fixed) to the lash line (on ub, which
    // scales about the eye's middle line: sy 1 open, -0.8 shut)
    const ub = pic.bone({ x: cx, y: cy, parent: hb }), lid = [], crease = (xx) => top(xx) - hh * 0.38;
    for (let i = 0; i <= n; i++) { const xx = cx - hw * 1.1 + 2.2 * hw * i / n; lid.push([xx - cx, crease(Math.min(cx + hw, Math.max(cx - hw, xx))) - cy]); }
    for (let i = n; i >= 0; i--) { const xx = cx - hw * 1.1 + 2.2 * hw * i / n; lid.push([xx - cx, top(Math.min(cx + hw, Math.max(cx - hw, xx))) - cy + 0.4]); }
    const lidW = (px, py) => (py > crease(clamp(px + cx, cx - hw, cx + hw)) - cy + hh * 0.2 ? 1 : 0);
    pic.shape({ bones: [eyeAt, ub], weight: lidW, points: lid, color: mx(P.skin, P.skinShade, 0.25), shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.25, inner: 1, pool: 0.05 }, receive: 0.3 });
    // the lash line: thick in the middle, a flick at the outer corner; then a thin crease line
    const lash = []; for (let i = 0; i <= 8; i++) { const xx = cx - hw * 0.98 + 1.96 * hw * i / 8; lash.push([xx - cx, top(xx) - cy + 0.6]); }
    lash.push([s * hw * 1.18, top(cx + s * hw) - cy - hh * 0.22]);
    const lashPts = s > 0 ? lash : lash.slice(0, 9).reverse().concat([[-hw * 1.18, top(cx - hw) - cy - hh * 0.22]]);
    pic.shape({ bone: ub, points: SH.ribbon(lashPts, (t) => Math.max(1.2, hh * 0.22) * (0.35 + 0.65 * Math.sin(Math.PI * clamp(t * 1.1))), { cap: { start: 'round', end: 'point' } }),
      color: P.lash, shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.6, inner: 1.5 }, receive: 0 });
    ink(pic, [[-hw * 0.8, crease(cx - hw * 0.8) - cy + hh * 0.1], [0, crease(cx) - cy + hh * 0.05], [hw * 0.85, crease(cx + hw * 0.85) - cy + hh * 0.12]], { bone: eyeAt, w: Math.max(0.7, hh * 0.05), color: mx(P.skinShade, P.lash, 0.2) });
    eyes.push({ eb, ib, pb, ub, lb, cx, cy, hw, hh, ri });
  }
  // ---- brows: tapered strokes on bones at their inner ends (raise, tilt)
  const brows = [];
  for (const s of [-1, 1]) {
    const far = Math.sign(s) === -Math.sign(tn), k = far ? 1 - 0.3 * Math.abs(tn) : 1;
    const ix = fx(s * 0.07), bb = pic.bone({ x: ix, y: u(-0.1), parent: hb }), L = u(0.15) * k;
    const path = [[0, 0], [s * L * 0.5, -u(0.018)], [s * L, u(0.008)]];
    pic.shape({ bone: bb, points: SH.ribbon(path, (t) => u(0.024) * (1 - 0.6 * t) + 0.8, { cap: { start: 'round', end: 'point' } }), color: mx(P.hair, P.skinShade, 0.15), shade: null, round: 0,
      texture: { amount: 0.6 }, strokes: false, edge: { rough: 0.9, inner: 2 }, receive: 0.2 });
    brows.push({ bb, s, x0: ix, y0: u(-0.1) });
  }
  // ---- the nose: one shade plane on the side away from the key, the nostrils, no outline
  const nx = fx(0) + u(tn * 0.04), side = tn !== 0 ? -Math.sign(tn) : (pic.key[0] > 0 ? -1 : 1);
  pic.shape({ bone: hb, points: [[nx + side * u(0.012), u(0.04)], [nx + side * u(0.045), u(0.17)], [nx + side * u(0.06), u(0.22)], [nx + side * u(0.02), u(0.23)], [nx, u(0.2)]],
    color: mx(P.skin, P.skinShade, 0.55), shade: null, round: 0, texture: { amount: 0.4 }, strokes: false, edge: { rough: 0.8, inner: 2, pool: 0.2 }, receive: 0.3 });
  for (const s of [-1, 1]) pic.shape({ bone: hb, points: SH.blob(nx + s * u(0.03), u(0.215), u(0.014), u(0.008), { seed: 70 + s, n: 7 }), color: mx(P.skinShade, P.lash, 0.35), shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.4, inner: 1.5 }, receive: 0 });
  // ---- age: folds from the nose's wings, bags under the eyes (o.age 0..1), in the shade paint
  const age = o.age ?? 0;
  if (age > 0) {
    const lw = Math.max(0.8, u(0.006) * (0.6 + age));
    for (const s of [-1, 1]) {
      ink(pic, [[nx + s * u(0.06), u(0.2)], [nx + s * u(0.1), u(0.28)], [nx + s * u(0.115), u(0.35)]], { bone: hb, w: lw * 1.3, color: mx(P.skin, P.skinShade, 0.8) });
      const e = eyes[s < 0 ? 0 : 1];
      ink(pic, [[e.cx - e.hw * 0.6, e.cy + e.hh * 1.5], [e.cx, e.cy + e.hh * 1.75], [e.cx + e.hw * 0.7, e.cy + e.hh * 1.45]], { bone: hb, w: lw, color: mx(P.skin, P.skinShade, 0.6) });
    }
    ink(pic, [[fx(-0.12), u(-0.2)], [fx(0), u(-0.215)], [fx(0.12), u(-0.2)]], { bone: hb, w: lw * 0.8, color: mx(P.skin, P.skinShade, 0.5) });
  }
  // ---- the mouth: an inside (on mb, scaled open), the lower lip on the jaw, the lip line on the
  // corners' bones (smile lifts them)
  const mxc = fx(0) + u(tn * 0.03), my = u(0.33), mw = u(0.085) * (1 - 0.15 * Math.abs(tn));
  const mb = pic.bone({ x: mxc, y: my, parent: hb, sy: 0.05 }), jb = pic.bone({ x: mxc, y: my, parent: hb });
  const cL = pic.bone({ x: mxc, y: my, parent: hb }), cR = pic.bone({ x: mxc, y: my, parent: hb }), cM = pic.bone({ x: mxc, y: my, parent: hb });
  const cornerSkin = (px) => { const q = px / mw;   // points are relative to the corners' bones (no bind pose)
  return q < 0 ? [cM, cL, clamp(-q) ** 1.5] : [cM, cR, clamp(q) ** 1.5]; };
  const inside = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; inside.push([Math.cos(a) * mw * 0.9, (Math.sin(a) > 0 ? 1 : 0.35) * Math.sin(a) * u(0.07)]); }
  pic.shape({ bone: mb, points: inside, color: '#4a2028', shade: null, round: 0, texture: { amount: 0.3 }, strokes: false, edge: { rough: 0.6, inner: 2 }, receive: 0 });
  pic.shape({ bone: mb, points: inside.filter(([, yy]) => yy <= 0.001).map(([xx, yy]) => [xx * 0.85, yy * 0.7]).concat([[mw * 0.7, u(0.012)], [-mw * 0.7, u(0.012)]]), color: '#efe8de', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.4, inner: 1.5 }, receive: 0 });
  pic.shape({ bone: jb, points: SH.blob(0, u(0.028), mw * 0.62, u(0.02), { seed: 80, n: 10 }), color: mx(P.skin, P.lip, 0.4), shade: null, round: 0, texture: { amount: 0.3 }, strokes: false, edge: { rough: 0.7, soft: 1.5 }, receive: 0.3 });
  const lipPath = []; for (let i = 0; i <= 10; i++) { const q = -1 + 2 * i / 10; lipPath.push([q * mw, u(0.006) * (1 - q * q) - u(0.004)]); }
  pic.shape({ skin: (px) => cornerSkin(px), points: SH.ribbon(lipPath, (t) => Math.max(1.4, u(0.011)) * (0.45 + 0.55 * Math.sin(Math.PI * t)), { cap: { start: 'point', end: 'point' } }), color: mx(P.lip, P.lash, 0.45), shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.5, inner: 1.5 }, receive: 0 });
  // ---- hair in front: a fringe of tapered locks from the crown, each on its own bone (they stir)
  const nL = veil ? 0 : o.locks ?? 9;
  if (veil) {
    // the kerudung round the face: a cap over the forehead, two sides down the cheeks, under the chin
    const capPts = []; for (let i = 0; i <= 14; i++) { const a = Math.PI + i / 14 * Math.PI; capPts.push([fx(0) * 0.4 + Math.cos(a) * u(0.46), u(-0.12) + Math.sin(a) * u(0.46)]); }
    for (let i = 0; i <= 8; i++) { const q = 1 - 2 * i / 8; capPts.push([fx(q * 0.34), u(-0.25) + u(0.03) * (1 - q * q) * -1 + u(0.06) * q * q]); }
    pic.shape({ bone: hb, points: capPts, ...veilPaint });
    for (const s of [-1, 1]) {
      const side = [[fx(s * 0.33), u(-0.22)], [fx(s * 0.37), u(0.05)], [fx(s * 0.33), u(0.3)], [fx(s * 0.2), u(0.52)], [fx(s * 0.02), u(0.6)], [fx(s * 0.05), u(0.7)], [fx(s * 0.42), u(0.62)], [fx(s * 0.52), u(0.2)], [fx(s * 0.5), u(-0.18)]];
      pic.shape({ bone: hb, points: side, ...veilPaint });
    }
    ink(pic, [[fx(-0.3), u(-0.24)], [fx(0), u(-0.28)], [fx(0.3), u(-0.24)]], { bone: hb, w: Math.max(1.2, u(0.01)), color: mx(P.veilShade ?? '#4a5450', '#000000', 0.2) });
  }
  // the crown first, the locks fall from it over the brow: a mass with tufts along its top edge (a smooth
  // dome over the locks read as a helmet), and a sheen on the lit side in the hair's own pale paint
  if (!veil) {
    // a cap that hugs the skull (tufts along its top), its lower edge the hairline across the brow
    const cx0 = fx(0) * 0.5, cy0 = u(-0.37), crown = [], hc = fx(0) * 0.3;
    for (let i = 0; i <= 22; i++) { const a = Math.PI * (1.08 + 0.84 * i / 22), c = Math.cos(a), sn = Math.sin(a);
      const tuft = sn < -0.55 && !long ? (i % 2 ? 1.06 + 0.04 * R() : 0.99) : 1;   // long hair lies smooth from its parting
      crown.push([hc + c * u(0.47) * tuft, u(-0.04) + sn * u(0.53) * tuft]); }
    for (const [xu, yu] of [[0.4, -0.1], [0.3, -0.24], [0.12, -0.3], [-0.08, -0.31], [-0.26, -0.26], [-0.4, -0.1]]) crown.push([fx(xu), u(yu)]);
    pic.shape({ bone: hb, points: crown, ...hairPaint, step: Math.max(2, u(0.01)) });
    const sd = o.shadeSide ?? 1;
    for (const [a0, a1, k] of [[-2.5, -1.9, 0.8], [-2.25, -1.75, 0.62], [-2.7, -2.25, 0.55]]) {
      const arc = []; for (let j = 0; j <= 6; j++) { const a = a0 + (a1 - a0) * j / 6; arc.push([cx0 - sd * Math.cos(a + Math.PI / 2) * 0 + Math.cos(a) * u(0.34) * k * (sd > 0 ? 1 : -1), cy0 + Math.sin(a) * u(0.17) * k + u(0.02)]); }
      pic.shape({ bone: hb, points: SH.ribbon(arc, (t) => u(0.016) * Math.sin(Math.PI * t) + 0.8, { cap: { start: 'point', end: 'point' } }), color: mx(P.hair, '#f0e6dc', 0.28), shade: null, round: 0, texture: { amount: 0.5 }, strokes: false, edge: { rough: 0.8 }, receive: 0.2 });
    }
  }
  for (let i = 0; i < nL; i++) {
    const q = -1 + 2 * (i + 0.5) / nL, rx = fx(q * 0.3) * 0.9, ry = u(-0.46 + 0.1 * q * q);
    const lb = pic.bone({ x: rx, y: ry, parent: hb });
    const len = u((long && Math.abs(q) > 0.6 ? 0.75 : 0.26) * R.range(0.85, 1.15)), dir = q * 0.9 + R.signed(0.15) + (o.part ?? 0.2);
    const tip = [Math.sin(dir) * len * 0.7, len * (Math.abs(q) > 0.6 ? 1 : 0.75)];
    const path = [[0, -u(0.03)], [tip[0] * 0.4, tip[1] * 0.35], [tip[0] * 0.8, tip[1] * 0.75], tip];
    shapes.locks.push({ bone: lb, phase: R.range(0, 6.28), id: pic.shape({ bone: lb, points: SH.ribbon(path, (t) => u(0.07) * (1 - t) ** 0.8 + 1, { cap: { start: 'round', end: 'point' } }), ...hairPaint,
      strokes: { flow: 'axis', size: Math.max(7, u(0.03)), len: 4, jitter: 0.2 } }) });
  }

  // hair hanging over the face (a kuntilanak): long locks from the crown down past the chin, over the side
  // of the face away from the light first; they stir with the fringe
  for (let i = 0; i < (o.cover ?? 0); i++) {
    const sd = (o.shadeSide ?? 1) * (i % 3 === 2 ? -1 : 1), q = sd * (0.05 + 0.08 * (i % 4) + R.range(0, 0.04));
    const lb = pic.bone({ x: fx(q), y: u(-0.42), parent: hb }), len = u(R.range(0.95, 1.25));
    const path = [[0, 0], [sd * u(0.03), len * 0.3], [sd * u(R.range(0.02, 0.06)), len * 0.65], [sd * u(R.range(-0.01, 0.05)), len]];
    shapes.locks.push({ bone: lb, phase: R.range(0, 6.28), id: pic.shape({ bone: lb, points: SH.ribbon(path, (t) => u(0.05) * (1 - t) ** 0.6 + 1, { cap: { start: 'round', end: 'point' } }), ...hairPaint,
      strokes: { flow: 'axis', size: Math.max(7, u(0.025)), len: 6, jitter: 0.1 } }) });
  }
  const rest = { hb: { x, y } };   // (x, y) are in the parent bone's frame when o.bone is given
  return { hb, eyes, brows, shapes, H,
    pupil: (i) => eyes[i].pb,
    eye: (i) => { const e = eyes[i], m = e.pb.matrix(); return [m[4], m[5]]; },
    // per frame. blink 0..1, lid: -1 wide .. 1 shut (resting), low: lower lid up 0..1, gaze [-1..1, -1..1],
    // brow: raise -1..1, tilt: inner ends up (+, worry) / down (-), smile -1..1, open 0..1, pupil (dilation), nod, roll
    pose(c = {}, t = 0) {
      const shut = clamp(Math.max(c.blink ?? 0, (c.lid ?? 0) * 0.55 + 0.1 * clamp(c.smile ?? 0)), -0.4, 1);
      for (const e of eyes) {
        e.ub.set({ sy: 1 - 1.8 * shut });
        e.lb.set({ y: e.cy - e.hh * 0.9 * clamp((c.low ?? 0) + 0.35 * clamp(c.smile ?? 0)) });
        e.ib.set({ x: (c.gaze?.[0] ?? 0) * e.hw * 0.42, y: e.hh * 0.05 + (c.gaze?.[1] ?? 0) * e.hh * 0.35 });
        e.pb.set({ s: c.pupil ?? 1 });
      }
      for (const b of brows) b.bb.set({ y: b.y0 - u(0.03) * (c.brow ?? 0) + u(0.012) * clamp(c.smile ?? 0), rot: -b.s * (c.tilt ?? 0) * 0.35 });
      const sm = c.smile ?? 0, op = clamp(c.open ?? 0);
      cL.set({ x: mxc - mw * 0.12 * sm, y: my - u(0.03) * sm }); cR.set({ x: mxc + mw * 0.12 * sm, y: my - u(0.03) * sm });
      cM.set({ y: my + u(0.006) * Math.max(0, sm) });
      mb.set({ sy: 0.05 + op, sx: 1 + 0.1 * sm }); jb.set({ y: my + u(0.07) * op });
      hb.set({ x: rest.hb.x, y: rest.hb.y + u(0.03) * (c.nod ?? 0), rot: c.roll ?? 0, sy: 1 - 0.06 * (c.nod ?? 0) });
      for (const L of shapes.locks) L.bone.set({ rot: 0.05 * Math.sin(t * 1.3 + L.phase) + (c.hairLean ?? 0) });
      return this;
    },
  };
}

// The neck and shoulders in a hoodie under a front face of head height H; (x, y) = the face's
// middle. The hood lies round the neck, the strings hang. Returns { bone } (breathing lifts it).
export function bust(pic, x, y, H, o = {}) {
  const P = { ...FACE_PAINT, shirt: '#d8402c', shirtShade: '#8a2238', ...(o.P ?? {}) };
  const b = pic.bone({ x, y, parent: o.bone }), u = (v) => v * H, tn = o.turn ?? 0, L = o.len ?? 1.95;   // len: how far down the body goes (head heights below the face's middle)
  const cloth = (c, sh) => ({ ramp: [mx(c, '#fff2dc', 0.18), c, mx(c, sh, 0.55), sh], rampVariety: 0.8, round: 0.7, shade: null, texture: { amount: 0.8 },
    strokes: { flow: 'facet', size: Math.max(10, u(0.06)), len: 1.8, straight: true, jitter: 0.3 }, edge: { rough: 1.6, pool: 0.3 }, receive: 0.3 });
  // neck
  pic.shape({ bone: b, points: [[u(-0.13 + tn * 0.04), u(0.3)], [u(0.13 + tn * 0.04), u(0.3)], [u(0.16), u(0.78)], [u(-0.16), u(0.78)]], color: P.skin,
    shade: { mode: 'cut', at: -0.2, color: P.skinShade }, round: 0.5, texture: { amount: 0.4 }, strokes: false, edge: { rough: 1 }, receive: 0.3 });
  // under the chin the neck is in shade
  pic.shape({ bone: b, points: SH.blob(u(tn * 0.04), u(0.47), u(0.15), u(0.07), { seed: 3, n: 10 }), color: mx(P.skin, P.skinShade, 0.7), shade: null, round: 0, texture: { amount: 0.3 }, strokes: false, edge: { rough: 1, soft: 2 }, receive: 0.2 });
  // shoulders and chest: a wide trapezoid rounded at the shoulders
  const sh = [[u(-0.98 - 0.04 * (L - 1.95)), u(L)], [u(-0.97), u(1.5)], [u(-0.95), u(1.12)], [u(-0.84), u(0.86)], [u(-0.52), u(0.72)], [u(-0.15), u(0.69)], [u(0.15), u(0.69)], [u(0.52), u(0.72)], [u(0.84), u(0.86)], [u(0.95), u(1.12)], [u(0.97), u(1.5)], [u(0.98 + 0.04 * (L - 1.95)), u(L)], [u(0.5), u(L + 0.01)], [u(0), u(L + 0.01)], [u(-0.5), u(L + 0.01)]];
  for (const sd of [-1, 1]) ink(pic, [[sd * u(0.7), u(1.02)], [sd * u(0.68), u(1.4)], [sd * u(0.66), u(1.8)]], { bone: b, w: Math.max(2, u(0.016)), color: mx(P.shirtShade, '#000000', 0.2), seed: sd + 5 });   // where the arms hang by the body
  pic.shape({ bone: b, points: sh, ...cloth(P.shirt, P.shirtShade) });
  // a kerudung falls over the shoulders and the chest
  if (o.veil) pic.shape({ bone: b, points: [[u(-0.5), u(0.2)], [u(-0.62), u(0.8)], [u(-0.8), u(1.3)], [u(-0.3), u(1.42)], [u(0), u(1.5)], [u(0.3), u(1.42)], [u(0.8), u(1.3)], [u(0.62), u(0.8)], [u(0.5), u(0.2)]],
    ...cloth(P.veil ?? '#8a9a8c', P.veilShade ?? '#4a5450') });
  // the hood round the neck, the neckline, the strings
  if (o.hood !== false && !o.veil) {
    ink(pic, [[u(-0.3), u(0.74)], [u(0), u(0.84)], [u(0.3), u(0.74)]], { bone: b, w: Math.max(2, u(0.02)), color: mx(P.shirtShade, '#000000', 0.15) });   // the neckline
    for (const s of [-1, 1]) ink(pic, [[s * u(0.12), u(0.95)], [s * u(0.14), u(1.2)], [s * u(0.12), u(1.42)]], { bone: b, w: Math.max(2, u(0.022)), color: '#efe4d4' });
  }
  return { bone: b };
}
