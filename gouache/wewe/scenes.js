// The 19 scenes of "Petak Umpet Maghrib" (naskah.md), as an animatic: each scene builds its
// pictures once and returns frame(t) -> { views, ui }. Times inside a scene come from the voice:
// ctx.L(i, f) = the time at fraction f of narrator line i of this scene (so a re-voiced take
// re-times every shot). A shot = a picture and a camera that eases from a to b ([x, y, zoom];
// zoom 1 = the whole 1600-wide picture).
import * as K from '../kit/index.js';
import { shapes as SH } from '../engine/index.js';
import { W, H, picture, sky, hills, ground, randuBack, randuFront, pisang, tripod, tampah, pelita, house, wall, box, TIME } from './sets.js';
import { BAYU, IBU, POSE, person, act, wewe, weweHair, curtain } from './cast.js';
import * as U from './ui.js';
import { randuPlate, walk } from './plate.js';
import { busPlate, phonePlate } from './bus.js';
import { kitchenPlate } from './kitchen.js';
import { porchPlate } from './porch.js';

const { keys, noise1 } = K.M;
const sm = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
const cam = (a, b, u) => ({ x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), zoom: lerp(a[2], b[2], u) });

// shots: [[t0, pic, a, b]] in time order; the camera eases a -> b until the next shot's t0
function shots(list, dur) {
  return (t) => {
    let i = 0; while (i + 1 < list.length && list[i + 1][0] <= t) i++;
    const [t0, pic, a, b] = list[i], t1 = i + 1 < list.length ? list[i + 1][0] : dur;
    return { pic, cam: cam(a, b ?? a, sm((t - t0) / Math.max(0.01, t1 - t0))) };
  };
}
// a breathing, blinking, slightly restless person: returns a per-frame pose helper
function life(dur, o = {}) {
  const br = K.breath({ rate: () => o.rate ?? 0.28, depth: () => 1, fear: () => o.fear ?? 0, t1: dur + 2 });
  return (t, base = {}) => {
    const blink = (((t + (o.seed ?? 0)) % 3.7) < 0.12) ? 1 : 0;
    const fc = typeof base.face === 'string' ? K.exprOf(base.face) : (base.face ?? K.exprOf('calm'));
    return { ...base, breath: br(t), face: { ...fc, lid: blink ? 1 : fc.lid }, hip: [(base.hip?.[0] ?? 0) + 0.04 * noise1(t * 0.5, o.seed ?? 1), base.hip?.[1] ?? 0] };
  };
}
// interpolate two poses (objects of numbers / arrays)
const mixPose = (a, b, u) => {
  const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], u)) : typeof a[k] === 'number' ? lerp(a[k], b[k], u) : a[k]; return o;
};
const headOf = (man, r) => r.head([man.J.headBase[0], man.J.headBase[1] - 0.5 * man.J.u]);

// ------------------------------------------------------------------ shared builds
// The randu at a time of day. o.inside(pic, B): what sits in the hollow; o.front(pic, B): what
// stands in front (figures, the tripod); o.back(pic, B): what stands behind the tree.
function randu(time, o = {}) {
  const pic = picture(time, { scatter: time === 'dusk' ? 0.3 : 0.45 });
  sky(pic, time); hills(pic, time, 610); ground(pic, time, 660);
  const leafA = pisang(pic, 170, 700, 300, time, { depth: 0.35 }), leafB = pisang(pic, 1470, 705, 360, time, { depth: 0.3 });
  const back = o.back?.(pic);
  const B = randuBack(pic, time, 860, 770);
  const inside = o.inside?.(pic, B);
  randuFront(pic, B);
  const front = o.front?.(pic, B);
  if (o.tripod !== false) tripod(pic, 330, 812, 1.05, { dir: 1 });
  K.fireflies(pic, time === 'dusk' ? 0 : 5, [100, 400, 1500, 760], { color: '#b8e0a0', intensity: 0.4 });
  if (time === 'night' || time === 'dark') pic.light({ x: 1350, y: 40, z: 500, color: '#9fb4d0', intensity: time === 'night' ? 0.5 : 0.25, range: 1700, rim: 2.2, floor: 770 });   // the moon
  return { pic, B, leafA, leafB, back, inside, front };
}
const squatIn = (pic, B, o = {}) => person(pic, BAYU, B.hollow[0] - 6 + (o.dx ?? 0), B.gy - 4, 330, { phone: o.phone ?? true, face: o.face ?? -1, pose: POSE.wary, phoneGlow: o.glow ?? 1 });
const SQUAT = { pose: POSE.squat, hip: [-0.35, 2.7] };

// the live screen as a big phone in the middle of the frame, its screen a view of `see` (the
// tripod's picture) with the live overlay on top
const PH = [600, 40, 400, 820];
function livePhone(see, o) {
  const r = U.screenRect(...PH);
  // a portrait screen: zoom 3.6 shows ~440 x 900 picture units (the tripod's slice of the scene)
  const c = o.cam ?? {}, cz = 3.6;
  return { view: { pic: see, cam: { x: c.x ?? 900, y: 450 + 0.25 * ((c.y ?? 450) - 450), zoom: cz }, rect: r },
    ui: U.phone(...PH, U.live(o), { hole: true, dim: true }) };
}
// a dimmed background behind a big phone: the same view, darker (vignette by UI)
const dim = '<div style="position:absolute;inset:0;background:rgba(0,0,0,.55)"></div>';

// chat streams (username, message)
const CHAT_START = [['rara_x', 'settingan ini mah'], ['dodi88', 'jangan, Bang, serius'], ['kangsuro', 'wkwk berani bener'], ['mbak.ning', 'udah maghrib bang pulang'],
  ['ipul.jkt', 'gas bang'], ['sasa', 'merinding sumpah'], ['budi.kopi', 'settingan'], ['aris', 'cari di akar kiri']];
const users = ['wulan', 'gilang', 'nopek', 'yuyun', 'tegar', 'rini_s', 'ucup', 'deni', 'mira', 'agus.p', 'lina', 'farhan'];
const chatAt = (t, msgs, rate = 1.2, seed = 0) => { const n = Math.max(0, Math.floor(t * rate)); return [...Array(Math.min(n, 8))].map((_, i) => { const k = n - 1 - i; const m = msgs[(k + seed) % msgs.length]; return { u: Array.isArray(m) ? m[0] : users[(k * 7 + seed) % users.length], m: Array.isArray(m) ? m[1] : m }; }).reverse(); };

// ------------------------------------------------------------------ the scenes
export const SCENES = {
  // 1. Bayu crouched in the hollow, phone live; a lock of hair hangs from the roots above him
  rongga(ctx) {
    // one plate, one walk in: over the fields and the kampung going home (line 0), then down to the
    // boy in the hollow, her hair on the trunk above him (line 1). Camera keys sit on narrator lines.
    const P = randuPlate(), lf = life(ctx.dur, { seed: 1 }), L = ctx.L;
    const go = walk(L, ctx.dur, P);
    // the lid is a place in the crown's dark (its plane, 1.2), not a stencil on the screen: the camera rises
    // and flies at it while it parts, and the bus inside grows with the same push (kit/aperture.js)
    const lid = K.aperture(P.pic, { bone: P.crown, at: [640, -600], kind: 'lid', w: 240, h: 80, from: [0.7, 0.03], rim: 0.08, color: '#2f5a5c' });   // its lip is the crown's leaf paint
    const span = [ctx.dur - 2.6, ctx.dur - 0.9], r = K.rate(span), ease = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
    return { pics: [P.pic], frame(t) {
      act(P.pic, P.man, lf(t, { ...SQUAT, face: t < L(1) ? 'smile' : { ...K.exprOf('smile'), gaze: [0.5, -0.6] }, headTurn: t < L(1) ? 0 : -0.05, handN: { curl: 0.6, thumb: 0.5 } }));
      P.tick(t);
      // the dark of the crown parts like a lid, and the bus at midday is behind it (kit/aperture.js)
      const cam = P.st.camera(go(t)), c = lid.center(), e = ease(ctx.dur - 3.8, span[0] + 0.15, t);   // the lid is in the middle when it parts
      cam.x += (c[0] - cam.x) * e; cam.y += (c[1] - cam.y) * e; cam.zoom *= Math.exp(K.glide(t, ctx.dur - 3.8, span[0], r));
      return { views: K.passage(lid, t, span, { pic: P.pic, cam }), ui: U.fade(1 - t / 0.6) };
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

  // 4. the rules, announced to the tripod: Bayu small under the giant randu; then the live screen
  aturan(ctx) {
    let man;
    const R = randu('dusk', { front: (pic, B) => { man = person(pic, BAYU, 620, 820, 330, { phone: false, face: -1, pose: POSE.wary }); } });
    const lf = life(ctx.dur, { seed: 5 });
    const sh = shots([[0, R.pic, [800, 420, 1.0], [760, 470, 1.15]], [ctx.L(1), R.pic, [560, 660, 2.2], [560, 650, 2.4]]], ctx.dur);
    return { pics: [R.pic], frame(t) {
      const g = Math.sin(t * 2.2);
      act(R.pic, man, lf(t, { pose: { ...POSE.stand, armN: [0.9 + 0.25 * g, 1.6], armF: [0.4 - 0.2 * g, 1.2] }, face: { ...K.exprOf('smile'), jaw: 0.06 * Math.abs(Math.sin(t * 9)) } }));
      R.leafA(0.03 * Math.sin(t * 0.8)); R.leafB(0.025 * Math.sin(t * 0.7 + 1));
      const ph = t > ctx.L(1, 0.35) ? livePhone(R.pic, { cam: { x: 760, y: 620, zoom: 2.4 }, viewers: 240 + t * 40, chat: chatAt(t - ctx.L(1, 0.35), CHAT_START, 1.5) }) : null;
      return { views: ph ? [sh(t), ph.view] : [sh(t)], ui: ph ? ph.ui : '' };
    } };
  },

  // 5. the kampung shuts its doors; a mother pulls in her child and the small sandals; an old man
  // looks long at Bayu and walks home; the chat grows past two thousand
  pintu(ctx) {
    const pic = picture('dusk');
    sky(pic, 'dusk'); hills(pic, 'dusk', 590); ground(pic, 'dusk', 650, { n: 10 });
    const hs = [house(pic, 260, 700, 380, 250, 'dusk', { depth: 0.2, door: 0 }), house(pic, 760, 715, 420, 270, 'dusk', { depth: 0.12, door: 0 }), house(pic, 1300, 730, 440, 280, 'dusk', { depth: 0.06, door: 0 })];
    const d = hs[1].doorAt;
    const ibu = person(pic, IBU, d[0] + 60, d[1] + 8, 230, { face: -1, pose: POSE.wary });
    const anak = person(pic, K.PERSONAS.anak, d[0] + 20, d[1] + 8, 230, { face: -1, pose: POSE.wary });
    const sandal = pic.bone({});
    for (const dx of [0, 14]) pic.shape({ bone: sandal, points: SH.slab(d[0] + 70 + dx, d[1] + 14, 12, 4, 0.5), color: '#c03030', shade: null, round: 0.3, texture: { amount: 0.5 }, strokes: false, edge: { rough: 0.4, inner: 1 } });
    // the old man at the edge of the kebun, a second picture (his own frame)
    const pk = picture('dusk');
    sky(pk, 'dusk'); hills(pk, 'dusk', 600); ground(pk, 'dusk', 660);
    K.plant(pk, 'spread', 1250, 700, 420, { depth: 0.15, still: true, seed: 3 });
    const kakek = person(pk, K.PERSONAS.kakek, 700, 840, 470, { face: 1, pose: POSE.wary });
    const lf = life(ctx.dur, { seed: 6 }), lfA = life(ctx.dur, { seed: 7 }), lfK = life(ctx.dur, { seed: 8, rate: 0.2 });
    const sh = shots([[0, pic, [800, 520, 1.0], [800, 540, 1.1]], [ctx.L(1), pic, [d[0] + 40, d[1] - 90, 3.2], [d[0] + 50, d[1] - 80, 3.5]], [ctx.L(1, 0.5), pk, [720, 560, 2.0], [720, 520, 2.6]],
      [ctx.L(2), pic, [800, 520, 1.0], [800, 520, 1.0]]], ctx.dur);
    return { pics: [pic, pk], frame(t) {
      hs.forEach((h, i) => h.door(sm((t - ctx.L(0, 0.15 + 0.25 * i)) / 0.5)));
      const pull = sm((t - ctx.L(1, 0.15)) / 1.2);
      act(pic, ibu, lf(t, { pose: { ...POSE.wary, armN: [lerp(0.9, 0.4, pull), lerp(1.4, 1.9, pull)] }, face: 'wary' }));
      act(pic, anak, lfA(t, { pose: { ...POSE.stand, spine: [-0.1, -0.05, 0.1] }, face: 'calm', hip: [lerp(-0.8, 0, pull), 0] }));
      sandal.set({ x: -pull * 40 });
      act(pk, kakek, lfK(t, { pose: POSE.stand, face: { ...K.exprOf('sad'), gaze: [1, 0] }, headTurn: t > ctx.L(1, 0.9) ? -0.05 : 0 }));
      let ui = '';
      if (t > ctx.L(2)) { const ph = livePhone(pic, { cam: { x: 800, y: 560, zoom: 1.2 }, viewers: 900 + (t - ctx.L(2)) * 260, chat: chatAt(t - ctx.L(2) + 2, CHAT_START, 2) }); return { views: [sh(t), ph.view], ui: ph.ui }; }
      return { views: [sh(t)], ui };
    } };
  },

  // 6. the azan: Bayu runs into the hollow; the chat finds his shoe; up a low branch; found again; 7,000
  ketahuan(ctx) {
    let man, man2;
    const A = randu('dusk', { inside: (pic, B) => { man = squatIn(pic, B, { dx: -30 }); } });
    const Bp = randu('dusk', { front: (pic, B) => {
      const bx = 560, by = 520;
      pic.shape({ points: SH.ribbon([[B.cx - 80, by + 30], [bx + 120, by + 10], [bx - 140, by - 10]], (t) => 30 * (1 - 0.7 * t) + 3, { cap: { start: 'flat', end: 'point' } }), ...B.paint });
      man2 = person(pic, BAYU, bx, by + 2, 330, { phone: true, face: -1, pose: POSE.wary });
    } });
    const lf = life(ctx.dur, { seed: 9 });
    const hd = A.B.hollow;
    const sh = shots([[0, A.pic, [hd[0] - 40, hd[1] - 160, 2.0], [hd[0] - 40, hd[1] - 150, 2.2]], [ctx.L(1), A.pic, [hd[0], hd[1] - 150, 2.0]],
      [ctx.L(2), Bp.pic, [600, 420, 2.0], [600, 420, 2.3]], [ctx.L(3), Bp.pic, [700, 420, 1.2], [700, 420, 1.3]]], ctx.dur);
    return { pics: [A.pic, Bp.pic], frame(t) {
      act(A.pic, man, lf(t, { ...SQUAT, face: 'smile' }));
      act(Bp.pic, man2, lf(t, { pose: t < ctx.L(2, 0.6) ? POSE.stand : POSE.laugh, face: { ...K.exprOf('smile'), jaw: t > ctx.L(2, 0.6) ? 0.12 : 0 } }));
      const v = sh(t);
      if (t >= ctx.L(1, 0.3) && t < ctx.L(2)) {
        const ph = livePhone(A.pic, { cam: { x: 900, y: 640 }, viewers: 2100 + (t - ctx.L(1)) * 120, chat: [...chatAt(t - ctx.L(1), CHAT_START, 1.6), ...(t > ctx.L(1, 0.6) ? [{ u: 'aris', m: 'itu! ujung sepatunya kelihatan di balik akar kiri', hot: true }] : [])] });
        return { views: [v, ph.view], ui: ph.ui };
      }
      if (t >= ctx.L(3)) {
        const k = sm((t - ctx.L(3)) / Math.max(1, ctx.L(3, 0.7) - ctx.L(3)));
        const ph = livePhone(Bp.pic, { cam: { x: 560, y: 520, zoom: 2.0 }, viewers: lerp(5000, 7000, k), chat: chatAt(t, ['WKWK ketahuan lagi', 'di dahan!!', 'gas terus bang', 'mantap', 'ronde 3!', '🔥🔥🔥'], 2.5) });
        return { views: [v, ph.view], ui: ph.ui };
      }
      return { views: [v] };
    } };
  },

  // 7. the same comment from many accounts; Bayu looks behind the tree: the banana leaves stir
  // without wind (and something tall stands between them); he goes into the deepest hollow
  belakang(ctx) {
    let man;
    const R = randu('night', { front: (pic, B) => { man = person(pic, BAYU, 1080, 830, 330, { phone: true, face: 1, pose: POSE.wary, glow: 0.8 }); },
      back: (pic) => { pic.shape({ points: SH.ribbon([[1380, 720], [1385, 520], [1392, 330], [1400, 250]], (t) => 26 - 12 * t, { cap: { start: 'flat', end: 'round' } }), color: '#05070a', shade: null, round: 0.3, depth: 0.25, texture: { amount: 0.6 }, strokes: false, edge: { soft: 6, rough: 2 }, receive: 0.1 }); } });
    let inMan;
    const D = randu('night', { inside: (pic, B) => { inMan = squatIn(pic, B, { dx: 20, glow: 0.8 }); } });
    const lf = life(ctx.dur, { seed: 10 });
    const sh = shots([[0, R.pic, [1100, 600, 2.2]], [ctx.L(2), R.pic, [1150, 560, 2.4], [1140, 560, 2.6]], [ctx.L(2, 0.45), R.pic, [1400, 520, 2.0], [1410, 500, 2.3]],
      [ctx.L(3), D.pic, [930, 640, 1.8], [940, 640, 2.4]]], ctx.dur);
    return { pics: [R.pic, D.pic], frame(t) {
      const turn = sm((t - ctx.L(2)) / 0.8);
      act(R.pic, man, lf(t, { pose: mixPose(POSE.phone, { ...POSE.wary, neck: 0.3, head: -0.1 }, turn), face: turn > 0.5 ? 'wary' : 'calm', headTurn: 0 }));
      R.leafB(0.12 * Math.sin(t * 2.4) * sm((t - ctx.L(2, 0.4)) / 1.0));
      act(D.pic, inMan, lf(t, { ...SQUAT, face: 'smile' }));
      if (t < ctx.L(2)) {
        const ph = livePhone(R.pic, { cam: { x: 900, y: 640, zoom: 1.8 }, viewers: 7300 + t * 30,
          chat: chatAt(t, [['nina.r', 'Bang, yang berdiri di belakang pohon itu siapa?'], ['ucup', 'wkwk'], ['tegar', 'Bang, yang berdiri di belakang pohon itu siapa?'], ['rini_s', 'Bang, yang berdiri di belakang pohon itu siapa?']], 1.4).map((c) => ({ ...c, hot: /siapa/.test(c.m) })) });
        return { views: [sh(t), ph.view], ui: ph.ui };
      }
      return { views: [sh(t)] };
    } };
  },

  // 8. his face in the dark, lit by the screen, smiling: this time he is not found
  sembunyi(ctx) {
    let man;
    const R = randu('night', { inside: (pic, B) => { man = squatIn(pic, B, { dx: 20, glow: 1.1 }); } });
    const lf = life(ctx.dur, { seed: 11 });
    return { pics: [R.pic], frame(t) {
      const r = act(R.pic, man, lf(t, { ...SQUAT, face: { ...K.exprOf('smile'), gaze: [0.6, 0.7] } }));
      const h = headOf(man, r);
      return { views: [{ pic: R.pic, cam: { x: h[0] - 10, y: h[1] + 20, zoom: 4.6 + 0.4 * t / ctx.dur } }] };
    } };
  },

  // 9. the frame is empty: his waving hand is not on the screen; he stands a span from the lens
  kosong(ctx) {
    let wave, close;
    const E = randu('night', {});                                         // what the camera sees
    const Wv = randu('night', { inside: (pic, B) => { wave = squatIn(pic, B, { dx: 20, glow: 0.8 }); } });
    const C = randu('night', { tripod: false, front: (pic) => { close = person(pic, BAYU, 470, 860, 360, { phone: true, face: -1, pose: POSE.wary, glow: 0.7 }); tripod(pic, 330, 812, 1.05, { dir: 1 }); } });
    const lf = life(ctx.dur, { seed: 12, fear: 0.3 });
    const sh = shots([[0, Wv.pic, [930, 600, 2.0], [930, 590, 2.3]], [ctx.L(2), C.pic, [420, 640, 2.6], [400, 620, 3.0]]], ctx.dur);
    const empty = (t, msgs) => livePhone(E.pic, { cam: { x: 900, y: 640, zoom: 1.8 }, viewers: 7000 - Math.max(0, t - ctx.L(2, 0.5)) * 300, chat: chatAt(t, msgs, 1.3) });
    return { pics: [E.pic, Wv.pic, C.pic], frame(t) {
      const wv = t > ctx.L(1) ? Math.sin((t - ctx.L(1)) * 7) : 0;
      act(Wv.pic, wave, lf(t, { pose: t > ctx.L(1) ? { ...POSE.squatUp, armF: [2.2 + 0.3 * wv, 2.6] } : POSE.squat, hip: SQUAT.hip, face: t > ctx.L(1) ? 'wary' : 'calm' }));
      act(C.pic, close, lf(t, { pose: { ...POSE.stand, armN: [0.9, 1.4], armF: [0.8, 1.3] }, face: { ...K.exprOf('fear'), jaw: 0.15 }, headTurn: 0 }));
      if (t < ctx.L(1)) { const ph = empty(t, ['frame-nya kosong', 'Bayu pulang ke mana?', 'bang?', 'kok sepi', 'halo??']); return { views: [sh(t), ph.view], ui: ph.ui }; }
      // the real thing and the screen side by side
      const smallPh = [1130, 120, 300, 620], r = U.screenRect(...smallPh);
      const chat = t > ctx.L(2) ? chatAt(t - ctx.L(2), ['prank gagal', 'bosen', 'cabut ah', 'gak ada apa-apa', 'prank gagal'], 2) : chatAt(t, ['kosong', 'mana orangnya', 'Bayu??'], 1.2);
      return { views: [sh(t), { pic: E.pic, cam: { x: 930, y: 480, zoom: 3.6 }, rect: r }], ui: U.phone(...smallPh, U.live({ small: true, viewers: 7000 - Math.max(0, t - ctx.L(2)) * 400, chat, max: 4 }), { hole: true }) };
    } };
  },

  // 10. seven thousand, four thousand, one thousand, six hundred; the sponsor's notification
  turun(ctx) {
    const E = randu('night', {});
    return { pics: [E.pic], frame(t) {
      const u = sm(t / ctx.L(0, 0.55)), v = u < 0.33 ? lerp(7000, 4000, u * 3) : u < 0.66 ? lerp(4000, 1000, (u - 0.33) * 3) : lerp(1000, 600, (u - 0.66) * 3);
      const ph = livePhone(E.pic, { cam: { x: 900, y: 640, zoom: 1.8 }, viewers: v, chat: chatAt(t, ['cabut', 'prank gagal', 'bye'], 0.8) });
      const na = sm((t - ctx.L(0, 0.6)) / 0.4);
      return { views: [{ pic: E.pic, cam: { x: 800, y: 450, zoom: 1 } }, ph.view], ui: ph.ui + (na > 0 ? U.notif('Sponsor', 'Live terputus? Kontrak kami tinjau ulang.', { a: na, x: 520, y: 70, app: 'Email' }) : '') };
    } };
  },

  // 11. the street after the musala: nobody turns; the bapak walks through him; every turn of the
  // alley brings him back to the randu and his own tripod
  gang(ctx) {
    const street = (o) => {
      const pic = picture('night', { scatter: 0.5 });
      sky(pic, 'night'); hills(pic, 'night', 600); ground(pic, 'night', 650, { n: 8 });
      house(pic, 250, 690, 380, 240, 'night', { depth: 0.2, door: 1, glow: 0.6 }); house(pic, 1320, 700, 420, 260, 'night', { depth: 0.15, door: 1, glow: 0.6 });
      pic.light({ x: 800, y: 380, z: 160, color: '#ffd8a0', intensity: 1.2, range: 700, rim: 1, bloom: 30, floor: 840 });   // the street lamp
      box(pic, 794, 380, 12, 460, '#1a1a1a', {});
      return { pic, ...o(pic) };
    };
    const A = street((pic) => ({ jem: [person(pic, K.PERSONAS.kakek, 1150, 830, 400, { face: -1, pose: POSE.wary }), person(pic, K.PERSONAS.pemuda, 1320, 840, 420, { face: -1, pose: POSE.wary })],
      bayu: person(pic, BAYU, 560, 850, 430, { phone: false, face: 1, pose: POSE.wary }) }));
    const Bp = street((pic) => ({ bapak: person(pic, K.PERSONAS.villager, 860, 850, 450, { face: -1, pose: POSE.wary }), bayu: person(pic, BAYU, 700, 852, 430, { phone: false, face: 1, pose: POSE.wary }) }));
    const Cp = street((pic) => ({ bayu: person(pic, BAYU, 820, 852, 430, { phone: false, face: 1, pose: POSE.wary }), bapak: person(pic, K.PERSONAS.villager, 560, 850, 450, { face: -1, pose: POSE.wary }) }));
    let back;
    const R = randu('night', { front: (pic) => { back = person(pic, BAYU, 560, 860, 360, { phone: false, face: 1, pose: POSE.wary }); } });
    const lf = life(ctx.dur, { seed: 13, fear: 0.6, rate: 0.5 });
    const sh = shots([[0, A.pic, [800, 560, 1.1], [820, 560, 1.25]], [ctx.L(1), Bp.pic, [780, 560, 2.0], [780, 560, 2.2]], [ctx.L(1, 0.65), Cp.pic, [700, 560, 2.0], [700, 560, 2.1]],
      [ctx.L(2), A.pic, [700, 600, 1.4], [600, 600, 1.6]], [ctx.L(2, 0.55), R.pic, [700, 560, 1.1], [600, 640, 1.6]]], ctx.dur);
    return { pics: [A.pic, Bp.pic, Cp.pic, R.pic], frame(t) {
      const shout = { ...K.exprOf('fear'), jaw: 0.25 + 0.1 * Math.abs(Math.sin(t * 8)) };
      A.jem.forEach((m, i) => act(A.pic, m, lf(t + i, { pose: POSE.stand, face: 'calm' })));
      act(A.pic, A.bayu, lf(t, { pose: POSE.call, face: shout }));
      act(Bp.pic, Bp.bapak, lf(t, { pose: POSE.stand, face: 'calm', shrug: 0.12 * sm((t - ctx.L(1, 0.4)) / 0.5) }));
      act(Bp.pic, Bp.bayu, lf(t, { pose: { ...POSE.call, armN: [1.5, 1.6], armF: [1.3, 1.5] }, face: shout }));
      act(Cp.pic, Cp.bapak, lf(t, { pose: POSE.stand, face: 'calm', shrug: 0.12 }));
      act(Cp.pic, Cp.bayu, lf(t, { pose: { ...POSE.recoil, armN: [0.5, 1.6] }, face: { ...K.exprOf('terror'), jaw: 0.3 }, headTurn: -0.1 }));
      act(R.pic, back, lf(t, { pose: POSE.recoil, face: 'terror' }));
      return { views: [sh(t)] };
    } };
  },

  // 12. hair touches his shoulder; it closes round him like a curtain; he looks up: the wewe,
  // as tall as the branch, bent down to him, smiling like a mother who found a lost child
  rambut(ctx) {
    let man, cur;
    const A = randu('night', { tripod: true, front: (pic, B) => { man = person(pic, BAYU, 560, 860, 360, { phone: true, face: 1, pose: POSE.wary, glow: 0.7 }); cur = curtain(pic, 600, 40, 860, 300, 12, { w: 16 }); } });
    let ww, man2, cur2;
    const Bp = randu('night', { tripod: false, front: (pic, B) => { man2 = person(pic, BAYU, 560, 860, 360, { phone: true, face: 1, pose: POSE.wary, glow: 0.7 }); cur2 = curtain(pic, 600, 40, 860, 300, 12, { w: 16 }); ww = wewe(pic, 900, 870, 560, { face: -1 }); } });
    const moon = Bp.pic.light({ x: 1300, y: 80, z: 400, color: '#9fb4d0', intensity: 0.5, range: 1400, rim: 2.5, floor: 870 });
    const lf = life(ctx.dur, { seed: 14, fear: 0.8, rate: 0.6 }), lfW = life(ctx.dur, { seed: 15, rate: 0.12 });
    const sh = shots([[0, A.pic, [600, 560, 3.0], [600, 560, 3.3]], [ctx.L(1), A.pic, [620, 520, 1.6], [620, 560, 1.9]], [ctx.L(2), Bp.pic, [640, 640, 2.2], [760, 340, 1.6]],
      [ctx.L(3), Bp.pic, [840, 280, 3.2], [840, 280, 3.6]]], ctx.dur);
    return { pics: [A.pic, Bp.pic], frame(t) {
      const amt = sm(t / ctx.L(1)), close = sm((t - ctx.L(1)) / (ctx.L(2) - ctx.L(1)));
      cur(0.3 + 0.7 * amt, t, close * 0.8); cur2(1, t, 0.8);
      act(A.pic, man, lf(t, { pose: t < ctx.L(0, 0.5) ? POSE.wary : POSE.recoil, face: t < ctx.L(0, 0.5) ? 'wary' : 'fear', headTurn: t < ctx.L(0, 0.5) ? 0 : 0.15 }));
      act(Bp.pic, man2, lf(t, { pose: { ...POSE.recoil, neck: -0.3, head: -0.5 }, face: { ...K.exprOf('terror'), gaze: [0.3, -1] } }));
      const nod = sm((t - ctx.L(3)) / 1.5);
      K.poseHuman(ww, mixPose(POSE.bend, POSE.bendLow, nod * 0.4), lfW(t, { face: { ...K.exprOf('smile'), jaw: t > ctx.L(3) ? 0.05 + 0.05 * Math.abs(Math.sin(t * 2.5)) : 0, lid: 0.2, gaze: [0.8, 0.6] } }));
      weweHair(ww);
      return { views: [sh(t)] };
    } };
  },

  // 13. battery 3 %; fifty, ten, three, one; one viewer who stays; the screen dies; black
  satu(ctx) {
    const E = randu('night', {});
    let man, cur;
    const A = randu('dark', { tripod: false, front: (pic) => { man = person(pic, BAYU, 760, 860, 380, { phone: true, face: 1, pose: POSE.wary, glow: 1.2 }); cur = curtain(pic, 780, 0, 870, 260, 14, { w: 18 }); } });
    const lf = life(ctx.dur, { seed: 16, fear: 1, rate: 0.8 });
    return { pics: [E.pic, A.pic], frame(t) {
      cur(1, t, 0.9);
      const r = act(A.pic, man, lf(t, { pose: { ...POSE.phone, armN: [0.7, 2.5] }, face: { ...K.exprOf('terror'), jaw: 0.25 }, glow: t > ctx.L(1, 0.75) ? 0 : 1.2 }));
      const h = headOf(man, r);
      const u = sm(t / ctx.L(0, 0.95)), vs = [600, 50, 10, 3, 1], v = vs[Math.min(4, Math.floor(u * 4.999))];
      const dead = t > ctx.L(1, 0.75);
      if (t < ctx.L(1, 0.3)) {
        const ph = livePhone(E.pic, { cam: { x: 900, y: 640, zoom: 1.8 }, viewers: v, battery: 3, chat: [] });
        return { views: [{ pic: A.pic, cam: { x: h[0], y: h[1] + 40, zoom: 2.4 } }, ph.view], ui: ph.ui };
      }
      return { views: [{ pic: A.pic, cam: { x: h[0] - 20, y: h[1] + 30, zoom: 3.4 + 0.3 * (t - ctx.L(1, 0.3)) } }], ui: U.fade(dead ? 1 : 0) };
    } };
  },

  // 14. why him? the belief; ten thousand looking, all gone in five minutes; the one who searched
  // for two years: the 23 calls, the tampah in the kitchen
  kenapa(ctx) {
    const kitchen = picture('room', { vignette: 0.6 });
    wall(kitchen, '#3a2e24', 700);
    const tb = tampah(kitchen, 800, 380, 150, { tilt: 1 });
    kitchen.light({ x: 900, y: 250, z: 200, color: '#ffc890', intensity: 0.9, range: 700, rim: 1, floor: 760 });
    box(kitchen, 796, 210, 8, 22, '#1a1410', {});
    const E = randu('night', {});
    const sh = shots([[0, kitchen, [800, 400, 2.6], [800, 390, 3.2]], [ctx.L(1), kitchen, [800, 420, 1.2], [800, 400, 1.6]]], ctx.dur);
    return { pics: [kitchen, E.pic], frame(t) {
      if (t < ctx.L(1)) return { views: [sh(t)], ui: U.fade(1 - sm(t / 1.2) * 0.7) };
      if (t >= ctx.L(2) && t < ctx.L(3)) {
        const k = (t - ctx.L(2)) / (ctx.L(3) - ctx.L(2)), v = k < 0.6 ? lerp(10000, 10000, k) : lerp(10000, 0, (k - 0.6) / 0.4);
        const ph = livePhone(E.pic, { cam: { x: 900, y: 640, zoom: 1.8 }, viewers: Math.max(0, v), chat: k < 0.6 ? chatAt(t, ['ayo cari!', 'di akar?', 'di dahan?', 'mana mana', 'ketemu!!', 'wkwk'], 5) : [] });
        return { views: [{ pic: E.pic, cam: { x: 800, y: 450, zoom: 1 } }, ph.view], ui: ph.ui };
      }
      if (t >= ctx.L(3) && t < ctx.L(3, 0.6)) return { views: [{ pic: kitchen, cam: { x: 800, y: 450, zoom: 1 } }], ui: U.phone(560, 30, 480, 840, U.calls(23), { dim: true }) };
      if (t >= ctx.L(3)) return { views: [{ pic: kitchen, cam: { x: 800, y: 390, zoom: 3.0 + (t - ctx.L(3, 0.6)) * 0.15 } }] };
      return { views: [sh(t)] };
    } };
  },

  // 15. dug, dug, dug: the tampah beaten in the dark, a lamp coming; "Bayuuu"; Ibu alone in the kebun
  tabuh(ctx) {
    const kebun = (ibuAt, h) => {
      const pic = picture('dark', { scatter: 0.6, airGlow: 0.08 });
      sky(pic, 'dark'); hills(pic, 'dark', 600); ground(pic, 'dark', 650, { n: 10 });
      K.plant(pic, 'spread', 300, 690, 380, { depth: 0.3, still: true, seed: 8 }); K.plant(pic, 'oak', 1350, 700, 420, { depth: 0.25, still: true, seed: 9 });
      pisang(pic, 1000, 700, 300, 'dark', { depth: 0.25 });
      const ibu = person(pic, IBU, ibuAt, 690 + h * 0.4, h, { face: -1, pose: POSE.wary });
      const g = ibu.hand, lamp = pelita(pic, g[0], g[1] + 6, h / 400, { intensity: 2.0, range: 700 * h / 400 });
      const tf = ibu.J.armF[2], tray = tampah(pic, tf[0] - 10, tf[1] - 20, 0.16 * h, { tilt: 0.25, bone: pic.bone({}) });
      return { pic, ibu, lamp, tray, g, tf };
    };
    const far = kebun(1100, 160), mid = kebun(900, 420);
    let man, cur;
    const A = randu('dark', { tripod: false, front: (pic) => { man = person(pic, BAYU, 760, 860, 380, { phone: true, face: -1, pose: POSE.wary, glow: 0 }); cur = curtain(pic, 780, 0, 870, 260, 14, { w: 18 }); } });
    const pl = A.pic.light({ x: 120, y: 620, z: 60, color: '#ffb060', intensity: 0.0, range: 900, rim: 1.2, floor: 860 });
    const lf = life(ctx.dur, { seed: 17, fear: 0.7 }), lfI = life(ctx.dur, { seed: 18, fear: 0.4 });
    const beat = (t) => { const p = (t * 1.3) % 1; return p < 0.12 ? 1 : Math.max(0, 1 - (p - 0.12) * 4); };
    const sh = shots([[0, far.pic, [900, 500, 1.1], [960, 520, 1.5]], [ctx.L(1), mid.pic, [880, 470, 2.0], [880, 450, 2.3]], [ctx.L(2), A.pic, [760, 600, 2.2], [760, 580, 2.0]],
      [ctx.L(2, 0.55), mid.pic, [860, 520, 1.5], [860, 500, 1.7]]], ctx.dur);
    return { pics: [far.pic, mid.pic, A.pic], frame(t) {
      for (const S of [far, mid]) {
        const b = beat(t), calling = t > ctx.L(1) && t < ctx.L(2);
        const r = act(S.pic, S.ibu, lfI(t, { pose: { ...POSE.lamp, armF: [0.3 + 0.5 * b, 1.6 - 0.3 * b] }, face: calling ? { ...K.exprOf('fear'), jaw: 0.3 } : 'wary', headTurn: calling ? -0.15 : 0 }));
        const g = r.grip; S.lamp.b.set({ x: g[0] - S.g[0], y: g[1] - S.g[1] });
        S.pic.moveLight(S.lamp.li, S.lamp.flame[0] + g[0] - S.g[0], S.lamp.flame[1] + g[1] - S.g[1], 1 + 0.08 * noise1(t * 8, 3));
        const f = r.handF(S.tf); S.tray.set({ x: f[0] - S.tf[0], y: f[1] - S.tf[1] });
      }
      const loosen = t > ctx.L(2) ? 0.9 - 0.25 * sm((t - ctx.L(2)) / 2) - 0.1 * Math.max(0, Math.sin(t * 2.6)) : 0.9;
      cur(1, t, loosen);
      A.pic.moveLight(pl, 120, 620, 0.35);
      act(A.pic, man, lf(t, { pose: POSE.recoil, face: { ...K.exprOf('fear'), gaze: [1, 0] }, headTurn: -0.1 }));
      return { views: [sh(t)] };
    } };
  },

  // 16. the wewe bends lower, the hair tightens; he crawls out, parts it with both hands, and answers
  jawab(ctx) {
    let man, ww, cur;
    const A = randu('dark', { tripod: false, front: (pic) => { man = person(pic, BAYU, 640, 860, 380, { phone: false, face: -1, pose: POSE.wary }); cur = curtain(pic, 660, 0, 870, 300, 14, { w: 18 }); ww = wewe(pic, 1000, 870, 560, { face: -1 }); } });
    const pl = A.pic.light({ x: 60, y: 640, z: 60, color: '#ffb060', intensity: 0.5, range: 1000, rim: 1.4, floor: 860 });
    const lf = life(ctx.dur, { seed: 19, fear: 0.9, rate: 0.7 }), lfW = life(ctx.dur, { seed: 20, rate: 0.12 });
    const sh = shots([[0, A.pic, [820, 420, 1.3], [820, 460, 1.5]], [ctx.L(1), A.pic, [640, 680, 2.0], [580, 660, 2.4]], [ctx.L(2), A.pic, [600, 600, 2.6], [590, 600, 3.0]]], ctx.dur);
    return { pics: [A.pic], frame(t) {
      const low = sm(t / ctx.L(0, 0.9)), out = sm((t - ctx.L(1)) / (ctx.L(2) - ctx.L(1)));
      K.poseHuman(ww, mixPose(POSE.bend, POSE.bendLow, low * (1 - 0.6 * out)), lfW(t, { face: { ...K.exprOf(out > 0.5 ? 'angry' : 'smile'), lid: 0.1 } }));
      weweHair(ww);
      cur(1, t, (0.95 - 0.7 * out) * (1 - 0.2 * low));
      const pose = t < ctx.L(1) ? POSE.recoil : t < ctx.L(2) ? POSE.crawl : POSE.call;
      act(A.pic, man, lf(t, { pose, hip: t >= ctx.L(1) && t < ctx.L(2) ? [0, 2.4] : [0, 0], face: t < ctx.L(2) ? 'fear' : { ...K.exprOf('terror'), jaw: 0.35 } }));
      A.pic.moveLight(pl, 60, 640, 1 + 0.1 * noise1(t * 8, 4));
      return { views: [sh(t)] };
    } };
  },

  // 17. the tampah stops; the lamp rises to his face; the hair is drawn up into the branch
  pelita(ctx) {
    let man, cur;
    const A = randu('dark', { tripod: false, front: (pic) => { man = person(pic, BAYU, 760, 860, 380, { phone: false, face: -1, pose: POSE.wary }); cur = curtain(pic, 800, 0, 870, 300, 14, { w: 18 }); } });
    const pl = A.pic.light({ x: 600, y: 560, z: 50, color: '#ffb060', intensity: 1.0, range: 700, rim: 1.4, bloom: 30, floor: 860 });
    A.pic.shape({ points: SH.blob(596, 560, 6, 11, { seed: 3, n: 7 }), color: '#ffd27a', emissive: 1.3, shade: null, round: 0, strokes: false, texture: null, edge: { soft: 4 }, receive: 0 });
    const lf = life(ctx.dur, { seed: 21, rate: 0.5 });
    return { pics: [A.pic], frame(t) {
      const up = sm((t - ctx.L(0, 0.3)) / (ctx.dur * 0.6));
      cur(1 - up, t, 0.4 * (1 - up));
      const r = act(A.pic, man, lf(t, { pose: { ...POSE.stand, neck: 0.4, head: 0.2 }, face: { ...K.exprOf('sad'), lid: -0.3, gaze: [1, 0.2] } }));
      A.pic.moveLight(pl, 600, 560 - 40 * sm(t / 2), 1.2 + 0.1 * noise1(t * 8, 5));
      const h = headOf(man, r);
      return { views: [{ pic: A.pic, cam: { x: h[0] - 60, y: h[1] - 20 - 120 * up, zoom: 3.0 - 1.2 * up } }] };
    } };
  },

  // 18. morning: the recording on the laptop: he never left the frame; two pale hands over his eyes
  rekaman(ctx) {
    let man;
    const Rp = randu('night', { tripod: false, inside: (pic, B) => {
      man = person(pic, BAYU, 780, 840, 360, { phone: true, face: -1, pose: POSE.wary, glow: 0.4 });
    } });
    // the pale hands: two thin shapes on his head bone (they move with him)
    const J = man.J, hb = man.B.head, hu = J.u, c = [J.headBase[0] - 0.3 * hu, J.headBase[1] - 0.55 * hu];
    for (const dy of [-0.08, 0.12]) Rp.pic.shape({ bone: hb, points: SH.leaf(c[0] + 0.9 * hu, c[1] + dy * hu, 1.3 * hu, 0.28 * hu, Math.PI + 0.1), color: '#a8b0a4', shade: { mode: 'soft', at: 0.3, color: '#4a524c' }, round: 0.7, texture: { amount: 0.4 }, strokes: false, edge: { rough: 0.8 }, receive: 0.9 });
    const room = picture('day', { shadows: false });
    wall(room, '#b8a890', 760, { floor: '#8a7a64' });
    box(room, 300, 120, 420, 300, '#e8f0f4', { emissive: 0.35, round: 0.04, receive: 0 });
    const lf = life(ctx.dur, { seed: 22 });
    const LP = [260, 70, 1080, 700], r = [LP[0] + 22, LP[1] + 22, LP[2] - 44, LP[3] - 92];
    return { pics: [Rp.pic, room], frame(t) {
      act(Rp.pic, man, lf(t, { ...SQUAT, pose: { ...POSE.squat, neck: 0.3 }, face: 'calm' }));
      const zoom = 1.5 + 1.2 * sm((t - ctx.L(1)) / 3);
      return { views: [{ pic: room, cam: { x: 800, y: 450, zoom: 1 } }, { pic: Rp.pic, cam: { x: 760, y: 640, zoom }, rect: r }],
        ui: U.laptop(...LP, { p: 0.1 + 0.8 * t / ctx.dur, tc: `0${Math.floor(1 + 8 * t / ctx.dur)}:${String(Math.floor((t * 7) % 60)).padStart(2, '0')} / 10:00` }) };
    } };
  },

  // 19. three months later, the sponsor's office: the phone shakes, "Ibu"; he answers on the first
  // ring; in the tree outside the window, something with long hair climbs back into the branches
  dering(ctx) {
    const pic = picture('day', { vignette: 0.4 });
    wall(pic, '#d8d4cc', 720, { floor: '#a09888' });
    // the window: a city tree and hair in it
    const out = [880, 80, 640, 470];
    pic.shape({ points: [[out[0], out[1]], [out[0] + out[2], out[1]], [out[0] + out[2], out[1] + out[3]], [out[0], out[1] + out[3]]], color: '#bcd2de', shade: null, round: 0, texture: { amount: 0.4 }, strokes: false, edge: { rough: 0 }, receive: 0 });
    box(pic, out[0] + 40, out[1] + 300, 140, 170, '#9aa6ac', { depth: 0.5 }); box(pic, out[0] + 420, out[1] + 240, 180, 230, '#8e9aa0', { depth: 0.5 });
    K.plant(pic, 'spread', out[0] + 330, out[1] + 560, 520, { depth: 0.2, still: true, seed: 4 });
    const cur = curtain(pic, out[0] + 330, out[1] + 120, out[1] + 420, 90, 6, { w: 8 });
    for (const [x, y, w, h] of [[out[0] - 14, out[1] - 14, out[2] + 28, 16], [out[0] - 14, out[1] + out[3], out[2] + 28, 16], [out[0] - 14, out[1], 16, out[3]], [out[0] + out[2] - 2, out[1], 16, out[3]], [out[0] + out[2] / 2 - 6, out[1], 12, out[3]]])
      box(pic, x, y, w, h, '#f2f0ea', {});
    const man = person(pic, BAYU, 520, 860, 470, { phone: true, face: 1, pose: POSE.wary, phoneGlow: 0.3 });
    box(pic, 520, 640, 700, 30, '#5a4434', { cast: true }); box(pic, 560, 670, 24, 200, '#4a3828', {}); box(pic, 1150, 670, 24, 200, '#4a3828', {});
    const lf = life(ctx.dur, { seed: 23 });
    const ring = ctx.L(0, 0.75), pick = ctx.L(1, 0.15);
    const sh = shots([[0, pic, [800, 460, 1.0], [780, 470, 1.15]], [ctx.L(1, 0.4), pic, [out[0] + 330, out[1] + 260, 2.6], [out[0] + 330, out[1] + 220, 3.2]]], ctx.dur);
    return { pics: [pic], frame(t) {
      const up = t > pick;
      act(pic, man, lf(t, { pose: up ? POSE.phone : POSE.sit, hip: up ? [0, 0] : [-1.2, 2.3], face: up ? { ...K.exprOf('calm'), jaw: t > pick + 0.5 ? 0.06 : 0 } : 'calm' }));
      cur(1 - sm((t - ctx.L(1, 0.4)) / 3.5), t, 0.2);
      let ui = '';
      if (t > ring && t < ctx.L(1, 0.4)) ui = U.phone(600, 60, 400, 780, U.incoming('Ibu', { pressed: t > pick - 0.2 }), { dim: true, rot: t < pick ? 2 * Math.sin(t * 60) : 0 });
      return { views: [sh(t)], ui: ui + U.fade(sm((t - (ctx.dur - 1.2)) / 1.2)) };
    } };
  },
};
