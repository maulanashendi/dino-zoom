// Close on Bayu in the hollow at night (scenes 8, 12, 13, 15, 17): one plate, his upper body (kit/upper.js) in the
// dark of the roots, lit by what he holds or by what comes: the phone's glass, or Ibu's pelita from the left. Her hair (kit/rope.js) comes down out of the roots above him, reaches
// his shoulder, wraps him, slackens at each call and is drawn back up (after hair-sheet.js).
//   const D = dekatPlate({ fear, kaget }); D.tick(t, { face, arms: 'phone' | 'down' | 'part', from, armK, phone, glow, pelita, pelitaUp,
//     hair: { reach, wrap, tight, up } })
import { shapes as SH } from '../engine/index.js';
import * as K from '../kit/index.js';
import { picture } from './sets.js';
import { BOY, HER } from './still.js';

const W = 1600, H = 900;
const sm = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const mixP = (a, b, e) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, (a[2] ?? 1) + ((b[2] ?? 1) - (a[2] ?? 1)) * e];
const P = { skin: BOY.paint.skin, skinShade: BOY.paint.skinShade, hair: BOY.paint.hair, hairShade: '#140e16', iris: '#5a3a28', irisDark: '#24140f', lip: '#9a5048',
  shirt: BOY.paint.shirt, shirtShade: BOY.paint.shirtShade };
// arms: holding the phone up to the face; hands down; both hands up parting the hair
const ARMS = {
  phone: { L: { at: [-0.3, 1.7, 1.2], elbow: [-0.5, 1, -0.4], hand: { curl: 0.6, palm: false, up: 1 } }, R: { at: [0.28, 1.62, 1.3], elbow: [0.5, 1, -0.4], hand: { curl: 0.5, palm: false, thumb: 0.6, up: 1 } } },
  down: { L: { at: [-0.7, 2.6, 0.5], elbow: [-0.8, 1.4, 0], hand: { curl: 0.5 } }, R: { at: [0.7, 2.6, 0.5], elbow: [0.8, 1.4, 0], hand: { curl: 0.5 } } },
  part: { L: { at: [-1.2, 0.6, 1.1], elbow: [-0.9, 1.2, 0], hand: { curl: 0.2, spread: 1, palm: true } }, R: { at: [1.2, 0.6, 1.1], elbow: [0.9, 1.2, 0], hand: { curl: 0.2, spread: 1, palm: true } } },
};
const mixArm = (a, b, e) => ({ at: mixP(a.at, b.at, e), elbow: mixP(a.elbow, b.elbow, e), hand: e < 0.5 ? a.hand : b.hand });

export function dekatPlate(o = {}) {
  const pic = picture('maghrib', { shadows: false, scatter: 0.25, airGlow: 0.04, vignette: 0.5 });
  pic.bg = [0.2, 0.22, 0.32]; pic.key = [-0.6, -0.8]; pic.fill = [0.44, 0.52, 0.72, 0.28]; pic.dusk = [0.3, 0.36, 0.56, 0.3];
  // the hollow: bark round him in shade, the opening behind his shoulder paler (the night outside)
  pic.shape({ points: K.rect(-200, -200, W + 200, H + 200, 8), ramp: ['#6a7096', '#585e88', '#484e78'], grade: { color: '#2e3258', from: 200, to: 900 }, shade: null, round: 0, wash: 0.4, texture: { amount: 0.9 }, strokes: false, edge: { rough: 0 }, receive: 0.3 });
  pic.shape({ points: SH.blob(1180, 380, 330, 420, { seed: 4, n: 16, irregular: 0.12 }), ramp: ['#9aa4c0', '#8590b0', '#707ca0'], rampVariety: 0.8, shade: null, round: 0, wash: 0.35, texture: { amount: 0.7 },
    strokes: { flow: 'facet', size: 22, len: 2.4, straight: true }, edge: { rough: 4 }, receive: 0.2 });
  for (const [path, w, ramp] of [[[[-100, 120], [300, 60], [700, 90], [1000, 10]], 110, ['#5a6088', '#484e78', '#383e66']], [[[1500, -60], [1400, 300], [1460, 700], [1620, 980]], 150, ['#646a92', '#50567e', '#3e446c']],
    [[[-120, 700], [200, 640], [420, 760], [500, 1000]], 140, ['#4e5480', '#3e4470', '#30365e']]])
    pic.shape({ points: SH.ribbon(path, (t) => w * (1 - 0.35 * t), { cap: { start: 'flat', end: 'round' } }), ramp, rampVariety: 1, shade: { mode: 'cut', at: 0.15, color: ramp[2] }, round: 0.7,
      texture: { amount: 1.1 }, strokes: { flow: 'facet', size: 22, len: 2.8, straight: true, jitter: 0.12 }, edge: { rough: 3 }, receive: 0.6 });
  const H0 = 230, cx = 720, cy = 360;
  const root = [cx + 120, -60], HO = { root, n: 9, len: 2300, spread: 80, w: 13, seed: 5, paint: { color: '#1e2234', alt: '#2a3048', shade: '#0e1020', light: '#4a5478' } };
  const back = K.hair(pic, HO);
  const up = K.upper(pic, cx, cy, H0, { P, hair: 'short', sleeve: 0.45 });
  // the phone in his right hand, its glass to him: we see its back; its cold light is on his face (what it shows is
  // the tripod's glass, scenes.js onPhone)
  const ph = pic.bone({ parent: up.hand('R'), x: 0, y: H0 * 0.32 });
  pic.shape({ bone: ph, points: K.rrect(-H0 * 0.15, -H0 * 0.28, H0 * 0.15, H0 * 0.28, H0 * 0.05), ramp: ['#4a4e5c', '#2c2e3a', '#1a1b24'], rampVariety: 0.4, shade: { mode: 'cut', at: 0.25 }, round: 0.4,
    texture: { amount: 0.3 }, strokes: false, edge: { rough: 1.2, pool: 0.3 }, receive: 0.5 });
  pic.shape({ bone: ph, points: SH.blob(-H0 * 0.08, -H0 * 0.2, H0 * 0.035, H0 * 0.035, { seed: 9, n: 8 }), color: '#0c0d12', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.4, inner: 2 }, receive: 0 });
  pic.shape({ bone: ph, points: K.rrect(-H0 * 0.155, -H0 * 0.285, H0 * 0.155, -H0 * 0.27, 2), color: '#cfe4ff', emissive: 0.6, shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.6, inner: 2 }, receive: 0 });
  const glowL = pic.light({ x: cx, y: cy + H0, z: 90, color: '#cfe4ff', intensity: 1.1, range: 520, rim: 0.8, bloom: 18, floor: H });
  const pelL = pic.light({ x: 230, y: cy + 120, z: 120, color: '#ffb45c', intensity: 0, range: 1100, rim: 1.4, bloom: 0, floor: H });
  const hr = K.hair(pic, { ...HO, behind: back });
  // the roots over him, which swallow the hair's root
  pic.shape({ points: SH.ribbon([[-80, 40], [500, -10], [1000, -20], [1700, 30]], (t) => 90 - 30 * t, { cap: { start: 'flat', end: 'flat' } }), ramp: ['#4a5076', '#3a3e66', '#2c3058'], rampVariety: 1, shade: null, round: 0.6,
    texture: { amount: 1 }, strokes: { flow: 'facet', size: 22, len: 3, straight: true }, edge: { rough: 3 }, receive: 0.4 });
  const life = K.hidup(null, { seed: 71, t1: 200, fear: o.fear, kaget: o.kaget });
  const shoulder = [cx + 0.78 * H0, cy + 0.8 * H0], body = [cx, cy + 1.2 * H0];
  const tick = (t, c = {}) => {
    const a = c.arms ?? 'phone', b = c.from ?? a, e = c.armK ?? 1;
    up.pose(life.wajah({ ...(c.face ?? {}), L: mixArm(ARMS[b].L, ARMS[a].L, e), R: mixArm(ARMS[b].R, ARMS[a].R, e), body: 0.3 }, t), t);
    const g = c.glow ?? 1, m = up.hand('R').matrix();
    ph.set({ s: c.phone === false ? 0 : 1 });
    pic.moveLight(glowL, m[4] - 20, m[5] - H0 * 0.1, g * (1 + 0.04 * Math.sin(t * 3.1)));
    pic.moveLight(pelL, 230, cy + 160 - (c.pelitaUp ?? 0) * 220, 2 * (c.pelita ?? 0) * (1 + 0.08 * K.M.noise1(t * 7, 3)));
    const h = c.hair ?? {};
    hr.pose((i, s, st) => {
      const r = [root[0] + st.dx, root[1]], hang = K.HAIR.hang(r, t, { sway: 14 })(s, st);
      const reach = K.HAIR.reach(r, [shoulder[0] + st.dx * 0.6, shoulder[1] + st.dx * 0.4], st.L, 1)(s);
      let p = mixP(hang, reach, sm(h.reach ?? 0));
      if (h.wrap) p = mixP(p, K.HAIR.wrap(r, [body[0], body[1] + st.k * 70], 0.97 * H0, 0.5 * H0, st.L, h.wrap, { turns: 1.6, tight: h.tight ?? 1, side: 0.75 })(s), sm(h.wrap * 1.6));
      if (h.up) p = mixP(p, K.HAIR.up((q) => K.HAIR.hang(r, t, { sway: 14 })(q, st), h.up, st.L + 40)(s), sm(h.up * 3));
      return p;
    });
  };
  return { pic, up, tick, W, H, head: [cx, cy] };
}
