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
  shroud: '#9a9c8f', shroudShade: '#4f5852', stain: '#5d5340', tie: '#76786b',
  corpse: '#7d8a76', corpseShade: '#3d4a3e', socket: '#120c0c', ember: '#c0281c', lips: '#0e0808',
  skin: '#7a665a', skinShade: '#3e2e2a', hair: '#141110', shirt: '#3c3a33', shirtShade: '#1f1f1c',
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
    const pts = SH.slab(0, -hh / 2, 36 * s, hh, 0.22, { topScale: 0.55 }).map(([u, v]) => [hx + u * c - v * sn, y - 8 * s + u * sn + v * c]);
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

// The pocong, feet at (x, y), h tall. Returns its bone (feet pivot) and the head bone.
function pocong(pic, x, y, h) {
  const k = h / 460, b = pic.bone({ x, y });
  const S = (pts) => pts.map(([u, v]) => [u * k, v * k]);
  const cloth = { bone: b, color: P.shroud, cast: true, shade: { mode: 'soft', at: 0.05, soft: 0.7, color: P.shroudShade }, round: 0.9,
    texture: { amount: 0.7, angle: 1.57 }, drift: { color: P.stain, amount: 0.6 }, edge: { rough: 1.1, pool: 0.45 }, receive: 0.85,
    strokes: { flow: 'axis', contrast: 0.55, accent: 0.06 } };
  // the cloth ends below the foot tie
  pic.shape({ ...cloth, points: S([[-14, -34], [-34, -8], [-46, 4], [-20, 0], [-6, 6], [10, 2], [30, 6], [44, -2], [30, -14], [14, -34]]) });
  // body: narrow at the bound feet, full at the hips where the hands are folded inside, round shoulders
  pic.shape({ ...cloth, points: S([[-16, -30], [-28, -90], [-50, -170], [-62, -230], [-66, -290], [-62, -330], [-46, -352], [-26, -362],
    [26, -362], [46, -352], [62, -330], [68, -290], [62, -230], [52, -170], [30, -90], [16, -30]]) });
  // folds down the shroud, and the bulge of the folded hands
  fold(pic, b, S([[-8, -340], [-18, -250], [-12, -150], [-6, -50]]), 4 * k, P.shroudShade);
  fold(pic, b, S([[30, -330], [36, -240], [24, -140], [10, -60]]), 3.5 * k, P.shroudShade);
  fold(pic, b, S([[-44, -300], [-50, -220], [-36, -140]]), 3 * k, P.shroudShade);
  // ties: at the feet, the waist and the neck (a band and its loose ends)
  const tie = { bone: b, color: P.tie, shade: { mode: 'cut', at: 0.2, color: P.shroudShade }, round: 0.7, texture: { amount: 0.9, angle: 0 }, strokes: false, edge: { rough: 0.9, inner: 3 } };
  pic.shape({ ...tie, points: SH.ribbon(S([[-20, -34], [0, -30], [20, -34]]), 7 * k) });
  pic.shape({ ...tie, points: SH.ribbon(S([[-60, -232], [-10, -224], [60, -232]]), 7 * k) });
  pic.shape({ ...tie, points: SH.ribbon(S([[-30, -360], [0, -356], [30, -362]]), 8 * k) });
  pic.shape({ ...tie, points: SH.ribbon(S([[22, -358], [34, -340], [30, -316]]), (t) => 5 * k * (1 - 0.7 * t) + 1, { cap: { start: 'flat', end: 'point' } }) });
  // the head: its own bone, so it can tilt
  const hb = pic.bone({ parent: b, x: 0, y: -360 * k });
  const H = (pts) => pts.map(([u, v]) => [u * k, v * k]);
  const hc = { ...cloth, bone: hb, strokes: { flow: 'contour', contrast: 0.45, accent: 0.05 }, round: 1 };
  // the knot on top: the gathered cloth and its two flared ends
  pic.shape({ ...hc, points: SH.blob(2 * k, -128 * k, 14 * k, 13 * k, { seed: 12, n: 8, irregular: 0.18 }) });
  pic.shape({ ...hc, strokes: false, points: SH.ribbon(H([[-8, -130], [-22, -134], [-32, -124], [-36, -108]]), (t) => 7 * k * (1 - 0.6 * t) + 1, { cap: { start: 'flat', end: 'point' } }) });
  pic.shape({ ...hc, strokes: false, points: SH.ribbon(H([[12, -130], [24, -132], [30, -118]]), (t) => 6 * k * (1 - 0.6 * t) + 1, { cap: { start: 'flat', end: 'point' } }) });
  pic.shape({ ...hc, points: SH.blob(0, -60 * k, 54 * k, 62 * k, { seed: 31, n: 10, irregular: 0.04 }) });
  pic.shape({ ...tie, bone: hb, points: SH.ribbon(H([[-12, -116], [0, -112], [12, -116]]), 8 * k) });
  fold(pic, hb, H([[-30, -100], [-42, -60], [-36, -20]]), 3 * k, P.shroudShade);
  // the face opening: a dark hollow of cloth, then a grey-green face sunk into it
  pic.shape({ bone: hb, points: SH.blob(6 * k, -54 * k, 30 * k, 38 * k, { seed: 7, n: 9, irregular: 0.06 }), color: P.corpseShade, shade: null, round: 0.4,
    texture: { amount: 0.6 }, strokes: false, edge: { rough: 1.3, pool: 0.7, soft: 2 }, receive: 0.5 });
  pic.shape({ bone: hb, points: SH.blob(6 * k, -52 * k, 24 * k, 32 * k, { seed: 9, n: 9, irregular: 0.05 }), color: P.corpse,
    shade: { mode: 'soft', at: 0.1, soft: 0.7, color: P.corpseShade }, round: 1, texture: { amount: 0.5 }, family: { shadeCool: 0.2 },
    strokes: { flow: 'contour', contrast: 0.2, accent: 0.02, density: 1.2 }, edge: { rough: 0.6, pool: 0.6 }, receive: 0.6,
    spot: { x: 6 * k, y: -38 * k, r: 14 * k, amount: 0.35, color: '#5a4a3a' } });
  // sunken eye sockets, a faint ember deep in each, a dark slack mouth
  for (const [ex, r] of [[-5, 10], [17, 9]]) {
    pic.shape({ bone: hb, points: SH.blob(ex * k, -60 * k, r * k, r * 0.9 * k, { seed: ex + 40, n: 7, irregular: 0.12 }), color: P.socket, shade: null, round: 0,
      texture: { amount: 0.3 }, strokes: false, edge: { rough: 0.6, pool: 0.2, soft: 1.5, inner: 3 }, receive: 0.1 });
    pic.shape({ bone: hb, points: SH.blob((ex + 1) * k, -59 * k, 2 * k, 1.8 * k, { seed: ex + 60, n: 6, irregular: 0.05 }), color: P.ember, shade: null, round: 0,
      texture: null, strokes: false, emissive: 0.9, edge: { soft: 1.2, rough: 0.4, inner: 1 }, receive: 0 });
  }
  pic.shape({ bone: hb, points: SH.blob(8 * k, -31 * k, 6.5 * k, 12 * k, { seed: 77, n: 8, irregular: 0.22, rot: 0.18 }), color: P.lips, shade: null, round: 0,
    texture: { amount: 0.3 }, strokes: false, edge: { rough: 0.8, soft: 1.5, inner: 3 }, receive: 0 });
  fold(pic, hb, H([[-6, -52], [-7, -44], [-5, -36]]), 1.6 * k, '#2a1a16', { receive: 0.2, soft: 1 });
  return { b, hb };
}

// The man, feet at (x, y), h tall, side-on facing right, a lantern held out low in front.
// Returns the lantern's light index and his head bone.
function man(pic, x, y, h) {
  const k = h / 560, X = (u) => x + u * k, Y = (v) => y + v * k, S = (pts) => pts.map(([u, v]) => [X(u), Y(v)]);
  const cloth = (color, shade) => ({ color, cast: true, shade: { mode: 'cut', at: 0.1, color: shade }, round: 0.85, texture: { amount: 0.9 },
    edge: { rough: 1.1, pool: 0.5 }, strokes: { flow: 'axis', contrast: 0.6 }, receive: 0.8 });
  // the far arm (behind the body), hanging stiff
  pic.shape({ ...cloth(P.shirtShade, '#121210'), points: SH.ribbon(S([[-22, -400], [-34, -330], [-36, -262]]), (t) => 22 * k * (1 - 0.3 * t)) });
  // legs: a sarong to mid-shin, bare shins, sandalled feet
  pic.shape({ ...cloth(P.skinShade, '#1a1210'), points: S([[-26, -140], [-30, -10], [-34, 0], [-8, 0], [-10, -12], [-6, -140]]), strokes: false });
  pic.shape({ ...cloth(P.skin, P.skinShade), points: S([[6, -140], [12, -14], [8, 0], [44, 2], [36, -12], [28, -140]]), strokes: false, receive: 0.6 });
  pic.shape({ ...cloth(P.sarong, P.sarongShade), points: S([[-40, -330], [-52, -220], [-48, -130], [-20, -118], [20, -122], [44, -132], [40, -230], [30, -330]]) });
  fold(pic, null, S([[-4, -300], [-10, -210], [-8, -134]]), 3 * k, P.sarongShade);
  fold(pic, null, S([[24, -300], [30, -220], [30, -140]]), 2.5 * k, '#45342e');
  // torso: a thin shirt, hunched forward (the neck behind it)
  pic.shape({ ...cloth(P.skin, P.skinShade), points: SH.ribbon(S([[8, -458], [20, -476], [30, -486]]), 22 * k), strokes: false, receive: 0.55 });
  pic.shape({ ...cloth(P.shirt, P.shirtShade), points: S([[-36, -320], [-44, -400], [-34, -450], [-6, -468], [24, -462], [42, -430], [46, -380], [36, -320]]) });
  fold(pic, null, S([[30, -450], [36, -400], [30, -335]]), 2.5 * k, P.shirtShade);
  // neck and head, the head pushed forward, peering
  const hb = pic.bone({});
  const HX = (u) => X(u + 14), HY = (v) => Y(v + 20), HS = (pts) => pts.map(([u, v]) => [HX(u), HY(v)]);
  const face = { color: P.skin, cast: true, shade: { mode: 'soft', at: 0.05, soft: 0.6, color: P.skinShade }, round: 1, family: { shadeCool: 0.15 },
    texture: { amount: 0.35 }, strokes: { flow: 'contour', contrast: 0.2, accent: 0.03, density: 1.2 }, edge: { rough: 0.5, pool: 0.5 }, receive: 0.85, bone: hb };
  // skull from behind, then the gaunt profile: brow, nose, open mouth, jaw
  pic.shape({ ...face, points: HS([[-14, -540], [-10, -572], [14, -590], [42, -584], [58, -562], [62, -546], [70, -534], [64, -526], [66, -516],
    [60, -510], [62, -496], [48, -484], [36, -478], [18, -486], [2, -500], [-10, -516]]) });
  // hollow cheek and sunken eye
  pic.shape({ bone: hb, points: SH.blob(HX(38), HY(-508), 8 * k, 11 * k, { seed: 3, n: 7 }), color: '#5e4a40', shade: null, round: 0, texture: { amount: 0.2 },
    strokes: false, edge: { soft: 7, rough: 0.6, inner: 4 }, receive: 0.4 });
  pic.shape({ bone: hb, points: SH.blob(HX(50), HY(-546), 7 * k, 5.5 * k, { seed: 4, n: 7 }), color: '#1a1110', shade: null, round: 0, texture: { amount: 0.3 },
    strokes: false, edge: { soft: 2, rough: 0.5, inner: 3 }, receive: 0.2 });
  pic.shape({ bone: hb, points: SH.blob(HX(53), HY(-546), 2.4 * k, 2.2 * k, { seed: 5, n: 6 }), color: '#c9bfa6', shade: null, round: 0, texture: null,
    strokes: false, edge: { soft: 0.8, rough: 0.3, inner: 1 }, receive: 0.4 });
  // mouth hanging open, a dark gap
  pic.shape({ bone: hb, points: SH.blob(HX(58), HY(-507), 4 * k, 7 * k, { seed: 6, n: 6 }), color: '#1d1010', shade: null, round: 0, texture: { amount: 0.3 },
    strokes: false, edge: { soft: 1.5, rough: 0.5, inner: 2 }, receive: 0.2 });
  // hair: lank, black, over the skull and down the nape
  pic.shape({ bone: hb, points: HS([[-18, -532], [-16, -574], [8, -596], [40, -594], [56, -574], [48, -566], [30, -572], [18, -560], [8, -530], [-4, -500], [-14, -496]]),
    color: P.hair, shade: { mode: 'cut', at: 0.2 }, round: 0.8, texture: { amount: 1, angle: 1.3 }, strokes: { flow: 'axis', contrast: 0.8 }, edge: { rough: 1.6 }, receive: 0.6 });
  // the near arm, reaching forward and down, the hand on the lantern's handle
  pic.shape({ ...cloth(P.shirt, P.shirtShade), points: SH.ribbon(S([[12, -440], [30, -392], [64, -372]]), (t) => 24 * k * (1 - 0.35 * t)) });
  pic.shape({ ...cloth(P.skin, P.skinShade), points: SH.ribbon(S([[60, -372], [96, -392], [132, -418]]), (t) => 19 * k * (1 - 0.3 * t) + 1), strokes: false, receive: 0.6 });
  pic.shape({ ...face, bone: undefined, points: SH.blob(X(138), Y(-422), 12 * k, 10 * k, { seed: 8, n: 7, irregular: 0.15 }), strokes: false });
  // the lantern hanging from that hand: dim, warm, the only warmth in the picture
  const li = K.lantern(pic, X(138), Y(-422) + 238 * 0.42 * k, 0.42 * k, { light: P.lamp, glass: '#d8662a', intensity: 1.7, range: 520 * k, floor: y });
  return { li, hb };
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
  const pg = pocong(pic, 1040, 712, 430);
  pic.light({ x: 1180, y: 380, z: 140, color: P.sick, intensity: 0.6, range: 480, rim: 1.2, floor: 712 });
  const mn = man(pic, 330, 880, 600);
  K.grassTuft(pic, 140, 890, 70, { colors: dark, still: true }); K.grassTuft(pic, 1480, 880, 60, { colors: dark, still: true });
  K.fireflies(pic, 7, [700, 420, 1500, 760], { color: P.wisp, intensity: 0.5 });
  const update = (t) => {
    // the pocong does not walk: it hangs still, then sways, the head lolling a little
    const s = Math.sin(t * 0.7), bob = Math.max(0, Math.sin(t * 1.3)) ** 6;
    pg.b.set({ y: 712 - bob * 10, rot: 0.025 * s });
    pg.hb.set({ rot: -0.08 + 0.05 * Math.sin(t * 0.45 + 1) });
    mn.hb.set({ x: 0.8 * Math.sin(t * 23) * (Math.sin(t * 0.9) > 0.6 ? 1 : 0.2) });   // trembling
  };
  return { pic, W, H, update };
}
