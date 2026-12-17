// Test sheet for the gouache medium. No story: every part of the medium, row by row.
import { Renderer, Picture, rng, shapes as SH } from './engine/index.js';

const q = new URLSearchParams(location.search);
const FIXED_T = q.has('t') ? parseFloat(q.get('t')) : null;
const SOLO = q.get('solo');

// ------------------------------------------------------------------ helpers
function cells(rowId, list) {
  const row = document.getElementById(rowId);
  return list.map(([w, h, label]) => {
    const d = document.createElement('div'); d.className = 'cell';
    d.style.width = w + 'px'; d.style.height = h + 'px';
    if (label) { const s = document.createElement('span'); s.textContent = label; d.appendChild(s); }
    row.appendChild(d); return d;
  });
}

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
export function night() {
  const pic = new Picture({ seed: 404, bg: '#163a4d', haze: '#3b6f80', hazeAmt: 0.75, key: [-0.2, -1], bloom: 1.25, bloomTint: '#ffcf8a', lightWarm: 0.22, scatter: 0.4, airGlow: 0.05, vignette: 0.32, boil: q.get('boil') === '0' ? 0 : 1 });
  const r = rng(404, 2);
  const W = 1888, H = 700;
  // sky wash
  pic.shape({ points: [[-40, -40], [W + 40, -40], [W + 40, H * 0.75], [-40, H * 0.8]], color: '#1c465b', shade: { mode: 'soft', at: 0.2, soft: 0.9, color: '#133346' }, round: 0, texture: { amount: 0.6, angle: 1.4 }, depth: 0.4 });
  const layer = (n, depth, wb, color, seed, y0, cast = false) => {
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * (W / n) + r.signed(W / n * 0.3), w = wb * r.range(0.8, 1.2);
      pic.shape({ points: SH.trunk(x, y0, y0 + 120, w, w * 0.75, { seed: seed + i, lean: r.signed(0.06), flare: 0.3 }), color, depth, cast,
        shade: { mode: 'cut', at: 0.1 }, texture: { amount: 1 }, edge: { rough: 1.0 } });
    }
  };
  layer(9, 0.9, 50, '#285a6e', 10, 520);       // haze 1 (far)
  layer(6, 0.6, 80, '#22536a', 30, 560);       // haze 2
  pic.shape({ points: [[-40, 520], [W * 0.3, 505], [W * 0.7, 515], [W + 40, 500], [W + 40, 580], [-40, 585]], color: '#2f6a6a', shade: null, texture: { amount: 1, angle: 0 }, depth: 0.45, round: 0, ground: true });
  layer(4, 0.3, 120, '#1f4e66', 50, 600, true);      // haze 3 (near-ish)
  // ground, near
  pic.shape({ points: [[-40, 560], [W * 0.25, 548], [W * 0.5, 556], [W * 0.75, 545], [W + 40, 556], [W + 40, H + 40], [-40, H + 40]],
    color: '#245553', shade: { mode: 'soft', at: 0.5, soft: 0.8, color: '#1a4143' }, round: 0.05, ground: true, texture: { amount: 1.1, angle: 0.05 }, edge: { rough: 1.5 },
    strokes: { flow: 'blades', size: 4, len: 7, accent: 0, jitter: 0.22, density: 1.3, contrast: 1 } });
  // near trunk next to the lantern
  pic.shape({ points: SH.trunk(800, 612, 760, 170, 120, { seed: 77, lean: -0.04, flare: 0.5 }), color: '#2a6380', cast: true,
    shade: { mode: 'cut', at: 0.25, color: '#1d4a63' }, texture: { amount: 1.3 }, round: 0.95, edge: { rough: 1.4, pool: 0.5 } });
  pic.shape({ points: SH.wedge(870, 240, 70, 18, -0.45), color: '#1b4257', shade: null, texture: { amount: 0.5 } });
  pic.shape({ points: SH.wedge(745, 380, 52, 14, Math.PI + 0.4), color: '#1b4257', shade: null, texture: { amount: 0.5 } });
  // grass: clumps of soft blades, back rows darker and hazier, front rows lighter
  for (let c = 0; c < 46; c++) {
    const cx = r.range(-20, W + 20), cy = r.range(570, 700), back = (700 - cy) / 130;
    const nb = 5 + Math.floor(r() * 5);
    for (let i = 0; i < nb; i++) {
      const x = cx + r.signed(26), y = cy + r.range(0, 10), h = r.range(26, 64) * (1.15 - back * 0.45);
      const col = r.pick(back > 0.5 ? ['#2b6159', '#2f685d', '#336f61'] : ['#3c7a63', '#468468', '#55916d', '#3a735e']);
      pic.shape({ points: SH.blade(x, y, h, r.range(5, 9), r.signed(0.45), { seed: 900 + c * 13 + i }), color: col, depth: back * 0.25,
        shade: { mode: 'soft', at: 0.2, soft: 0.6 }, texture: { amount: 0.6 }, edge: { rough: 0.6, inner: 3, pool: 0.2 }, step: 4.5, round: 0.5 });
    }
  }
  // the head-like blob (skin shade + cheek blush test)
  pic.shape({ points: SH.blob(1185, 455, 72, 78, { seed: 6, n: 9, irregular: 0.05 }), color: '#b27a68', cast: true, receive: 0.6,
    family: { shadeCool: 0.1 }, shade: { mode: 'soft', at: 0.1, soft: 0.6 }, round: 1.0,
    spot: { x: 1160, y: 482, r: 32, amount: 0.55, color: '#d8505a' }, texture: { amount: 0.35 }, strokes: { flow: 'contour', contrast: 0.2, accent: 0.05, density: 1.3 }, edge: { rough: 0.45, pool: 0.5 } });
  // lantern standing on the ground
  const lx = 990, ly = 600;
  pic.shape({ points: SH.arcBand(lx, ly - 196, 46, 7, Math.PI * 1.05, Math.PI * 1.95, 10), color: '#3d3f38', receive: 0.3, shade: null, texture: { amount: 0.5 }, edge: { rough: 0.6, inner: 2 } });
  pic.shape({ points: SH.slab(lx, ly - 14, 112, 26, 0.3), color: '#454a40', receive: 0.3, shade: { mode: 'cut', at: 0.1 }, texture: { amount: 0.8 } });
  pic.shape({ points: SH.slab(lx, ly - 100, 92, 140, 0.45), color: '#f08a3a', emissive: 0.85, shade: null, round: 0, texture: { amount: 1.6, angle: 0.8, speckle: 0.6 }, edge: { rough: 0.8 } });
  pic.shape({ points: SH.blob(lx, ly - 100, 32, 42, { seed: 2, n: 7 }), color: '#fff0b0', emissive: 1.5, shade: null, round: 0, texture: { amount: 0.6, angle: 0.8 }, edge: { soft: 6, rough: 2.5 } });
  pic.shape({ points: [[lx - 50, ly - 170], [lx + 50, ly - 170], [lx + 40, ly - 190], [lx - 40, ly - 190]], color: '#3f443b', receive: 0.3, shade: { mode: 'cut', at: 0.1 }, texture: { amount: 0.8 } });
  pic.shape({ points: SH.slab(lx, ly - 172, 116, 16, 0.4), color: '#4a4f44', receive: 0.3, shade: { mode: 'cut', at: 0.1 }, texture: { amount: 0.8 } });
  for (const s of [-1, 1]) pic.shape({ points: SH.slab(lx + s * 54, ly - 100, 9, 150, 0.4), color: '#3a3e36', receive: 0.3, shade: null, texture: { amount: 0.5 }, edge: { inner: 3 } });
  pic.light({ x: lx, y: ly - 100, z: 46, color: '#ffbf66', intensity: 2.2, range: 640, rim: 1.0, bloom: 46, floor: ly });
  // fireflies and sparkles
  for (let i = 0; i < 30; i++) pic.sparkle({ x: r.range(40, W - 40), y: r.range(120, 660), size: r.range(10, 15), kind: 'firefly', color: '#eaf58a', intensity: 0.9 });
  for (let i = 0; i < 11; i++) pic.sparkle({ x: r.range(60, W - 60), y: r.range(40, 640), size: r.range(16, 30), kind: 'star', color: '#ffe39a', intensity: 1.3 });
  return { pic, W, H };
}

function row4() {
  const { pic, W, H } = night();
  const [el] = cells('r4', [[W, H, 'lantern lights trunk, ground and head; fireflies; sparkles; far / mid / near haze']]);
  return { views: [{ picture: pic, el, cam: { x: W / 2, y: H / 2, zoom: 1 } }], update() {} };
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
const canvas = document.getElementById('gl');
const renderer = new Renderer(canvas, { pageBg: [0.106, 0.11, 0.118], seed: 7 });
let rows;
if (SOLO === '4') {
  document.body.classList.add('solo');
  const { pic, W, H } = night();
  const el = document.createElement('div');
  el.style.cssText = 'position:absolute;left:0;top:0;width:100vw;height:100vh';
  document.body.appendChild(el);
  const view = { picture: pic, el, cam: { x: W / 2, y: H / 2, zoom: 1 } };
  rows = [{ views: [view], update() { view.cam.zoom = Math.max(innerWidth / W, innerHeight / H); } }];
} else {
  rows = [row1(), row2(), row3(), row4(), row5()];
}
const views = rows.flatMap((r) => r.views);

function layout() {
  const w = SOLO ? innerWidth : document.documentElement.scrollWidth;
  const h = SOLO ? innerHeight : document.documentElement.scrollHeight;
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  renderer.dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.resize(w * renderer.dpr, h * renderer.dpr);
  for (const v of views) { const b = v.el.getBoundingClientRect(); v.rect = { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; }
}

function frame(t) {
  for (const r of rows) r.update(t);
  renderer.render(views, t);
}

layout();
addEventListener('resize', layout);
const hud = document.getElementById('hud');
window.__stats = () => ({ ...renderer.stats, width: renderer.size[0], height: renderer.size[1], float16: renderer.floatOK });
window.__bench = (n = 30, t0 = 1) => {
  const gl = renderer.gl, px = new Uint8Array(4);
  frame(t0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const s = performance.now();
  for (let i = 0; i < n; i++) { frame(t0 + i / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  return (performance.now() - s) / n;
};
window.__redraw = () => { layout(); if (FIXED_T !== null) frame(FIXED_T); };
if (FIXED_T !== null) {
  layout(); frame(FIXED_T);
  requestAnimationFrame(() => { window.__ready = true; });
} else {
  let last = performance.now(), acc = 0, cnt = 0;
  const loop = (now) => {
    acc += now - last; last = now; cnt++;
    if (acc > 500) { hud.textContent = `${(acc / cnt).toFixed(1)} ms · ${renderer.stats.triangles} tris · ${renderer.stats.drawCalls} draws`; acc = 0; cnt = 0; }
    frame(now / 1000);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  window.__ready = true;
}
