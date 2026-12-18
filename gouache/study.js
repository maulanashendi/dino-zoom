// The study: a pomegranate still life, the dry run of the paint handling learned from the owner's
// references (2026-12-18): forms built from facets of a value ramp, a loose wash behind them with
// the paper left bare round it, flat coloured cast shadows, opaque highlight dabs put on last.
import { Picture, shapes as SH } from './engine/index.js';
import { rng } from './engine/hash.js';
import * as K from './kit/index.js';

export const W = 1600, H = 900;
const RED = ['#f7c6cc', '#ea6f82', '#d2304a', '#b01a3a', '#801238', '#4c0f3c'];
const ARIL = ['#f29ab0', '#cf3560', '#a01e54', '#6a1650', '#3e1244'];
const PITH = ['#fbf0c4', '#f3dc9c', '#e4bd80', '#c9906c'];

export function study(o = {}) {
  const pic = new Picture({ seed: 11, bg: '#f3eee1', haze: '#f3eee1', hazeAmt: 0, key: [-0.55, -0.8], bloom: 0, paper: 0.8, shadows: false, vignette: 0,
    fill: { color: '#ffffff', amount: 0 }, boil: o.boil ?? 0 });
  const R = rng(pic.seed, 'study');
  const facet = (size, more = {}) => ({ flow: 'facet', size, contrast: 1, density: 1.1, ...more });
  // 1. the wash: yellow above, green below, wet into each other, the sheet bare round them
  const washShape = (pts, color, drift, wash, soft = 1) => pic.shape({ points: pts, color, shade: null, round: 0, wash, drift: { color: drift, amount: 0.6 }, texture: { amount: 0.7, angle: 0.1 }, strokes: false,
    wobble: 5, edge: { rough: soft > 2 ? 2 : 7, pool: 0.9, soft, inner: 14 }, receive: 0 });
  const loose = (x0, y0, x1, y1, n, amp, seed) => { const P = [], Q = rng(seed, 'loose');
    for (let i = 0; i < n; i++) P.push([x0 + (x1 - x0) * i / n + Q.signed(amp), y0 + Q.signed(amp)]);
    for (let i = 0; i < n / 2; i++) P.push([x1 + Q.signed(amp), y0 + (y1 - y0) * i / (n / 2) + Q.signed(amp)]);
    for (let i = 0; i < n; i++) P.push([x1 - (x1 - x0) * i / n + Q.signed(amp), y1 + Q.signed(amp)]);
    for (let i = 0; i < n / 2; i++) P.push([x0 + Q.signed(amp), y1 - (y1 - y0) * i / (n / 2) + Q.signed(amp)]);
    return P; };
  washShape(loose(110, 70, 1500, 560, 10, 26, 1), '#f1e284', '#dfe690', 0.75);
  washShape(loose(100, 400, 1510, 835, 10, 30, 2), '#bfe08e', '#9fd6a0', 0.7, 16);
  // 2. cast shadows: flat violet shapes, painted before the fruit
  const shadow = (cx, cy, rx, ry, seed) => pic.shape({ points: SH.blob(cx, cy, rx, ry, { seed, n: 12, irregular: 0.12 }), ramp: ['#b9b2e4', '#9a90d2', '#7f74bc'], rampVariety: 1.2, shade: null, round: 0,
    wash: 0.25, texture: { amount: 0.8, angle: 0.05 }, strokes: facet(34, { straight: true, len: 2.6, jitter: 0.12 }), edge: { rough: 3, pool: 0.5 }, receive: 0 });
  shadow(760, 705, 330, 62, 3); shadow(1150, 742, 290, 50, 4); shadow(380, 770, 220, 40, 5);
  // 3. the whole fruit: facets of the red ramp, then the crown
  const fruit = (cx, cy, rx, ry, seed, size, more = {}) => pic.shape({ points: SH.blob(cx, cy, rx, ry, { seed, n: 14, irregular: 0.05 }), ramp: RED, rampVariety: 0.95, shade: { mode: 'cut', at: -0.05 }, round: 1,
    texture: { amount: 0.7 }, strokes: facet(size), drift: { color: '#e8642c', amount: 0.45 }, edge: { rough: 2.2, pool: 0.5 }, line: { width: 2, color: '#5a1038' }, receive: 0, ...more });
  // the crown behind the body: pointed sepals, paler inside
  const crown = [650, 214];
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.42 + R.signed(0.06), l = R.range(96, 128), w = 30;
    const tip = [crown[0] + Math.cos(a) * l, crown[1] + Math.sin(a) * l], n = [-Math.sin(a) * w, Math.cos(a) * w], mid = [crown[0] + Math.cos(a) * l * 0.45, crown[1] + Math.sin(a) * l * 0.45];
    pic.shape({ points: [[crown[0] + n[0] * 0.6, crown[1] + 26 + n[1] * 0.6], [mid[0] + n[0], mid[1] + n[1]], tip, [mid[0] - n[0], mid[1] - n[1]], [crown[0] - n[0] * 0.6, crown[1] + 26 - n[1] * 0.6]],
      ramp: i % 2 ? ['#f6b0b8', '#e2566c', '#b82244'] : ['#f9d0c8', '#ee8a8a', '#cc3a52'], rampVariety: 0.7, shade: { mode: 'cut', at: 0 }, round: 0.6, texture: { amount: 0.6 },
      strokes: facet(11, { straight: true }), edge: { rough: 1.4 }, line: { width: 1.6, color: '#7a1638' }, receive: 0 });
  }
  pic.shape({ points: SH.blob(crown[0], crown[1] + 6, 30, 16, { seed: 8, n: 9, irregular: 0.2 }), ramp: ['#f4e08a', '#caa24c', '#7a5a30'], rampVariety: 1.2, shade: { mode: 'cut', at: 0 }, round: 0.4,
    texture: { amount: 1 }, strokes: facet(7), edge: { rough: 1.6 }, receive: 0 });
  fruit(650, 470, 262, 250, 21, 46);
  // 4. the wedge lying in front, left
  fruit(360, 668, 205, 120, 22, 36, { shade: { mode: 'cut', at: -0.15 } });
  // 5. the cut half: rind, pith, chambers of arils
  const hc = [1120, 520], hr = 232;
  fruit(hc[0], hc[1], hr, hr * 0.97, 23, 30, { ramp: RED.slice(1), shade: { mode: 'cut', at: 0.1 } });
  pic.shape({ points: SH.blob(hc[0], hc[1], hr - 20, hr * 0.97 - 20, { seed: 24, n: 14, irregular: 0.04 }), ramp: PITH, rampVariety: 1.0, shade: { mode: 'cut', at: 0.05 }, round: 0.5,
    texture: { amount: 0.8 }, strokes: facet(22), edge: { rough: 2 }, receive: 0 });
  const chambers = 7, a0 = 0.3;
  for (let c = 0; c < chambers; c++) {                             // each chamber: a dark bed, then its arils
    const a = a0 + c / chambers * Math.PI * 2, da = Math.PI * 2 / chambers, bed = [[hc[0] + Math.cos(a + da / 2) * 30, hc[1] + Math.sin(a + da / 2) * 30]];
    for (let j = 0; j <= 6; j++) { const aa = a + 0.11 + (da - 0.22) * j / 6; bed.push([hc[0] + Math.cos(aa) * (hr - 44), hc[1] + Math.sin(aa) * (hr - 44) * 0.97]); }
    pic.shape({ points: bed, ramp: ['#8a2050', '#5c1648', '#3a1040'], rampVariety: 1.2, shade: { mode: 'cut', at: 0 }, round: 0.3, texture: { amount: 0.8 }, strokes: facet(15), edge: { rough: 2 }, receive: 0 });
    for (let ring = 0; ring < 4; ring++) {
      const rr = (hr - 66) * (0.34 + 0.2 * ring), n = 1 + ring;
      for (let j = 0; j < n; j++) {
        const aa = a + da * (0.2 + 0.6 * (n === 1 ? 0.5 : j / (n - 1))) + R.signed(0.03), x = hc[0] + Math.cos(aa) * rr + R.signed(4), y = hc[1] + Math.sin(aa) * rr * 0.97 + R.signed(4), r = R.range(15, 20);
        pic.shape({ points: SH.blob(x, y, r, r * R.range(0.8, 1), { seed: c * 40 + ring * 7 + j, n: 8, irregular: 0.12 }), ramp: ARIL, rampVariety: 0.9, shade: { mode: 'cut', at: -0.05 }, round: 1,
          texture: { amount: 0.4 }, strokes: facet(8), edge: { rough: 1, pool: 0.6 }, receive: 0 });
        pic.shape({ points: SH.blob(x - r * 0.28, y - r * 0.32, r * 0.26, r * 0.2, { seed: j, n: 6 }), color: '#fff3ee', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.6, inner: 2 }, receive: 0 });
      }
    }
  }
  pic.shape({ points: SH.blob(hc[0], hc[1], 24, 22, { seed: 30, n: 8, irregular: 0.2 }), ramp: PITH.slice(0, 3), shade: { mode: 'cut', at: 0 }, round: 0.4, texture: { amount: 0.7 }, strokes: facet(9), edge: { rough: 1.5 }, receive: 0 });
  // 6. highlights: opaque pale paint, put on last in a few square touches
  const dab = (x, y, w, h, a, color = '#fde4e6') => { const c = Math.cos(a), s = Math.sin(a), q = (u, v) => [x + u * c - v * s, y + u * s + v * c];
    pic.shape({ points: [q(-w, -h), q(0, -h * 1.1), q(w, -h), q(w * 1.05, 0), q(w, h), q(0, h * 1.1), q(-w, h), q(-w * 1.05, 0)], color, shade: null, round: 0, texture: { amount: 1.3 }, strokes: false,
      wobble: 2.5, edge: { rough: 3, pool: 0 }, receive: 0 }); };
  dab(540, 350, 36, 22, -0.5); dab(600, 300, 22, 14, -0.3, '#fff6f4'); dab(505, 420, 16, 26, -0.2, '#fbd3d8'); dab(760, 330, 14, 20, 0.5, '#f7c0c8');
  dab(290, 620, 30, 12, -0.25); dab(1000, 360, 20, 9, -0.7, '#fbd3d8');
  // 7. loose arils on the table
  for (const [x, y] of [[850, 790], [905, 812], [1385, 760], [640, 815]]) {
    pic.shape({ points: SH.blob(x + 10, y + 12, 22, 8, { seed: x, n: 7 }), color: '#8a80c4', shade: null, round: 0, wash: 0.2, texture: { amount: 0.6 }, strokes: false, edge: { rough: 1.5 }, receive: 0 });
    pic.shape({ points: SH.blob(x, y, 17, 14, { seed: y, n: 8, irregular: 0.12 }), ramp: ARIL, rampVariety: 0.9, shade: { mode: 'cut', at: -0.05 }, round: 1, texture: { amount: 0.4 }, strokes: facet(8), edge: { rough: 1 }, receive: 0 });
    pic.shape({ points: SH.blob(x - 5, y - 5, 4.5, 3.5, { seed: 2, n: 6 }), color: '#fff3ee', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.6, inner: 2 }, receive: 0 });
  }
  return { pic, W, H, update() {} };
}
