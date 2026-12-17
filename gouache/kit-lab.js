// Test sheet of the kit: every object alone, then the night scene up close.
import { Picture } from './engine/index.js';
import * as K from './kit/index.js';
import { q, cells, run } from './sheet.js';
import { night } from './night.js';

const STUDIO = { seed: 900, bg: '#1d4558', haze: '#3b6f80', hazeAmt: 0.75, key: [-0.3, -1], bloom: 1.0, bloomTint: '#ffcf8a', lightWarm: 0.18, boil: q.get('boil') === '0' ? 0 : 1 };
const CW = 300, CH = 300;

// a studio: a wash and a floor behind each cell, a dim lamp to the left of each object
function studio(pic, n, floor) {
  pic.shape({ points: [[-40, -40], [n * CW + 40, -40], [n * CW + 40, floor + 10], [-40, floor + 10]], color: '#22506a', shade: { mode: 'soft', at: 0.2, soft: 0.9, color: '#173a4e' }, round: 0, texture: { amount: 0.6, angle: 1.4 }, depth: 0.3 });
  pic.shape({ points: [[-40, floor], [n * CW + 40, floor], [n * CW + 40, CH + 40], [-40, CH + 40]], color: K.NIGHT.grassDark, shade: null, round: 0, ground: true, texture: { amount: 1 }, strokes: { flow: 'blades', size: 3.5, len: 6, accent: 0 } });
}
const lamp = (pic, x, y) => pic.light({ x, y, z: 60, color: K.NIGHT.lamp, intensity: 1.3, range: 260, rim: 0.8, floor: 250 });

function row1() {
  const pic = new Picture(STUDIO), n = 6;
  studio(pic, n, 245);
  const X = (i) => i * CW + CW / 2;
  K.grassTuft(pic, X(0), 262, 70);
  K.grassTuft(pic, X(1) - 50, 262, 50); K.grassTuft(pic, X(1) + 40, 266, 90, { n: 9 });
  K.bush(pic, X(2), 262, 95);
  K.leafSpray(pic, X(3) - 110, 40, 260, 0.75, { curl: 0.45 });
  K.flower(pic, X(4) - 40, 265, 120); K.flower(pic, X(4) + 50, 268, 80, { color: K.NIGHT.pink, lean: 0.3 });
  K.grassTuft(pic, X(5) - 30, 264, 60); K.flower(pic, X(5) + 20, 266, 100, { lean: -0.2 }); K.grassTuft(pic, X(5) + 60, 268, 45);
  for (let i = 0; i < n; i++) lamp(pic, i * CW + 40, 150);
  const labels = ['tuft', 'tufts, two sizes', 'bush', 'leaf spray', 'flowers', 'a patch'];
  const els = cells('k1', labels.map((l) => [CW, CH, l]));
  return { views: els.map((el, i) => ({ picture: pic, el, cam: { x: X(i), y: CH / 2, zoom: 1 } })), update: (t) => K.animate(pic, t) };
}

function row2() {
  const pic = new Picture(STUDIO), n = 6;
  studio(pic, n, 245);
  const X = (i) => i * CW + CW / 2;
  [0, 0.3, 0.6, 0.9].forEach((d, i) => K.tree(pic, X(i), 262, 300, 90, { depth: d, cast: d < 0.5 }));
  K.rock(pic, X(4), 266, 80, { cast: true });
  K.lantern(pic, X(5), 262, 1.05, { intensity: 1.6, range: 300 });
  for (let i = 0; i < 5; i++) lamp(pic, i * CW + 30, 160);
  const labels = ['tree, depth 0', 'depth 0.3', 'depth 0.6', 'depth 0.9', 'mossy rock', 'lantern'];
  const els = cells('k2', labels.map((l) => [CW, CH, l]));
  return { views: els.map((el, i) => ({ picture: pic, el, cam: { x: X(i), y: CH / 2, zoom: 1 } })), update: (t) => K.animate(pic, t) };
}

// trees grown from numbers: every species once, then a mixed grove
function rowTrees() {
  const ids = Object.keys(K.SPECIES), n = ids.length, TW = 180, TH = 330;
  const pic = new Picture({ ...STUDIO, seed: 901 });
  pic.shape({ points: [[-40, -40], [n * TW + 40, -40], [n * TW + 40, 300], [-40, 300]], color: '#22506a', shade: { mode: 'soft', at: 0.2, soft: 0.9, color: '#173a4e' }, round: 0, texture: { amount: 0.6, angle: 1.4 }, depth: 0.3 });
  pic.shape({ points: [[-40, 295], [n * TW + 40, 295], [n * TW + 40, TH + 40], [-40, TH + 40]], color: K.NIGHT.grassDark, shade: null, round: 0, ground: true, texture: { amount: 1 }, strokes: { flow: 'blades', size: 3.5, len: 6, accent: 0 } });
  ids.forEach((id, i) => K.plant(pic, id, i * TW + TW / 2, 310, 280 * Math.min(1, 165 / (280 * K.SPECIES[id].wr)), { cast: true }));
  for (let i = 0; i < n; i++) pic.light({ x: i * TW + 20, y: 140, z: 80, color: K.NIGHT.lamp, intensity: 1.1, range: 300, rim: 0.6, floor: 300 });
  const els = cells('kt', ids.map((l) => [TW, TH, l]));
  return { views: els.map((el, i) => ({ picture: pic, el, cam: { x: i * TW + TW / 2, y: TH / 2, zoom: 1 } })), update: (t) => K.animate(pic, t) };
}

function row3() {
  const { pic, update } = night({ boil: STUDIO.boil });
  const els = cells('k3', [[928, 420, 'meadow and the lit trunk, 2×'], [928, 420, 'bush, rock, flowers, 2×']]);
  return { views: [{ picture: pic, el: els[0], cam: { x: 900, y: 560, zoom: 2 } }, { picture: pic, el: els[1], cam: { x: 1600, y: 590, zoom: 2 } }], update };
}

run(() => [row1(), row2(), rowTrees(), row3()]);
