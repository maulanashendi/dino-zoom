// The 19 scenes of "Petak Umpet Maghrib" (naskah.md), as an animatic: each scene builds its plates
// once and returns frame(t) -> { views, ui }. Every scene is a plate of the kit with a camera keyed on
// its narrator lines: ctx.L(i, f) = the time at fraction f of line i (a re-voiced take re-times every
// shot). The places: the randu (plate.js, maghrib to night on one paint), Bayu close in the hollow
// (dekat.js), the bus (bus.js), the kitchen and porch (kitchen.js, porch.js), the kampung lane
// (kampung.js), his room and the sponsor's office (kamar.js). The live feed is the tripod's painted
// glass (kit/screen.js), never HTML: ui is only a fade to black.
import * as K from '../kit/index.js';
import { POSE, act } from './cast.js';
import * as U from './ui.js';   // fade only
import { randuPlate, walk } from './plate.js';
import { busPlate, phonePlate } from './bus.js';
import { kitchenPlate } from './kitchen.js';
import { porchPlate } from './porch.js';
import { dekatPlate } from './dekat.js';
import { kampungPlate } from './kampung.js';
import { kamarPlate, kantorPlate } from './kamar.js';

const { keys, noise1 } = K.M;
const sm = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
// a breathing, blinking, slightly restless person (K.hidup): returns a per-frame pose helper
function life(dur, o = {}) {
  const h = K.hidup(null, { seed: 30 + (o.seed ?? 0), fear: o.fear ?? 0, kaget: o.kaget, t1: dur + 2 });
  return (t, base = {}) => h.badan(base, t);
}
// the outer camera pushed k (0..1) of the way into the tripod's glass (K.dive held at k), its feed what the tripod sees
// of this plate (P.liveCam): a view for wewe/film.js (inner + nest)
function onPhone(P, cam, k) {
  const c = k > 0 ? K.dive(P.phone, k, [0, 1], cam) : cam;
  return { pic: P.pic, cam: c, inner: { pic: P.pic, cam: P.liveCam() }, nest: P.phone.nest(c) };
}
const SQUAT = { pose: POSE.squat, hip: [-0.35, 2.7] };   // crouched in the hollow
// interpolate two poses (objects of numbers / arrays)
const mixPose = (a, b, u) => {
  const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], u)) : typeof a[k] === 'number' ? lerp(a[k], b[k], u) : a[k]; return o;
};
// ------------------------------------------------------------------ the scenes
export const SCENES = {
  // 1. Bayu crouched in the hollow, phone live; a lock of hair hangs from the roots above him
  rongga(ctx) {
    // one plate, one walk in: over the fields and the kampung going home (line 0), then down to the
    // boy in the hollow, her hair on the trunk above him (line 1). Camera keys sit on narrator lines.
    const P = randuPlate(), lf = life(ctx.dur, { seed: 1 }), L = ctx.L;
    const go = walk(L, ctx.dur, P);
    // the tripod's phone is live: its screen is a window onto this plate (the tripod's view), and the scene
    // ends by flying into it; the feed breaks up and the bus at midday is behind it (kit/screen.js)
    const span = [L(1, 0.7), ctx.dur], swap = ctx.dur - 0.75, ease = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
    return { pics: [P.pic], frame(t) {
      act(P.pic, P.man, lf(t, { ...SQUAT, face: t < L(1) ? 'smile' : { ...K.exprOf('smile'), gaze: [0.5, -0.6] }, headTurn: t < L(1) ? 0 : -0.05, handN: { curl: 0.6, thumb: 0.5 } }));
      P.tick(t);
      const cam = K.dive(P.phone, t, span, P.st.camera(go(t)));
      P.feed.set({ viewers: 1840 + 37 * t, scroll: 1.2 * t, show: 1 - ease(swap - 0.3, swap - 0.05, t) });
      P.phone.glitch(Math.max(0, 1 - Math.abs(t - swap) / 0.22), t);
      const n = P.phone.nest(cam);
      if (P.phone.covers(cam)) return { views: [{ next: true, nest: n }] };
      return { views: [{ pic: P.pic, cam, inner: t < swap ? { pic: P.pic, cam: P.liveCam() } : 'next', nest: n }], ui: U.fade(1 - t / 0.6) };
    } };
  },

  // 2. the bus (wewe/bus.js): out of scene 1's dark onto the land sliding past the window, across to
  // Bayu (line 0); what he sees: Ibu's 23 calls swiped away (line 1), the sponsor's mail (line 2), his
  // last live's 300 (line 3); back on his face as he looks up with a plan, into his pupil (scene 3)
  bus(ctx) {
    const B = busPlate(), Ph = phonePlate(), L = ctx.L, st = B.st;
    B.tick(0); const eye = B.eye(), head = B.head;              // where they are at home (the planes are not moved yet)
    const A = { x: 0, y: 0, z: 0.1 }, Bc = { x: 0, y: 0, z: 0.35 }, C = { x: -20, y: 0, z: 0.55 }, D = { x: 0, y: 0, z: 0.75 }, E = { x: 0, y: 0, z: 1.3 };
    const go = K.M.keys([[-1.2, { ...A, zoom: 1.15, pan: [-430, -90] }], [L(0, 0.08), { ...A, z: 0.16, zoom: 1.15, pan: [-380, -80] }, 'io'],
      [L(0, 0.6), { ...Bc, zoom: 1.2, pan: st.aim(head, Bc, [0.56, 0.42]) }, 'io'], [L(1, 0), { ...C, zoom: 1.25, pan: st.aim([head[0], head[1] + 150], C, [0.5, 0.5]) }, 'cr']]);
    // into his pupil: one push that never stops; the tampah inside grows with it (kit/aperture.js)
    const span = [ctx.dur - 2.9, ctx.dur - 0.9], PO = { s0: 1 / 6 }, r = K.rate(span, PO), ease = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
    const close = K.M.keys([[L(3, 0.42), { ...D, zoom: 1.2, pan: st.aim(head, D, [0.5, 0.48]) }], [ctx.dur, { ...E, zoom: 1.5, pan: st.aim(eye, E, [0.5, 0.5]) }, 'io']]);
    const pov = K.M.keys([[L(1, 0), { x: 800, y: 450, zoom: 1.0 }], [L(3, 0.42), { x: 800, y: 440, zoom: 1.22 }, 'io']]);
    const sp = (a, b, t) => Math.max(0, Math.min(1, (t - a) / (b - a)));
    return { pics: [B.pic, Ph.pic], frame(t) {
      if (t >= L(1, 0) && t < L(3, 0.42)) {
        Ph.tick(t, { swipe: sp(L(1, 0.42), L(1, 0.8), t), mail: sp(L(1, 0.9), L(2, 0.06), t), tap: sp(L(1, 0.84), L(1, 0.92), t), prof: sp(L(3, 0), L(3, 0.08), t) });
        return { views: [{ pic: Ph.pic, cam: pov(t) }] };
      }
      const late = t >= L(3, 0.42), up = sp(L(3, 0.5), L(3, 0.7), t);
      B.tick(t, { noBlink: t > ctx.dur - 3.6, face: late ? { lid: 0.45 - 0.55 * up, gaze: [0.15 - 0.55 * up, 0.95 - 1.15 * up], brow: 0.25 * up, smile: 0.35 * sp(L(3, 0.75), L(3, 0.95), t), pupil: 1 + 0.35 * sp(ctx.dur - 3, ctx.dur - 2, t) } : {} });
      const cam = st.camera(late ? close(t) : go(t));
      if (late) { const c = B.ap.center(), e = ease(ctx.dur - 4.4, span[1], t); cam.x += (c[0] - cam.x) * e; cam.y += (c[1] - cam.y) * e; cam.zoom *= Math.exp(K.glide(t, ctx.dur - 4.4, span[0], r)); }
      return { views: K.passage(B.ap, t, span, { pic: B.pic, cam }, 'next', PO) };
    } };
  },

  // 3. the kitchen (wewe/kitchen.js): out of Bayu's pupil onto the tampah's round; back to Ibu winnowing,
  // her hands stop (line 0); the tampah to her chest, her warning to our face (line 1); then the porch:
  // Bayu laughs, setting the tripod (lines 2, 3; the old look still)
  tampah(ctx) {
    const Kp = kitchenPlate(), L = ctx.L, st = Kp.st, tp = Kp.tampah, hd = Kp.head;
    const z0 = { x: 0, y: 0, z: 0.55 }, z1 = { x: 0, y: 0, z: 0.7 }, A = { x: 0, y: 0, z: 0.05 }, Bc = { x: 0, y: 0, z: 0.35 }, C = { x: 0, y: 0, z: 0.75 };
    const go = K.M.keys([[-2.2, { ...z0, zoom: 1.25, pan: st.aim(tp, z0, [0.5, 0.5]) }], [0, { ...z1, zoom: 1.3, pan: st.aim(tp, z1, [0.5, 0.5]) }, 'out'],
      [L(0, 0.5), { ...A, zoom: 1.02, pan: st.aim([tp[0], tp[1] - 170], A, [0.5, 0.5]) }, 'io'], [L(0, 0.95), { ...Bc, zoom: 1.05, pan: st.aim(hd, Bc, [0.5, 0.42]) }, 'io'],
      [L(1, 0.9), { ...C, zoom: 1.1, pan: st.aim(hd, C, [0.5, 0.45]) }, 'io']]);
    const stopAt = L(0, 0.62), sp = (a, b, t) => Math.max(0, Math.min(1, (t - a) / (b - a)));
    // the porch (wewe/porch.js): Bayu behind the tripod, Ibu small in the lit door
    const Pp = porchPlate(), ps = Pp.st, ph = Pp.head, tr = Pp.tripod;
    const P0 = { x: 0, y: 0, z: 0.05 }, P1 = { x: 0, y: 0, z: 0.25 }, P2 = { x: 0, y: 0, z: 0.6 };
    const porch = K.M.keys([[L(2, 0), { ...P0, zoom: 1.02, pan: ps.aim([(ph[0] + tr[0]) / 2, ph[1] + 120], P0, [0.5, 0.5]) }], [L(3, 0), { ...P1, zoom: 1.05, pan: ps.aim([ph[0] - 60, ph[1] + 80], P1, [0.5, 0.48]) }, 'io'],
      [ctx.dur, { ...P2, zoom: 1.1, pan: ps.aim(ph, P2, [0.55, 0.45]) }, 'io']]);
    return { pics: [Kp.pic, Pp.pic], frame(t) {
      if (t >= L(2)) {
        const lg = sp(L(2, 0.05), L(2, 0.3), t) * (1 - 0.6 * sp(L(3, 0), L(3, 0.1), t)), talk = t > L(3, 0.02);
        const say = talk ? 0.1 + 0.25 * Math.abs(Math.sin(t * 11) * Math.sin(t * 2.7 + 0.5)) : 0.3 * lg * Math.abs(Math.sin(t * 9));
        Pp.tick(t, { laugh: lg, face: t < L(3) ? { lid: 0.35, gaze: [0.3, 0.7], smile: 0.4 + 0.6 * lg, open: say, low: 0.4 * lg } : { lid: 0.1, gaze: [-0.8, -0.1], smile: 0.8, open: say, brow: 0.3, low: 0.3, roll: -0.04 } });
        return { views: [{ pic: Pp.pic, cam: ps.camera(porch(t)) }] };
      }
      const stop = sp(stopAt - 0.25, stopAt + 0.15, t), hold = sp(L(1, 0), L(1, 0.12), t), talk = t > L(1, 0.02) && t < L(1, 1);
      const say = talk ? 0.08 + 0.22 * Math.abs(Math.sin(t * 10.5) * Math.sin(t * 3.1 + 1)) : 0;
      Kp.tick(t, { winnow: 1 - stop, hold, face: { lid: 0.5 - 0.55 * stop, gaze: [0, 0.9 - 1.0 * stop], brow: 0.5 * stop, tilt: 0.55 * stop, smile: -0.25 * hold, open: say, low: 0.15 } });
      return { views: [{ pic: Kp.pic, cam: st.camera(go(t)) }] };
    } };
  },

  // 4. the rules, told to the tripod (the randu plate, the light going): wide, Bayu small by the roots talking to
  // his phone (line 0), the camera walks in to the tripod and its feed: him, live, the chat starting (line 1)
  aturan(ctx) {
    const L = ctx.L, P = randuPlate({ boy: 'stand', her: false, hour: (t) => 0.05 + 0.12 * t / ctx.dur }), st = P.st, lf = life(ctx.dur, { seed: 5 });
    const W0 = { x: 40, y: -30, z: -0.9 }, W1 = { x: -40, y: 0, z: -0.2 }, E = { x: -60, y: 10, z: 0.25 };
    const go = K.M.keys([[0, { ...W0, zoom: 1, pan: [-40, -40] }], [L(0, 0.85), { ...W1, zoom: 1, pan: st.aim(P.boy, W1, [0.5, 0.56]) }, 'io'],
      [L(1, 0.25), { ...E, zoom: 1, pan: st.aim(P.phoneAt, E, [0.5, 0.5], 1.12) }, 'io']]);
    return { pics: [P.pic], frame(t) {
      const g = noise1(t * 0.5, 2), say = 0.08 + 0.2 * Math.abs(Math.sin(t * 9.5) * Math.sin(t * 2.3 + 1));
      act(P.pic, P.man, lf(t, { pose: { ...POSE.stand, armN: [0.9 + 0.3 * g, 1.6 + 0.2 * g], armF: [0.4 - 0.2 * g, 1.2] }, face: { ...K.exprOf('smile'), jaw: say * 0.6 } }));
      P.tick(t);
      P.feed.set({ viewers: 240 + 75 * t, scroll: Math.max(0, 1.3 * (t - L(0, 0.5))) });
      return { views: [onPhone(P, st.camera(go(t)), 0.7 * sm((t - L(1, 0.15)) / (ctx.dur - L(1, 0.15))))] };
    } };
  },

  // 5. the kampung shuts its doors one after another as the light goes (line 0, wide down the lane: wewe/kampung.js); a
  // mother takes her child in and the small sandals after him (line 1), an old man at the kebun's edge stops, looks long
  // at the randu, walks home; the chat in the tripod's glass grows past two thousand (line 2, the randu plate)
  pintu(ctx) {
    const L = ctx.L, s1 = 1.5 / 1.7;
    const kx = (t) => t < L(1, 0.55) ? 260 * s1 * (1 - sm((t - L(1, 0.3)) / (L(1, 0.55) - L(1, 0.3)))) : -40 * s1 * Math.max(0, t - L(1, 0.92));
    const S = kampungPlate({ who: 'pintu', hour: (t) => 0.1 + 0.25 * t / ctx.dur, pull: L(1, 0.12), kakekX: kx }), st = S.st;
    const R = randuPlate({ boy: 'stand', her: false, hour: () => 0.3 }), lf = life(ctx.dur, { seed: 6 });
    const A0 = { x: 0, y: -10, z: -0.2 }, A1 = { x: 0, y: 0, z: 0.15 }, Dc = { x: -120, y: 20, z: 0.6 }, Kc = { x: 160, y: 10, z: 0.35 };
    const go = K.M.keys([[0, { ...A0, zoom: 1, pan: [0, -20] }], [L(0, 1), { ...A1, zoom: 1, pan: [0, 0] }, 'io'],
      [L(1, 0.02), { ...Dc, zoom: 1.25, pan: st.aim(S.A.door, Dc, [0.45, 0.7], 2.1) }], [L(1, 0.32), { ...Dc, zoom: 1.35, pan: st.aim(S.A.door, Dc, [0.45, 0.72], 2.1) }, 'io'],
      [L(1, 0.4), { ...Kc, zoom: 1.2, pan: st.aim(S.A.kakekAt, Kc, [0.55, 0.45], 1.7) }, 'io'], [L(2), { ...Kc, z: 0.42, zoom: 1.25, pan: st.aim(S.A.kakekAt, { ...Kc, z: 0.42 }, [0.5, 0.45], 1.7) }, 'io']]);
    const E = { x: -60, y: 10, z: 0.25 }, ph = { ...E, zoom: 1, pan: R.st.aim(R.phoneAt, E, [0.5, 0.5], 1.12) };
    return { pics: [S.pic, R.pic], frame(t) {
      if (t < L(2)) {
        const look = sm((t - L(1, 0.55)) / 0.8) * (1 - sm((t - L(1, 0.9)) / 0.6));
        S.tick(t, { shut: [L(0, 0.12), (L(0, 0.9) - L(0, 0.12)) / 6], kakekTurn: -0.1 * look, kakekFace: { ...K.exprOf('sad'), gaze: [-1, 0.1] } });
        return { views: [{ pic: S.pic, cam: st.camera(go(t)) }] };
      }
      act(R.pic, R.man, lf(t, { pose: { ...POSE.stand, armN: [0.9, 1.7], armF: [0.5, 1.2] }, face: { ...K.exprOf('smile'), jaw: 0.1 * Math.abs(Math.sin(t * 9)) } }));
      R.tick(t);
      R.feed.set({ viewers: 900 + 1500 * sm((t - L(2)) / (ctx.dur - L(2))), scroll: 2.4 * t });
      return { views: [onPhone(R, R.st.camera(ph), 0.74)] };
    } };
  },

  // 6. the azan: in the hollow (line 0); his own feed in the tripod's glass, the chat finds the tip of his shoe (line 1,
  // the hot row); up on the low limb, laughing (line 2); found again, five thousand, seven thousand (line 3)
  ketahuan(ctx) {
    const L = ctx.L, hour = (t) => 0.22 + 0.12 * t / ctx.dur;
    const A = randuPlate({ boy: 'hollow', her: false, hour, hot: [3] }), Bl = randuPlate({ boy: 'limb', her: false, hour, hot: [1, 4] });
    const lf = life(ctx.dur, { seed: 9, fear: 0.15, kaget: [0.4] });
    const a0 = { x: 30, y: 0, z: -0.6 }, a1 = { x: 15, y: 20, z: 0.3 }, E = { x: -60, y: 10, z: 0.25 }, b0 = { x: 60, y: -80, z: 0.1 }, b1 = { x: 80, y: -120, z: 0.35 };
    const goA = K.M.keys([[0, { ...a0, zoom: 1, pan: A.st.aim(A.boy, a0, [0.5, 0.5]) }], [L(0, 1), { ...a1, zoom: 1, pan: A.st.aim(A.boy, a1, [0.5, 0.5]) }, 'io'],
      [L(1, 0.15), { ...E, zoom: 1, pan: A.st.aim(A.phoneAt, E, [0.5, 0.5], 1.12) }, 'io']]);
    const goB = K.M.keys([[L(2), { ...b0, zoom: 1, pan: Bl.st.aim(Bl.boy, b0, [0.5, 0.5]) }], [L(3, 0.1), { ...b1, zoom: 1, pan: Bl.st.aim(Bl.boy, b1, [0.5, 0.5]) }, 'io'],
      [L(3, 0.35), { ...E, zoom: 1, pan: Bl.st.aim(Bl.phoneAt, E, [0.5, 0.5], 1.12) }, 'io']]);
    return { pics: [A.pic, Bl.pic], frame(t) {
      if (t < L(2)) {
        act(A.pic, A.man, lf(t, { ...SQUAT, face: t < L(1, 0.65) ? { ...K.exprOf('smile'), gaze: [0, 0.8] } : { ...K.exprOf('smile'), smile: 0.9, jaw: 0.12 }, handN: { curl: 0.6, thumb: 0.5 } }));
        A.tick(t);
        A.feed.set({ viewers: 2100 + 60 * t, scroll: Math.max(0, 9 + 1.2 * (t - L(1, 0.6))) });
        return { views: [onPhone(A, A.st.camera(goA(t)), 0.72 * sm((t - L(1, 0.05)) / 2.5))] };
      }
      const laugh = sm((t - L(2, 0.5)) / 0.6), k = sm((t - L(3, 0.2)) / (L(3, 0.8) - L(3, 0.2)));
      act(Bl.pic, Bl.man, lf(t, { pose: mixPose(POSE.stand, POSE.laugh, laugh), face: { ...K.exprOf('smile'), smile: 0.6 + 0.4 * laugh, jaw: 0.14 * laugh * Math.abs(Math.sin(t * 8)) } }));
      Bl.tick(t);
      Bl.feed.set({ viewers: 3600 + 1400 * sm((t - L(2, 0.7)) / 2) + 2000 * k, scroll: Math.max(0, 7 + 2.2 * (t - L(2, 0.7))) });
      return { views: [onPhone(Bl, Bl.st.camera(goB(t)), 0.72 * sm((t - L(3, 0.25)) / 2.5))] };
    } };
  },

  // 7. the same comment from many accounts (the hot rows, lines 0-1); he looks back behind the tree: one banana plant
  // stirs with no wind, and something tall and dark stands among them (line 2); the deepest hollow (line 3)
  belakang(ctx) {
    const L = ctx.L, P = randuPlate({ boy: 'stand', her: 'behind', hour: (t) => 0.45 + 0.15 * t / ctx.dur, hot: [0, 2, 3, 5], sway: (t) => 0.14 * sm((t - L(2, 0.45)) / 1.2) }), st = P.st;
    const lf = life(ctx.dur, { seed: 10, fear: (t) => 0.35 * sm((t - L(2, 0.4)) / 2) });
    const her = st.at(2.35, 1700), hp = [her.x, her.y - 440 * her.s];
    const E = { x: -60, y: 10, z: 0.25 }, M = { x: 0, y: 0, z: 0.05 }, F = { x: 120, y: -10, z: 0.3 }, D = { x: 20, y: 30, z: 0.45 };
    const go = K.M.keys([[0, { ...E, zoom: 1, pan: st.aim(P.phoneAt, E, [0.5, 0.5], 1.12) }], [L(2, 0), { ...M, zoom: 1, pan: st.aim(P.boy, M, [0.4, 0.5]) }, 'io'],
      [L(2, 0.45), { ...M, zoom: 1, pan: st.aim(P.boy, M, [0.4, 0.5]) }], [L(2, 0.8), { ...F, zoom: 1.1, pan: st.aim(hp, F, [0.6, 0.45], 2.35) }, 'io'],
      [L(3, 0.1), { ...F, zoom: 1.12, pan: st.aim(hp, F, [0.6, 0.45], 2.35) }], [ctx.dur, { ...D, zoom: 1.2, pan: st.aim(P.B.hollow, D, [0.5, 0.55]) }, 'io']]);
    return { pics: [P.pic], frame(t) {
      const look = sm((t - L(2, 0.1)) / 0.9) * (1 - sm((t - L(3, 0.2)) / 1));
      act(P.pic, P.man, lf(t, { pose: POSE.phone, face: { ...K.exprOf(look > 0.5 ? 'wary' : 'calm'), gaze: [1.6 * look - 0.6 * (1 - look), 0.6 - 0.8 * look] }, headTurn: 0.3 * look }));
      P.tick(t);
      P.feed.set({ viewers: 7300 + 25 * t, scroll: 0.9 * t });
      return { views: [onPhone(P, st.camera(go(t)), 0.72 * (1 - sm((t - L(1, 0.85)) / 1.5)))] };
    } };
  },

  // 8. his face in the deepest hollow, lit by his own screen, smiling, waiting: this time he is not found (wewe/dekat.js)
  sembunyi(ctx) {
    const D = dekatPlate(), h = D.head;
    return { pics: [D.pic], frame(t) {
      D.tick(t, { face: { smile: 0.55, gaze: [0.1, 0.75], lid: 0.25 }, glow: 1.15 });
      return { views: [{ pic: D.pic, cam: { x: h[0] + 30, y: h[1] + 90, zoom: 1.45 + 0.12 * sm(t / ctx.dur) } }] };
    } };
  },

  // 9. the frame is empty: the tripod's glass shows the hollow with nobody in it (line 0); beside it the real hollow,
  // his hand waving out of it, not on the screen (line 1); he stands right before the lens, the chat leaves (line 2)
  kosong(ctx) {
    const L = ctx.L, hour = () => 0.85;
    const E = randuPlate({ boy: null, her: false, hour }), A = randuPlate({ boy: 'hollow', her: false, hour }), C = randuPlate({ boy: 'front', her: false, hour });
    const lf = life(ctx.dur, { seed: 12, fear: (t) => 0.2 + 0.5 * sm((t - L(1, 0.5)) / 4) });
    const Ph = { x: -60, y: 10, z: 0.25 }, S = { x: -40, y: 10, z: 0.3 }, F = { x: -80, y: 30, z: 0.45 };
    const goA = K.M.keys([[0, { ...Ph, zoom: 1, pan: A.st.aim(A.phoneAt, Ph, [0.5, 0.5], 1.12) }], [L(1, 0.1), { ...S, zoom: 1, pan: A.st.aim(A.phoneAt, S, [0.3, 0.6], 1.12) }, 'io']]);
    const goC = K.M.keys([[L(2), { ...F, zoom: 1, pan: C.st.aim(C.phoneAt, F, [0.25, 0.6], 1.12) }], [ctx.dur, { ...F, z: 0.55, zoom: 1, pan: C.st.aim(C.phoneAt, { ...F, z: 0.55 }, [0.22, 0.6], 1.12) }, 'io']]);
    const views = (P, cam, k) => [{ ...onPhone(P, cam, k), inner: { pic: E.pic, cam: E.liveCam() } }];
    return { pics: [E.pic, A.pic, C.pic], frame(t) {
      E.tick(t);
      const gone = sm((t - L(2, 0.3)) / (ctx.dur - L(2, 0.3)));
      if (t < L(2)) {
        const wv = t > L(1, 0.1) ? Math.sin((t - L(1)) * 7) : 0, up = sm((t - L(1, 0.05)) / 0.6);
        act(A.pic, A.man, lf(t, { pose: up > 0 ? mixPose(POSE.squat, { ...POSE.squatUp, armF: [2.2 + 0.3 * wv, 2.6] }, up) : POSE.squat, hip: SQUAT.hip, face: up > 0.5 ? 'wary' : 'calm' }));
        A.tick(t);
        A.feed.set({ viewers: 7000 - 40 * t, scroll: 0.9 * t });
        return { views: views(A, A.st.camera(goA(t)), 0.7 * (1 - sm((t - L(0, 0.9)) / 2))) };
      }
      act(C.pic, C.man, lf(t, { pose: { ...POSE.stand, armN: [0.9, 1.4], armF: [0.8, 1.3] }, face: { ...K.exprOf('fear'), jaw: 0.15 } }));
      C.tick(t);
      C.feed.set({ viewers: 7000 - 2600 * gone, scroll: 0.9 * t });
      return { views: views(C, C.st.camera(goC(t)), 0) };
    } };
  },

  // 10. seven thousand, four thousand, one thousand, six hundred, close on the tripod's glass over the empty hollow;
  // the sponsor's notification drops in
  turun(ctx) {
    const E = randuPlate({ boy: null, her: false, hour: () => 0.9 }), note = E.phone.note(), Ph = { x: -60, y: 10, z: 0.25 };
    const base = { ...Ph, zoom: 1, pan: E.st.aim(E.phoneAt, Ph, [0.5, 0.5], 1.12) };
    return { pics: [E.pic], frame(t) {
      E.tick(t);
      const u = sm(t / ctx.L(0, 0.55)), v = u < 0.33 ? lerp(7000, 4000, u * 3) : u < 0.66 ? lerp(4000, 1000, (u - 0.33) * 3) : lerp(1000, 600, (u - 0.66) * 3);
      E.feed.set({ viewers: v, scroll: 0.5 * t });
      note.set(sm((t - ctx.L(0, 0.6)) / 0.5));
      return { views: [onPhone(E, E.st.camera(base), 0.8 + 0.08 * sm(t / ctx.dur))] };
    } };
  },

  // 11. the lane at night, the jemaah home from the musala (line 0, wide: wewe/kampung.js); he calls them, stands in a
  // bapak's way, and the bapak only pulls his sarong closer as if cold and walks through him (line 1); every turn of the
  // alley brings him out by the randu again, before his own tripod (line 2, the randu plate)
  gang(ctx) {
    const L = ctx.L, walk = 610 / L(1, 0.7);
    const S = kampungPlate({ who: 'gang', hour: () => 0.95, walk }), st = S.st, A = S.A;
    const R = randuPlate({ boy: 'stand', her: false, hour: () => 1 }), lf = life(ctx.dur, { seed: 13, fear: 0.6 }), lr = life(ctx.dur, { seed: 23, fear: 0.9, kaget: [L(2, 0.4)] });
    const W0 = { x: 0, y: -10, z: -0.1 }, M = { x: 40, y: 0, z: 0.4 }, Rw = { x: 0, y: -20, z: -0.5 }, Rn = { x: -60, y: 0, z: 0.1 };
    const go = K.M.keys([[0, { ...W0, zoom: 1, pan: st.aim(A.bayuAt, W0, [0.4, 0.55]) }], [L(1), { ...M, zoom: 1.05, pan: st.aim([A.bayuAt[0] + 220, A.bayuAt[1]], M, [0.5, 0.55]) }, 'io'],
      [L(2), { ...M, z: 0.5, zoom: 1.05, pan: st.aim([A.bayuAt[0] + 120, A.bayuAt[1]], { ...M, z: 0.5 }, [0.5, 0.55]) }, 'io']]);
    const goR = K.M.keys([[L(2, 0.3), { ...Rw, zoom: 1, pan: [-30, -40] }], [ctx.dur, { ...Rn, zoom: 1, pan: R.st.aim(R.boy, Rn, [0.45, 0.55]) }, 'io']]);
    return { pics: [S.pic, R.pic], frame(t) {
      if (t < L(2, 0.3)) {
        const shout = { ...K.exprOf('fear'), jaw: 0.22 + 0.12 * Math.abs(Math.sin(t * 8)) }, block = sm((t - L(1, 0.2)) / 0.8), through = sm((t - L(1, 0.68)) / 0.4);
        act(S.pic, A.bayu, lf(t, { pose: mixPose(POSE.call, { ...POSE.call, armN: [1.5, 1.6], armF: [1.3, 1.5] }, block), face: through > 0.5 ? { ...K.exprOf('terror'), jaw: 0.3 } : shout, headTurn: -0.1 * through }));
        S.tick(t, { shrug: 0.14 * sm((t - L(1, 0.45)) / 0.5) });
        return { views: [{ pic: S.pic, cam: st.camera(go(t)) }] };
      }
      act(R.pic, R.man, lr(t, { pose: POSE.recoil, face: 'terror' }));
      R.tick(t);
      R.feed.set({ viewers: 640, scroll: 0.4 * t });
      return { views: [onPhone(R, R.st.camera(goR(t)), 0)] };
    } };
  },

  // 12. something touches his shoulder: hair, from above (line 0, close: wewe/dekat.js); it closes round him like a curtain
  // (line 1); he looks up from inside it and the camera rises with his look to her, bent down from the limb (line 2, the
  // randu plate); her face, smiling like a mother who found a lost child, says it (line 3)
  rambut(ctx) {
    const L = ctx.L, D = dekatPlate({ fear: (t) => 0.25 + 0.6 * sm((t - L(0, 0.55)) / 2), kaget: [L(0, 0.5)] }), h = D.head;
    const talk = (t) => t > L(3, 0.02) ? 0.05 + 0.08 * Math.abs(Math.sin(t * 5.5) * Math.sin(t * 1.7 + 1)) : 0;
    const P = randuPlate({ boy: 'front', her: true, wrap: true, ibu: null, hour: () => 1, herLow: (t) => 0.4 + 0.3 * sm((t - L(3)) / 4),
      herPose: (t) => ({ face: { smile: 0.85, jaw: 0.1 + talk(t), lid: -0.6, brow: -0.5, tilt: -0.3, gaze: [0.5, 1] } }) }), st = P.st;
    const lf = life(ctx.dur, { seed: 14, fear: 0.9 });
    const A = { x: -20, y: 40, z: 0.35 }, C = { x: 0, y: -240, z: 0.42 }, Cn = { x: 20, y: -300, z: 0.75 };
    const go = K.M.keys([[L(2), { ...A, zoom: 1, pan: st.aim(P.boy, A, [0.5, 0.5]) }], [L(2, 0.25), { ...A, zoom: 1, pan: st.aim(P.boy, A, [0.5, 0.5]) }],
      [L(2, 0.8), { ...C, zoom: 1, pan: st.aim(P.her, C, [0.5, 0.42]) }, 'io'], [L(3, 0.1), { ...Cn, zoom: 1.15, pan: st.aim(P.her, Cn, [0.5, 0.45]) }, 'io'], [ctx.dur, { ...Cn, z: 0.85, zoom: 1.2, pan: st.aim(P.her, { ...Cn, z: 0.85 }, [0.5, 0.45]) }, 'io']]);
    return { pics: [D.pic, P.pic], frame(t) {
      if (t < L(2)) {
        const reach = sm((t - L(0, 0.15)) / (L(0, 0.55) - L(0, 0.15))), wrap = sm((t - L(1, 0.05)) / (L(1, 0.85) - L(1, 0.05)));
        const fear = sm((t - L(0, 0.55)) / 0.8);
        D.tick(t, { arms: 'down', from: 'phone', armK: fear, glow: 0.9 * (1 - 0.4 * fear), face: { lid: -0.5 * fear, gaze: [0.7 * fear, -0.3 * fear], brow: 0.9 * fear, open: 0.3 * fear, smile: -0.4 * fear, yaw: 0.25 * fear },
          hair: { reach, wrap: wrap * 0.999, tight: 1 } });
        return { views: [{ pic: D.pic, cam: { x: h[0] + 60 * (1 - wrap), y: h[1] + 120, zoom: 1.6 - 0.35 * wrap } }] };
      }
      act(P.pic, P.man, lf(t, { pose: { ...POSE.recoil, neck: -0.3, head: -0.5 }, face: { ...K.exprOf('terror'), gaze: [0.3, -1] } }));
      P.tick(t); P.wrap(1, t, 0.85);
      return { views: [onPhone(P, st.camera(go(t)), 0)] };
    } };
  },

  // 13. battery 3 %, viewers fifty, ten, three, one: close on the live glass over the empty hollow (line 0); inside the
  // hair his face lit by his phone, the one viewer who stays, the screen dies and the dark closes over everything (line 1)
  satu(ctx) {
    const L = ctx.L, E = randuPlate({ boy: null, her: false, hour: () => 1 }), D = dekatPlate({ fear: 1 }), h = D.head, Ph = { x: -60, y: 10, z: 0.25 };
    const base = { ...Ph, zoom: 1, pan: E.st.aim(E.phoneAt, Ph, [0.5, 0.5], 1.12) };
    return { pics: [E.pic, D.pic], frame(t) {
      if (t < L(1, 0.05)) {
        E.tick(t);
        const u = sm(t / L(0, 0.95)), vs = [50, 10, 3, 1];
        E.feed.set({ viewers: vs[Math.min(3, Math.floor(u * 3.999))], scroll: 0.15 * t });
        return { views: [onPhone(E, E.st.camera(base), 0.82 + 0.06 * sm(t / L(1)))] };
      }
      const die = sm((t - L(1, 0.7)) / 0.4), flick = t > L(1, 0.62) && t < L(1, 0.72) ? 0.5 + 0.5 * Math.sin(t * 60) : 1;
      D.tick(t, { arms: 'phone', glow: 1.25 * (1 - die) * flick, face: { ...K.exprOf('fear'), open: 0.25, gaze: [0.1, 0.8], lid: 0.1 }, hair: { wrap: 0.999, tight: 0.92 + 0.04 * Math.sin(t * 1.3) } });
      return { views: [{ pic: D.pic, cam: { x: h[0] + 20, y: h[1] + 80, zoom: 1.5 + 0.15 * sm((t - L(1)) / 6) } }], ui: U.fade(sm((t - L(1, 0.76)) / 0.8)) };
    } };
  },

  // 14. why him? out of the black, the empty frame under the randu (line 0); the belief: the tampah, beaten while a name is
  // called (line 1, Ibu's kitchen: wewe/kitchen.js); ten thousand looking, all gone in five minutes (line 2, the tripod's
  // glass); the one who searched for two years: the 23 calls (line 3, his phone: wewe/bus.js), the tampah in her hands
  kenapa(ctx) {
    const L = ctx.L, E = randuPlate({ boy: null, her: true, hour: () => 1 }), Kp = kitchenPlate(), Ph = phonePlate(), kst = Kp.st, tp = Kp.tampah;
    const W0 = { x: 0, y: -20, z: -0.6 }, W1 = { x: 15, y: 20, z: 0.25 }, T0 = { x: 0, y: 0, z: 0.4 }, T1 = { x: 0, y: 0, z: 0.7 }, P0 = { x: -60, y: 10, z: 0.25 };
    const goE = K.M.keys([[0, { ...W0, zoom: 1, pan: E.st.aim(E.boy, W0, [0.5, 0.5]) }], [L(1), { ...W1, zoom: 1, pan: E.st.aim(E.boy, W1, [0.5, 0.5]) }, 'io']]);
    const tray = (t, a, b) => { const k = sm((t - a) / (b - a)), c = { ...T0, z: lerp(T0.z, T1.z, k) }; return { ...c, zoom: 1.2 + 0.1 * k, pan: kst.aim(tp, c, [0.5, 0.5]) }; };
    return { pics: [E.pic, Kp.pic, Ph.pic], frame(t) {
      if (t < L(1)) { E.tick(t); E.feed.set({ viewers: 0, show: 0 }); return { views: [onPhone(E, E.st.camera(goE(t)), 0)], ui: U.fade(1 - sm(t / 1.5)) }; }
      if (t < L(2)) { Kp.tick(t, { winnow: 0, hold: 1, face: { lid: 0.2, gaze: [0, 0.6], brow: 0.3 } }); return { views: [{ pic: Kp.pic, cam: kst.camera(tray(t, L(1), L(2))) }] }; }
      if (t < L(3)) {
        E.tick(t);
        const k = (t - L(2)) / (L(3) - L(2)), v = k < 0.55 ? 10000 + 400 * Math.sin(k * 9) : 10000 * (1 - sm((k - 0.55) / 0.4));
        E.feed.set({ viewers: v, scroll: k < 0.6 ? 5 * (t - L(2)) : 5 * 0.6 * (L(3) - L(2)) });
        return { views: [onPhone(E, E.st.camera({ ...P0, zoom: 1, pan: E.st.aim(E.phoneAt, P0, [0.5, 0.5], 1.12) }), 0.8)] };
      }
      if (t < L(3, 0.55)) { Ph.tick(t, {}); return { views: [{ pic: Ph.pic, cam: { x: 800, y: 430, zoom: 1.15 + 0.15 * sm((t - L(3)) / 4) } }] }; }
      Kp.tick(t, { winnow: 0, hold: 1, face: { lid: 0.3, gaze: [0, 0.8], brow: 0.4 } });
      return { views: [{ pic: Kp.pic, cam: kst.camera(tray(t, L(3, 0.55), ctx.dur)) }] };
    } };
  },

  // 15. dug, dug, dug: out in the black fields one pelita coming, Ibu alone with the tampah (line 0, wide, the randu plate
  // at night); "Bayuuu" (line 1, closer on her); inside the hair, each call slackens it and her lamp warms his face (line 2)
  tabuh(ctx) {
    const L = ctx.L, d = 4.4, X = (t) => lerp(-500, 250, Math.min(1, t / ctx.dur));
    let P = null;
    P = randuPlate({ boy: 'front', her: true, wrap: true, ibu: 'pelita', ibuD: d, hour: () => 1, ibuX: X,
      ibuFace: (t) => t > L(1) && t < L(2) ? { ...K.exprOf('fear'), jaw: 0.3 } : 'wary' });
    const st = P.st, D = dekatPlate({ fear: 0.7 }), h = D.head, lf = life(ctx.dur, { seed: 17, fear: 0.7 });
    const ibu = (t) => { const q = st.at(d, X(t)); return [q.x, q.y - 200 * q.s]; };
    const A = { x: 0, y: 0, z: -0.3 };
    return { pics: [P.pic, D.pic], frame(t) {
      const call = t > L(1) && t < L(2) ? Math.max(0, Math.sin((t - L(1)) * 1.6)) : 0;
      if (t < L(2)) {
        act(P.pic, P.man, lf(t, { pose: POSE.recoil, face: { ...K.exprOf('fear'), gaze: [-1, 0] } }));
        P.tick(t); P.wrap(1, t, 0.85 - 0.15 * call);
        const k = sm((t - L(0, 0.6)) / (L(1, 0.2) - L(0, 0.6)));
        return { views: [onPhone(P, st.camera({ ...A, zoom: 1 + 1.6 * k, pan: st.aim(ibu(t), { ...A, zoom: 1 + 1.6 * k }, [0.5 + 0.05 * (1 - k), 0.55], d) }), 0)] };
      }
      P.tick(t);
      const beat = 0.5 + 0.5 * Math.sin((t - L(2)) * 2.2), slack = sm((t - L(2)) / (ctx.dur - L(2)));
      D.tick(t, { arms: 'down', phone: false, glow: 0, pelita: 0.25 + 0.35 * slack, face: { ...K.exprOf('fear'), gaze: [-1, 0], yaw: -0.3, lid: -0.2 }, hair: { wrap: 0.999 - 0.2 * slack, tight: 1.06 - 0.06 * beat - 0.1 * slack } });
      return { views: [{ pic: D.pic, cam: { x: h[0] - 40, y: h[1] + 110, zoom: 1.3 } }] };
    } };
  },

  // 16. the wewe bends lower and the hair tightens (line 0); he crawls out of the hollow, parting it with both hands
  // (line 1), and answers his mother for the first time in two years (line 2); her pelita stands at the edge of the frame
  jawab(ctx) {
    const L = ctx.L, d = 2.2;
    let P = null;
    P = randuPlate({ boy: 'hollow', her: true, wrap: true, ibu: 'pelita', ibuD: d, hour: () => 1, ibuX: () => -420, ibuFace: () => 'fear',
      herLow: (t) => 0.4 + 0.5 * sm(t / L(0, 0.9)) - 0.6 * sm((t - L(1, 0.5)) / 3), herPose: (t) => ({ face: { smile: t < L(1, 0.6) ? 0.8 : 0.2, jaw: 0.1, lid: -0.6, brow: t < L(1, 0.6) ? -0.5 : 0.6, tilt: -0.3, gaze: [0.5, 1] } }) });
    const st = P.st, lf = life(ctx.dur, { seed: 19, fear: 0.9 });
    const Hc = { x: 0, y: -200, z: 0.35 }, Bc = { x: -40, y: 20, z: 0.3 }, Cc = { x: -60, y: 30, z: 0.55 };
    const go = K.M.keys([[0, { ...Hc, zoom: 1, pan: st.aim(P.her, Hc, [0.55, 0.4]) }], [L(0, 0.9), { ...Hc, z: 0.45, zoom: 1.05, pan: st.aim(P.her, { ...Hc, z: 0.45 }, [0.55, 0.45]) }, 'io'],
      [L(1, 0.3), { ...Bc, zoom: 1, pan: st.aim(P.boy, Bc, [0.5, 0.5]) }, 'io'], [L(2, 0.1), { ...Cc, zoom: 1.1, pan: st.aim([P.boy[0] - 120, P.boy[1] + 20], Cc, [0.5, 0.48]) }, 'io']]);
    return { pics: [P.pic], frame(t) {
      const out = sm((t - L(1)) / (L(2) - L(1))), shout = t > L(2, 0.1);
      const pose = t < L(1) ? POSE.squat : shout ? POSE.call : POSE.crawl;
      act(P.pic, P.man, lf(t, { pose, hip: t < L(1) ? SQUAT.hip : shout ? [0, 0] : [0, 2.4], root: [-150 * out, 0], face: shout ? { ...K.exprOf('terror'), jaw: 0.3 + 0.1 * Math.abs(Math.sin(t * 7)) } : 'fear' }));
      P.tick(t); P.wrap(1, t, 0.95 - 0.75 * out);
      return { views: [onPhone(P, st.camera(go(t)), 0)] };
    } };
  },

  // 17. the tampah stops; the pelita is lifted and its light falls on his face, while behind him the hair is drawn up into
  // the roots, slowly, like someone giving way (wewe/dekat.js)
  pelita(ctx) {
    const D = dekatPlate({ fear: (t) => 0.6 * (1 - sm(t / 8)) }), h = D.head;
    return { pics: [D.pic], frame(t) {
      const up = sm((t - ctx.L(0, 0.3)) / (ctx.dur * 0.6)), lift = sm(t / 3);
      D.tick(t, { arms: 'down', phone: false, glow: 0, pelita: 0.5 + 0.8 * lift, pelitaUp: lift, face: { smile: -0.2, lid: -0.2 * (1 - up), brow: 0.4, gaze: [-1, -0.1], yaw: -0.35 + 0.1 * up },
        hair: { wrap: 0.75 * (1 - sm(up * 2)), tight: 0.9, up } });
      return { views: [{ pic: D.pic, cam: { x: h[0] - 20, y: h[1] + 80 - 60 * up, zoom: 1.7 - 0.3 * up } }] };
    } };
  },

  // 18. the next morning in his room he plays the live's recording on the laptop (line 0, wewe/kamar.js); into its glass:
  // he never left the frame, crouched right before the lens with two pale hands over his eyes (line 1, the randu plate)
  rekaman(ctx) {
    const L = ctx.L, Rm = kamarPlate(), R = randuPlate({ boy: 'front', hands: true, her: false, ibu: null, hour: () => 1 }), lap = Rm.laptop, st = Rm.st;
    const lr = life(ctx.dur, { seed: 22, fear: 0.3 });
    const A = { x: 0, y: 0, z: 0.1 }, Bc = { x: 60, y: -20, z: 0.45 };
    const go = K.M.keys([[0, { ...A, zoom: 1, pan: st.aim([900, 480], A, [0.5, 0.5]) }], [L(0, 0.8), { ...Bc, zoom: 1, pan: st.aim(Rm.lapAt, Bc, [0.5, 0.5]) }, 'io']]);
    const span = [L(0, 0.75), L(1, 0.2)];
    return { pics: [Rm.pic, R.pic], frame(t) {
      Rm.tick(t, { face: { ...K.exprOf(t > L(1) ? 'fear' : 'calm'), gaze: [1, 0.3] } });
      act(R.pic, R.man, lr(t, { ...SQUAT, face: { ...K.exprOf('calm'), lid: 0.6 } }));
      R.tick(t); R.feed.set({ show: 0 });
      const cam = K.dive(lap, t, span, st.camera(go(t))), live = { x: R.boy[0] + 90, y: R.boy[1] + 10, zoom: 2.3 }, n = lap.nest(cam);
      if (lap.covers(cam)) { const z = 1 + 0.25 * sm((t - span[1]) / (ctx.dur - span[1])); return { views: [{ pic: R.pic, cam: { ...live, zoom: live.zoom * z, x: lerp(live.x, R.boy[0] + 20, 4 * (z - 1)), y: lerp(live.y, R.boy[1] - 10, 4 * (z - 1)) } }] }; }
      return { views: [{ pic: Rm.pic, cam, inner: { pic: R.pic, cam: live }, nest: n }] };
    } };
  },

  // 19. three months later, in the sponsor's office: his phone shakes on the table, "Ibu" (line 0, wewe/kamar.js); he
  // answers on the first ring, and in the tree outside the window something with long hair climbs back into the branches
  dering(ctx) {
    const L = ctx.L, O = kantorPlate(), st = O.st, ring = L(0, 0.75), pick = L(1, 0.12);
    const A = { x: 0, y: 0, z: 0 }, Pn = { x: 0, y: 0, z: 0.55 }, Tr = { x: 200, y: -60, z: 0.6 };
    const go = K.M.keys([[0, { ...A, zoom: 1, pan: [0, 0] }], [ring, { ...A, zoom: 1, pan: [0, 0] }], [ring + 0.8, { ...Pn, zoom: 1.2, pan: st.aim(O.phone, Pn, [0.5, 0.5]) }, 'io'],
      [pick + 0.6, { ...A, z: 0.15, zoom: 1, pan: [-60, 0] }, 'io'], [L(1, 0.4), { ...A, z: 0.15, zoom: 1, pan: [-60, 0] }], [L(1, 0.75), { ...Tr, zoom: 1.6, pan: st.aim(O.tree, Tr, [0.5, 0.45], 4) }, 'io']]);
    return { pics: [O.pic], frame(t) {
      const up = t > pick;
      O.tick(t, { ring: t > ring && !up, up, talk: !up && t < ring ? 0.1 * Math.abs(Math.sin(t * 8)) : 0, face: up ? { ...K.exprOf('calm'), jaw: t > pick + 0.5 ? 0.06 * Math.abs(Math.sin(t * 6)) : 0 } : 'calm',
        hairUp: sm((t - L(1, 0.5)) / (ctx.dur - 1.5 - L(1, 0.5))) });
      return { views: [{ pic: O.pic, cam: st.camera(go(t)) }], ui: U.fade(sm((t - (ctx.dur - 1.2)) / 1.2)) };
    } };
  },
};
