// The close-up sheet (K.closeup, kit/cast.js CLOSE): the cast as turning upper bodies, people above,
// setan below, each in one gesture of its own. ?turn=1: everyone turns slowly; ?t= freezes time.
import { Picture } from './engine/index.js';
import * as K from './kit/index.js';

const W = 1600, H = 1000, TURN = new URLSearchParams(location.search).has('turn');
const ROW = [
  ['bapak', { yaw: -0.35, brow: -0.3, R: { at: [0.5, 2.0, 1.0], elbow: [0.5, 1, -0.4], hand: { curl: 0.9, up: 0.5 } } }],
  ['kakek', { yaw: 0.25, smile: 0.5, L: { at: [-0.35, 2.2, 1.1], elbow: [-0.5, 1, -0.3], hand: { curl: 0.7, up: 0.3 } } }],
  ['ibu', { yaw: -0.2, brow: 0.8, tilt: 0.6, L: { at: [-0.3, 0.6, 0.6], elbow: [-0.3, 1, 0], hand: { curl: 0.1, palm: false } } }],
  ['pemuda', { yaw: 0.15, gaze: [0, 0.6], L: { at: [-0.32, 1.75, 1.2], elbow: [-0.5, 1, -0.4], hand: { curl: 0.6, palm: false, up: 1 } }, R: { at: [0.3, 1.7, 1.25], elbow: [0.5, 1, -0.4], hand: { curl: 0.5, palm: false, thumb: 0.6, up: 1 } } }],
  ['anak', { yaw: 0.4, smile: 0.9, open: 0.3, R: { at: [1.3, 0.0, 0.6], elbow: [0.6, 1, -0.2], hand: { curl: 0, spread: 1, palm: true } } }],
  ['kunti', { yaw: 0, pupil: 0.3, open: 0.5, L: { at: [-0.5, 1.0, 3.0], elbow: [-0.3, 1, 0], hand: { curl: 0.45, spread: 0.5, palm: false, up: 0.8 } }, R: { at: [0.55, 1.1, 3.0], elbow: [0.3, 1, 0], hand: { curl: 0.45, spread: 0.5, palm: false, up: 0.8 } } }],
  ['wewe', { yaw: 0.35, smile: 0.7, open: 0.6, low: 0.5, R: { at: [0.55, 0.75, 2.4], elbow: [1, 0.6, -0.4], hand: { curl: 0.3, spread: 0.9, palm: false, up: 0.6 } } }],
  ['genderuwo', { yaw: -0.3, brow: -1, tilt: -0.6, open: 0.7, smile: -0.4, L: { at: [-1.1, 1.4, 1.6], elbow: [-1, 0.5, -0.4], hand: { curl: 0.5, spread: 0.8, palm: true, up: 0.7 } }, R: { at: [1.1, 1.4, 1.6], elbow: [1, 0.5, -0.4], hand: { curl: 0.5, spread: 0.8, palm: true, up: 0.7 } } }],
  ['tuyul', { yaw: 0.5, smile: 0.8, low: 0.4, gaze: [-0.6, 0], R: { at: [0.4, 1.6, 1.4], elbow: [0.5, 1, -0.3], hand: { curl: 0.85, up: 0.4 } } }],
  ['pocong', { yaw: -0.25, roll: 0.25, open: 0.3, pupil: 0.6 }],
];
const SETAN = new Set(Object.keys(K.SETAN));
export function sheet() {
  const pic = new Picture({ seed: 11, bg: '#d8d4c8', haze: '#c8ccc8', hazeAmt: 0.3, key: [-0.6, -1], fill: { color: '#c8d4e0', amount: 0.3 }, paper: 1, shadows: false, vignette: 0.1 });
  pic.shape({ points: [[-50, -50], [800, -60], [1650, -50], [1650, 1050], [800, 1060], [-50, 1050]], color: '#cfc8b4', shade: null, round: 0, wash: 0.5, texture: { amount: 0.8 }, strokes: false, edge: { rough: 2 }, receive: 0 });
    const one = new URLSearchParams(location.search).get('one'), rows = one ? ROW.filter(([n]) => n === one) : ROW;   // ?one=wewe: that one big
  const figs = rows.map(([name, c], i) => ({ up: one ? K.closeup(pic, name, 800, 330, 300) : K.closeup(pic, name, 160 + (i % 5) * 320, 110 + Math.floor(i / 5) * 500, 108), c, i, life: K.hidup({ name, cls: SETAN.has(name) ? 'setan' : 'manusia' }, { seed: 40 + i }) }));
  const update = (t) => { for (const { up, c, i, life } of figs) up.pose(life.wajah({ ...c, yaw: TURN ? 0.7 * Math.sin(t * 0.7 + i) : c.yaw }, t), t); };   // alive: K.hidup
  return { pic, W, H, update };
}
