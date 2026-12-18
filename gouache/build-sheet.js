// The buildings sheet (kit/build.js): the three walls, a window and a door at three openings, then a
// kampung street of three houses whose doors and shutters shut as t runs 0..3 (?t=, ?time=day|maghrib|night).
import { Picture, shapes as SH } from './engine/index.js';
import * as K from './kit/index.js';

const W = 2400, H = 1350;
const BG = { maghrib: ['#c8ccd0', '#8fa0b0', '#5e7468'], day: ['#e8e4d4', '#a8c4d4', '#7a8a5a'], night: ['#3a4258', '#1c2234', '#262c2a'] };
export function sheet(o = {}) {
  const time = o.time ?? 'maghrib', bg = BG[time];
  const pic = new Picture({ seed: 41, bg: bg[0], haze: '#b0bcc4', hazeAmt: 0.4, key: [-0.8, -0.6], bloom: 0.6, lightWarm: 0.14, paper: 1, scatter: 0.2, airGlow: 0.03, vignette: 0.1,
    fill: { color: '#a8b8d0', amount: 0.3 }, shadows: false });
  pic.shape({ points: K.rect(-60, -60, W + 60, 560, 8), color: bg[0], shade: null, round: 0, wash: 0.5, texture: { amount: 0.8 }, strokes: false, edge: { rough: 0 }, receive: 0 });
  // row 1: the walls, then a window and a door, each at three openings
  K.wall(pic, [60, 60, 500, 500], { kind: 'gedek', paint: time });
  K.wall(pic, [560, 60, 1000, 500], { kind: 'papan', paint: time });
  K.wall(pic, [1060, 60, 1500, 500], { kind: 'plester', paint: time });
  const ws = [0, 0.5, 1].map((k, i) => { K.wall(pic, [1560 + i * 270, 60, 1800 + i * 270, 270], { kind: 'plester', paint: time, cracks: 0, seed: i });
    return K.window(pic, [1630 + i * 270, 110, 1730 + i * 270, 230], { paint: time, lit: i === 2, shut: k }); });
  const ds = [0, 0.5, 1].map((k, i) => { K.wall(pic, [1560 + i * 270, 290, 1800 + i * 270, 500], { kind: 'papan', paint: time, seed: 9 + i });
    return K.door(pic, [1630 + i * 270, 320, 1730 + i * 270, 500], { paint: time, lit: true, open: k }); });
  // row 2: the street: sky, a far ground, three houses, the road
  pic.shape({ points: K.rect(-60, 560, W + 60, 1100, 8), ramp: [bg[1], bg[1]], grade: { color: bg[0], from: 600, to: 1050 }, shade: null, round: 0, wash: 0.5, texture: { amount: 0.8 }, strokes: false, edge: { rough: 0 }, receive: 0 });
  pic.shape({ points: K.rect(-60, 1080, W + 60, H + 60, 8), ramp: [bg[2], bg[2]], shade: null, round: 0, texture: { amount: 1, angle: 0 }, strokes: { flow: 'facet', straight: true, size: 26, len: 3.4, dry: 0.3 }, edge: { rough: 3 }, receive: 0.2 });
  const hs = [K.house(pic, 420, 1120, 560, 300, { paint: time, wall: 'gedek', lit: true, roof: 'genteng' }),
    K.house(pic, 1200, 1130, 640, 330, { paint: time, wall: 'papan', lit: true, roof: 'seng', windows: [0.62, 0.84] }),
    K.house(pic, 1980, 1120, 560, 300, { paint: time, wall: 'plester', lit: time !== 'day', roof: 'genteng', doorAt: 0.7, windows: [0.28], hinge: 'right' })];
  const update = (t) => {
    // the kampung shuts at maghrib: one door after another, then the shutters
    hs.forEach((h, i) => { const k = Math.max(0, Math.min(1, (t - 0.4 - i * 0.7) / 0.6)); h.door.open(1 - k * k * (3 - 2 * k)); h.windows.forEach((w) => w.shut(Math.max(0, Math.min(1, (t - 1 - i * 0.7) / 0.6)))); });
  };
  return { pic, W, H, update };
}
