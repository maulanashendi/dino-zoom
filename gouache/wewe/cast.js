// The cast of "Petak Umpet Maghrib", built on the standard human (kit/human.js): Bayu and Ibu are
// personas (data), the wewe is a persona too, plus her hair (shapes that hang from her head and
// from the randu's branch). Every figure is built once; scenes move only bones.
import * as SH from '../engine/shapes.js';
import { rng } from '../engine/hash.js';
import * as K from '../kit/index.js';

export const BAYU = { ...K.PERSONAS.pemuda, build: 1.15, belly: 0.02, top: { sleeve: 1.95, hem: 0.55, loose: 0.07 },
  paint: { skin: '#7a5c48', skinShade: '#3a2620', skinLit: '#c08d6a', hair: '#0e0b0a', shirt: '#6a2c24', shirtShade: '#2e1210', sarong: '#232b38', sarongShade: '#0e121a' } };
export const IBU = { ...K.PERSONAS.ibu,
  paint: { ...K.PERSONAS.ibu.paint, skin: '#7d6252', skinShade: '#3a2822', shirt: '#6b4636', shirtShade: '#2e1c14', veil: '#8c8470', veilShade: '#3e3a30', sarong: '#4a3524', sarongShade: '#1c120a' } };
export const WEWE = { heads: 9.8, tall: 1.75, build: 0.62, hunch: 0.95, stoop: 0.35, hair: 'none', nose: 1.2, age: 0.8, top: { sleeve: 0.2, hem: 3.6, loose: 0.12 },
  bottom: { kind: 'skirt', hem: 1.0 },
  paint: { skin: '#8e978c', skinShade: '#3c4540', skinLit: '#c7cfbf', shirt: '#1b1917', shirtShade: '#0a0908', sarong: '#151311', sarongShade: '#070606' } };

// Poses (absolute angles, as K.POSES). Legs stay planted: a crouch is the hip lowered (o.hip).
export const POSE = {
  stand: K.POSES.stand,
  wary: K.POSES.wary,
  recoil: K.POSES.recoil,
  // holding the phone up in front of the face (talking to it, reading it)
  phone: { spine: [0, 0.04, 0.2], neck: 0.35, head: 0.1, armN: [0.55, 2.35], armF: [-0.05, 0.25], legN: [0.1, -0.02], legF: [-0.1, -0.16] },
  // jongkok: hunched over the knees, phone near the chest
  squat: { spine: [0.55, 0.7, 0.85], neck: 0.6, head: -0.15, armN: [0.75, 2.2], armF: [0.6, 1.6], legN: [0.1, -0.02], legF: [-0.1, -0.16] },
  squatUp: { spine: [0.35, 0.45, 0.4], neck: 0.0, head: -0.45, armN: [0.6, 2.0], armF: [0.5, 1.4], legN: [0.1, -0.02], legF: [-0.1, -0.16] },
  // sitting on a bench (the hip back and down)
  sit: { spine: [-0.05, 0.05, 0.25], neck: 0.45, head: 0.25, armN: [0.6, 2.2], armF: [0.4, 1.2], legN: [0.1, -0.02], legF: [-0.1, -0.16] },
  // crawling out on hands and knees
  crawl: { spine: [1.25, 1.35, 1.3], neck: 1.0, head: -0.5, armN: [1.25, 1.0], armF: [1.0, 0.85], legN: [0.1, -0.02], legF: [-0.1, -0.16] },
  // shouting, arms forward
  call: { spine: [-0.08, 0.0, 0.1], neck: 0.15, head: -0.25, armN: [1.2, 1.5], armF: [0.9, 1.3], legN: [0.1, -0.02], legF: [-0.1, -0.16] },
  // laughing back
  laugh: { spine: [-0.18, -0.15, -0.05], neck: 0.0, head: -0.25, armN: [0.5, 2.3], armF: [0.05, 0.4], legN: [0.1, -0.02], legF: [-0.1, -0.16] },
  // Ibu winnowing: the tray held out in both hands at the waist
  winnow: { spine: [0.08, 0.15, 0.3], neck: 0.55, head: 0.2, armN: [0.7, 1.55], armF: [0.6, 1.45], legN: [0.1, -0.02], legF: [-0.1, -0.16] },
  // Ibu walking the dark: lamp held out, tray at the side
  lamp: { spine: [0.05, 0.1, 0.3], neck: 0.4, head: 0.05, armN: [1.05, 1.6], armF: [0.15, 0.9], legN: [0.22, -0.02], legF: [-0.25, -0.3] },
  // the wewe: bent down from her height toward what she found
  bend: { spine: [0.35, 0.65, 1.05], neck: 1.15, head: 0.35, armN: [0.35, 0.75], armF: [0.25, 0.6], legN: [0.08, -0.02], legF: [-0.08, -0.14] },
  bendLow: { spine: [0.55, 0.95, 1.35], neck: 1.35, head: 0.4, armN: [0.75, 1.0], armF: [0.6, 0.85], legN: [0.08, -0.02], legF: [-0.08, -0.14] },
};

// A figure with its phone (a dark slab in the near hand, its screen a small lamp that lights the
// face from below) or none. Returns the human plus { phoneLight }.
// the paints every persona falls back on (the personas override only some)
export const BASE = { skin: '#7a665a', skinShade: '#3e2e2a', skinLit: '#b48a68', hair: '#141110', shirt: '#4a4238', shirtShade: '#221e19',
  sarong: '#3a2c26', sarongShade: '#1a1311', veil: '#57584e', veilShade: '#2a2c26', cap: '#0d0c0c' };
export function person(pic, persona, x, y, h, o = {}) {
  const man = K.human(pic, x, y, h * (persona.tall ?? 1), { persona, pose: o.pose ?? POSE.wary, face: o.face ?? 1, P: { ...BASE, ...o.P }, flat: o.flat, line: o.line });
  if (o.phone) {
    const [gx, gy] = man.hand, u = man.J.u, f = man.J.face;
    pic.shape({ bone: man.B.hN, points: SH.slab(gx + f * 0.12 * u, gy - 0.32 * u, 0.22 * u, 0.62 * u, 0.3), color: '#15171a', shade: null, round: 0.3,
      texture: { amount: 0.4 }, strokes: false, edge: { rough: 0.5, inner: 2 }, receive: 0.2 });
    pic.shape({ bone: man.B.hN, points: SH.slab(gx + f * 0.2 * u, gy - 0.32 * u, 0.06 * u, 0.5 * u, 0.3), color: '#bcd4f0', emissive: 0.35, shade: null,
      round: 0, texture: null, strokes: false, edge: { rough: 0.3, inner: 1 }, receive: 0 });
    man.phoneLight = pic.light({ x: gx, y: gy - 0.3 * u, z: 0.6 * u, color: '#b8d0ff', intensity: o.phoneGlow ?? 0.9, range: 4 * u, rim: 0.6, floor: y });
  }
  man.h = h; man.x = x; man.y = y;
  return man;
}

// Pose a person for this frame; follows the phone light to the hand. a: { pose, hip, face, breath, headTurn, handN, handF, glow }
export function act(pic, man, a) {
  const r = K.poseHuman(man, a.pose, { hip: a.hip, breath: a.breath, face: a.face, headTurn: a.headTurn, shrug: a.shrug,
    handN: a.handN ?? { curl: 0.7, thumb: 0.6 }, handF: a.handF ?? { curl: 0.35 } });
  if (man.phoneLight != null) { const g = r.grip, u = man.J.u; pic.moveLight(man.phoneLight, g[0], g[1] - 0.3 * u, a.glow ?? 1); }
  return r;
}

// The wewe's hair: one long dark mass down her back to the ground, and locks over the face. It
// hangs on its own bone that copies the head bone each frame (hair()), so it moves with her head.
export function wewe(pic, x, y, h, o = {}) {
  const ps = o.paint ? { ...WEWE, paint: { ...WEWE.paint, ...o.paint } } : WEWE, hh = h * ps.tall, pose = o.pose ?? POSE.bend, face = o.face ?? -1;
  const J = K.skeleton(x, y, hh, K.posture(K.POSES.wary, ps), face, K.lengths(ps), ps.heads), u = J.u;   // the pose the human is built in: the hair bones copy the head bone
  const back = pic.bone({}), R = rng(pic.seed, 'wewe-hair', x);
  const crown = [J.headBase[0] - face * 0.1 * u, J.headBase[1] - 0.95 * u];
  const hairPaint = { color: o.hair ?? '#0b0a0a', shade: { mode: 'soft', at: 0.3, color: o.hairShade ?? '#020202' }, light: { amount: 0.25, color: '#3c4648' }, round: 0.5,
    texture: { amount: 0.9 }, strokes: o.hairStrokes ?? { flow: 'axis', size: 2.2, len: 9, contrast: 0.5, density: 1.2 }, edge: { rough: 1.6, pool: 0.4, soft: 1 }, receive: 0.7, ramp: o.hairRamp };
  // the back mass: a broad ribbon from the crown down the back to past the feet
  const tail = [crown, [crown[0] - face * 1.1 * u, crown[1] + 2 * u], [crown[0] - face * 1.6 * u, crown[1] + 5 * u], [x - face * 1.4 * u, y - 0.2 * u], [x - face * 1.2 * u, y + 0.25 * u]];
  pic.shape({ bone: back, points: SH.ribbon(tail, (t) => u * (0.55 + 0.9 * Math.sin(Math.PI * Math.min(1, t * 1.4)) + R.range(-0.05, 0.05)), { cap: { start: 'round', end: 'flat' } }), ...hairPaint });
  const man = K.human(pic, x, y, hh, { persona: ps, pose: K.POSES.wary, face, P: { ...BASE, ...o.P }, flat: o.flat, line: o.line });
  // locks over the face and shoulder, hanging down from the crown (lank, wet)
  const front = pic.bone({});
  for (let i = 0; i < 4; i++) {
    const sx = crown[0] + face * (0.05 + 0.13 * i) * u, len = (2.8 + i * 0.9 + R.range(0, 0.8)) * u;
    const path = [[sx, crown[1] + 0.05 * u], [sx + face * 0.35 * u, crown[1] + 0.5 * u], [sx + face * (0.3 + R.range(-0.1, 0.1)) * u, crown[1] + len * 0.55], [sx + face * R.range(0.0, 0.3) * u, crown[1] + len]];
    pic.shape({ bone: front, points: SH.ribbon(path, (t) => u * (0.16 - 0.1 * t) + 0.8, { cap: { start: 'round', end: 'point' } }), ...hairPaint, strokes: false });
  }
  man.hairBones = [back, front];
  man.h = hh;
  return man;
}
export function weweHair(man) {
  for (const b of man.hairBones) b.set({ x: man.B.head.x, y: man.B.head.y, rot: man.B.head.rot, sx: man.B.head.sx, sy: man.B.head.sy });
}

// The curtain: strands of hair that come down from the branch above and close round a figure.
// Each strand hangs on its own bone; curtain(t) moves them: 0 = up in the branch, 1 = closed.
export function curtain(pic, cx, top, bottom, width, n = 9, o = {}) {
  const R = rng(pic.seed, 'curtain', cx), strands = [];
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1, k = (i + 1) / n, x0 = cx + side * width * (0.2 + 0.8 * k) * 0.5, len = (bottom - top) * R.range(0.85, 1.05);
    const b = pic.bone({ x: 0, y: 0 });
    const path = []; for (let j = 0; j <= 6; j++) { const t = j / 6; path.push([x0 + R.signed(8) * t + side * 14 * Math.sin(t * 3 + i), top + len * t]); }
    pic.shape({ bone: b, points: SH.ribbon(path, (t) => (o.w ?? 13) * (1 - 0.6 * t) + 1.5, { cap: { start: 'flat', end: 'point' } }),
      color: o.color ?? '#0a0909', shade: { mode: 'soft', at: 0.35, color: o.shade ?? '#020202' }, light: { amount: 0.3, color: '#3a4446' }, round: 0.5, texture: { amount: 0.8 },
      strokes: false, edge: { rough: 1.4, soft: 0.8 }, receive: 0.7 });
    strands.push({ b, x0, side, len, ph: R.range(0, 6.28) });
  }
  return (amount, t, close = 0) => {
    for (const s of strands) {
      const drop = (1 - Math.min(1, amount * 1.15)) * s.len;                       // drawn up into the branch
      const pull = close * (cx - s.x0) * 0.55;                                     // closing in round the figure
      s.b.set({ x: pull + 5 * Math.sin(t * 0.9 + s.ph), y: -drop, rot: 0.01 * Math.sin(t * 0.7 + s.ph) });
    }
  };
}
