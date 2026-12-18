// The front-face sheet (kit/face.js): one face in a row of turns and expressions, each alive (blinks,
// hair). ?t= freezes time; the bottom row shows the controls one by one.
import { Picture, shapes as SH } from './engine/index.js';
import * as K from './kit/index.js';

const W = 1600, H = 900;
const ROW = [
  { turn: -0.35, c: {} }, { turn: 0, c: { smile: 1, low: 0.2 } }, { turn: 0.3, c: { brow: 1, tilt: 0.6, open: 0.5, pupil: 0.7 } }, { turn: 0, c: { lid: 0.6, gaze: [0.4, 1] } },
  { turn: 0.2, c: { blink: 1 } }, { turn: -0.2, c: { brow: -1, tilt: -0.6, smile: -0.6 } }, { turn: 0, c: { gaze: [-1, -0.4], pupil: 1.5 } }, { turn: 0.45, c: { smile: 0.6, open: 0.25, low: 0.6 } },
];
const SETAN = new URLSearchParams(location.search).has('setan');
export function sheet() {
  const pic = new Picture({ seed: 11, bg: '#d8d4c8', haze: '#c8ccc8', hazeAmt: 0.3, key: [-0.6, -1], fill: { color: '#c8d4e0', amount: 0.3 }, paper: 1, shadows: false, vignette: 0.1 });
  pic.shape({ points: [[-50, -50], [400, -60], [800, -50], [1200, -60], [1650, -50], [1650, 450], [1650, 950], [800, 950], [-50, 950], [-50, 450]], color: '#cfc8b4', shade: null, round: 0, wash: 0.5, texture: { amount: 0.8 }, strokes: false, edge: { rough: 2 }, receive: 0 });
  const faces = ROW.map((r, i) => {
    const x = 200 + (i % 4) * 400, y = 190 + Math.floor(i / 4) * 440;
    // ?setan=1: the second row is the setan (K.FACES), the kuntilanak and the wewe in turn
    const se = SETAN && i >= 4 ? K.FACES[i % 2 ? 'wewe' : 'kunti'] : null;
    K.bust(pic, x, y, 260, { turn: r.turn, ...(se ? { P: { ...se.P, shirt: i % 2 ? '#3a3848' : '#e8e6de', shirtShade: i % 2 ? '#1e1c28' : '#a8acb0' } } : {}) });
    return { f: K.face(pic, x, y, 260, { turn: r.turn, marks: i === 1 ? [[-0.2, 0.12, 0.012], [-0.17, 0.135, 0.01], [-0.23, 0.14, 0.01]] : [], ...(se ?? {}) }), c: se ? { ...r.c, pupil: i % 2 ? 0.8 : 0.3, smile: i % 2 ? 0.6 : 0 } : r.c, i };
  });
  // ?ap=1: face 0's left pupil is an aperture onto a little day picture, opening over t 1..4
  const q = new URLSearchParams(location.search), AP = q.has('ap');
  let ap = null, day = null, view = { x: W / 2, y: H / 2, zoom: 1 };
  if (AP) {
    day = new Picture({ seed: 3, bg: '#a8c4d8', key: [-0.5, -1], paper: 1, shadows: false });
    day.shape({ points: SH.blob(800, 1000, 1400, 480, { seed: 2, n: 16 }), color: '#7c9a5c', shade: null, round: 0, texture: { amount: 1 }, strokes: { flow: 'facet', size: 20 }, receive: 0 });
    day.shape({ points: SH.blob(500, 300, 90, 90, { seed: 4, n: 12 }), color: '#fff0b8', shade: null, round: 0, texture: null, strokes: false, emissive: 0.6, receive: 0 });
    ap = K.aperture(pic, { bone: faces[0].f.pupil(0), w: 10, h: 10, from: 0.4, rim: 3 });
  }
  const update = (t) => {
    if (AP) { const k = Math.max(0, Math.min(1, (t - 1) / 3)); ap.open(k, { ...view, w: W, h: H }); }
    for (const { f, c, i } of faces) {
      const blink = ((t + i * 0.7) % 3.4) < 0.12 ? 1 : 0;
      f.pose({ ...c, blink: Math.max(blink, c.blink ?? 0) }, t);
    }
  };
  return { pic, W, H, update, inner: AP ? (t) => (t > 1 ? { pic: day, cam: { x: 800, y: 450, zoom: 1 } } : null) : null };
}
