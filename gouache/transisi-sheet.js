// The transitions sheet (kit/transisi.js, kit/cahaya.js): six ways from one picture into the next, each in
// its own cell, all passing over t 1..3 (render t 0..4): a post and a passing body sweep the lens, the
// wewe's hair falls over it, a pelita's flame opens as the hole, a round tampah cuts to the moon, and the
// camera pulls out of a laptop's glass (?pintu=1: the body is a door). Everything is reckoned in frame units (1600 x 900 at zoom 1) and
// scaled to the cell at the end.
import { Picture, shapes as SH } from './engine/index.js';
import * as K from './kit/index.js';
import { cells, q } from './sheet.js';

const FW = 1600, FH = 900, CW = 600, CH = 338, SPAN = [1, 3];
const own = () => ({ x: FW / 2, y: FH / 2, zoom: 1 });
const flat = (color, o = {}) => ({ color, shade: null, round: 0, texture: { amount: 0.6 }, strokes: false, edge: { rough: 1.5 }, receive: 0.4, ...o });

// a kampung at an hour (k 0 maghrib .. 1 night), with the moon when it is night; its sky and ground run far past
// the frame, because a hole or a glass can show more than the frame of the picture behind it
function kampung(seed, k) {
  const pic = new Picture({ seed, bg: '#c8b8b0', hazeAmt: 0.45, bloom: 0.9, paper: 1, scatter: 0.4, airGlow: 0.05, shadows: false, fill: { color: '#f0b890', amount: 0.3 } });
  pic.shape({ points: K.rect(-900, -700, FW + 900, 640, 12), ramp: ['#8a90b8', '#8a90b8'], grade: { color: '#f2b48c', from: 120, to: 560 }, shade: null, round: 0, wash: 0.5, texture: { amount: 0.8 }, strokes: false, edge: { rough: 0 }, receive: 0 });
  const stars = k > 0.5 ? K.stars(pic, 30, [0, 0, FW, 380]) : [];
  const moon = k > 0.5 ? [1420, 170, 64] : null;
  if (moon) K.bulan(pic, ...moon, { sky: '#7a84b0' });
  const hs = [K.house(pic, 380, 650, 560, 280, { paint: 'maghrib', wall: 'gedek', lit: true, roof: 'genteng', seed }),
    K.house(pic, 1060, 660, 520, 300, { paint: 'maghrib', wall: 'papan', lit: true, roof: 'seng', windows: [0.7] })];
  hs.forEach((h) => h.door.open(0.8));
  pic.shape({ points: K.rect(-900, 640, FW + 900, FH + 700, 12), ramp: ['#8a7a6a', '#6e6054', '#54483e'], rampVariety: 0.5, shade: null, round: 0, texture: { amount: 1, angle: 0 },
    strokes: { flow: 'facet', straight: true, size: 26, len: 3.4, dry: 0.3 }, edge: { rough: 3 }, receive: 0.6, ground: true });
  K.waktu(pic, k, { stars });
  return { pic, moon };
}
// a room at night: a plank wall, a table, and on it what `put` puts
function kamar(seed, put) {
  const pic = new Picture({ seed, bg: '#3a3036', hazeAmt: 0.3, bloom: 1.1, paper: 1, scatter: 0.5, airGlow: 0.08, shadows: false, key: [0.3, -1], fill: { color: '#7088c0', amount: 0.15 }, vignette: 0.25 });
  K.wall(pic, [-60, -60, FW + 60, 640], { kind: 'papan', paint: 'night', seed });
  pic.shape({ points: K.rect(-60, 620, FW + 60, FH + 60, 8), ramp: ['#5a4a44', '#443836', '#30282a'], rampVariety: 0.5, shade: null, round: 0, texture: { amount: 0.9, angle: 0 },
    strokes: { flow: 'facet', straight: true, size: 22, len: 4 }, edge: { rough: 2 }, receive: 0.8, ground: true });
  return { pic, ...put(pic) };
}

// frame units -> the cell: every camera's zoom scaled by the same factor keeps the nests right
const toCell = (v) => ({ picture: v.picture, cam: { ...v.cam, zoom: v.cam.zoom * CW / FW }, inner: v.inner ? { picture: v.inner.picture, cam: { ...v.inner.cam, zoom: v.inner.cam.zoom * CW / FW } } : null });

const CELLS = [
  ['disapu tiang', () => {
    const A = kampung(61, 0), B = kampung(62, 1), w = K.sapu(A.pic, { kind: 'tiang' });
    return (t) => K.wipe(w, t, SPAN, { picture: A.pic, cam: own(), w: FW, h: FH }, { picture: B.pic, cam: own() }, { pan: 0.15 });
  }],
  ['disapu tubuh', () => {
    const A = kampung(63, 1), B = kampung(64, 0.3), w = K.sapu(A.pic, { kind: q.has('pintu') ? 'pintu' : 'tubuh', dir: -1 });   // ?pintu=1: a door instead
    return (t) => K.wipe(w, t, SPAN, { picture: A.pic, cam: own(), w: FW, h: FH }, { picture: B.pic, cam: own() }, { pan: 0.1 });
  }],
  ['tirai rambut', () => {
    const A = kampung(65, 0.2), B = kampung(66, 1), w = K.sapu(A.pic, { kind: 'rambut' });
    return (t) => K.wipe(w, t, SPAN, { picture: A.pic, cam: own(), w: FW, h: FH }, { picture: B.pic, cam: own() }, { pan: 0.06 });
  }],
  ['nyala pelita', () => {
    const s = 3.2;
    const A = kamar(67, (pic) => {
      pic.shape({ points: K.rect(560, 600, 1040, 640, 6), ramp: ['#7a6248', '#5a4636', '#3a2e26'], shade: { mode: 'cut', at: 0.3 }, round: 0.3, texture: { amount: 0.8, angle: 0 }, strokes: { flow: 'facet', size: 16, len: 4, straight: true }, edge: { rough: 2 }, receive: 0.6 });
      const pel = K.pelita(pic, 800, 602, s, { floor: 640 });
      const fw = 11 * s, fh = 50 * s;
      const ap = K.aperture(pic, { kind: K.FLAME(fw, fh, true), w: fw, h: fh / 2, bone: pel.root, at: [0, -70 * s - fh * 0.42], from: 0.6, rim: 0.12, color: '#f39a3a' });
      return { pel, ap };
    });
    const B = kampung(68, 1), r = K.rate(SPAN);
    return (t) => {
      A.pel.tick(t, { k: 1 });
      const c = A.ap.center(), e = Math.min(1, Math.max(0, (t - 0.2) / 1.2)), u = e * e * (3 - 2 * e);
      const cam = { x: FW / 2 + (c[0] - FW / 2) * u, y: FH / 2 + (c[1] - FH / 2) * u, zoom: Math.exp(K.glide(t, 0.2, SPAN[0], r)) };
      return K.passage(A.ap, t, SPAN, { picture: A.pic, cam }, { picture: B.pic, cam: own() }, { frame: { w: FW, h: FH } })
        .map((v) => (v.inner ? { ...v, inner: { ...v.inner, cam: K.nest(v.inner.cam, v.nest) } } : v.nest ? { ...v, cam: K.nest(v.cam, v.nest) } : v));
    };
  }],
  ['bentuk bersambung', () => {
    const tampah = [800, 470, 170];
    const A = kamar(69, (pic) => {
      // a tampah of rice seen from above on the floor: a woven rim and the pale grains inside
      pic.shape({ points: SH.blob(tampah[0], tampah[1], tampah[2], tampah[2], { seed: 2, n: 18, irregular: 0.01 }), ramp: ['#d8b878', '#b89458', '#8a6a3e'], rampVariety: 0.5, shade: { mode: 'soft', at: 0.3 }, round: 0.6,
        texture: { amount: 1, angle: 0.7 }, strokes: { flow: 'contour', size: 14 }, edge: { rough: 2, pool: 0.5 }, receive: 0.8 });
      pic.shape({ points: SH.blob(tampah[0], tampah[1], tampah[2] * 0.82, tampah[2] * 0.82, { seed: 3, n: 16, irregular: 0.03 }), ramp: ['#f2ead2', '#ddd2b4', '#bcae90'], rampVariety: 0.7, shade: { mode: 'soft', at: 0.4 }, round: 0.5,
        texture: { amount: 0.8 }, strokes: { flow: 'facet', size: 9, len: 1.4 }, edge: { rough: 1.5 }, receive: 0.7 });
      pic.light({ x: 760, y: 300, z: 300, color: '#ffc070', intensity: 1.4, range: 900 });
      return {};
    });
    const B = kampung(70, 1), tc = 2;
    return (t) => {
      const camA = { x: FW / 2, y: FH / 2 + 20, zoom: Math.exp(0.35 * Math.max(0, t - 0.3)) };   // a slow push onto the tampah
      return K.matchCut(t, tc, { picture: A.pic, cam: camA, at: tampah, r: tampah[2] }, { picture: B.pic, cam: own(), at: B.moon, r: B.moon[2] }, { settle: 1.6 });
    };
  }],
  ['mundur keluar', () => {
    const inner = kampung(71, 1);
    const A = kamar(72, (pic) => {
      pic.shape({ points: K.rect(420, 610, 1180, 660, 6), ramp: ['#7a6248', '#5a4636', '#3a2e26'], shade: { mode: 'cut', at: 0.3 }, round: 0.3, texture: { amount: 0.8, angle: 0 }, strokes: { flow: 'facet', size: 16, len: 4, straight: true }, edge: { rough: 2 }, receive: 0.6 });
      const scr = K.screen(pic, { kind: 'laptop', at: [800, 430], w: 420 });
      pic.light({ x: 800, y: 430, z: 120, color: '#b8c8ff', intensity: 1.2, range: 700 });
      return { scr };
    });
    return (t) => {
      const cam = K.pullOut(A.scr, t, SPAN, own()), v = { ...cam };
      const ic = K.nest(own(), A.scr.nest(v));
      return A.scr.covers(v) ? [{ picture: inner.pic, cam: ic }] : [{ picture: A.pic, cam, inner: { picture: inner.pic, cam: ic } }];
    };
  }],
];

export function rows() {
  const els = [...cells('t1', CELLS.slice(0, 3).map(([l]) => [CW, CH, l])), ...cells('t2', CELLS.slice(3).map(([l]) => [CW, CH, l]))];
  const go = CELLS.map(([, make]) => make());
  const views = els.map((el) => ({ el, picture: null, cam: own() }));
  return [{ views, update(t) {
    go.forEach((f, i) => { const v = toCell(f(t)[0]); Object.assign(views[i], v); });
  } }];
}
