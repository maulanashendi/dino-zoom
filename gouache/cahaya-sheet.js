// The light sheet (kit/cahaya.js): one kampung plate from maghrib into night as t runs 0..8, never rebuilt:
// the dusk glaze takes the paints, the stars come out, the moon rises behind the roofs through drifting
// clouds, the lamps come up, and a pelita on the bale flickers in the wind (?k=0..1 holds the hour,
// ?out=1 the pelita goes out at the end).
import { Picture, shapes as SH } from './engine/index.js';
import * as K from './kit/index.js';

const W = 1600, H = 900;
export function sheet(o = {}) {
  const pic = new Picture({ seed: 52, bg: '#c8b8b0', haze: '#c8a8a0', hazeAmt: 0.45, key: [-0.9, -0.35], bloom: 0.9, lightWarm: 0.16, paper: 1, scatter: 0.4, airGlow: 0.05, vignette: 0.12,
    fill: { color: '#f0b890', amount: 0.3 }, shadows: false });
  // the sky: one graded wash, the evening's pale band at the horizon
  pic.shape({ points: K.rect(-60, -60, W + 60, 640, 8), ramp: ['#8a90b8', '#8a90b8'], grade: { color: '#f2b48c', from: 120, to: 560 }, shade: null, round: 0, wash: 0.5, texture: { amount: 0.8 }, strokes: false, edge: { rough: 0 }, receive: 0 });
  const stars = K.stars(pic, 36, [0, 0, W, 380], { intensity: 1.1 });
  const moon = K.bulan(pic, 1190, 190, 40, { sky: '#7a84b0' });
  const clouds = K.awan(pic, [-200, 120, W + 200, 330], { n: o.awan ?? 5, color: '#6a6c8c', light: '#c8a8b0', seed: 3 });
  // far palms and roofs in the air, then the houses, then the ground
  for (let i = 0; i < 7; i++) pic.shape({ points: SH.blob(80 + i * 250, 560, 160, 70, { seed: 40 + i, n: 12, irregular: 0.25 }), color: '#7a7890', depth: 0.6, shade: null, round: 0, texture: { amount: 0.6 }, strokes: false, edge: { soft: 10 }, receive: 0.2 });
  const hs = [K.house(pic, 330, 640, 520, 260, { paint: 'maghrib', wall: 'gedek', lit: true, roof: 'genteng' }),
    K.house(pic, 960, 650, 560, 290, { paint: 'maghrib', wall: 'papan', lit: true, roof: 'seng', windows: [0.62, 0.84] })];
  pic.shape({ points: K.rect(-60, 630, W + 60, H + 60, 8), ramp: ['#8a7a6a', '#6e6054', '#54483e'], rampVariety: 0.5, shade: null, round: 0, texture: { amount: 1, angle: 0 },
    strokes: { flow: 'facet', straight: true, size: 26, len: 3.4, dry: 0.3 }, edge: { rough: 3 }, receive: 0.6, ground: true });
  // the bale (a bamboo bench) near the right, with the pelita on it
  pic.shape({ points: K.rect(1180, 760, 1600, 800, 8), ramp: ['#a09070', '#7a6a52', '#54483a'], shade: { mode: 'cut', at: 0.3 }, round: 0.3, texture: { amount: 0.8, angle: 0 }, strokes: { flow: 'facet', size: 16, len: 4, straight: true }, edge: { rough: 2 }, receive: 0.6 });
  for (const x of [1220, 1560]) pic.shape({ points: K.rect(x - 12, 800, x + 12, 900, 4), ramp: ['#7a6a52', '#54483a'], shade: null, round: 0, texture: { amount: 0.6 }, strokes: false, edge: { rough: 1.5 }, receive: 0.6 });
  const pel = K.pelita(pic, 1360, 762, 1.3, { floor: 800 });
  hs.forEach((h) => h.door.open(0.9));
  const update = (t) => {
    const k = o.k ?? Math.min(1, t / 8);
    K.waktu(pic, k, { stars });
    moon.rise(Math.min(1, t / 6), 700); moon.tick(t); clouds.tick(t);
    pel.tick(t, { wind: 0.4 * Math.sin(t * 0.7), k: o.out ? Math.max(0, 1 - Math.max(0, t - 7) / 1.2) ** 0.6 : 1 });
  };
  return { pic, W, H, update };
}
