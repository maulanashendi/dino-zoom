// Test sheet for the gouache medium. No story: every part of the medium, row by row.
import { Picture, rng, shapes as SH } from './engine/index.js';
import { q, cells, run } from './sheet.js';
import { night as nightScene } from './night.js';

const night = () => nightScene({ boil: q.get('boil') === '0' ? 0 : 1 });

const DAY = { bg: '#e9e0c9', haze: '#c9d6cf', key: [-0.65, -0.75], lightWarm: 0.05 };

// ------------------------------------------------------------------ row 1
function row1() {
  const pic = new Picture({ ...DAY, seed: 101 });
  const views = [];
  const blobPts = (x) => SH.blob(x, 0, 66, 56, { seed: 5, n: 8, irregular: 0.14, rot: -0.3 });
  const tex = { amount: 1, speckle: 1, angle: -0.9 };
  const paints = ['#4f8fb0', '#c2603e', '#dba545', '#6b9b48', '#f0b78f'];
  paints.forEach((c, i) => {
    pic.shape({ points: blobPts(i * 300), color: c, shade: { mode: 'cut', at: 0.05 }, light: { amount: 0.8 }, texture: tex, line: { width: 1.6 } });
  });
  const T = '#4f8fb0';
  const steps = [
    ['base only', { shade: null, texture: null }],
    ['+ cut shade', { shade: { mode: 'cut', at: 0.05 }, texture: null }],
    ['+ soft shade', { shade: { mode: 'soft', at: 0.0, soft: 0.6 }, texture: null }],
    ['+ texture', { shade: { mode: 'cut', at: 0.05 }, light: { amount: 0.8 }, texture: tex }],
    ['+ line', { shade: { mode: 'cut', at: 0.05 }, light: { amount: 0.8 }, texture: tex, line: { width: 1.6 } }],
  ];
  steps.forEach(([, o], i) => pic.shape({ points: blobPts((i + 5) * 300), color: T, ...o }));
  const labels = ['teal', 'rust', 'ochre', 'leaf', 'skin', ...steps.map((s) => s[0])];
  const els = cells('r1', labels.map((l) => [178, 200, l]));
  els.forEach((el, i) => views.push({ picture: pic, el, cam: { x: i * 300, y: 0, zoom: 1 } }));
  return { views, update() {} };
}

// ------------------------------------------------------------------ row 2
function row2() {
  const pic = new Picture({ ...DAY, seed: 202 });
  const kinds = [
    ['rough edge', { rough: 2.2, pool: 0.1 }],
    ['soft edge', { rough: 0.5, soft: 1.3, pool: 0 }],
    ['pooling edge', { rough: 1.0, pool: 1.0 }],
  ];
  const views = [];
  const els = cells('r2', kinds.map(([l]) => [620, 300, l]));
  kinds.forEach(([, edge], i) => {
    const x = i * 1000;
    pic.shape({ points: SH.blob(x + 60, 30, 120, 90, { seed: 9, n: 7 }), color: '#cf8a4c', shade: { mode: 'cut', at: 0.3 }, edge, texture: { amount: 1 } });
    pic.shape({ points: SH.blob(x, 0, 90, 80, { seed: 3, n: 8 }), color: '#4c86a6', shade: { mode: 'cut', at: 0.1 }, light: { amount: 0.7 }, edge, texture: { amount: 1, angle: -0.7 } });
    views.push({ picture: pic, el: els[i], cam: { x: x + 75, y: -20, zoom: 4 } });
  });
  return { views, update() {} };
}

// ------------------------------------------------------------------ row 3
function row3() {
  const pic = new Picture({ ...DAY, seed: 303, bg: '#e6dcc0' });
  const r = rng(303, 1);
  // -- leaf cluster around (0,0)
  pic.shape({ points: SH.blob(0, 30, 150, 120, { seed: 4, n: 10, irregular: 0.2 }), color: '#2f5a3a', shade: null, texture: { amount: 0.8 }, depth: 0.15 });
  const greens = ['#4d8b44', '#64a04d', '#3f7742', '#78ad55', '#57924a'];
  for (let i = 0; i < 17; i++) {
    const a = -Math.PI / 2 + (i / 16 - 0.5) * 3.4 + r.signed(0.12);
    const len = r.range(85, 130), wid = len * r.range(0.36, 0.46);
    const bx = Math.cos(a) * 18, by = 70 + Math.sin(a) * 10;
    pic.shape({
      points: SH.leaf(bx, by, len, wid, a, { seed: 40 + i }), color: greens[i % greens.length],
      shade: { mode: 'cut', at: r.range(-0.1, 0.15) }, light: { amount: 0.55 }, texture: { amount: 1 },
      line: i % 3 === 0 ? { width: 1.3 } : undefined, edge: { rough: 1.1, pool: 0.45 },
    });
  }
  // -- grass patch around (1000,0)
  const gx = 1000;
  pic.shape({ points: SH.blob(gx, 120, 280, 70, { seed: 12, n: 10, irregular: 0.08 }), color: '#78994a', shade: { mode: 'soft', at: 0.25, soft: 0.6 }, round: 0.3, texture: { amount: 1, angle: 0 } });
  const blades = [['#4c7a3c', 0.25], ['#5f8f43', 0.1], ['#7aab4f', 0], ['#93c060', 0]];
  blades.forEach(([c, depth], layer) => {
    for (let i = 0; i < 22; i++) {
      const x = gx - 230 + r.range(0, 460), y = 105 + layer * 14 + r.range(0, 10);
      const h = r.range(50, 120) * (1 - layer * 0.12), w = r.range(7, 12);
      pic.shape({ points: SH.blade(x, y, h, w, r.signed(0.35), { seed: 500 + layer * 50 + i }), color: c, depth,
        shade: { mode: 'cut', at: 0.0 }, light: { amount: 0.6 }, texture: { amount: 0.8 }, edge: { rough: 0.8, inner: 3 }, step: 4 });
    }
  });
  // -- tree trunk around (2000,0)
  const tx = 2000;
  pic.shape({ points: SH.blob(tx, 210, 230, 40, { seed: 2, n: 9, irregular: 0.1 }), color: '#86a356', shade: { mode: 'soft', at: 0.3 }, round: 0.2, texture: { amount: 1, angle: 0 } });
  pic.shape({ points: SH.trunk(tx, 215, 460, 120, 82, { seed: 8, lean: 0.03, flare: 0.7 }), color: '#8a6648',
    shade: { mode: 'cut', at: -0.1 }, light: { amount: 0.75 }, texture: { amount: 1.2 }, line: { width: 1.8 }, edge: { rough: 1.3, pool: 0.5 } });
  for (let i = 0; i < 6; i++) {
    const y = 160 - i * 62 + r.signed(10), x = tx + r.signed(30);
    pic.shape({ points: [[x - 3, y], [x + 2, y - 26 - r.range(0, 20)], [x + 5, y + 2]], color: '#5e4433', shade: null, texture: { amount: 0.5 }, edge: { rough: 0.7, inner: 2 } });
  }
  pic.shape({ points: SH.wedge(tx + 30, -110, 62, 16, -0.5), color: '#6d4f39', shade: { mode: 'cut', at: 0.0 }, texture: { amount: 0.6 } });
  pic.shape({ points: SH.wedge(tx - 36, -30, 46, 13, Math.PI + 0.5), color: '#6d4f39', shade: { mode: 'cut', at: 0.0 }, texture: { amount: 0.6 } });
  const els = cells('r3', [[620, 460, 'leaf cluster'], [620, 460, 'grass patch'], [620, 460, 'tree trunk']]);
  return {
    views: [
      { picture: pic, el: els[0], cam: { x: 0, y: 0, zoom: 1.35 } },
      { picture: pic, el: els[1], cam: { x: gx, y: 40, zoom: 1.0 } },
      { picture: pic, el: els[2], cam: { x: tx, y: 0, zoom: 0.92 } },
    ], update() {},
  };
}

// ------------------------------------------------------------------ row 4 (night)
function row4() {
  const { pic, W, H, update } = night();
  const [el] = cells('r4', [[W, H, 'lantern lights trunk, ground and head; fireflies; sparkles; far / mid / near haze']]);
  return { views: [{ picture: pic, el, cam: { x: W / 2, y: H / 2, zoom: 1 } }], update };
}

// ------------------------------------------------------------------ row 5
function row5() {
  const pic = new Picture({ ...DAY, seed: 505 });
  const bones = [], views = [];
  const els = cells('r5', [[460, 300, 'rotate'], [460, 300, 'scale'], [460, 300, 'rotate + scale + move'], [460, 300, 'two bones bend']]);
  for (let i = 0; i < 3; i++) {
    const b = pic.bone({ x: i * 600, y: 0 });
    pic.shape({ points: SH.blob(0, 0, 90, 70, { seed: 5, n: 8, irregular: 0.14 }), bone: b, color: ['#4f8fb0', '#c2603e', '#6b9b48'][i],
      shade: { mode: 'cut', at: 0.05 }, light: { amount: 0.8 }, texture: { amount: 1.2, angle: -0.6 }, line: { width: 1.8 } });
    bones.push(b);
    views.push({ picture: pic, el: els[i], cam: { x: i * 600, y: 0, zoom: 1 } });
  }
  const root = pic.bone({ x: 1800 - 130, y: 40 }), tip = pic.bone({ parent: root, x: 130, y: 0 });
  const leafPts = SH.leaf(0, 0, 260, 90, 0, { seed: 3, bend: 0 });
  pic.shape({ points: leafPts, bones: [root, tip], weight: (x) => Math.min(1, Math.max(0, (x - 90) / 100)),
    color: '#5d9a4a', shade: { mode: 'cut', at: 0.0 }, light: { amount: 0.7 }, texture: { amount: 1.2 }, line: { width: 1.5 } });
  // tip bone carries the outer half: its local coords are the rest pose minus (130,0)
  tip.restOffset = 130;
  views.push({ picture: pic, el: els[3], cam: { x: 1800, y: 20, zoom: 1 } });
  return {
    views,
    update(t) {
      bones[0].set({ rot: t * 0.5 });
      bones[1].set({ s: 1 + 0.35 * Math.sin(t * 0.9) });
      bones[2].set({ rot: -t * 0.35, s: 0.85 + 0.3 * Math.sin(t * 0.7), x: 1200 + 40 * Math.sin(t * 0.5), y: 20 * Math.cos(t * 0.6) });
      root.set({ rot: -0.15 + 0.1 * Math.sin(t * 0.8) });
      // tip bone maps rest-pose local points: world = root * T(130) * R(bend) * T(-130)
      const bend = 0.5 * Math.sin(t * 1.1);
      const c = Math.cos(bend), s = Math.sin(bend);
      tip.set({ rot: bend, x: 130 - (c * 130), y: -(s * 130) });
    },
  };
}

// ------------------------------------------------------------------ main
run(() => [row1(), row2(), row3(), row4(), row5()], { solo: q.get('solo') === '4' ? night : null });
