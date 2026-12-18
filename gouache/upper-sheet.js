// The upper-body sheet (kit/upper.js): close-up gestures front on and turned, people and setan.
// ?t= freezes time; ?one=N shows pose N big, ?turn=1 turns every figure slowly (-0.6 .. 0.6).
import { Picture, shapes as SH } from './engine/index.js';
import * as K from './kit/index.js';

const W = 1600, H = 1000, q = new URLSearchParams(location.search), TURN = q.has('turn');
const BAYU = { P: { skin: '#c08458', shirt: '#4a6aa0', shirtShade: '#2a3a68' }, hair: 'short' };
const IBU = { P: { skin: '#cc9468', shirt: '#4a8a88', shirtShade: '#2a5060', veil: '#c88a90', veilShade: '#7a4a60' }, hair: 'veil', sleeve: 1 };
const KUNTI = { ...K.FACES.kunti, P: { ...K.FACES.kunti.P, shirt: '#e8e6de', shirtShade: '#a8acb0' }, sleeve: 1 };
const WEWE = { ...K.FACES.wewe, P: { ...K.FACES.wewe.P, shirt: '#3a3848', shirtShade: '#1e1c28' }, sleeve: 0.2 };
// each: who, head/body yaw, arms, face, a phone in the R hand
const POSES = [
  { who: BAYU, name: 'diam', c: {} },
  { who: BAYU, name: 'ponsel', phone: true, c: { yaw: 0.1, gaze: [0, 0.6], L: { at: [-0.32, 1.75, 1.2], elbow: [-0.5, 1, -0.4], hand: { curl: 0.6, palm: false, up: 1 } }, R: { at: [0.3, 1.7, 1.25], elbow: [0.5, 1, -0.4], hand: { curl: 0.5, palm: false, thumb: 0.6, up: 1 } } } },
  { who: BAYU, name: 'tutup mulut', c: { yaw: -0.15, brow: 1, tilt: 0.6, lid: -0.8, R: { at: [0.02, 0.72, 0.85], elbow: [0.4, 1, 0], hand: { curl: 0.15, palm: false, thumb: 0.5 } } } },
  { who: BAYU, name: 'stop', c: { yaw: 0.2, brow: 0.6, tilt: 0.4, open: 0.3, L: { at: [-1.25, 0.25, 0.9], elbow: [-0.6, 1, -0.2], hand: { curl: 0, spread: 1, palm: true, thumb: 0 } } } },
  { who: IBU, name: 'menunjuk', c: { yaw: 0.45, brow: -0.5, tilt: -0.3, R: { at: [1.6, 1.0, 1.6], elbow: [0.4, 1, -0.6], hand: { curl: 0.85, point: true, palm: false } } } },
  { who: IBU, name: 'pipi', c: { yaw: -0.3, smile: -0.4, tilt: 0.6, L: { at: [-0.42, 0.62, 0.45], elbow: [-0.2, 1, 0], hand: { curl: 0.1, palm: false } } } },
  { who: KUNTI, name: 'meraih', c: { yaw: 0, pupil: 0.3, open: 0.6, L: { at: [-0.5, 0.95, 3.2], elbow: [-0.3, 1, 0], hand: { curl: 0.4, spread: 0.6, palm: false, up: 0.8 } }, R: { at: [0.55, 1.05, 3.2], elbow: [0.3, 1, 0], hand: { curl: 0.4, spread: 0.6, palm: false, up: 0.8 } } } },
  { who: WEWE, name: 'mengintai', c: { yaw: 0.55, smile: 0.6, low: 0.5, R: { at: [1.4, -0.2, 0.8], elbow: [1, 0.6, -0.4], hand: { curl: 0.5, spread: 0.8, palm: false } } } },
];
export function sheet() {
  const pic = new Picture({ seed: 11, bg: '#d8d4c8', haze: '#c8ccc8', hazeAmt: 0.3, key: [-0.6, -1], fill: { color: '#c8d4e0', amount: 0.3 }, paper: 1, shadows: false, vignette: 0.1 });
  pic.shape({ points: [[-50, -50], [800, -60], [1650, -50], [1650, 1050], [800, 1060], [-50, 1050]], color: '#cfc8b4', shade: null, round: 0, wash: 0.5, texture: { amount: 0.8 }, strokes: false, edge: { rough: 2 }, receive: 0 });
  const one = q.has('one') ? +q.get('one') : null, list = one === null ? POSES.map((p, i) => [p, i]) : [[POSES[one], 0]];
  const figs = list.map(([p, i]) => {
    const big = one !== null, x = big ? 800 : 200 + (i % 4) * 400, y = big ? 300 : 130 + Math.floor(i / 4) * 470, Hh = big ? 330 : 120;
    const up = K.upper(pic, x, y, Hh, p.who);
    if (p.phone) pic.shape({ bone: up.hand('R'), points: K.rrect(-Hh * 0.2, Hh * 0.05, Hh * 0.2, Hh * 0.8, Hh * 0.06), color: '#2a2c34', shade: null, round: 0.3, texture: { amount: 0.3 }, strokes: false, edge: { rough: 0.6, pool: 0.2 }, receive: 0.3 });
    return { up, p, i };
  });
  const update = (t) => {
    for (const { up, p, i } of figs) {
      const setan = p.who === KUNTI || p.who === WEWE, blink = !setan && ((t + i * 0.7) % 3.4) < 0.12 ? 1 : 0;
      up.pose({ ...p.c, yaw: TURN ? 0.6 * Math.sin(t * 0.8 + i) : p.c.yaw ?? 0, blink }, t);
    }
  };
  return { pic, W, H, update };
}
