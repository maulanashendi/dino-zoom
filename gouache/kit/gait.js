// Gaits: how a figure gets from here to there. A scene gives every figure only a path, x(t) (px
// along the ground from where it was built); the gait decides what the body does to follow it.
// That is where people and setan part:
//   step   a body with weight: feet planted in turn, the hip falling onto each step, arms against
//          the legs. A stance foot never moves on the ground (slide 0 by construction: its place
//          is a function of the distance walked, not of time). People, and the setan that walk.
//   float  no weight: the body hangs above the ground and is carried; legs, gown and hair trail
//          behind on springs, nothing steps. The kuntilanak.
//   hop    bound feet: the path is cut into hops (squash, launch, air, land, settle). The pocong.
// A gait is data (GAITS); `mover()` turns one into a function of t that poses the figure.
// Everything is seekable: springs and the hop schedule are computed once and cached.
import { keys, follow, noise1 } from './motion.js';
import { poseHuman, POSES, reach, lookAt, exprOf } from './human.js';
import { posePocong } from './figure.js';

const sstep = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const frac = (v) => v - Math.floor(v);

// Upper-body poses a gait carries (absolute angles, as POSES). Legs are always solved (IK).
const CARRY = {
  walk: { spine: [0.02, 0.05, 0.14], neck: 0.25, head: 0.0, armN: [0.0, 0.3], armF: [0.0, 0.3] },
  creep: { spine: [0.1, 0.22, 0.5], neck: 0.8, head: 0.2, armN: [0.45, 1.4], armF: [0.3, 1.2] },       // bent, hands up in front
  run: { spine: [0.22, 0.3, 0.42], neck: 0.5, head: -0.12, armN: [0.0, 1.5], armF: [0.0, 1.5] },
  shuffle: { spine: [0.03, 0.08, 0.2], neck: 0.35, head: 0.0, armN: [0.05, 0.5], armF: [0.2, 1.3] },    // an old man: one hand held at the belly
  stalk: { spine: [0.3, 0.55, 0.9], neck: 1.0, head: 0.3, armN: [0.25, 0.45], armF: [0.15, 0.35] },      // bent down from her height, arms hanging long
  lumber: { spine: [0.2, 0.34, 0.52], neck: 0.6, head: 0.1, armN: [0.2, 0.55], armF: [0.1, 0.45] },      // an ape's forward hang
  scuttle: { spine: [0.3, 0.42, 0.5], neck: 0.2, head: -0.35, armN: [0.9, 1.5], armF: [0.75, 1.35] },    // low, hands out to grab, head up
  drift: { spine: [-0.03, 0.0, 0.1], neck: 0.5, head: 0.3, armN: [0.04, 0.12], armF: [0.02, 0.1] },      // upright, the head hung forward, arms dead at the sides
};

// Lengths are in leg units (`legUnit`: the head unit of a standard adult with this figure's legs),
// so one gait fits a child, an ape and a woman three heads too tall.
// kind 'step': step (length of one step), duty (part of the cycle a foot is down),
//   lift (how high the foot swings, u), bob (the hip's fall onto each step, u), crouch (hip held
//   low, u), lean (rad, into the walk), arm (swing, rad), elbow (extra fold on the forward swing),
//   roll (foot pitch in the air), nod (head against the bob), fps (posed on twos: a wrong timing)
// kind 'float': hover (u above the ground), bob (u), drag (how far the legs and gown trail, s),
//   tilt (rad of lean per u of trail)
// kind 'hop': hop (length, u), height (u)
export const GAITS = {
  walk: { kind: 'step', step: 3.0, duty: 0.6, lift: 0.34, bob: 0.1, lean: 0.03, arm: 0.42, elbow: 0.35, roll: 0.45, nod: 0.03, carry: 'walk' },
  creep: { kind: 'step', step: 1.7, duty: 0.72, lift: 0.3, bob: 0.05, crouch: 0.45, lean: 0, arm: 0.05, elbow: 0, roll: 0.3, nod: 0.01, carry: 'creep' },
  run: { kind: 'step', step: 4.6, duty: 0.42, lift: 0.9, bob: 0.22, crouch: 0.15, lean: 0.05, arm: 0.85, elbow: 0.2, roll: 0.8, nod: 0.05, carry: 'run' },
  shuffle: { kind: 'step', step: 1.5, duty: 0.72, lift: 0.1, bob: 0.05, crouch: 0.12, lean: 0.02, arm: 0.12, elbow: 0.1, roll: 0.12, nod: 0.02, carry: 'shuffle', arms: [1, 0.15] },
  skip: { kind: 'step', step: 2.5, duty: 0.5, lift: 0.5, bob: 0.2, lean: 0.03, arm: 0.6, elbow: 0.45, roll: 0.5, nod: 0.05, carry: 'walk' },   // a child: quick, bouncy
  // the setan that walk: each breaks one thing a person's walk has
  stalk: { kind: 'step', step: 3.3, duty: 0.7, lift: 0.75, bob: 0.03, crouch: 0.25, lean: 0, arm: 0.07, elbow: 0, roll: 0.25, nod: 0, carry: 'stalk' },      // too long, too slow, no bounce
  lumber: { kind: 'step', step: 3.0, duty: 0.66, lift: 0.3, bob: 0.3, crouch: 0.3, lean: 0.02, arm: 0.5, elbow: 0.12, roll: 0.2, nod: 0.06, carry: 'lumber' },   // all weight: the whole body falls onto every step
  scuttle: { kind: 'step', step: 1.9, duty: 0.5, lift: 0.5, bob: 0.06, crouch: 0.55, lean: 0, arm: 0.06, elbow: 0, roll: 0.5, nod: 0, carry: 'scuttle', fps: 12 },   // too fast, on twos, the arms never swing
  drift: { kind: 'float', hover: 0.95, bob: 0.14, drag: 0.5, tilt: 0.05, carry: 'drift' },
  hop: { kind: 'hop', hop: 1.25, height: 1.3 },
};
export const gaitOf = (g) => (typeof g === 'string' ? GAITS[g] : g) ?? GAITS.walk;
// the unit a figure's gait is measured in (px): its leg length / 4.05 (a standard adult's leg in heads)
export const legUnit = (fig) => { if (!fig.J) return fig.u; const [h, k, a] = fig.J.legN; return (Math.hypot(k[0] - h[0], k[1] - h[1]) + Math.hypot(a[0] - k[0], a[1] - k[1])) / 4.05; };

// A stepping body at distance d (px walked along the way it faces; negative = backing away).
// -> { pose, hip, root, feet } for poseHuman. treadmill: the body stays, the ground runs under it.
export function stride(man, G, d, o = {}) {
  const { J } = man, u = legUnit(man), f = J.face, st = 2 * G.step * u, c = d / st, a = (G.duty * st) / 2, k = o.k ?? 1;
  const feet = {}, hx = J.hip[0];
  for (const [key, leg, off] of [['N', 'legN', 0], ['F', 'legF', 0.5]]) {
    const ph = frac(c + off), rest = J[leg][2];
    let rel = a - ph * st, y = 0, rot = 0;
    if (ph >= G.duty) {                                           // in the air: to the next place, a stride on
      const s = (ph - G.duty) / (1 - G.duty), e = s * s * (3 - 2 * s);
      rel += st * e; y = -G.lift * u * Math.sin(Math.PI * s ** 0.85) * k; rot = (G.roll ?? 0.4) * Math.sin(2 * Math.PI * s) * (1 - 0.35 * s) * k;
    }
    feet[key] = [hx + f * (rel + (o.treadmill ? 0 : d)) - rest[0], y, rot];
  }
  const sw = Math.cos(2 * Math.PI * c), fall = 0.5 + 0.5 * Math.cos(4 * Math.PI * (c - 0.035));     // 1 just after each heel strike
  const C = o.carry ?? CARRY[G.carry ?? 'walk'], A = (G.arm ?? 0) * k, am = G.arms ?? [1, 1];
  const arm = (base, s, m) => { const up = base[0] + A * m * s; return [up, base[1] + A * m * s + (G.elbow ?? 0) * m * k * Math.max(0, s)]; };
  const pose = { spine: [C.spine[0] + (G.lean ?? 0) * k, C.spine[1] + (G.lean ?? 0) * k, C.spine[2] + (G.lean ?? 0) * k], neck: C.neck - (G.nod ?? 0) * fall * k, head: C.head,
    armN: arm(C.armN, -sw, am[0]), armF: arm(C.armF, sw, am[1]), legN: POSES.wary.legN, legF: POSES.wary.legF };
  // the hip rides low enough that the leg behind still reaches its foot at the end of a stance (else
  // the IK would pull the hip down in a kink at every step), and falls by `bob` onto each heel strike
  const leg = 4.05 * u, rest = Math.min(J.legN[2][1], J.legF[2][1]) - J.hip[1], far = Math.min(0.97 * leg, a + 0.1 * u);
  const low = Math.max(rest - Math.sqrt((0.985 * leg) ** 2 - far * far), ((G.crouch ?? 0) + (G.bob ?? 0)) * u);
  return { pose, hip: [0, (low - (G.bob ?? 0) * u * (1 - fall) * k) / J.u], root: [o.treadmill ? 0 : f * d, 0], feet };
}
// The distance (px) after n steps at which both feet are down and spread: where a walk may stop.
export const stepsToDist = (man, G0, n) => { const G = gaitOf(G0); return (n + G.duty - 0.5) * G.step * legUnit(man); };

// The last step of every mover: the gait's pose, then what the figure is doing with the rest of
// itself (extra), then where it looks and what it reaches for, solved in that final pose.
//   extra.blend { pose, k }  part of the way from the gait's pose to an acting pose (arms up in fear)
//   extra.look  [x, y] | { at, k, head }   eyes and head to a point of the picture
//   extra.reach { N | F: [x, y] | { at, k } }   a hand to a point (IK; k < 1 = on its way there)
const mixv = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);
function act(fig, pose0, opts, extra) {
  let pose = { ...pose0, ...extra.pose };
  if (extra.blend) for (const key in extra.blend.pose) pose[key] = mixv(pose[key], extra.blend.pose[key], extra.blend.k ?? 1);
  let o = { ...extra, ...opts }, r = poseHuman(fig, pose, o);
  if (!extra.look && !extra.reach) return r;
  if (extra.look) {
    const L = Array.isArray(extra.look) ? { at: extra.look } : extra.look, k = L.k ?? 1, l = lookAt(fig, L.at, { from: r.head(fig.J.headBase), head: L.head }), e = exprOf(o.face ?? 'calm');
    o = { ...o, headTurn: (o.headTurn ?? 0) + l.headTurn * k, face: { ...e, gaze: mixv(e.gaze, l.gaze, k) } };
  }
  for (const side in extra.reach ?? {}) {
    const R = Array.isArray(extra.reach[side]) ? { at: extra.reach[side] } : extra.reach[side], key = 'arm' + side;
    if ((R.k ?? 1) > 0) pose = { ...pose, [key]: mixv(pose[key], reach(fig, pose, R.at, { ...o, arm: side }), R.k ?? 1) };
  }
  return poseHuman(fig, pose, o);
}

// mover(fig, { x: (t) => px, gait, t1, treadmill }) -> (t, extra) => what poseHuman / posePocong
// returns, plus { x, v }. `fig` is a K.figure or a K.human (fig.rig 'pocong' hops). `extra` are
// poseHuman's options laid over the gait (face, hands, breath, headTurn, hip; pose: { armN }
// replaces a carried arm, e.g. a lantern held out) and the acting above (blend, look, reach).
export function mover(fig, o = {}) {
  const G = gaitOf(o.gait ?? fig.gait), x = o.x ?? (() => 0), t1 = o.t1 ?? 30, tm = !!o.treadmill;
  const vel = (t) => (x(t + 1 / 120) - x(t - 1 / 120)) * 60;
  if (G.kind === 'hop') return hopper(fig, G, x, t1, tm);
  const { J } = fig, u = legUnit(fig), f = J.face;
  if (G.kind === 'float') {
    // carried: the hip follows the path at once, the legs (and with them the gown) a spring later
    const legs = follow(x, { f: 0.5 / (G.drag ?? 0.5), z: 0.75, t1 }), head = follow(x, { f: 1.1 / (G.drag ?? 0.5), z: 0.6, t1 });
    const C = CARRY[G.carry ?? 'drift'];
    return (t, extra = {}) => {
      const X = x(t), tr = Math.max(-1.6, Math.min(1.6, (X - legs(t)) / u)) * f, hd = ((X - head(t)) / u) * f;   // + = moving the way it faces
      const lift = -(G.hover ?? 0.5) * u + (G.bob ?? 0.1) * u * (0.7 * noise1(t * 0.31, 3) + 0.3 * noise1(t * 0.83, 4));
      const tl = (G.tilt ?? 0.05) * tr, rx = tm ? 0 : X;
      const pose = { spine: [C.spine[0] + tl, C.spine[1] + tl, C.spine[2] + tl], neck: C.neck - 0.25 * hd, head: C.head - 0.2 * hd,
        armN: [C.armN[0] - 0.35 * tr, C.armN[1] - 0.6 * tr], armF: [C.armF[0] - 0.3 * tr, C.armF[1] - 0.5 * tr], legN: POSES.wary.legN, legF: POSES.wary.legF };
      // the feet hang under the hip, toes down, a little apart, trailing
      const hang = (leg, dx) => [J.hip[0] + rx - (tr * 0.9 + dx) * u * f - J[leg][2][0], lift + 0.05 * u * Math.abs(tr), 0.5 + 0.15 * tr];
      const r = act(fig, pose, { root: [rx, lift], feet: { N: hang('legN', -0.1), F: hang('legF', 0.2) } }, extra);
      return { ...r, x: X, v: vel(t), trail: tr };
    };
  }
  return (t, extra = {}) => {
    const tq = G.fps ? Math.floor(t * G.fps + 1e-6) / G.fps : t, X = x(tq), v = vel(tq);
    const k = sstep(0.05, 1.2, Math.abs(v) / u);                  // standing: the arms stop swinging, the hip stops bobbing
    const s = stride(fig, G, X * f, { treadmill: tm, k: tm ? 1 : k }), hp = extra.hip ?? [0, 0];
    const r = act(fig, s.pose, { hip: [s.hip[0] + hp[0], s.hip[1] + hp[1]], root: s.root, feet: s.feet }, extra);
    return { ...r, x: X, v };
  };
}

// The pocong's hops along a path: whenever the path is a hop ahead of where it stands, it hops.
// Each hop: anticipation (squash) -> launch (stretch) -> air -> land (squash) -> settle, the upper
// body and the head trailing the bound feet on springs (the timing of horror.js, judged there).
function hopper(pg, G, x, t1, treadmill) {
  const u = pg.u, len = G.hop * u, AIR0 = 0.46, AIR1 = 0.86, BUSY = AIR1 + 0.34, hops = [];
  for (let t = 0, at = x(0), free = 0; t < t1; t += 1 / 60) {
    const gap = x(t) - at;
    if (t >= free && (treadmill || Math.abs(gap) >= len)) { const dx = treadmill ? 0 : Math.sign(gap) * len; hops.push([t, dx]); at += dx; free = t + BUSY + (treadmill ? 0.5 : 0); }
  }
  const hx = [[-1, x(0)]], hsq = [[-1, 1]], hrot = [[-1, 0]];
  let x0 = x(0);
  for (const [t0, dx] of hops) {
    const s = Math.sign(dx) || -1;
    hx.push([t0 + AIR0 - 0.08, x0], [t0 + AIR0, x0 + dx * 0.04, 'in'], [t0 + AIR1, x0 + dx, 'linear'], [t0 + AIR1 + 0.1, x0 + dx * 1.02, 'out'], [t0 + AIR1 + 0.3, x0 + dx]);
    hsq.push([t0, 1], [t0 + 0.32, 0.84], [t0 + AIR0, 1.14], [t0 + 0.66, 1.06], [t0 + AIR1 - 0.03, 1.06], [t0 + AIR1 + 0.08, 0.82, 'out'], [t0 + AIR1 + 0.15, 0.83], [t0 + AIR1 + 0.3, 1.05]);
    hrot.push([t0, 0], [t0 + 0.3, -0.03 * s], [t0 + 0.56, 0.06 * s], [t0 + AIR1, 0.02 * s], [t0 + AIR1 + 0.2, -0.025 * s], [t0 + AIR1 + 0.33, 0]);
    x0 += dx;
  }
  hsq.push([t1 + 2, 1]);
  const pX = keys(hx), pSq = keys(hsq), pRot = keys(hrot);
  const pY = (t) => { for (const [t0] of hops) { const k = (t - t0 - AIR0) / (AIR1 - AIR0); if (k > 0 && k < 1) return -G.height * u * 4 * k * (1 - k); } return 0; };
  const base = (t) => [pX(t), pY(t)], trail = follow(base, { f: 2.6, z: 0.42, t1 }), headTrail = follow(base, { f: 1.6, z: 0.5, t1 });
  return (t, extra = {}) => {
    const bx = pX(t), by = pY(t), tr = trail(t), ht = headTrail(t), sw = 0.5 + 0.5 * Math.sin(t * 0.9);      // the shroud swells, slow: the dead breathe wrong
    const r = posePocong(pg, { x: bx, y: by, sq: pSq(t) * (1 + 0.012 * sw), swell: 1 + 0.04 * sw, rot: pRot(t) + 0.008 * noise1(t * 0.35, 7), lag: [(tr[0] - bx) * 0.9, (tr[1] - by) * 0.9],
      bend: (tr[0] - bx) * -0.0012 + 0.012 * noise1(t * 0.5, 17), head: (ht[0] - bx) * -0.0015 + 0.035 * noise1(t * 0.6, 9) + (extra.head ?? 0), nod: extra.nod ?? 0,
      headLag: [0, by === 0 ? Math.max(0, ht[1] - by) * 1.2 : 0] });
    return { ...r, x: bx, y: by, hops };
  };
}
