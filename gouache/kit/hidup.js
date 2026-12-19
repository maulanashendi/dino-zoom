// Secondary motion ("hidup", owner 2026-12-19): what a held pose does on its own so the figure is alive.
// One layer per figure, laid over the pose the scene keys: breath, blinks, the eyes' saccades, a look
// that the eyes lead and the head and the chest follow, small faces (a brow that twitches, a swallow),
// the weight shifting from foot to foot, fingers that never stop, a fright (kaget), and hair that
// trails the head. A person does all of it; a setan breaks it in its own way (PRESET):
//   kunti      no blink, a stare that never leaves you, hair and head drift with no wind, floats
//   wewe       everything too slow: a blink that takes a second (the lower lid comes up), a slow sway
//   genderuwo  breathes like an animal (heavy, huffs), rare blinks, a heavy head
//   tuyul      dead still, then the head snaps; on twos
//   pocong     no blink, the head lolls on its neck, the shroud quivers
//
//   const life = K.hidup(fig | null, { preset, seed, fear: 0..1 | (t) => .., look: [x, y] | (t) => [x, y], kaget: [t0..], t1 });
//   up.pose(life.wajah({ yaw: 0.2, smile: 0.3 }, t), t)          // K.face / K.head / K.upper / K.closeup
//   K.poseHuman(man, pose, life.badan({ face: 'wary', hip, handN }, t))   // or K.mover's go(t, life.badan(extra, t))
//   K.posePocong(pg, life.pocong({ lag }, t))
//   life.at(t) -> the raw layer (blink, gaze, yaw, nod, roll, brow, ..., hip, shrug, curl: [N, F], breath)
// look is where the figure looks: x -1..1 (as a head's yaw: 1 a quarter turn right), y down. Every
// value is a pure function of t (events are drawn once from the seed, springs integrated once).
import { rng } from '../engine/hash.js';
import { ease, follow, noise1, tremor } from './motion.js';
import { breath } from './breath.js';
import { exprOf } from './human.js';

const clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v));

// blink: every [s, s] apart, close/open seconds, double: chance of a second one, onShift: chance a big
// saccade carries one, low: how far the lower lid rises with it. eyes: hold [s, s] on a point, spread
// [x, y] of the glances, drift (micro). look: head f (Hz) and z of the spring the head follows with,
// body f, chase (how much of a glance the head follows). sway: hip shift (head units) every shift [s, s].
export const PRESET = {
  manusia: { blink: { every: [2.2, 5.5], close: 0.07, open: 0.15, double: 0.15, onShift: 0.4 }, eyes: { hold: [0.5, 2.4], spread: [0.35, 0.18], drift: 0.025 },
    look: { f: 1.5, z: 0.72, body: 0.5, chase: 0.3 }, breath: { rate: 0.26 }, sway: 0.06, shift: [4, 8], hands: 0.08, swallow: [7, 15], face: 0.07, hair: 1, micro: 0.012 },
  kunti: { blink: null, eyes: { hold: [99, 99], spread: [0, 0], drift: 0.004 }, look: { f: 0.35, z: 1, body: 0.2, chase: 0 }, breath: null,
    float: 0.07, drift: 0.05, hands: 0.05, hair: 2.2, micro: 0.03, microHz: 0.12 },
  wewe: { blink: { every: [6, 9], close: 0.45, open: 0.8, double: 0, onShift: 0, low: 0.7 }, eyes: { hold: [1.8, 4], spread: [0.2, 0.1], drift: 0.01, slow: 4 },
    look: { f: 0.45, z: 0.9, body: 0.25, chase: 0.6 }, breath: { rate: 0.08, depth: 0.7 }, sway: 0.12, shift: [5, 7], swayHz: true, hands: 0.12, hair: 1.4, micro: 0.04, microHz: 0.1 },
  genderuwo: { blink: { every: [6, 10], close: 0.09, open: 0.18, double: 0, onShift: 0.2 }, eyes: { hold: [1, 3], spread: [0.25, 0.1], drift: 0.015 },
    look: { f: 0.9, z: 0.95, body: 0.4, chase: 0.5 }, breath: { rate: 0.42, depth: 1, heavy: 2 }, huff: [3, 6], sway: 0.04, shift: [5, 9], hands: 0.06, hair: 0.6, micro: 0.01 },
  tuyul: { twos: true, blink: { every: [1.4, 3], close: 0.04, open: 0.05, double: 0.3, onShift: 0.5 }, eyes: { hold: [0.15, 0.9], spread: [0.6, 0.25], drift: 0 },
    look: { snap: true, body: 3, chase: 0.6 }, snaps: [0.8, 2.6], breath: { rate: 0.7, depth: 0.3 }, sway: 0, hands: 0.04, hair: 0, micro: 0 },
  pocong: { blink: null, eyes: { hold: [3, 6], spread: [0.15, 0.1], drift: 0.006 }, look: { f: 0.5, z: 0.6, body: 0.3, chase: 0.2 }, breath: null,
    loll: 0.16, quiver: 0.012, hands: 0, hair: 0, micro: 0.015 },
};

// events from rng: times from t0 on, each gap(t) apart, to t1
function events(R, t1, gap, first = gap(0) * R()) { const out = []; for (let t = first; t < t1; t += gap(t)) out.push(t); return out; }
// a bump 0..1..0 over [t0, t0 + a + h + r]: rise a (ease io), hold h, fall r
function bump(t, t0, a, h, r) { const u = t - t0; if (u <= 0 || u >= a + h + r) return 0; if (u < a) return ease.io(u / a); if (u < a + h) return 1; return 1 - ease.io((u - a - h) / r); }

export function hidup(fig, o = {}) {
  const name = o.preset ?? (fig && PRESET[fig.name] ? fig.name : fig?.cls === 'setan' ? 'kunti' : 'manusia');
  const P = { ...PRESET[name], ...(o.tune ?? {}) }, t1 = o.t1 ?? 60, R = rng(o.seed ?? 1, 'hidup', name);
  const fearF = typeof o.fear === 'function' ? o.fear : () => o.fear ?? 0;
  const lookF = typeof o.look === 'function' ? o.look : () => o.look ?? [0, 0];
  const kaget = o.kaget ?? [], face = fig?.J?.face ?? 1, seed = (o.seed ?? 1) * 7.31;

  // the eyes: fixations (a glance round where it looks), each a jump; big jumps may carry a blink
  const E = P.eyes, fix = [{ t: -1, g: [0, 0] }], shiftBlinks = [];
  for (let t = R.range(...E.hold) * 0.5; t < t1; ) {
    const fr = fearF(t), k = 1 + 1.2 * fr, g = [R.signed(E.spread[0] * k), R.signed(E.spread[1] * k)], prev = fix[fix.length - 1].g;
    fix.push({ t, g });
    if (P.blink && Math.hypot(g[0] - prev[0], g[1] - prev[1]) > 0.3 && R() < P.blink.onShift) shiftBlinks.push(t - 0.01);
    t += R.range(...E.hold) * (1 - 0.6 * fr);
  }
  const glance = (t) => {
    let i = 0; while (i + 1 < fix.length && fix[i + 1].t <= t) i++;
    const a = fix[Math.max(0, i - 1)].g, b = fix[i].g, d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dur = (0.035 + 0.09 * d) * (E.slow ?? 1), u = i ? ease.io(clamp((t - fix[i].t) / dur, 0, 1)) : 1;
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  };

  // blinks: irregular, sometimes doubled, more apart when afraid (eyes wide), plus the frights' and the glances'
  const B = P.blink, blinks = [];
  if (B) {
    for (const t of events(R, t1, (t) => R.range(...B.every) * (1 + 1.1 * fearF(t)))) { blinks.push(t); if (R() < B.double) blinks.push(t + B.close + B.open + 0.09); }
    blinks.push(...shiftBlinks, ...kaget); blinks.sort((a, b) => a - b);
  }
  const blink = (t) => { if (!B) return 0; let v = 0; for (const b of blinks) { if (b > t) break; if (t - b < 2) v = Math.max(v, bump(t, b, B.close, 0.03, B.open)); } return v; };

  // the head: snaps (tuyul) or a spring that the eyes lead; it follows a share of every glance
  const snaps = P.snaps ? events(R, t1, () => R.range(...P.snaps)).map((t) => ({ t, v: [R.signed(0.5), R.signed(0.15)] })) : [];
  const snapAt = (t) => { let v = [0, 0]; for (const s of snaps) { if (s.t > t) break; v = s.v; } return v; };
  const aim = (t) => { const l = lookF(t), g = glance(t), s = snapAt(t), c = P.look.chase; return [l[0] + c * g[0] + s[0], l[1] + c * g[1] + s[1]]; };
  const head = P.look.snap ? aim : follow(aim, { f: P.look.f, z: P.look.z, t1 });
  const body = follow(aim, { f: P.look.body, z: 1, t1 });
  const trail = P.hair ? follow((t) => head(t)[0], { f: 1.1, z: 0.3, t1 }) : null;

  // the weight from foot to foot (a person), a slow sway (the wewe), a float (the kunti)
  const shifts = P.sway && P.shift ? events(R, t1, () => R.range(...P.shift)) : [];
  const weight = (t) => {
    if (P.float) return [P.float * 0.4 * noise1(t * 0.13, seed + 3), -P.float * (0.5 + 0.5 * Math.sin(t * 0.9 + seed)) - P.float * 0.3 * noise1(t * 0.31, seed)];
    if (!P.sway) return [0, 0];
    if (P.swayHz) return [P.sway * Math.sin(t * 2 * Math.PI / 6.5 + seed) + 0.3 * P.sway * noise1(t * 0.2, seed), 0];
    let side = 1, from = -1, t0 = -9; for (const s of shifts) { if (s > t) break; t0 = s; from = side; side = -side; }
    const u = ease.io(clamp((t - t0) / 1.1, 0, 1)), x = P.sway * (from + (side - from) * u) * 0.5;
    return [x + 0.25 * P.sway * noise1(t * 0.25, seed + 1), 0.04 * Math.sin(Math.PI * u) * Math.abs(side - from) * 0.5];
  };

  // breath (kit/breath.js): faster, shallower and higher when afraid; every fright is a gasp
  const br = P.breath ? breath({ rate: (t) => P.breath.rate * (1 + 2 * fearF(t)), depth: (t) => (P.breath.depth ?? 1) * (1 - 0.45 * fearF(t)), fear: fearF, gasps: kaget, t1 }) : null;
  const swallows = P.swallow ? events(R, t1, (t) => R.range(...P.swallow) * (1 - 0.5 * fearF(t))) : [];
  const huffs = P.huff ? events(R, t1, () => R.range(...P.huff)) : [];
  const fidgets = P.hands ? events(R, t1, () => R.range(5, 11)) : [];

  // a fright: up fast (a little past), most of it let go in a second, the last third over a few
  const startle = (t) => { let v = 0; for (const k of kaget) { const u = t - k; if (u > 0 && u < 14) v = Math.max(v, u < 0.12 ? ease.back(u / 0.12, 1.2) : 0.35 * Math.exp(-(u - 0.12) / 3.5) + 0.65 * Math.exp(-(u - 0.12) / 0.7)); } return v; };

  const at = (t0) => {
    const t = P.twos ? Math.floor(t0 * 12) / 12 : t0, fr = fearF(t), mic = P.micro ?? 0, mh = P.microHz ?? 0.4;
    const hd = head(t), bd = body(t), l = lookF(t), g = glance(t), s = startle(t);
    const eye = [l[0] + g[0] - hd[0] + E.drift * noise1(t * 3, seed + 9), l[1] + g[1] - hd[1] + E.drift * noise1(t * 3, seed + 10)];
    const sw = swallows.reduce((v, k) => Math.max(v, bump(t, k, 0.18, 0.08, 0.3)), 0);
    const hf = huffs.reduce((v, k) => Math.max(v, bump(t, k, 0.08, 0.05, 0.5)), 0);
    const fid = fidgets.reduce((v, k) => Math.max(v, bump(t, k, 0.3, 0.4, 0.6)), 0);
    const b = br ? br(t) : null, heavy = P.breath?.heavy ?? 1;
    const breathOut = b ? { ...b, chest: 1 + (b.chest - 1) * heavy, lift: b.lift * heavy } : null;
    const w = weight(t), bl = blink(t);
    const curl = [0, 1].map((i) => (P.hands ?? 0) * noise1(t * 0.3, seed + 20 + i) + 0.05 * fr * tremor(t, 8, seed + i) + 0.25 * fid * (i ? 0.4 : 1) + 0.35 * s);
    return {
      blink: bl, low: bl * (B?.low ?? 0),
      gaze: [clamp(eye[0] * 2.5), clamp(eye[1] * 2.5)],
      yaw: clamp(hd[0], -0.9, 0.9) + mic * noise1(t * mh, seed + 4) + (P.drift ?? 0) * noise1(t * 0.07, seed + 5),
      nod: hd[1] * 0.8 + mic * noise1(t * mh, seed + 6) + 0.25 * sw - 0.5 * s + 0.4 * hf + (P.loll ? 0.3 * P.loll : 0),
      roll: mic * 1.5 * noise1(t * mh * 0.8, seed + 7) - w[0] * 0.25 + (P.loll ? P.loll * (0.7 * noise1(t * 0.4, seed + 8) + 0.3 * noise1(t * 1.1, seed + 14)) : 0),
      body: bd[0],
      brow: (P.face ?? 0) * noise1(t * 0.5, seed + 11) + 0.9 * s, tilt: 0.4 * s,
      lid: -s, smile: -0.15 * sw, open: 0.35 * s * Math.exp(-Math.max(0, t - (kaget.find((k) => k <= t) ?? t)) / 0.5) + 0.35 * hf + (b ? 0.25 * fr * b.fill : 0),
      pupil: 1 + 0.5 * fr + 0.6 * s,
      hairLean: trail ? (trail(t) - hd[0]) * 0.6 * P.hair + (P.drift ?? 0) * P.hair * noise1(t * 0.3, seed + 12) : 0,
      hip: [w[0] - 0.12 * s, w[1] - 0.06 * s], shrug: 0.25 * s + 0.08 * hf, curl,
      rise: (b ? b.fill * 0.018 * (1 + fr) * heavy : 0) + 0.07 * s, swell: b ? 1 + (b.chest - 1) * heavy : 1,
      quiver: (P.quiver ?? 0) * tremor(t, 5, seed + 13), breath: breathOut,
    };
  };

  const hand = (a, d) => (a ? { ...a, hand: { ...a.hand, curl: clamp((a.hand?.curl ?? 0.2) + d, 0, 1) } } : a);
  return {
    preset: name, at,
    // K.face / K.head / K.upper / K.closeup controls, the scene's own added under the layer
    wajah(c = {}, t = 0) {
      const L = at(t), yaw = (c.yaw ?? 0) + L.yaw;
      return { ...c, yaw, body: (c.body ?? (c.yaw ?? 0) * 0.45) + 0.45 * L.body,
        blink: Math.max(c.blink ?? 0, L.blink), low: Math.max(c.low ?? 0, L.low), lid: clamp((c.lid ?? 0) + L.lid),
        gaze: [clamp((c.gaze?.[0] ?? 0) + L.gaze[0]), clamp((c.gaze?.[1] ?? 0) + L.gaze[1])],
        brow: (c.brow ?? 0) + L.brow, tilt: (c.tilt ?? 0) + L.tilt, smile: (c.smile ?? 0) + L.smile, open: clamp((c.open ?? 0) + L.open, 0, 1),
        pupil: (c.pupil ?? 1) * L.pupil, nod: (c.nod ?? 0) + L.nod, roll: (c.roll ?? 0) + L.roll, hairLean: (c.hairLean ?? 0) + L.hairLean,
        rise: (c.rise ?? 0) + L.rise, L: hand(c.L, L.curl[0]), R: hand(c.R, L.curl[1]) };
    },
    // poseHuman's options (the side-view body): the face's lid takes the blink, the head nods. diam: 1 standing,
    // 0 walking (the gait owns the hip then: no weight shift on top)
    badan(x = {}, t = 0) {
      const { diam = 1, ...y } = x, L = at(t), e = exprOf(x.face ?? 'calm'), hp = x.hip ?? [0, 0], hN = x.handN ?? { curl: 0.35 }, hF = x.handF ?? { curl: 0.35 };
      return { ...y, breath: x.breath ?? L.breath ?? undefined, hip: [hp[0] + L.hip[0] * diam, hp[1] + L.hip[1] * diam], shrug: (x.shrug ?? 0) + L.shrug,
        headTurn: (x.headTurn ?? 0) + face * 0.18 * L.nod,
        face: { ...e, lid: Math.max(clamp(e.lid + L.lid), L.blink), brow: e.brow + L.brow, tilt: e.tilt + L.tilt, smile: e.smile + L.smile, jaw: Math.max(0, e.jaw + 0.25 * L.open),
          gaze: [clamp(e.gaze[0] + L.gaze[0] * 0.6 + L.yaw * 0.5), clamp(e.gaze[1] + L.gaze[1])] },
        handN: { ...hN, curl: clamp((hN.curl ?? 0.35) + L.curl[0], 0, 1) }, handF: { ...hF, curl: clamp((hF.curl ?? 0.35) + L.curl[1], 0, 1) } };
    },
    // posePocong's options: the head lolls and nods, the shroud quivers and swells
    pocong(x = {}, t = 0) {
      const L = at(t);
      return { ...x, head: (x.head ?? 0) + L.roll + face * 0.3 * L.yaw, nod: clamp((x.nod ?? 0) + Math.max(0, L.nod), 0, 1), swell: (x.swell ?? 1) * L.swell * (1 + L.quiver),
        headLag: [(x.headLag?.[0] ?? 0) + L.quiver * 40, x.headLag?.[1] ?? 0] };
    },
  };
}
