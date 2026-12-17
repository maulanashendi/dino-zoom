// A horror picture: a graveyard at night, a man frozen with an oil lantern, and a pocong
// (a corpse bound in its shroud) standing among the graves. Dark, cold paints; the only warm
// light is the man's lantern, the pocong takes a cold moon and a sick green glow.
// Built from the engine and the kit; the figures are painted here, shape by shape.
import { Picture, shapes as SH } from './engine/index.js';
import * as K from './kit/index.js';
import { rng } from './engine/hash.js';

// Paints for the night of fear: deep blue-black, moss green-grey, a dirty shroud.
export const DREAD = {
  bg: '#070d0f', sky: '#0e1b20', skyDeep: '#05090b', haze: '#1c302f', moon: '#d9dcc4',
  cloud: '#0b1417', far: '#102024', far2: '#0d191c', ground: '#121e1c', groundShade: '#080f0e',
  earth: '#2b241d', earthDark: '#17130f', stone: '#4c5049', stoneDark: '#2e322f', moss: '#23332a',
  wood: '#1a201f', woodDark: '#0c1011',
  shroud: '#9a9c8f', shroudShade: '#4f5852', shroudLit: '#b9baa9', stain: '#5d5340', tie: '#76786b',
  corpse: '#7d8a76', corpseShade: '#3d4a3e', corpseLit: '#a3b09a', socket: '#120c0c', ember: '#c0281c', mouth: '#0e0808',
  skin: '#7a665a', skinShade: '#3e2e2a', skinLit: '#b48a68', hair: '#141110', shirt: '#3c3a33', shirtShade: '#1f1f1c',
  sarong: '#2e2522', sarongShade: '#171211',
  lamp: '#ff9a4a', sick: '#8fbf9a', wisp: '#a7e3b0',
};
const P = DREAD;

// cloth fold: a thin darker stroke down a body, thin at both ends
function fold(pic, bone, pts, w, color, o = {}) {
  pic.shape({ points: SH.ribbon(pts, (t) => w * Math.sin(Math.PI * t) + 0.6, { cap: { start: 'point', end: 'point' } }), bone, color,
    shade: null, texture: { amount: 0.5 }, strokes: false, edge: { rough: 0.7, inner: 2, soft: o.soft ?? 1.5 }, receive: o.receive ?? 0.8 });
}

// A bare, twisted tree: branches grown by a few forks, each a tapering ribbon.
function deadTree(pic, x, y, h, w, o = {}) {
  const R = rng(pic.seed, 'dead', x, y), depth = o.depth ?? 0;
  const paint = { color: o.color ?? P.wood, depth, shade: { mode: 'cut', at: 0.25, color: P.woodDark }, texture: { amount: 1.2 }, round: 0.9,
    edge: { rough: 1.4, pool: 0.5 }, cast: o.cast };
  pic.shape({ points: SH.trunk(x, y, h, w, w * 0.45, { seed: R() * 1e6, lean: o.lean ?? 0.06, flare: 0.7 }), ...paint });
  const grow = (x0, y0, a, len, wd, n) => {
    const pts = [[x0, y0]];
    let px = x0, py = y0, aa = a;
    for (let i = 0; i < 4; i++) { aa += R.signed(0.45); px += Math.cos(aa) * len / 4; py += Math.sin(aa) * len / 4; pts.push([px, py]); }
    pic.shape({ points: SH.ribbon(pts, (t) => wd * (1 - 0.8 * t) + 1, { cap: { start: 'flat', end: 'point' } }), ...paint, round: 0.6 });
    if (n <= 0) return;
    const k = 2 + (R() < 0.4 ? 1 : 0);
    for (let j = 0; j < k; j++) {
      const t = R.range(0.45, 0.95), q = pts[Math.round(t * 4)];
      grow(q[0], q[1], aa + R.signed(0.9), len * R.range(0.5, 0.75), wd * 0.5, n - 1);
    }
  };
  const tx = x + (o.lean ?? 0.06) * h, ty = y - h;
  for (const a of o.arms ?? [-2.4, -1.5, -0.7]) grow(tx, ty + 10, a + R.signed(0.2), h * R.range(0.45, 0.6), w * 0.28, 2);
}

// A grave: an earth mound with two upright headstones (nisan), tilted, mossy.
function grave(pic, x, y, s, o = {}) {
  const R = rng(pic.seed, 'grave', x, y), depth = o.depth ?? 0;
  pic.shape({ points: SH.blob(x, y - 16 * s, 100 * s, 36 * s, { seed: R() * 1e6, n: 9, irregular: 0.1 }).map(([px, py]) => [px, Math.min(py, y + 4)]),
    color: P.earth, depth, shade: { mode: 'soft', at: 0.3, color: P.earthDark }, round: 0.6, texture: { amount: 1.2 }, edge: { rough: 1.5 },
    drift: { color: P.moss, amount: 0.3 } });
  for (const side of [-1, 1]) {
    const hx = x + side * 84 * s, hh = (side < 0 ? 104 : 80) * s * R.range(0.85, 1.15), tilt = R.signed(0.14) + (o.tilt ?? 0) * side;
    const c = Math.cos(tilt), sn = Math.sin(tilt);
    const w2 = 18 * s, pts = [[-w2, 0], [-w2 * 0.92, -hh * 0.62], [-w2 * 1.08, -hh * 0.66], [-w2 * 1.02, -hh * 0.7], [-w2 * 0.6, -hh * 0.78], [-w2 * 0.35, -hh * 0.92], [0, -hh],
      [w2 * 0.35, -hh * 0.92], [w2 * 0.6, -hh * 0.78], [w2 * 1.02, -hh * 0.7], [w2 * 1.08, -hh * 0.66], [w2 * 0.92, -hh * 0.62], [w2, 0]].map(([u, v]) => [hx + u * c - v * sn, y - 8 * s + u * sn + v * c]);
    pic.shape({ points: pts, color: P.stone, depth, cast: o.cast, shade: { mode: 'cut', at: 0.12, color: P.stoneDark }, round: 0.85,
      texture: { amount: 1.3 }, edge: { rough: 1.1, pool: 0.5 }, drift: { color: P.moss, amount: 0.45 } });
  }
}

// A low bank of ground fog: a long pale shape, wet edge, far (so mostly haze).
function fog(pic, x0, x1, y, h, o = {}) {
  const R = rng(pic.seed, 'fog', x0, y), pts = [];
  const n = 10;
  for (let i = 0; i <= n; i++) pts.push([x0 + (x1 - x0) * (i / n), y - h * (0.5 + R.range(0, 0.5))]);
  for (let i = n; i >= 0; i--) pts.push([x0 + (x1 - x0) * (i / n), y + h * 0.3]);
  pic.shape({ points: pts, color: o.color ?? '#2a3d3b', depth: o.depth ?? 0.75, shade: null, round: 0, texture: { amount: 0.4, angle: 0 },
    strokes: false, edge: { soft: o.soft ?? 14, rough: 3 }, receive: 0.6 });
}

export function horror(o = {}) {
  const W = 1600, H = 900;
  const pic = new Picture({ seed: 666, bg: P.bg, haze: P.haze, hazeAmt: 0.78, key: [0.55, -1], bloom: 1.1, bloomTint: '#ff9a5a',
    lightWarm: 0.2, scatter: 0.35, airGlow: 0.04, vignette: 0.72, fill: { color: '#34504e', amount: 0.08 }, boil: o.boil ?? 1 });
  // sky, a sick moon behind torn cloud
  K.sky(pic, W, H, { color: P.sky, deep: P.skyDeep, depth: 0.3 });
  pic.shape({ points: SH.blob(1270, 150, 70, 70, { seed: 2, n: 12, irregular: 0.02 }), color: P.moon, emissive: 0.55, shade: { mode: 'soft', at: 0.4, color: '#a9ad96' },
    round: 0, texture: { amount: 1.2, angle: 0.4 }, strokes: false, edge: { soft: 3, rough: 1.5 }, receive: 0 });
  pic.sparkle({ x: 1270, y: 150, size: 150, kind: 'core', color: '#7f8a78', intensity: 0.35 });
  for (const [cx, cy, rx, ry, s] of [[1180, 190, 190, 26, 1], [1390, 118, 150, 18, 2], [1250, 232, 260, 22, 3], [300, 120, 260, 20, 4]])
    pic.shape({ points: SH.blob(cx, cy, rx, ry, { seed: s, n: 11, irregular: 0.2 }), color: P.cloud, shade: null, round: 0, depth: 0.25,
      texture: { amount: 0.8, angle: 0.1 }, strokes: false, edge: { soft: 7, rough: 2 }, receive: 0.2 });
  K.stars(pic, 6, [60, 30, W - 60, 300], { color: '#c9d2b0', intensity: 0.45 });
  // far woods (bamboo-thin and dark), fog, the bank
  K.forest(pic, W, { n: 14, depth: 0.9, width: 26, color: P.far, y: 560, seed: 1 });
  fog(pic, -40, W + 40, 585, 46, { depth: 0.93, soft: 20 });
  K.forest(pic, W, { n: 8, depth: 0.62, width: 44, color: P.far2, y: 600, seed: 2 });
  K.bank(pic, W, 580, { color: '#14211f', depth: 0.5 });
  deadTree(pic, 1430, 640, 470, 56, { depth: 0.35, lean: -0.08, arms: [-2.6, -1.7, -1.0, -0.4], cast: true });
  // the ground
  K.meadow(pic, W, H, 600, { color: P.ground, shade: P.groundShade, tufts: 0 });
  const TR = rng(pic.seed, 'tufts'), dark = ['#0b1513', '#13211d', '#1b2c26', '#253a31'];
  for (const y of [...Array(30)].map(() => TR.range(620, H)).sort((a, b) => a - b))
    K.grassTuft(pic, TR.range(-20, W + 20), y, TR.range(26, 58) * (0.6 + 0.6 * (y - 600) / 300), { colors: dark, still: true, depth: 0.3 * (1 - (y - 600) / 300) });
  // graves, back to front
  grave(pic, 220, 640, 0.55, { depth: 0.45 });
  grave(pic, 760, 650, 0.6, { depth: 0.4, tilt: 0.15 });
  grave(pic, 1300, 700, 0.85, { depth: 0.2, cast: true, tilt: -0.1 });
  grave(pic, 620, 760, 1.0, { depth: 0.05, cast: true, tilt: 0.2 });
  // the pocong among the graves, the man in front
  const notan = o.notan;
  const pg = K.pocong(pic, 1040, 712, 450, { P, notan });
  pic.light({ x: 1180, y: 380, z: 140, color: P.sick, intensity: 0.6, range: 480, rim: 1.2, floor: 712 });
  const mn = K.man(pic, 300, 880, 610, { P, notan });
  // the lantern hangs from his fist: dim, warm, the only warmth in the picture
  const ls = 0.42 * 610 / 560;
  K.lantern(pic, mn.hand[0], mn.hand[1] + 242 * ls, ls, { light: P.lamp, glass: '#d8662a', intensity: 1.7, range: 560, floor: 880 });
  K.grassTuft(pic, 140, 890, 70, { colors: dark, still: true }); K.grassTuft(pic, 1480, 880, 60, { colors: dark, still: true });
  K.fireflies(pic, 7, [700, 420, 1500, 760], { color: P.wisp, intensity: 0.5 });
  const update = (t) => {
    // the pocong does not walk: it hangs still, then sways, the head lolling a little
    const s = Math.sin(t * 0.7), bob = Math.max(0, Math.sin(t * 1.3)) ** 6;
    K.pivot(pg.b, 1040, 712, 0.025 * s);
    pg.b.set({ y: pg.b.y - bob * 10 });
    K.pivot(pg.hb, pg.neck[0], pg.neck[1], 0.06 * Math.sin(t * 0.45 + 1));
    K.pivot(mn.hb, mn.neck[0], mn.neck[1], 0.012 * Math.sin(t * 23) * (Math.sin(t * 0.9) > 0.6 ? 1 : 0.25));   // trembling
  };
  return { pic, W, H, update };
}
