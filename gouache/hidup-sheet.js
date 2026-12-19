// The secondary-motion sheet (kit/hidup.js) over t 0..8: close-ups that only hold a pose and are kept alive by
// K.hidup. Row one: people (the old fixed-period blink for comparison, calm, afraid with a fright at t 3,
// a look that jumps: the eyes first, then the head, then the chest, a child); row two: every setan's own way.
import { Picture } from './engine/index.js';
import * as K from './kit/index.js';
import { cells } from './sheet.js';

const PW = 800, PH = 700, CW = 356, CH = 312;
const look = K.M.keys([[0, [0, 0]], [1.5, [0, 0]], [1.51, [0.6, 0.05], 'step'], [4, [0.6, 0.05]], [4.01, [-0.5, 0.25], 'step'], [6.5, [-0.5, 0.25]], [6.51, [0, 0], 'step']]);
const ramp = (t) => K.M.ease.io(Math.max(0, Math.min(1, (t - 2) / 3))) * 0.8;
const CELLS = [
  ['lama: kedip modulo, sisanya diam', 'bapak', { brow: -0.2 }, null],
  ['hidup: tenang', 'bapak', { brow: -0.2 }, { seed: 2 }],
  ['hidup: takut naik, kaget t=3', 'ibu', {}, { seed: 3, fear: ramp, kaget: [3] }],
  ['lihat: mata, lalu kepala, lalu badan', 'pemuda', {}, { seed: 4, look }],
  ['hidup: anak', 'anak', { smile: 0.5 }, { seed: 5 }],
  ['kunti: menatap, melayang tanpa angin', 'kunti', { pupil: 0.3, open: 0.3 }, { seed: 6 }],
  ['wewe: semua terlalu lambat', 'wewe', { smile: 0.7, open: 0.4 }, { seed: 7 }],
  ['genderuwo: napas hewan, dengus', 'genderuwo', { brow: -1, tilt: -0.6, open: 0.4, smile: -0.4 }, { seed: 8 }],
  ['tuyul: diam mati, lalu patah', 'tuyul', { smile: 0.8 }, { seed: 9 }],
  ['pocong: kepala terkulai', 'pocong', { open: 0.3, pupil: 0.6 }, { seed: 10 }],
];

function plate(name, setan) {
  const pic = new Picture({ seed: 11, bg: setan ? '#9aa4b4' : '#d8d4c8', haze: '#c8ccc8', hazeAmt: 0.3, key: [-0.6, -1], fill: { color: '#c8d4e0', amount: 0.3 }, paper: 1, shadows: false, vignette: 0.1 });
  pic.shape({ points: [[-50, -50], [PW / 2, -60], [PW + 50, -50], [PW + 50, PH + 50], [PW / 2, PH + 60], [-50, PH + 50]], color: setan ? '#8a94a8' : '#cfc8b4', shade: null, round: 0, wash: 0.5, texture: { amount: 0.8 }, strokes: false, edge: { rough: 2 }, receive: 0 });
  return { pic, up: K.closeup(pic, name, PW / 2, 250, 170) };
}

export function rows() {
  const els = [...cells('t1', CELLS.slice(0, 5).map(([l]) => [CW, CH, l])), ...cells('t2', CELLS.slice(5).map(([l]) => [CW, CH, l]))];
  const go = CELLS.map(([, name, base, o], i) => { const setan = i >= 5, P = plate(name, setan); return { ...P, base, life: o && K.hidup({ name, cls: setan ? 'setan' : 'manusia' }, o) }; });
  const zoom = Math.min(CW / 720, CH / 630);
  const views = els.map((el, i) => ({ el, picture: go[i].pic, cam: { x: PW / 2, y: 330, zoom } }));
  return [{ views, update(t) {
    for (const g of go) g.up.pose(g.life ? g.life.wajah(g.base, t) : { ...g.base, blink: ((t + 0.7) % 3.4) < 0.12 ? 1 : 0 }, t);
  } }];
}
