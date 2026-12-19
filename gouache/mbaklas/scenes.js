// The 15 scenes of "Yang Suka Rambut Mbak Las" (naskah.md): each builds its plates once and returns frame(t) -> { views, ui };
// the camera is keyed on the narrator's lines (ctx.L(i, f) = fraction f of line i), so a new voice take re-times every shot.
// The places: the corridor of eyang's house (lorongPlate), the kitchen (dapurPlate), close-ups (dekatPlate), the yard with the well
// (terasPlate). Plates that are walked along take a camera from `lorongCam`: the world x of the frame's middle and a zoom.
import * as K from '../kit/index.js';
import { lorongPlate, dapurPlate, dekatPlate, terasPlate } from './plates.js';
import { sm, lerp, W, H } from './look.js';

const { keys } = K.M;
export const fade = (a) => `<div class="fade" style="opacity:${Math.max(0, Math.min(1, a))}"></div>`;
const clamp01 = (u) => Math.max(0, Math.min(1, u));
const ramp = (a, b, t) => clamp01((t - a) / (b - a));
// the camera of a side-on plate: world x of the frame's middle, a zoom, optionally a y
const side = (P, k) => P.st.camera({ x: k.x - W / 2, y: (k.y ?? H / 2) - H / 2, zoom: k.zoom ?? 1 });
const flatCam = (k) => ({ x: W / 2 + (k.x ?? 0), y: H / 2 + (k.y ?? 0), zoom: k.zoom ?? 1 });
const kx = (rows) => keys(rows.map(([t, v, e]) => [t, v, e ?? 'io']));
// a cut: views of whichever shot is up at t
const pick = (shots, t) => { let s = shots[0]; for (const x of shots) if (t >= x.at) s = x; return s; };
const dur = (c) => c.dur;

export const SCENES = {
  // 1. cold open: black, then Ibu's frightened face, a flash of the corridor
  pembuka(ctx) {
    const L = ctx.L, I = dekatPlate({ who: 'ibu', wall: 'ruang', time: 'dingin', lamp: 0.5, lampX: 1300, seed: 1 }), C = lorongPlate({ time: 'dingin', lamp: 0, who: ['las'], lasAt: 2150, baby: true, lasX: (t) => 70 * t });
    const push = kx([[0, { z: 1 }], [ctx.dur, { z: 1.12 }]]);
    return { pics: [I.pic, C.pic], frame(t) {
      const flash = t > L(1, 0.8) && t < L(1, 0.8) + 0.5;
      if (flash) { C.tick(t, { lamp: 0, wangi: 1, door: 0.5 }); return { views: [{ pic: C.pic, cam: side(C, { x: 2450, zoom: 1.05 }) }], ui: '' }; }
      I.tick(t, { yaw: -0.15, face: { ...K.exprOf('held'), gaze: [0.4, 0.2] }, mouth: ramp(L(2, 0.1), L(2, 0.4), t) * 0.4, lamp: 0.9 });
      return { views: [{ pic: I.pic, cam: flatCam({ zoom: push(t).z }) }], ui: fade(1 - t / 3.2) };
    } };
  },

  // 2. the kitchen in the morning; Mbak Las laughs behind her hand; Ibu, heavy with child
  mbaklas(ctx) {
    const L = ctx.L, D = dapurPlate({ time: 'pagi', tied: true }), C = dekatPlate({ who: 'las', tied: true, wall: 'dapur', time: 'pagi', lamp: 1.1, seed: 2 });
    const wide = kx([[0, { x: 440, zoom: 1.0 }], [L(0, 1), { x: 520, zoom: 1.05 }]]);
    const shots = [{ at: 0, k: 'wide' }, { at: L(1, 0), k: 'close' }, { at: L(2, 0), k: 'wide2' }];
    return { pics: [D.pic, C.pic], frame(t) {
      const s = pick(shots, t);
      if (s.k === 'close') { const hand = ramp(L(1, 0.35), L(1, 0.6), t) * (1 - ramp(L(1, 0.85), L(1, 1), t)); C.tick(t, { yaw: -0.2 + 0.1 * ramp(L(1, 0), L(1, 1), t), face: { ...K.exprOf('smile'), gaze: [0.3, 0.6] }, mouth: hand, lamp: 1 });
        return { views: [{ pic: C.pic, cam: flatCam({ zoom: 1 + 0.06 * ramp(L(1, 0), L(1, 1), t) }) }] }; }
      D.tick(t, { chop: 0 });
      return { views: [{ pic: D.pic, cam: side(D, s.k === 'wide' ? wide(t) : { x: 380, zoom: 1.1 }) }], ui: fade(1 - t / 0.6) };
    } };
  },

  // 3. an ordinary house; her kindness; the one rule: hair tied in the kitchen
  kucir(ctx) {
    const L = ctx.L, D = dapurPlate({ time: 'pagi', tied: true }), C = dekatPlate({ who: 'las', tied: true, wall: 'dapur', time: 'pagi', seed: 3 }), B = dekatPlate({ who: 'ibu', wall: 'ruang', time: 'pagi', seed: 4, lampX: 200 });
    const shots = [{ at: 0, k: 'wide' }, { at: L(1, 0.1), k: 'las' }, { at: L(2, 0), k: 'ibu' }, { at: L(3, 0), k: 'wide' }];
    const wide = kx([[0, { x: 600, zoom: 1.0 }], [L(0, 1), { x: 520, zoom: 1.08 }], [L(3, 0), { x: 700, zoom: 1.0 }], [ctx.dur, { x: 560, zoom: 1.12 }]]);
    return { pics: [D.pic, C.pic, B.pic], frame(t) {
      const s = pick(shots, t);
      if (s.k === 'las') { C.tick(t, { yaw: 0.25, face: { ...K.exprOf('calm'), gaze: [0.6, 0.2] }, lamp: 1 }); return { views: [{ pic: C.pic, cam: flatCam({ zoom: 1.03 }) }] }; }
      if (s.k === 'ibu') { B.tick(t, { yaw: -0.15, face: { ...K.exprOf('smile'), gaze: [-0.5, 0.5] }, lamp: 1 }); return { views: [{ pic: B.pic, cam: flatCam({ x: 40 * ramp(L(2, 0), L(2, 1), t), zoom: 1.02 }) }] }; }
      D.tick(t, { chop: 0, lasFace: 'calm' });
      return { views: [{ pic: D.pic, cam: side(D, wide(t)) }] };
    } };
  },

  // 4. the knife on the board, even; her hair down for the first time
  daging(ctx) {
    const L = ctx.L, D = dapurPlate({ time: 'sore', tied: false, ibuAt: -380, ibuX: (t) => 38 * t }), C = dekatPlate({ who: 'las', tied: false, wall: 'dapur', time: 'sore', lock: true, seed: 5 });
    const shots = [{ at: 0, k: 'wide' }, { at: L(1, 0.4), k: 'close' }, { at: L(2, 0), k: 'zoom' }, { at: L(3, 0), k: 'wide' }];
    const wide = kx([[0, { x: 500, zoom: 1.0 }], [L(1, 0.4), { x: 540, zoom: 1.06 }], [L(3, 0), { x: 560, zoom: 1.0 }], [ctx.dur, { x: 500, zoom: 1.1 }]]);
    return { pics: [D.pic, C.pic], frame(t) {
      const s = pick(shots, t);
      if (s.k === 'close') { C.tick(t, { yaw: 0.35, face: { ...K.exprOf('calm'), lid: 0.2, gaze: [0.8, 0.6] }, lamp: 1 }); return { views: [{ pic: C.pic, cam: flatCam({ zoom: 1.02 + 0.05 * ramp(L(1, 0.4), L(2, 0), t) }) }] }; }
      if (s.k === 'zoom') { D.tick(t, { chop: 1 }); return { views: [{ pic: D.pic, cam: side(D, { x: 520 + 20 * ramp(L(2, 0), L(3, 0), t), y: 540 - 0, zoom: 1.7 + 0.25 * ramp(L(2, 0), L(3, 0), t) }) }] }; }
      D.tick(t, { chop: 1 });
      return { views: [{ pic: D.pic, cam: side(D, wide(t)) }] };
    } };
  },

  // 5. a wall with nothing on it, and a woman who smiles at it
  melamun(ctx) {
    const L = ctx.L, P = lorongPlate({ time: 'sore', who: ['las', 'ibu'], lasAt: 1000, ibuAt: 360, ibuX: (t) => 55 * t, lamp: 0 }), C = dekatPlate({ who: 'las', tied: false, wall: 'lorong', time: 'sore', lock: true, seed: 6, lampX: 1300 });
    const shots = [{ at: 0, k: 'wide' }, { at: L(1, 0.5), k: 'close' }];
    return { pics: [P.pic, C.pic], frame(t) {
      const s = pick(shots, t);
      if (s.k === 'close') { C.tick(t, { yaw: -0.3 * (1 - ramp(L(2, 0), L(2, 0.5), t)), face: { ...K.exprOf(t < L(2, 0.2) ? 'smile' : 'calm'), lid: t < L(2, 0.1) ? 0.6 : 0 }, lift: 0.0, lamp: 1 }); return { views: [{ pic: C.pic, cam: flatCam({ zoom: 1.04 }) }] }; }
      P.tick(t, { lasFace: 'smile', las: { headTurn: 0.12 } });
      return { views: [{ pic: P.pic, cam: side(P, { x: 760 + 130 * ramp(0, L(1, 0.5), t), zoom: 1.12 + 0.2 * ramp(0, L(1, 0.5), t) }) }], ui: '' };
    } };
  },

  // 6. "there is someone who likes it": a strand of hair rises with no wind
  disuka(ctx) {
    const L = ctx.L, C = dekatPlate({ who: 'las', tied: false, wall: 'dapur', time: 'sore', lock: true, seed: 7 }), B = dekatPlate({ who: 'ibu', wall: 'ruang', time: 'sore', seed: 8, lampX: 200 });
    const shots = [{ at: 0, k: 'ibu' }, { at: L(1, 0), k: 'las' }, { at: L(2, 0), k: 'ibu' }, { at: L(2, 0.35), k: 'las' }];
    return { pics: [C.pic, B.pic], frame(t) {
      const s = pick(shots, t);
      if (s.k === 'ibu') { B.tick(t, { yaw: 0.12, face: { ...K.exprOf(t < L(2, 0) ? 'wary' : 'fear'), gaze: [0.6, 0] }, lamp: 1 }); return { views: [{ pic: B.pic, cam: flatCam({ zoom: 1.0 + 0.05 * ramp(0, ctx.dur, t) }) }] }; }
      const lift = ramp(L(2, 0.5), L(2, 0.95), t), lau = ramp(L(2, 0.7), L(2, 0.8), t);
      C.tick(t, { yaw: -0.1, face: { ...K.exprOf(t < L(2, 0.4) ? 'calm' : 'smile'), gaze: [0.4, 0.5] }, mouth: lau, lift, lamp: 1 });
      return { views: [{ pic: C.pic, cam: flatCam({ x: -30 * lift, y: 40 * lift, zoom: 1.0 + 0.55 * sm(lift) }) }] };
    } };
  },

  // 7. Pak RT: a glass of water, "just a possession"; the house believes
  pakrt(ctx) {
    const L = ctx.L, P = terasPlate({ time: 'sore', who: ['rt', 'las', 'ibu'], at: { rt: 1180, las: 520, ibu: 280 }, face: { rt: -1, las: 1, ibu: 1 }, to: { rt: (t) => -120 * sm(t / 4) } }), C = dekatPlate({ who: 'rt', wall: 'teras', time: 'sore', seed: 9 }), B = dekatPlate({ who: 'las', tied: true, wall: 'dapur', time: 'malam', lamp: 1.1, seed: 10 });
    const shots = [{ at: 0, k: 'wide' }, { at: L(1, 0), k: 'rt' }, { at: L(2, 0), k: 'las' }];
    return { pics: [P.pic, C.pic, B.pic], frame(t) {
      const s = pick(shots, t);
      if (s.k === 'rt') { C.tick(t, { yaw: 0.2, face: { ...K.exprOf('calm'), gaze: [-0.4, 0.4] }, lamp: 1 }); return { views: [{ pic: C.pic, cam: flatCam({ zoom: 1.02 }) }] }; }
      if (s.k === 'las') { B.tick(t, { yaw: 0.1, face: K.exprOf('calm'), lamp: 1 }); return { views: [{ pic: B.pic, cam: flatCam({ zoom: 1.0 + 0.06 * ramp(L(2, 0), ctx.dur, t) }) }] }; }
      P.tick(t, {});
      return { views: [{ pic: P.pic, cam: side(P, { x: 760 + 120 * ramp(0, L(1, 0), t), zoom: 1.05 }) }], ui: fade(1 - t / 0.6) };
    } };
  },

  // 8. eyang's house: a corridor of photographs, one place empty; "nambah foto ya, Nduk"
  lorong(ctx) {
    const L = ctx.L, T = terasPlate({ time: 'sore', who: ['ibu', 'las'], at: { ibu: 1300, las: 1500 }, face: { ibu: -1, las: -1 }, to: { ibu: (t) => -300 * sm(t / 6), las: (t) => -300 * sm(t / 6) } });
    const P = lorongPlate({ time: 'sore', lamp: 0, who: ['las', 'ibu'], lasAt: 900, ibuAt: 1900, lasX: (t) => 0, tied: false }), C = dekatPlate({ who: 'las', tied: false, wall: 'lorong', time: 'sore', seed: 11, lampX: 1300 });
    const shots = [{ at: 0, k: 'yard' }, { at: L(1, 0), k: 'corr' }, { at: L(2, 0), k: 'foto' }, { at: L(3, 0.1), k: 'sepi' }];
    const gap = P.GAP;
    return { pics: [T.pic, P.pic, C.pic], frame(t) {
      const s = pick(shots, t);
      if (s.k === 'yard') { T.tick(t, {}); return { views: [{ pic: T.pic, cam: side(T, { x: 900 - 80 * ramp(0, L(1, 0), t), zoom: 1.0 }) }], ui: fade(1 - t / 0.6) }; }
      if (s.k === 'sepi') { C.tick(t, { yaw: 0.1, face: { ...K.exprOf('smile'), gaze: [-0.5, 0.2] }, lamp: 1 }); return { views: [{ pic: C.pic, cam: flatCam({ zoom: 1.03 }) }] }; }
      P.tick(t, { lasFace: 'smile' });
      const z = s.k === 'foto' ? 1.2 + 0.5 * ramp(L(2, 0), L(3, 0.1), t) : 1.0 + 0.05 * ramp(L(1, 0), L(2, 0), t);
      return { views: [{ pic: P.pic, cam: side(P, { x: s.k === 'foto' ? lerp(1250, gap, ramp(L(2, 0), L(3, 0.1), t)) : lerp(900, 1250, ramp(L(1, 0), L(2, 0), t)), zoom: z }) }] };
    } };
  },

  // 9. the first day: the baby quiets in her arms; "cocok sekali"
  lahir(ctx) {
    const L = ctx.L, P = lorongPlate({ time: 'sore', lamp: 0.6, who: ['las', 'eyang'], lasAt: 800, eyangAt: 400, baby: true, lasX: (t) => 22 * t, eyangX: (t) => 6 * t });
    return { pics: [P.pic], frame(t) {
      P.tick(t, { lasFace: 'smile', lamp: 0.6 });
      return { views: [{ pic: P.pic, cam: side(P, { x: 900 + 20 * t, zoom: 1.12 }) }], ui: fade(1 - t / 0.6) };
    } };
  },

  // 10. two in the morning: the crying stops too soon; the cradle is empty; she is sitting in the corridor
  malam1(ctx) {
    const L = ctx.L, P = lorongPlate({ time: 'dingin', lamp: 0.0, who: ['las', 'ibu'], lasAt: 1500, ibuAt: 500, baby: true, ibuX: (t) => 190 * sm(ramp(L(1, 0), L(1, 0.5), t)) * 1 + 0 * t, lasX: () => 0 });
    return { pics: [P.pic], frame(t) {
      P.tick(t, { lamp: 0, wangi: ramp(L(2, 0.4), L(2, 1), t) * 0.8, lasFace: 'calm', ibuFace: 'fear' });
      const x = lerp(700, 1350, ramp(L(0, 0.6), L(1, 0.8), t)), z = 1.05 + 0.25 * ramp(L(1, 0.8), L(2, 0.4), t);
      return { views: [{ pic: P.pic, cam: side(P, { x, zoom: z }) }], ui: fade(1 - t / 0.6) };
    } };
  },

  // 11. the second day: the baby screams only at that corner; eyang watches her hair
  hari2(ctx) {
    const L = ctx.L, P = lorongPlate({ time: 'sore', lamp: 0.5, who: ['las', 'eyang'], lasAt: 1700, eyangAt: 1100, baby: true, lasX: (t) => 70 * sm(t / ctx.dur) * 6, eyangX: () => 0 }), C = dekatPlate({ who: 'eyang', wall: 'lorong', time: 'sore', seed: 12, lampX: 1300 });
    const shots = [{ at: 0, k: 'corr' }, { at: L(1, 0), k: 'eyang' }];
    return { pics: [P.pic, C.pic], frame(t) {
      const s = pick(shots, t);
      if (s.k === 'eyang') { C.tick(t, { yaw: -0.3, face: { ...K.exprOf('wary'), gaze: [-0.7, 0.2] }, lamp: 1 }); return { views: [{ pic: C.pic, cam: flatCam({ zoom: 1.02 + 0.05 * ramp(L(1, 0), ctx.dur, t) }) }] }; }
      P.tick(t, { lamp: 0.5, wangi: 0.2 });
      return { views: [{ pic: P.pic, cam: side(P, { x: lerp(1500, 2100, ramp(0, L(0, 1), t)), zoom: 1.1 }) }], ui: fade(1 - t / 0.6) };
    } };
  },

  // 12. the long night: the corridor, the laugh, the small door opening from inside, eyang's rubber band
  malam2(ctx) {
    const L = ctx.L;
    const P = lorongPlate({ time: 'dingin', lamp: 0, who: ['las', 'ibu', 'eyang'], lasAt: 1900, ibuAt: 300, eyangAt: -300, baby: true, tied: false,
      lasX: (t) => 70 * sm(ramp(L(2, 0), L(3, 0.5), t)) * 4 + 12 * ramp(L(3, 0.5), L(7, 0.5), t), ibuX: (t) => 520 * sm(ramp(L(1, 0.2), L(2, 1), t)) + 70 * ramp(L(2, 1), L(6, 1), t), eyangX: (t) => 2000 * sm(ramp(L(8, 0), L(9, 0.4), t)) });
    const C = dekatPlate({ who: 'las', tied: false, wall: 'lorong', time: 'dingin', lock: true, lamp: 0.8, seed: 13, lampX: 1400 }), E = dekatPlate({ who: 'eyang', wall: 'lorong', time: 'dingin', lamp: 0.7, seed: 14, lampX: 1400 }), I = dekatPlate({ who: 'ibu', wall: 'lorong', time: 'dingin', lamp: 0.7, seed: 15, lampX: 1400 });
    const shots = [{ at: 0, k: 'corr' }, { at: L(4, 0), k: 'las' }, { at: L(5, 0.0), k: 'las2' }, { at: L(6, 0.2), k: 'corr' }, { at: L(8, 0.0), k: 'eyang' }, { at: L(9, 0.5), k: 'corr' }, { at: L(10, 0.0), k: 'lasWake' }, { at: L(11, 0.4), k: 'ibu' }];
    const cam = kx([[0, { x: 500, zoom: 1.0 }], [L(1, 0.5), { x: 900, zoom: 1.05 }], [L(2, 0.5), { x: 1700, zoom: 1.15 }], [L(3, 0.5), { x: 2200, zoom: 1.25 }], [L(3, 1), { x: 2380, zoom: 1.55 }], [L(6, 0.2), { x: 2400, zoom: 1.7 }], [L(7, 0.5), { x: 2420, zoom: 2.1 }], [L(8, 0), { x: 2280, zoom: 1.4 }], [L(9, 1), { x: 2000, zoom: 1.2 }], [ctx.dur, { x: 1900, zoom: 1.2 }]]);
    return { pics: [P.pic, C.pic, E.pic, I.pic], frame(t) {
      const s = pick(shots, t), door = sm(ramp(L(6, 0.35), L(6, 0.9), t)) * (1 - sm(ramp(L(9, 0.5), L(9, 0.75), t)));
      const wangi = Math.max(0, ramp(L(2, 0.4), L(3, 0.4), t)) * (1 - ramp(L(9, 0.7), L(10, 0.1), t));
      if (s.k === 'las' || s.k === 'las2') { C.tick(t, { yaw: -0.25, face: { ...K.exprOf('smile'), jaw: 0.45 + 0.2 * Math.sin(t * 14), smile: 1, gaze: [0.9, 0.2] }, lamp: 0.8, lift: 0.5 + 0.2 * Math.sin(t * 1.3), mouth: 0 });
        return { views: [{ pic: C.pic, cam: flatCam({ zoom: 1.02 + 0.1 * ramp(L(4, 0), L(5, 1), t) }) }] }; }
      if (s.k === 'lasWake') { C.tick(t, { yaw: 0.1, face: { ...K.exprOf('wary'), gaze: [0, 0.4] }, lamp: 0.9 }); return { views: [{ pic: C.pic, cam: flatCam({ zoom: 1.0 }) }] }; }
      if (s.k === 'eyang') { E.tick(t, { yaw: 0.1, face: { ...K.exprOf('held'), gaze: [0.6, 0] }, lamp: 0.7 }); return { views: [{ pic: E.pic, cam: flatCam({ zoom: 1.0 + 0.08 * ramp(L(8, 0), L(9, 0.5), t) }) }] }; }
      if (s.k === 'ibu') { I.tick(t, { yaw: -0.1, face: { ...K.exprOf('fear'), gaze: [-0.4, 0.3] }, lamp: 0.7 }); return { views: [{ pic: I.pic, cam: flatCam({ zoom: 1.0 }) }] }; }
      P.tick(t, { lamp: 0, wangi, door, lasFace: 'smile', ibuFace: 'held' });
      const c = cam(t), sh = K.shake ? K.shake(t, L(6, 0.35), { amp: 6, dur: 0.5, hz: 18 }) : { x: 0, y: 0 };
      return { views: [{ pic: P.pic, cam: { ...side(P, c), x: side(P, c).x + (sh.x ?? 0), y: side(P, c).y + (sh.y ?? 0) } }] };
    } };
  },

  // 13. the family decides; she kneels
  pulang(ctx) {
    const L = ctx.L, C = dekatPlate({ who: 'las', tied: true, wall: 'ruang', time: 'pagi', seed: 16, lampX: 200 }), B = dekatPlate({ who: 'ibu', wall: 'ruang', time: 'pagi', seed: 17, lampX: 200, fear: 0.5 });
    const shots = [{ at: 0, k: 'ibu' }, { at: L(1, 0), k: 'las' }, { at: L(2, 0), k: 'ibu' }];
    return { pics: [C.pic, B.pic], frame(t) {
      const s = pick(shots, t);
      if (s.k === 'las') { C.tick(t, { yaw: 0.15, face: { ...K.exprOf('sad'), gaze: [0.2, 0.9] }, lamp: 1 }); return { views: [{ pic: C.pic, cam: flatCam({ y: 60 * ramp(L(1, 0), L(2, 0), t), zoom: 1.0 + 0.1 * ramp(L(1, 0), L(2, 0), t) }) }] }; }
      B.tick(t, { yaw: -0.1, face: { ...K.exprOf(s.k === 'ibu' && t > L(2, 0) ? 'sad' : 'held'), gaze: [0.5, 0.8] }, lamp: 1 }); return { views: [{ pic: B.pic, cam: flatCam({ zoom: 1.0 + 0.05 * ramp(0, L(1, 0), t) }) }], ui: fade(1 - t / 0.6) };
    } };
  },

  // 14. Mbah Rebo: not a possession, something that likes her; the well; the knot
  mbahrebo(ctx) {
    const L = ctx.L, P = terasPlate({ time: 'pagi', who: ['las', 'eyang', 'rebo'], at: { las: 620, eyang: 1020, rebo: 2500 }, face: { las: 1, eyang: -1, rebo: -1 }, to: { rebo: (t) => -820 * sm(ramp(0, L(1, 0), t)), las: (t) => -520 * sm(ramp(L(9, 0.5), ctx.dur - 1, t)) } });
    const R = dekatPlate({ who: 'rebo', wall: 'teras', time: 'pagi', seed: 18 }), E = dekatPlate({ who: 'eyang', wall: 'teras', time: 'pagi', seed: 19 }), I = dekatPlate({ who: 'ibu', wall: 'ruang', time: 'pagi', seed: 20, lampX: 200 }), C = dekatPlate({ who: 'las', tied: true, wall: 'teras', time: 'pagi', seed: 21 });
    const T2 = terasPlate({ time: 'pagi', who: [] });
    const shots = [{ at: 0, k: 'yard' }, { at: L(1, 0), k: 'las' }, { at: L(1, 0.5), k: 'rebo' }, { at: L(3, 0), k: 'rebo' }, { at: L(5, 0), k: 'eyang' }, { at: L(6, 0), k: 'well' }, { at: L(7, 0), k: 'las' }, { at: L(8, 0), k: 'ibu' }, { at: L(9, 0), k: 'ibu' }, { at: L(10, 0), k: 'yard' }];
    return { pics: [P.pic, R.pic, E.pic, I.pic, C.pic, T2.pic], frame(t) {
      const s = pick(shots, t);
      if (s.k === 'las') { C.tick(t, { yaw: 0.1, face: { ...K.exprOf('sad'), gaze: [0.3, 0.7] }, lamp: 0.9 }); return { views: [{ pic: C.pic, cam: flatCam({ zoom: 1.02 }) }] }; }
      if (s.k === 'rebo') { R.tick(t, { yaw: -0.15, face: { ...K.exprOf('calm'), gaze: [-0.3, 0.2] }, lamp: 0.9 }); return { views: [{ pic: R.pic, cam: flatCam({ zoom: 1.0 + 0.06 * ramp(L(1, 0.5), L(5, 0), t) }) }] }; }
      if (s.k === 'eyang') { E.tick(t, { yaw: 0.15, face: { ...K.exprOf('sad'), gaze: [0.4, 0.6] }, lamp: 0.9 }); return { views: [{ pic: E.pic, cam: flatCam({ zoom: 1.0 + 0.06 * ramp(L(5, 0), L(6, 0), t) }) }] }; }
      if (s.k === 'ibu') { I.tick(t, { yaw: 0.2, face: { ...K.exprOf(t > L(9, 0) ? 'sad' : 'wary'), gaze: [0.7, 0.5] }, lamp: 1 }); return { views: [{ pic: I.pic, cam: flatCam({ zoom: 1.0 + 0.1 * ramp(L(8, 0), L(10, 0), t) }) }] }; }
      if (s.k === 'well') { T2.tick(t, {}); return { views: [{ pic: T2.pic, cam: side(T2, { x: lerp(1000, 1330, ramp(L(6, 0), L(7, 0), t)), y: 560, zoom: 1.25 }) }] }; }
      P.tick(t, {});
      return { views: [{ pic: P.pic, cam: side(P, { x: t < L(1, 0) ? 1150 - 150 * ramp(0, L(1, 0), t) : 800 + 40 * ramp(L(10, 0), ctx.dur, t), zoom: 1.05 }) }], ui: fade(1 - t / 0.6) };
    } };
  },

  // 15. what is left: an empty place on the wall; the smell of jasmine
  residu(ctx) {
    const L = ctx.L, P = lorongPlate({ time: 'dingin', lamp: 0.3, who: [] });
    return { pics: [P.pic], frame(t) {
      P.tick(t, { lamp: 0.35, wangi: ramp(L(2, 0), L(2, 1), t) });
      return { views: [{ pic: P.pic, cam: side(P, { x: lerp(1000, P.GAP, ramp(0, L(1, 0.5), t)), zoom: 1.0 + 0.55 * ramp(0, ctx.dur - 1, t) }) }], ui: fade(ramp(ctx.dur - 2.5, ctx.dur, t) + (1 - t / 0.6)) };
    } };
  },
};
