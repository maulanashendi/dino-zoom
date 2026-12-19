// The cast: who can be put in a picture, in two classes (owner, 2026-12-18).
//   manusia  people: the standard human (human.js) as personas, in the look's paints. They have
//            weight, breathe, blink, look at things and are afraid.
//   setan    what frightens them. Each is built to be a silhouette no person has, and moves by
//            breaking one rule a person's body keeps (`breaks`): the pocong cannot step, the
//            kuntilanak has no weight, the wewe is too long and too slow, the genderuwo is all
//            weight, the tuyul is too quick and moves on twos. None of them breathes or blinks
//            like a person (`alive`); kit/hidup.js keeps each alive its own wrong way.
// One entry point for both: figure(pic, name, x, y, h, o) -> the rig plus { cls, name, gait,
// alive, tick }. `h` is the height of a standing adult in the picture; an entry's `tall` scales
// it. A new character is a new entry here, never a new body (CLAUDE.md, the standard human).
import * as SH from '../engine/shapes.js';
import { rng } from '../engine/hash.js';
import { mix } from '../engine/color.js';
import { place } from './motion.js';
import { human, skeleton, posture, lengths, PERSONAS, POSES } from './human.js';
import { pocong, toHex } from './figure.js';

// the paints every figure of the look falls back on (a persona overrides only some)
export const BASE = { skin: '#c88a5c', skinShade: '#7a4a48', skinLit: '#f0c090', hair: '#2a1c26', shirt: '#b8a888', shirtShade: '#6a5a5c',
  sarong: '#34467c', sarongShade: '#1e2650', veil: '#c88a90', veilShade: '#7a4a60', cap: '#2a2238' };

const P5 = PERSONAS;
export const MANUSIA = {
  bapak: { persona: { ...P5.villager, paint: { shirt: '#c8a05a', shirtShade: '#7a5a48', sarong: '#3e6a6a', sarongShade: '#22404c' } }, gait: 'walk' },
  kakek: { persona: { ...P5.kakek, paint: { skin: '#b88462', hair: '#c4c4bc', shirt: '#dcdccc', shirtShade: '#8a8ea0', sarong: '#7a3448', sarongShade: '#451c34', cap: '#2a2238' } }, gait: 'shuffle' },
  ibu: { persona: { ...P5.ibu, paint: { skin: '#cc9468', shirt: '#4a8a88', shirtShade: '#2a5060', sarong: '#8a5a3c', sarongShade: '#4e2e30', veil: '#c88a90', veilShade: '#7a4a60' } },
    gait: { kind: 'step', step: 2.5, duty: 0.62, lift: 0.26, bob: 0.08, lean: 0.03, arm: 0.3, elbow: 0.3, roll: 0.35, nod: 0.02, carry: 'walk' } },
  pemuda: { persona: { ...P5.pemuda, paint: { skin: '#c08458', shirt: '#4a6aa0', shirtShade: '#2a3a68', sarong: '#3a3a52', sarongShade: '#20203a' } }, gait: 'walk' },
  anak: { persona: { ...P5.anak, paint: { skin: '#d09468', hair: '#2a1c26', shirt: '#ecece0', shirtShade: '#9aa0b4', sarong: '#c03430', sarongShade: '#701c30' } }, gait: 'skip' },
};
for (const k in MANUSIA) Object.assign(MANUSIA[k], { cls: 'manusia', alive: { breath: 0.27, blink: true } });

const DARK = { shirt: '#2a3048', shirtShade: '#161a2c', sarong: '#242a40', sarongShade: '#121626' };
export const SETAN = {
  // a corpse in its shroud: bound, so it can only hop; the head lolls
  pocong: { rig: 'pocong', tall: 1, gait: 'hop', breaks: 'bound: cannot step, only hop',
    paint: { shroud: '#d9dccf', shroudShade: '#7d86a0', shroudLit: '#f4f4e6', stain: '#b8b29a', tie: '#a8a48e', corpse: '#8fa08c', corpseShade: '#44505e', corpseLit: '#c0ccb4',
      socket: '#1a1424', ember: '#d8402c', mouth: '#1a1020' } },
  // a woman in a white gown with no feet under it: carried above the ground, hair and hem trailing
  kunti: { gait: 'drift', breaks: 'no weight: never steps, the hem never touches the ground',
    persona: { heads: 8.8, tall: 1.06, build: 0.78, hunch: 0.6, hair: 'none', nose: 0.9, soft: 1, feet: false, eyeGlow: 0.6, top: { sleeve: 2, hem: 0.7, loose: 0.13 }, bottom: { kind: 'skirt', hem: 1.22 },
      paint: { skin: '#cfd6cc', skinShade: '#6a7890', skinLit: '#f2f4e8', shirt: '#e4e8e2', shirtShade: '#8a96b0', sarong: '#dadfdc', sarongShade: '#7c88a6', eyeWhite: '#2a1c30', iris: '#e8402c' } },
    hair: { len: 5.2, width: 0.72, locks: 5, lock: 2.6, hang: 1, drag: 1.1 } },
  // the wewe gombel: far too tall, bent down from her height, long arms; she walks too slowly
  wewe: { gait: 'stalk', breaks: 'too long, too slow: one step where a person takes two, no bounce',
    persona: { heads: 9.8, tall: 1.75, build: 0.62, hunch: 0.95, stoop: 0.35, hair: 'none', nose: 1.2, age: 0.8, top: { sleeve: 0.2, hem: 3.6, loose: 0.12 }, bottom: { kind: 'skirt', hem: 1.0 },
      paint: { skin: '#c4d0b8', skinShade: '#4e5e74', skinLit: '#eef2e0', ...DARK } },
    hair: { len: 8.4, width: 1.0, locks: 4, lock: 2.8, hang: 1, drag: 1.5, toGround: true } },
  // the genderuwo: an ape of a man, all weight; every step is a fall
  genderuwo: { gait: 'lumber', breaks: 'all weight: the whole body drops onto each step',
    persona: { heads: 6.3, tall: 1.5, build: 1.6, hunch: 0.66, stoop: 0.22, belly: 0.2, arms: 1.34, legs: 0.84, hair: 'none', nose: 1.25, age: 0.6, eyeGlow: 0.8, top: { sleeve: 0 }, bottom: { kind: 'shorts', hem: 0.5 },
      paint: { skin: '#5a3440', skinShade: '#2a1a30', skinLit: '#8a5650', shirt: '#44283a', shirtShade: '#201428', sarong: '#3a2236', sarongShade: '#1c1026', eyeWhite: '#1c1020', iris: '#ffb838' } },
    fur: { color: '#4a2a3c', shade: '#30192e' }, tusk: true },
  // the tuyul: a bald grey child that steals; it never walks, it darts, and stops dead
  tuyul: { gait: 'scuttle', breaks: 'too quick, posed on twos; dead still between dashes',
    persona: { heads: 4.3, tall: 0.52, build: 1.12, belly: 0.16, hair: 'none', nose: 0.5, soft: 1, eye: 1.75, top: { sleeve: 0 }, bottom: { kind: 'shorts', hem: 0.4 },
      paint: { skin: '#b4c4b0', skinShade: '#56687a', skinLit: '#e6eeda', shirt: '#b4c4b0', shirtShade: '#56687a', sarong: '#ecebdc', sarongShade: '#8f98ac', eyeWhite: '#16101c', iris: '#e8402c' } } },
};
for (const k in SETAN) Object.assign(SETAN[k], { cls: 'setan', alive: { breath: 0, blink: false } });
export const CAST = { ...MANUSIA, ...SETAN };

const sstep = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

// Long hair: one mass down the back from the crown, and lank locks over the face. Both hang on
// two bones each (the root rides the head, the end `hang`s: 0 = rigid with the head, 1 = straight
// down whatever the head does, and trails when the figure is carried; `toGround` hair lies on the
// ground behind her and is dragged along it, so it stretches from the head it hangs from). Returns the back mass's
// painter (call before the body) and the locks' (after it).
function longHair(pic, J, x, y, hd, o) {
  const u = J.u, face = J.face, R = rng(pic.seed, 'hair', x), root = pic.bone({}), tip = pic.bone({});
  const crown = [J.headBase[0] - face * 0.1 * u, J.headBase[1] - 0.95 * u], len = hd.len * u;
  const w = { bones: [root, tip], weight: (px, py) => sstep(crown[1] + 0.9 * u, crown[1] + Math.max(2 * u, len * 0.8), py) };
  const paint = { color: o.hair ?? '#1e2234', shade: { mode: 'soft', at: 0.3, color: o.hairShade ?? '#0e1020' }, light: { amount: 0.25, color: '#3c4648' }, round: 0.5, texture: { amount: 0.9 },
    strokes: o.hairStrokes ?? { flow: 'facet', straight: true, size: Math.max(9, 0.3 * u), len: 2.6, jitter: 0.15 }, edge: { rough: 1.6, pool: 0.4, soft: 1 }, receive: 0.7,
    ramp: o.hairRamp ?? ['#343c5c', '#262c48', '#1e2234', '#12141f'] };
  if (o.notan) Object.assign(paint, { color: '#0b0b0c', shade: null, texture: null, strokes: false, receive: 0, ramp: undefined, light: undefined, edge: { rough: 0.8 } });
  const back = () => {
    const end = hd.toGround ? [[x - face * 1.4 * u, y - 0.9 * u], [x - face * 1.3 * u, y - 0.06 * u]] : [[crown[0] - face * 1.05 * u, crown[1] + len * 0.8], [crown[0] - face * 0.8 * u, crown[1] + len]];
    const tail = [crown, [crown[0] - face * 1.1 * u, crown[1] + 2 * u], [crown[0] - face * (hd.toGround ? 1.6 : 1.25) * u, crown[1] + (hd.toGround ? 5 * u : len * 0.5)], ...end];
    pic.shape({ ...w, points: SH.ribbon(tail, (t) => u * hd.width * (0.55 + 0.9 * Math.sin(Math.PI * Math.min(1, t * 1.4)) + R.range(-0.05, 0.05)), { cap: { start: 'round', end: hd.toGround ? 'flat' : 'point' } }), ...paint });
  };
  const front = () => {
    for (let i = 0; i < hd.locks; i++) {
      const sx = crown[0] + face * (0.05 + 0.13 * i) * u, l = (hd.lock + i * 0.9 + R.range(0, 0.8)) * u;
      const path = [[sx, crown[1] + 0.05 * u], [sx + face * 0.35 * u, crown[1] + 0.5 * u], [sx + face * (0.3 + R.range(-0.1, 0.1)) * u, crown[1] + l * 0.55], [sx + face * R.range(0.0, 0.3) * u, crown[1] + l]];
      pic.shape({ ...w, points: SH.ribbon(path, (t) => u * (0.16 - 0.1 * t) + 0.8, { cap: { start: 'round', end: 'point' } }), ...paint, strokes: false });
    }
  };
  return { back, front, root, tip, crown, hang: hd.hang ?? 0, drag: hd.drag ?? 0, u, end: hd.toGround ? [x - face * 1.3 * u, y - 0.06 * u] : null };
}
// Per frame, after the figure is posed: the hair's root copies the head; its end hangs and trails.
// trail: how far the figure is ahead of what it drags (head units, + = moving the way it faces).
export function hairFollow(fig, trail = 0) {
  const h = fig.hair; if (!h) return;
  const b = fig.B.head, m = b.matrix(), c = h.crown, now = [m[0] * c[0] + m[2] * c[1] + m[4], m[1] * c[0] + m[3] * c[1] + m[5]];
  h.root.set({ x: b.x, y: b.y, rot: b.rot, sx: b.sx, sy: b.sy });
  if (!h.hang) h.tip.set({ x: b.x, y: b.y, rot: b.rot, sx: b.sx, sy: b.sy });
  else if (h.end) place(h.tip, h.end, [now[0] + h.end[0] - c[0] - fig.J.face * 0.5 * h.drag * trail * h.u, h.end[1]], 0);
  else place(h.tip, c, now, b.rot * (1 - h.hang) - fig.J.face * 0.16 * h.drag * trail);
}

// Fur: short locks that hang from the back, the arms, the shanks and the skull and break the
// outline, each on the bone it grows from. They hang (down and a little back), never stand out:
// tufts square to the limb read as a dinosaur's plates.
function fur(pic, man, f) {
  const { J, B } = man, u = J.u, face = J.face, R = rng(pic.seed, 'fur', J.hip[0]);
  const lock = (bone, p, len) => {
    const a = Math.PI / 2 + face * R.range(0.25, 0.7), c = R.signed(0.3), q = (t) => [p[0] + Math.cos(a + c * t) * len * t, p[1] + Math.sin(a + c * t) * len * t];
    pic.shape({ bone, points: SH.ribbon([q(0), q(0.5), q(1)], (t) => 0.13 * u * (1 - t * t) + 0.8, { cap: { start: 'round', end: 'point' } }), color: R() < 0.55 ? f.color : f.shade, shade: null, round: 0.2,
      texture: { amount: 0.9 }, strokes: false, edge: { rough: 1.3 }, receive: 0.5, cast: true });
  };
  const along = (bone, a, b, off, n, len) => {                    // locks along a limb, `off` (u) toward its back
    const d = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(d) * face, ny = Math.cos(d) * face;
    for (let i = 0; i < n; i++) { const t = (i + R.range(0.15, 0.85)) / n, o2 = off * u * R.range(0.5, 1.1); lock(bone, [a[0] + (b[0] - a[0]) * t + nx * o2, a[1] + (b[1] - a[1]) * t + ny * o2], len * u * R.range(0.7, 1.25)); }
  };
  const g = (man.persona.build ?? 1) * 0.75;
  along(B.chest, [J.neckBase[0] - face * 0.2 * u, J.neckBase[1]], J.waist, 0.55 * g, 9, 0.55);       // the mane down the back
  along(B.pelvis, J.waist, [J.hip[0], J.hip[1] + 0.3 * u], 0.5 * g, 4, 0.45);
  for (const k of ['N', 'F']) {
    along(B['ua' + k], J['arm' + k][0], J['arm' + k][1], 0.16 * g, 4, 0.4); along(B['fa' + k], J['arm' + k][1], J['arm' + k][2], 0.14 * g, 5, 0.45);
    along(B['sh' + k], J['leg' + k][1], J['leg' + k][2], 0.2 * g, 4, 0.35);
  }
  // the skull's shag, from the brow over the crown to the nape, and a beard on the jaw
  const H = man.H;
  for (let i = 0; i < 9; i++) { const t = i / 8; lock(B.head, H([[0.26 - 0.72 * t, 0.03 + 0.42 * t * t]])[0], u * R.range(0.28, 0.5)); }
  for (let i = 0; i < 4; i++) lock(B.jaw, H([[0.36 - 0.1 * i, 0.98]])[0], u * R.range(0.22, 0.4));
}
// A boar's tusk on the lower jaw: it rides the jaw bone, so it shows more when the mouth opens.
function tusk(pic, man, color = '#ecebd8') {
  const H = man.H;
  pic.shape({ bone: man.B.jaw, points: H([[0.4, 0.84], [0.425, 0.76], [0.44, 0.7], [0.452, 0.77], [0.445, 0.845]]), color, shade: null, round: 0, texture: { amount: 0.3 }, strokes: false,
    edge: { rough: 0.5, inner: 2 }, receive: 0.4 });
}

// figure(pic, name | entry, x, y, h, { face, pose, flat, line, notan, P, paint (repaints the entry),
// hair..: the hair's paints }) -> the rig (K.human's, or K.pocong's with rig: 'pocong') plus
// { cls, name, gait, alive, breaks, tick(trail) }. Call fig.tick() after posing it every frame
// (K.mover does not: it knows the path, not the hair).
export function figure(pic, name, x, y, h, o = {}) {
  const E = typeof name === 'string' ? CAST[name] : name;
  if (!E) throw new Error(`no such figure: ${name}`);
  const meta = { cls: E.cls, name: typeof name === 'string' ? name : E.name, gait: E.gait, alive: E.alive, breaks: E.breaks };
  if (E.rig === 'pocong') {
    const pg = pocong(pic, x, y, h * (E.tall ?? 1), { P: { ...E.paint, ...o.paint }, notan: o.notan, flat: o.flat, line: o.line, lean: o.lean, bow: o.bow, tilt: o.tilt });
    return Object.assign(pg, meta, { rig: 'pocong', h: h * (E.tall ?? 1), tick() {} });
  }
  const ps = { ...E.persona, paint: { ...E.persona.paint, ...o.paint } }, hh = h * (ps.tall ?? 1), face = o.face ?? 1;
  const J = skeleton(x, y, hh, posture(POSES.wary, ps), face, lengths(ps), ps.heads ?? 8.5);        // the pose the human is built in
  const hair = E.hair ? longHair(pic, J, x, y, E.hair, o) : null;
  hair?.back();
  const man = human(pic, x, y, hh, { persona: ps, pose: POSES.wary, face, P: { ...BASE, ...o.P }, flat: o.flat, line: o.line, notan: o.notan });
  if (!o.notan) { if (E.fur) fur(pic, man, { ...E.fur, ...o.fur }); if (E.tusk) tusk(pic, man); }
  hair?.front();
  return Object.assign(man, meta, { rig: 'human', hair, h: hh, x, y, tick(trail = 0) { hairFollow(man, trail); } });
}

// Close-ups (owner, 2026-12-18): every member of the cast as a turning head on a chest with front arms
// (kit/upper.js), from one catalog of features shared by manusia and setan. A person picks ordinary
// ones; a setan breaks a person's face or hand in one way more: eyes (no iris, sunk in sockets, lit),
// hands (fingers too long, claws), the mouth (too wide, a torn grin, sharp teeth), the arms (too long).
//   K.closeup(pic, 'wewe', x, y, H, extra).pose({ yaw, L, R, ...face }, t)
import { upper } from './upper.js';
import { FACES } from './face.js';
const skinOf = (k) => { const p = { ...BASE, ...MANUSIA[k].persona.paint }; return { skin: p.skin, shirt: p.shirt, shirtShade: p.shirtShade }; };
export const CLOSE = {
  bapak: { P: { ...skinOf('bapak'), hair: '#2a1c26' }, hair: 'lank', age: 0.3, sleeve: 0.5 },
  kakek: { P: { ...skinOf('kakek'), hair: '#c4c4bc', hairShade: '#7a7a74', cap: '#2a2238' }, hair: 'bald', cap: 'peci', beard: true, age: 0.9, sleeve: 1 },
  ibu: { P: { ...skinOf('ibu'), veil: '#c88a90', veilShade: '#7a4a60' }, hair: 'veil', sleeve: 1 },
  pemuda: { P: skinOf('pemuda'), hair: 'short', sleeve: 0.45, hood: true },
  anak: { P: skinOf('anak'), hair: 'short', eye: 1.2, locks: 7, sleeve: 0.35, hands: { len: 0.85 } },
  kunti: { ...FACES.kunti, P: { ...FACES.kunti.P, shirt: '#e8e6de', shirtShade: '#a8acb0' }, sleeve: 1, glow: 0.3, hands: { len: 1.25, thick: 0.85, claws: true, nail: '#e8e2d2' } },
  wewe: { ...FACES.wewe, P: { ...FACES.wewe.P, shirt: '#3a3848', shirtShade: '#1e1c28' }, sleeve: 0.2, arms: 1.3, mouth: 1.25, torn: true, teeth: 'sharp',
    hands: { len: 1.55, thick: 0.75, claws: true, nail: '#3a3020' } },
  genderuwo: { P: { skin: '#5a3440', skinShade: '#2a1a30', lip: '#2a1420', blush: '#5a3440', hair: '#4a2a3c', hairShade: '#30192e', iris: '#ffb838', irisDark: '#7a3a10', white: '#1c1020', lash: '#1a0e18', shirt: '#4a2a3c', shirtShade: '#30192e' },
    hair: 'short', locks: 14, sockets: 0.6, glow: 0.7, mouth: 1.35, teeth: 'sharp', sleeve: 0.5, arms: 1.15, hands: { thick: 1.45, claws: true, nail: '#2a2020' } },
  tuyul: { P: { skin: '#b4c4b0', skinShade: '#56687a', lip: '#6a5a6a', blush: '#b4c4b0', white: '#16101c', iris: '#e8402c', irisDark: '#6a1010', lash: '#2a2a3a', shirt: '#b4c4b0', shirtShade: '#56687a' },
    hair: 'bald', eye: 1.75, glow: 0.5, mouth: 0.8, sleeve: 0, hands: { len: 0.85 } },
  // the pocong: a corpse's face in the shroud, the arms bound inside it
  pocong: { P: { skin: '#8fa08c', skinShade: '#44505e', lip: '#3a3040', blush: '#8fa08c', white: '#1a1424', iris: '#d8402c', irisDark: '#5a1010', lash: '#1a1424',
    veil: '#d9dccf', veilShade: '#7d86a0', shirt: '#d9dccf', shirtShade: '#7d86a0' }, hair: 'veil', sockets: 0.9, eye: 0.8, glow: 0.4, armless: true },
};
export const closeup = (pic, name, x, y, H, extra = {}) => upper(pic, x, y, H, { ...CLOSE[name], ...extra, P: { ...CLOSE[name].P, ...(extra.P ?? {}) } });
