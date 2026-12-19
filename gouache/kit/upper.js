// A person from the waist up, front on or turned, for close-ups: the turning head (kit/head.js) on a
// chest that turns less, two arms solved in 3D and two hands seen from the front (owner, 2026-12-18:
// the side-view rig cannot hold a phone to the camera or cover its mouth in a front close-up).
//   const up = K.upper(pic, x, y, H, { P, sleeve: 0 .. 1 (bare .. to the wrist), arms (length), build (chest width), armless,
//     hands: { len, thick, claws, nail }, ...K.head's options })   // K.closeup(pic, name, ...) takes them from K.CLOSE
//   up.pose({ yaw, body, rise, L: arm, R: arm, ...K.head's face controls }, t)   rise: head units up (a breath)
//     yaw: the head's turn (-1 .. 1); body: the chest's (default 0.45 of yaw)
//     arm: { at: [X, Y, Z] where the wrist goes, elbow: [X, Y, Z] which way the elbow points,
//            hand: { curl, spread, thumb, point, rot, palm, up } } (head units, the body's own frame:
//            X right, Y down, Z toward the viewer, origin the head's middle at rest)
//   up.hand('L') -> the palm's bone (a phone, a cup sits on it); up.head -> the head
// L and R are as seen on the picture (L the arm on the picture's left at the front), not the person's.
// An arm is three short tubes (upper arm, forearm, hand) on bones placed every frame at the projected
// joints; a tube that points at the camera is squashed along itself, never across. Each arm is built
// twice, behind the chest and in front of it, and one of the two is folded away each frame by where its
// hand is: so a hand comes round in front of the body and the far arm goes behind it.
import { shapes as SH } from '../engine/index.js';
import { mix } from '../engine/color.js';
import { head, torso } from './head.js';
import { FACE_PAINT } from './face.js';

const hx = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
const mx = (a, b, t) => hx(mix(a, b, t));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => mul(a, 1 / (len(a) || 1));

// lengths in head units (an adult; the hand from wrist to fingertip about a face's height)
export const ARM = { shoulder: [0.74, 1.04, -0.02], upper: 1.35, fore: 1.2, rU: [0.17, 0.135], rF: [0.13, 0.1] };
// two-bone IK in 3D: the elbow for a wrist at T, bending toward the pole
export function ik(S, T, a, b, pole) {
  let d = sub(T, S), dl = len(d); const n = unit(d); dl = clamp(dl, Math.abs(a - b) + 1e-3, a + b - 1e-3);
  const ca = (a * a + dl * dl - b * b) / (2 * a * dl), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  let m = sub(pole, mul(n, dot(pole, n))); if (len(m) < 1e-4) m = [0, 1, 0]; m = unit(m);
  const E = add(S, add(mul(n, a * ca), mul(m, a * sa)));
  return { E, W: add(S, mul(n, dl)) };
}
// the arms at rest: hanging a little out from the body, elbows back
export const REST = { at: (s) => [s * 0.92, 3.5, 0.15], elbow: (s) => [s * 0.3, 0.2, -1] };

export function upper(pic, x, y, H, o = {}) {
  const P = { ...FACE_PAINT, shirt: '#d8402c', shirtShade: '#8a2238', ...(o.P ?? {}) }, u = (v) => v * H;
  const root = pic.bone({ x, y, parent: o.bone });
  const skin = (c) => ({ color: c, shade: { mode: 'cut', at: 0.2, color: mx(c, P.skinShade, 0.6) }, round: 0.6, texture: { amount: 0.4 }, strokes: false, edge: { rough: 0.9, pool: 0.3 }, receive: 0.3 });
  const cloth = (c, sh) => ({ ramp: [mx(c, '#fff2dc', 0.15), c, mx(c, sh, 0.55), sh], rampVariety: 0.7, round: 0.7, shade: null, texture: { amount: 0.8 },
    strokes: { flow: 'facet', size: Math.max(10, u(0.05)), len: 1.8, jitter: 0.3 }, edge: { rough: 1.4, pool: 0.3 }, receive: 0.3 });
  const sleeve = o.sleeve ?? 0.45, AL = o.arms ?? 1;
  const tube = (L, r0, r1) => SH.ribbon([[0, -u(r0) * 0.6], [0, u(L) * 0.5], [0, u(L) + u(r1) * 0.4]], (t) => 2 * u(r0 + (r1 - r0) * t), { cap: { start: 'round', end: 'round' } });

  // a hand seen from the front: the palm, four fingers on knuckle bones (a curl foreshortens them toward
  // the palm), the thumb on its own bone. Built fingers down along +y from the wrist; thumb side +x.
  const HD = { len: 1, thick: 1, claws: false, nail: '#e4dccc', ...(o.hands ?? {}) };
  const nail = (bone, at, r) => { if (HD.claws) pic.shape({ bone, points: SH.ribbon([[0, at - u(r) * 0.6], [0, at + u(0.05)], [0, at + u(0.12)]], (t) => 2 * u(r) * 0.85 * (1 - t), { cap: { start: 'round', end: 'point' } }),
    color: HD.nail, shade: { mode: 'cut', at: 0.3, color: mx(HD.nail, '#000000', 0.4) }, round: 0.4, texture: { amount: 0.3 }, strokes: false, edge: { rough: 0.5, pool: 0.3 }, receive: 0.3 }); };
  const hand = (parent, dark) => {
    const c = dark ? mx(P.skin, P.skinShade, 0.25) : P.skin, hb = pic.bone({ parent }), fingers = [];
    pic.shape({ bone: hb, points: [[-0.1, 0.0], [0.1, 0.0], [0.15, 0.12], [0.15, 0.3], [0.11, 0.38], [-0.12, 0.38], [-0.16, 0.3], [-0.15, 0.1]].map(([a, b]) => [u(a), u(b)]), ...skin(c), line: { width: Math.max(0.8, u(0.006)), color: mx(P.skinShade, P.lash, 0.3) } });
    [[0.1, 0.3, 0.045], [0.035, 0.34, 0.046], [-0.035, 0.32, 0.044], [-0.1, 0.26, 0.04]].forEach(([fx, L0, r0], i) => {
      const L = L0 * HD.len, r = r0 * HD.thick, kb = pic.bone({ x: u(fx), y: u(0.36), parent: hb });
      pic.shape({ bone: kb, points: SH.ribbon([[0, -u(r)], [0, u(L) * 0.5], [0, u(L)]], (t) => 2 * u(r) * (1 - 0.25 * t), { cap: { start: 'round', end: 'round' } }), ...skin(mx(c, P.skinShade, i * 0.06)),
        line: { width: Math.max(0.7, u(0.005)), color: mx(P.skinShade, P.lash, 0.3) } });
      nail(kb, u(L), r);
      fingers.push({ kb, fx, i });
    });
    const tb = pic.bone({ x: u(0.14), y: u(0.12), parent: hb });
    const tl = HD.len;
    pic.shape({ bone: tb, points: SH.ribbon([[0, 0], [u(0.06 * tl), u(0.1 * tl)], [u(0.1 * tl), u(0.22 * tl)]], (t) => 2 * u(0.055 * HD.thick) * (1 - 0.3 * t), { cap: { start: 'round', end: 'round' } }), ...skin(mx(c, P.skinShade, 0.1)),
      line: { width: Math.max(0.7, u(0.005)), color: mx(P.skinShade, P.lash, 0.3) } });
    if (HD.claws) { const tc = pic.bone({ x: u(0.1 * tl), y: u(0.22 * tl), rot: -0.42, parent: tb }); nail(tc, 0, 0.045); }
    return { hb, fingers, tb };
  };
  // an arm: upper arm, forearm, hand, each on its bone; the sleeve over them by `sleeve`
  const arm = (dark) => {
    const ub = pic.bone({ parent: root }), fb = pic.bone({ parent: root }), wb = pic.bone({ parent: root });
    const sk = dark ? mx(P.skin, P.skinShade, 0.25) : P.skin, sc = dark ? mx(P.shirt, P.shirtShade, 0.35) : P.shirt;
    pic.shape({ bone: ub, points: tube(ARM.upper * AL, ...ARM.rU), ...skin(sk) });
    pic.shape({ bone: fb, points: tube(ARM.fore * AL, ...ARM.rF), ...skin(sk) });
    if (sleeve > 0) pic.shape({ bone: ub, points: tube(ARM.upper * AL * Math.min(1, sleeve * 2), ARM.rU[0] + 0.03, ARM.rU[1] + 0.035), ...cloth(sc, P.shirtShade) });
    if (sleeve > 0.5) pic.shape({ bone: fb, points: tube(ARM.fore * AL * (sleeve - 0.5) * 2, ARM.rF[0] + 0.035, ARM.rF[1] + 0.03), ...cloth(sc, P.shirtShade) });
    return { ub, fb, wb, h: hand(wb, dark) };
  };
  // behind the chest: both arms; the chest and neck; the head; in front: both arms again
  const back = { L: arm(true), R: arm(true) };
  const body = torso(pic, x, y, H, { P, veil: o.hair === 'veil', hood: o.hood ?? (o.top?.kind === 'hoodie'), top: o.top, build: o.build, len: o.len ?? 3.3, bone: o.bone });
  const hd = head(pic, x, y, H, { ...o, P, bone: o.bone });
  const front = { L: arm(false), R: arm(false) };
  const hide = (A) => { for (const b of [A.ub, A.fb, A.wb]) b.set({ sx: 0, sy: 0 }); };

  const placeSeg = (b, A, B, L, k = 1) => {   // a tube built along +y from 0 to L, laid from A to B (screen px), k: its width
    const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy);
    b.set({ x: A[0], y: A[1], rot: Math.atan2(dy, dx) - Math.PI / 2, sx: k, sy: Math.max(0.12, l / u(L)) });
  };
  const api = {
    head: hd, body,
    hand: (k) => front[k].h.hb,
    pose(c = {}, t = 0) {
      const yaw = c.yaw ?? 0, by = c.body ?? yaw * 0.45, b = by * Math.PI / 2, cb = Math.cos(b), sb = Math.sin(b);
      root.set({ y: y - u(c.rise ?? 0) });                  // rise: a breath lifts the bust (K.hidup)
      hd.pose(c, t); body.pose(by, 1);
      // a little perspective about the chest (the camera ~D heads away): a hand that reaches at us grows
      const D = o.camera ?? 8, Y0 = 1.3, depthOf = (p) => -p[0] * sb + p[2] * cb, kOf = (p) => D / (D - clamp(depthOf(p), -3, D * 0.7));
      const proj = (p) => { const k = kOf(p); return [u((p[0] * cb + p[2] * sb) * k), u(Y0 + (p[1] - Y0) * k)]; };
      for (const k of ['L', 'R']) {
        if (o.armless) { hide(front[k]); hide(back[k]); continue; }
        const s = k === 'L' ? -1 : 1, a = c[k] ?? {}, S = [s * ARM.shoulder[0] * (o.build ?? 1), ARM.shoulder[1], ARM.shoulder[2]];
        const rest = a.at ?? [s * 0.92, 1.04 + (3.5 - 1.04) * AL, 0.15];
        const { E, W } = ik(S, rest, ARM.upper * AL, ARM.fore * AL, a.elbow ?? REST.elbow(s));
        // in front of the chest when the hand is (or the shoulder is the near one)
        const inFront = W[2] > 0.25 || depthOf(S) > -0.05;
        const show = inFront ? front[k] : back[k];
        hide(inFront ? back[k] : front[k]);
        const s2 = proj(S), e2 = proj(E), w2 = proj(W);
        placeSeg(show.ub, s2, e2, ARM.upper * AL, (kOf(S) + kOf(E)) / 2); placeSeg(show.fb, e2, w2, ARM.fore * AL, (kOf(E) + kOf(W)) / 2);
        const kw = kOf(W);
        // the hand carries on from the forearm unless it points at the camera (then its own rot)
        const fd = Math.hypot(w2[0] - e2[0], w2[1] - e2[1]), hp = a.hand ?? {};
        const dirRot = Math.atan2(w2[1] - e2[1], w2[0] - e2[0]) - Math.PI / 2, k2 = clamp(fd / u(ARM.fore * 0.5));
        let rot = (hp.rot ?? 0) + (fd > 1 ? dirRot * k2 + (hp.rot0 ?? 0) * (1 - k2) : (hp.rot0 ?? 0));
        if (hp.up) { const d = Math.atan2(Math.sin(Math.PI - rot), Math.cos(Math.PI - rot)); rot += d * hp.up; }   // up: fingers turned to point up (a held phone)
        // the thumb lies toward the body's middle with the palm to us, away from it with the back to us
        const flip = (hp.palm ?? true) ? -s : s;
        show.wb.set({ x: w2[0], y: w2[1], rot, sx: kw * flip * Math.max(0.45, Math.abs(Math.cos(b + (hp.turn ?? 0)))), sy: kw });
        const h = show.h, curl = hp.curl ?? 0.2, sp = hp.spread ?? 0;
        for (const F of h.fingers) {
          const cf = F.i === 0 && hp.point ? 0 : curl;
          F.kb.set({ rot: (F.fx / 0.1) * sp * 0.25, sy: 1 - 0.72 * cf, sx: 1 + 0.15 * cf });
        }
        h.tb.set({ rot: (hp.thumb ?? 0.2) * 1.1, sy: 1 - 0.3 * (hp.thumb ?? 0.2) });
      }
      return this;
    },
  };
  api.pose({});
  return api;
}
