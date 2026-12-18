// The turning-head sheet (kit/head.js): each row one character, each column one yaw (-1 profile left ..
// 1 profile right), every head alive (blinks, hair). ?set=b: the child and the setan. ?turn=1: every
// head turns through the whole range over t (0..8), with expressions on the way. ?t= freezes time.
import { Picture } from './engine/index.js';
import * as K from './kit/index.js';

const W = 1600, H = 1000, q = new URLSearchParams(location.search);
const SET = q.get('set') === 'b', TURN = q.has('turn');
const CHAR = {
  bayu: { P: { skin: '#c08458', shirt: '#4a6aa0', shirtShade: '#2a3a68' }, hair: 'short' },
  ibu: { P: { skin: '#cc9468', shirt: '#4a8a88', shirtShade: '#2a5060', veil: '#c88a90', veilShade: '#7a4a60' }, hair: 'veil' },
  kakek: { P: { skin: '#b88462', hair: '#c4c4bc', hairShade: '#7a7a74', shirt: '#dcdccc', shirtShade: '#8a8ea0', cap: '#2a2238' }, hair: 'bald', cap: 'peci', beard: true, age: 0.8 },
  anak: { P: { skin: '#d09468', shirt: '#ecece0', shirtShade: '#9aa0b4' }, hair: 'short', eye: 1.2, locks: 7 },
  kunti: { ...K.FACES.kunti, P: { ...K.FACES.kunti.P, shirt: '#e8e6de', shirtShade: '#a8acb0' } },
  wewe: { ...K.FACES.wewe, P: { ...K.FACES.wewe.P, shirt: '#3a3848', shirtShade: '#1e1c28' } },
};
const ROWS = SET ? ['anak', 'kunti', 'wewe'] : ['bayu', 'ibu', 'kakek'];
const YAWS = [-1, -0.5, 0, 0.5, 1];
const EXPR = [{}, { smile: 0.8, low: 0.2 }, { brow: 1, tilt: 0.6, open: 0.5, pupil: 0.7 }, { brow: -1, tilt: -0.6, smile: -0.5 }, { gaze: [0.6, 0.2] }];
export function sheet() {
  const pic = new Picture({ seed: 11, bg: '#d8d4c8', haze: '#c8ccc8', hazeAmt: 0.3, key: [-0.6, -1], fill: { color: '#c8d4e0', amount: 0.3 }, paper: 1, shadows: false, vignette: 0.1 });
  pic.shape({ points: [[-50, -50], [800, -60], [1650, -50], [1650, 1050], [800, 1060], [-50, 1050]], color: '#cfc8b4', shade: null, round: 0, wash: 0.5, texture: { amount: 0.8 }, strokes: false, edge: { rough: 2 }, receive: 0 });
  const heads = [], ONE = q.get('one');
  if (ONE) {   // ?one=bayu: one big head turning profile -> front -> profile over t 0..8, expressions on the way
    const ch = CHAR[ONE], body = K.torso(pic, 800, 380, 420, { P: ch.P, veil: ch.hair === 'veil', len: 1.4 });
    heads.push({ h: K.head(pic, 800, 380, 420, ch), body, one: true, i: 0, setan: ONE === 'kunti' || ONE === 'wewe' });
  } else ROWS.forEach((name, r) => YAWS.forEach((yaw, c) => {
    const x = 160 + c * 320, y = 120 + r * 320, Hh = 150, ch = CHAR[name];
    const body = K.torso(pic, x, y, Hh, { P: ch.P, veil: ch.hair === 'veil', len: 1.25 });
    heads.push({ h: K.head(pic, x, y, Hh, ch), body, yaw, i: r * 5 + c, e: EXPR[c], setan: name === 'kunti' || name === 'wewe' });
  }));
  const update = (t) => {
    for (const { h, body, yaw, i, e, setan, one } of heads) {
      if (one) {   // hold at each side and at the front, turn between (eased)
        const k = K.M.keys([[0, -1], [0.8, -1, 'io'], [2.6, 0, 'io'], [3.8, 0, 'io'], [5.6, 1, 'io'], [6.4, 1, 'io'], [8, -1, 'io']])(t);
        const ex = K.M.keys([[0, { smile: 0, brow: 0, tilt: 0, open: 0 }], [3, { smile: 0, brow: 0, tilt: 0, open: 0 }, 'io'], [3.6, { smile: 0.9, brow: 0.2, tilt: 0, open: 0.15 }, 'io'], [5, { smile: 0.9, brow: 0.2, tilt: 0, open: 0.15 }, 'io'], [5.8, { smile: -0.5, brow: 1, tilt: 0.6, open: 0.4 }, 'io']])(t);
        h.pose({ ...ex, yaw: k, blink: !setan && (t % 3.1) < 0.12 ? 1 : 0, gaze: [0, 0] }, t); body.pose(k); continue;
      }
      const y = TURN ? Math.sin((t / 8) * Math.PI * 2 + i * 0.3) : yaw;
      const blink = !setan && ((t + i * 0.7) % 3.4) < 0.12 ? 1 : 0;
      h.pose({ ...(TURN ? EXPR[Math.floor(t / 1.6 + i) % 5] : e), yaw: y, blink }, t);
      body.pose(y);
    }
  };
  return { pic, W, H, update };
}
