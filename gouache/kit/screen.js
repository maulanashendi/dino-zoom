// Screens (owner, 2026-12-18): a phone or a laptop painted in the picture, whose glass is a window
// onto another picture (the live feed, the next scene), with what the app shows painted on top
// (LIVE, the viewers, the chat). Screens are paint, never HTML over the picture (../CLAUDE.md "The look").
//   const scr = K.screen(pic, { at: [x, y], w, kind: 'phone' | 'laptop', bone, aspect, body, glass, seed })
//     w: the glass's width in picture px where it stands; aspect: glass width / height (16 / 9)
//   scr.live({ name, chat })   paints the live overlay -> { set({ viewers, scroll, show }) } per frame
//   scr.note({ color, icon })  a notification banner -> { set(k) } (k 0..1: drops in from the top)
//   scr.glitch(k)              bands of a broken feed over the glass (k 0..1, per frame; 0 = none)
//   scr.nest(view, fit)        -> { s, h }: an inner picture laid in the glass (its 1600 x 900 frame
//                              across `fit` of the glass's width) for this outer view; K.nest applies it
//   scr.covers(view)           true once the glass holds the whole frame: show the inner alone
//   K.dive(scr, t, [t0, t1], cam, o) -> the outer camera pushed into the glass: centred and zoomed
//                              until the inner frame is the frame (s = 1, h = 0 at t1), one ease
// The whole screen is built at a size where the glass is 1000 wide and scaled down by its bone, so
// its edges are a few px wide when it fills the frame (../CLAUDE.md lesson 69).
import { shapes as SH } from '../engine/index.js';
import { rng } from '../engine/hash.js';
import { letters } from './letters.js';

const U = 1000;                                       // the glass's width in build units
const FW = 1600, FH = 900;                            // the frame at zoom 1 (picture px)
const clamp = (u) => Math.max(0, Math.min(1, u));
const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
// a rounded rectangle with points along its edges (four points would be splined into an oval)
export function rrect(x0, y0, x1, y1, r, n = 5) {
  const p = [], c = [[x1 - r, y0 + r, -Math.PI / 2], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, Math.PI / 2], [x0 + r, y0 + r, Math.PI]];
  for (const [cx, cy, a0] of c) for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return p;
}
const flat = (color, o = {}) => ({ color, shade: null, round: 0, texture: null, strokes: false, edge: { rough: 1.2, inner: 4 }, receive: 0, emissive: 0.1, ...o });

export function screen(pic, o = {}) {
  const kind = o.kind ?? 'phone', aspect = o.aspect ?? 16 / 9, gw = U / 2, gh = U / aspect / 2, R = rng(pic.seed, 'screen', o.seed ?? 1);
  const bone = pic.bone({ x: o.at?.[0] ?? 0, y: o.at?.[1] ?? 0, parent: o.bone, s: (o.w ?? 60) / U, rot: o.rot ?? 0 });
  const body = o.body ?? ['#4a4e5c', '#2c2e3a', '#1a1b24'], bz = kind === 'laptop' ? 34 : 46;
  // the body: a dark slab with a lit edge on the key side; a laptop has its base below the screen
  if (kind === 'laptop') pic.shape({ bone, points: [[-gw - 120, gh + bz + 10], [gw + 120, gh + bz + 10], [gw + 210, gh + bz + 150], [-gw - 210, gh + bz + 150]].flatMap((p, i, a) => { const q = a[(i + 1) % 4]; return [0, 1, 2, 3].map((j) => [p[0] + (q[0] - p[0]) * j / 4, p[1] + (q[1] - p[1]) * j / 4]); }),
    ramp: body, rampVariety: 0.4, shade: { mode: 'cut', at: 0.2 }, round: 0.3, texture: { amount: 0.3 }, strokes: false, edge: { rough: 2, inner: 8 }, receive: 0.4 });
  pic.shape({ bone, points: rrect(-gw - bz, -gh - bz, gw + bz, gh + bz, kind === 'laptop' ? 26 : 96), ramp: body, rampVariety: 0.4, shade: { mode: 'cut', at: 0.25 }, round: 0.4, texture: { amount: 0.3 },
    strokes: false, edge: { rough: 2, pool: 0.3, inner: 10 }, receive: 0.4, cast: !!o.cast });
  // the glass: a portal (the inner picture shows through it); its own paint when there is none
  const id = pic.shape({ bone, points: rrect(-gw, -gh, gw, gh, kind === 'laptop' ? 8 : 52, 6), color: o.glass ?? '#dcecff', shade: null, round: 0, texture: { amount: 0.4 }, strokes: false,
    edge: { rough: 1.2, pool: 0.4, inner: 14 }, receive: 0, emissive: 0.35, portal: { rim: 5 } });
  if (kind === 'phone') pic.shape({ bone, points: SH.blob(-gw - bz * 0.5, 0, 9, 9, { seed: 3, n: 8 }), ...flat('#0c0d12', { emissive: 0 }) });   // the front camera, in the bezel

  // the matrix of the glass in picture coords: centre, and px per build unit
  const place = () => { const m = bone.matrix(); return { c: [m[4], m[5]], k: Math.hypot(m[0], m[1]) }; };
  const scr = { bone, id, glass: [gw * 2, gh * 2],
    center: () => place().c,
    // an inner frame (FW x FH) across `fit` of the glass's width, centred in it, for the outer view v
    nest(v, fit = o.fit ?? 0.8) {
      const { c, k } = place(), z = v.zoom ?? 1;
      return { s: fit * U * k * z / FW, h: [(c[0] - v.x) * z, (c[1] - v.y) * z] };
    },
    covers(v) {
      const { c, k } = place(), z = v.zoom ?? 1, r = (kind === 'laptop' ? 8 : 52) * k * z;
      const hx = gw * k * z - r * 0.3, hy = gh * k * z - r * 0.3, dx = Math.abs((c[0] - v.x) * z), dy = Math.abs((c[1] - v.y) * z);
      return dx + FW / 2 <= hx && dy + FH / 2 <= hy;
    },
  };

  // ---- the live overlay: LIVE, an eye and the viewers, the account, the chat at the bottom left
  scr.live = (q = {}) => {
    const ov = pic.bone({ parent: bone }), RED = '#e0352c', WHITE = '#fbf6ee';
    const badge = pic.bone({ parent: ov, x: -gw + 40, y: -gh + 36 });
    pic.shape({ bone: badge, points: rrect(0, 0, 132, 58, 10, 2), ...flat(RED, { emissive: 0.25 }) });
    letters(pic, 'LIVE', 16, 47, 38, { bone: badge, color: WHITE, w: 6.5 });
    // the viewers: an eye, then digit wheels (every digit painted in every place, shown by scale)
    const cnt = pic.bone({ parent: ov, x: -gw + 196, y: -gh + 36 });
    pic.shape({ bone: cnt, points: rrect(0, 0, 252, 58, 10, 2), ...flat("#1c1c26", { emissive: 0.05 }) });
    pic.shape({ bone: cnt, points: [[14, 29], [32, 15], [50, 29], [32, 43]].flatMap((p, i, a) => { const n = a[(i + 1) % 4]; return [p, [(p[0] + n[0]) / 2 + (i < 2 ? 0 : 0), (p[1] + n[1]) / 2 + (i % 2 ? 3 : -3)]]; }), ...flat('#d8d6dc') });
    pic.shape({ bone: cnt, points: SH.blob(32, 29, 6, 6, { seed: 2, n: 8 }), ...flat('#1c1c26') });
    const slots = [], SZ = 36, ADV = 25;
    for (let p = 0; p < 6; p++) {                      // places from the left: d d . d d d (up to 99.999)
      const x = 64 + [0, ADV, 2 * ADV - 4, 2 * ADV + 8, 3 * ADV + 8, 4 * ADV + 8][p];   // the dot is narrow
      if (p === 2) { const dot = pic.bone({ parent: cnt, x, y: 0 }); letters(pic, '.', -4, 47, SZ, { bone: dot, color: WHITE, w: 5.5 }); slots.push({ dot }); continue; }
      const ds = []; for (let d = 0; d < 10; d++) { const b = pic.bone({ parent: cnt, x, y: 0, s: 0 }); letters(pic, String(d), 0, 47, SZ, { bone: b, color: WHITE, w: 5.5 }); ds.push(b); }
      slots.push({ ds });
    }
    // the account: a round picture and a name bar
    const acct = pic.bone({ parent: ov, x: -gw + 40, y: -gh + 124 });
    pic.shape({ bone: acct, points: SH.blob(26, 26, 26, 26, { seed: 5, n: 10 }), ...flat('#d8402c') });
    pic.shape({ bone: acct, points: rrect(64, 12, 250, 40, 13, 2), ...flat('#f4efe6', { emissive: 0.15 }) });
    // the chat: rows of an avatar, a name and a message, risen from the bottom and folded away at the top
    const rows = [], NR = q.rows ?? 7, RH = 62, top = gh * 0.05, bottom = gh - 40;
    for (let i = 0; i < NR; i++) {
      const b = pic.bone({ parent: ov, x: -gw + 40, y: bottom }), hot = (q.hot ?? []).includes(i);
      pic.shape({ bone: b, points: SH.blob(18, -18, 17, 17, { seed: 10 + i, n: 9 }), ...flat(['#e8b04a', '#7ab0d8', '#9ad07a', '#d87aa8', '#c8c0b0'][i % 5]) });
      pic.shape({ bone: b, points: rrect(48, -34, 48 + R.range(70, 120), -14, 10, 2), ...flat(hot ? '#ffd27a' : '#f0e8dc', { emissive: 0.2 }) });
      pic.shape({ bone: b, points: rrect(48, -10, 48 + R.range(140, 330), 8, 9, 2), ...flat(hot ? '#ffb0a0' : '#d0ccd4', { emissive: 0.15 }) });
      rows.push(b);
    }
    return {
      bone: ov,
      // viewers: a number; scroll: how many messages have come (fractional: the newest is rising in);
      // show: 0..1 the whole overlay (it folds to its corners as the camera dives in)
      set({ viewers = 0, scroll = 0, show = 1 } = {}) {
        const v = Math.max(0, Math.min(99999, Math.round(viewers))), digits = String(v).padStart(5, ' ');
        // places 0,1 = ten-thousands, thousands; 3,4,5 = hundreds, tens, ones
        const ch = [digits[0], digits[1], null, digits[2], digits[3], digits[4]];
        slots.forEach((sl, p) => {
          if (sl.dot) { sl.dot.set({ s: v >= 1000 ? 1 : 0 }); return; }
          sl.ds.forEach((b, d) => b.set({ s: ch[p] === String(d) ? 1 : 0 }));
        });
        const f = scroll - Math.floor(scroll), rise = ease(f / 0.4);
        // row i carries messages m = i, i + NR, ...; j = how many came after its message (0 = the newest)
        const last = Math.floor(scroll);
        rows.forEach((b, i) => {
          const j = (((last - i) % NR) + NR) % NR, here = last - j >= 0, y = bottom - (j - 1 + rise) * RH;
          const k = j === 0 ? rise : clamp((y - top) / RH);
          b.set({ y: Math.min(y, bottom), sy: here ? k : 0, sx: here ? 1 : 0 });
        });
        const k = ease(show);
        ov.set({ s: k });
      },
    };
  };

  // ---- a notification that drops in from the glass's top: an app icon, a title and two lines (the words are the narrator's)
  scr.note = (q = {}) => {
    const nb = pic.bone({ parent: bone, x: 0, y: -gh + 30, sy: 0 });
    pic.shape({ bone: nb, points: rrect(-gw + 30, 0, gw - 30, 150, 26, 3), ...flat(q.color ?? '#f6f2ea', { emissive: 0.3 }) });
    pic.shape({ bone: nb, points: rrect(-gw + 56, 30, -gw + 140, 114, 18, 2), ...flat(q.icon ?? '#e8a23a') });
    pic.shape({ bone: nb, points: [[-gw + 70, 48], [-gw + 98, 74], [-gw + 126, 48]].flatMap((p, i, a) => i < 2 ? [p, [(p[0] + a[i + 1][0]) / 2, (p[1] + a[i + 1][1]) / 2 + 2]] : [p]).concat([[-gw + 126, 100], [-gw + 70, 100]]), ...flat('#fbf4e4') });
    for (const [y, w, c] of [[44, 220, '#2a2430'], [78, 520, '#7a7480'], [104, 380, '#9a96a0']]) pic.shape({ bone: nb, points: rrect(-gw + 170, y, -gw + 170 + w, y + 16, 8, 2), ...flat(c) });
    return { set(k) { const e = ease(k); nb.set({ sy: e, y: -gh + 30 - 60 * (1 - e) }); } };
  };

  // ---- a broken feed: bands across the glass that jump on twos
  const bands = [];
  for (let i = 0; i < 6; i++) {
    const b = pic.bone({ parent: bone, x: 0, y: 0, sy: 0 });
    pic.shape({ bone: b, points: rrect(-gw, -14, gw, 14, 3, 2), ...flat(['#dfe8f0', '#30343e', '#a8c4d8', '#16181e', '#e8d0d8', '#5a6070'][i], { emissive: 0.3 }) });
    bands.push(b);
  }
  scr.glitch = (k, t = 0) => {
    const f = Math.floor(t * 12);
    bands.forEach((b, i) => {
      const r = Math.sin(f * 12.9898 + i * 78.233) * 43758.5453, u = r - Math.floor(r), on = k > 0 && u < 0.35 + 0.6 * k;
      b.set({ y: -gh + (u * 2.3 % 1) * 2 * gh, sy: on ? (0.4 + 3 * u) * k : 0, x: (u - 0.5) * 60 * k });
    });
  };
  scr.glitch(0);
  return scr;
}

// The outer camera pushed into a screen's glass: from the scene's camera at t0 to the one that makes
// the inner frame the frame at t1 (zoom on a log scale, the glass's centre slides to the middle on
// screen), one ease that starts and lands at rest. Read the glass after the scene's st.camera().
export function dive(scr, t, span, cam, o = {}) {
  const [t0, t1] = span, k = ease((t - t0) / (t1 - t0));
  if (k <= 0) return cam;
  const fit = o.fit ?? 0.8, c = scr.center(), n = scr.nest({ ...cam, zoom: 1 }, fit);   // s at zoom 1
  const z1 = 1 / n.s, z = Math.exp(Math.log(cam.zoom ?? 1) * (1 - k) + Math.log(z1) * k);
  const off = [(c[0] - cam.x) * (cam.zoom ?? 1) * (1 - k), (c[1] - cam.y) * (cam.zoom ?? 1) * (1 - k)];
  return { ...cam, zoom: z, x: c[0] - off[0] / z, y: c[1] - off[1] / z };
}
