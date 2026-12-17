// Trees grown from numbers: one engine, a species is one line. After code-frames/
// codeframes-anime-scenes (MIT, engine/anime/tree/paintTree2.ts + species.ts): a crown envelope
// (dome or cone, lobed), a skeleton grown into it by space colonization (kinked branches that
// fill the crown, pipe-model widths), leaf clusters on the thin twigs, each lit from its place
// in the crown (lit on the key side and on top, darker underneath and at the rim, patchy), the
// wind in tiers (kit/rig.js): wood leans stiffly from the root, clusters swing on their joints.
// Painted as gouache shapes: wood as tapering ribbons, clusters as lobed masses with a few
// leaves at their rim (a lacy outline, never a hard ellipse).
import { rng, hash01 } from '../engine/hash.js';
import { mix } from '../engine/color.js';
import * as SH from '../engine/shapes.js';
import { NIGHT as P } from './palette.js';
import { sway, cluster } from './rig.js';

// leaf ramps, dark to lit (5 stops picked from the reference's 9-stop ramps), dimmed to the
// night by mixing toward the sky; a scene with other light passes o.ramp
const DAY = {
  green: ['#1f4053', '#295851', '#386f42', '#4d8a40', '#5e9a49'],
  lime: ['#20474f', '#30694d', '#4f8c42', '#7eb44e', '#9ac85c'],
  deep: ['#1a3341', '#214a44', '#2e603b', '#427a3b', '#518942'],
  teal: ['#21394a', '#2b5a58', '#3d7a5e', '#5a9a6a', '#6caa76'],
  olive: ['#353f40', '#53603f', '#737c44', '#959854', '#a9a862'],
  faded: ['#3c3a3a', '#625a44', '#857a52', '#a79a68', '#b8aa78'],
  autumn: ['#3c2c32', '#6a422c', '#9a6030', '#c48a42', '#d6a052'],
  pine: ['#1b313c', '#244a42', '#326246', '#477b4e', '#548856'],
};
export const RAMPS = Object.fromEntries(Object.entries(DAY).map(([k, r]) => [k, r.map((c, i) => mix(c, P.skyDeep, 0.56 - i * 0.05))]));
const BARK = { grey: P.trunk, brown: '#3a4a52', birch: '#8ea6ad', dark: '#2c3a44' };

// Species, in tree units: h = total height, w = crown width. cy: crown centre (fraction of h
// above the root); ryT / ryB: crown half-heights above / below it (fractions of h); taper: the
// dome narrows toward its top; rag: how lobed; fork: where the trunk ends (fraction of h); tw:
// trunk width (fraction of w); wr: crown width (fraction of h); lean, curve: trunk offset and S-bend (fraction of h); wind: a
// RESPONSE class; tiers: conifer bands instead of a branch skeleton; leafy: rim leaves per cluster.
export const SPECIES = {
  oak:    { wr: 0.62, cy: 0.62, ryT: 0.34, ryB: 0.24, taper: 0.28, rag: 1, fork: 0.36, tw: 0.11, bark: 'grey', leaf: 'green', wind: 'heavy' },
  linden: { wr: 0.5, cy: 0.64, ryT: 0.34, ryB: 0.28, taper: 0.16, rag: 0.9, fork: 0.3, tw: 0.1, bark: 'brown', leaf: 'lime', wind: 'heavy' },
  spread: { wr: 0.9, cy: 0.58, ryT: 0.24, ryB: 0.16, taper: 0.6, rag: 1, fork: 0.34, tw: 0.13, bark: 'grey', leaf: 'green', accent: ['olive', 0.18], wind: 'heavy' },
  poplar: { wr: 0.3, cy: 0.6, ryT: 0.4, ryB: 0.34, taper: 0.06, rag: 0.7, fork: 0.16, tw: 0.16, bark: 'grey', leaf: 'deep', wind: 'whippy' },
  birch:  { wr: 0.46, cy: 0.64, ryT: 0.34, ryB: 0.28, taper: 0.22, rag: 1.3, fork: 0.26, tw: 0.08, bark: 'birch', leaf: 'lime', accent: ['olive', 0.16], wind: 'whippy', open: 1.4 },
  faded:  { wr: 0.56, cy: 0.6, ryT: 0.3, ryB: 0.26, taper: 0.3, rag: 1.25, fork: 0.3, tw: 0.1, bark: 'brown', leaf: 'faded', accent: ['olive', 0.35], wind: 'heavy', open: 1.5 },
  autumn: { wr: 0.58, cy: 0.6, ryT: 0.3, ryB: 0.26, taper: 0.28, rag: 1, fork: 0.3, tw: 0.1, bark: 'brown', leaf: 'autumn', accent: ['olive', 0.28], wind: 'heavy' },
  lean:   { wr: 0.52, cy: 0.66, ryT: 0.24, ryB: 0.22, taper: 0.35, rag: 1.2, fork: 0.42, lean: 0.12, curve: -0.05, tw: 0.1, bark: 'grey', leaf: 'green', wind: 'whippy' },
  pine:   { wr: 0.42, cy: 0.55, ryT: 0.45, ryB: 0.38, cone: true, tiers: 7, rag: 0.8, fork: 0.12, tw: 0.09, bark: 'dark', leaf: 'pine', wind: 'conifer' },
  fir:    { wr: 0.5, cy: 0.55, ryT: 0.44, ryB: 0.36, cone: true, tiers: 9, rag: 1.1, fork: 0.1, tw: 0.08, bark: 'brown', leaf: 'deep', wind: 'conifer' },
};
// about 70% greens, 20% faded, 10% autumn: too many autumn trees and the place reads as autumn
export const MIX = { oak: 18, linden: 12, spread: 8, poplar: 10, birch: 8, pine: 10, fir: 8, lean: 4, faded: 14, autumn: 8 };

const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function vnoise(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y), u = sstep(0, 1, x - xi), v = sstep(0, 1, y - yi);
  const h = (i, j) => hash01(i, j, seed);
  return h(xi, yi) * (1 - u) * (1 - v) + h(xi + 1, yi) * u * (1 - v) + h(xi, yi + 1) * (1 - u) * v + h(xi + 1, yi + 1) * u * v;
}

// a leaf clump: a scalloped outline (a bump per leaf mass), flatter and fuller underneath.
// A plain ellipse reads as a lily pad; a few rim leaves on it read as ears.
function clump(cx, cy, rx, ry, seed, rag = 1) {
  const r = rng(seed, 'clump'), n = 6 + Math.floor(r() * 4), m = n * 5, pts = [];
  const size = Array.from({ length: n }, () => r.range(0.6, 1.25)), rot = r() * 6.28;
  for (let i = 0; i < m; i++) {
    const a = rot + (i / m) * Math.PI * 2, k = (i / 5) | 0, f = (i % 5) / 5;
    const bump = Math.sin(Math.PI * f) ** 0.7 * 0.2 * rag * size[k];
    const sy = Math.sin(a) > 0 ? 0.82 : 1;                            // the underside is flatter
    pts.push([cx + Math.cos(a) * rx * (0.86 + bump), cy + Math.sin(a) * ry * sy * (0.86 + bump)]);
  }
  return pts;
}

// pick a species by MIX weights (deterministic from r)
export function pickSpecies(r, mixW = MIX) {
  const ids = Object.keys(mixW), tot = ids.reduce((s, k) => s + mixW[k], 0);
  let u = r() * tot;
  for (const k of ids) { u -= mixW[k]; if (u <= 0) return k; }
  return ids[0];
}

// A tree of `species` standing at (x, y), h tall. o: { w (crown width, default from h), depth,
// seed (variant), ramp (5 colours), bark, cast, leafy (rim leaves per cluster), still, amp }
export function plant(pic, species, x, y, h, o = {}) {
  const sp = typeof species === 'string' ? SPECIES[species] : species;
  const R = rng(pic.seed, 'plant', Math.round(x * 10), Math.round(y * 10), o.seed ?? 0);
  const depth = o.depth ?? 0;
  const w = (o.w ?? h * (sp.wr ?? 0.6)) * R.range(0.92, 1.1);    // variants stretch a little
  const H = h * R.range(0.94, 1.06);
  const ramp = o.ramp ?? RAMPS[sp.leaf], ramp2 = sp.accent ? RAMPS[sp.accent[0]] : ramp;
  const barkCol = o.bark ?? BARK[sp.bark];
  const key = pic.key ? [pic.key[0], pic.key[1]] : [-0.3, -1];
  const kl = Math.hypot(key[0], key[1]) || 1; key[0] /= kl; key[1] /= kl;

  // trunk centre-line: lean + S-bend
  const leanX = (sp.lean ?? 0) * H, curve = (sp.curve ?? 0) * H;
  const trunkAt = (f) => [x + leanX * f ** 1.6 + curve * Math.sin(Math.PI * f) * (1 - 0.4 * f), y - H * sp.fork * f];
  const F = trunkAt(1);
  const CX = x + leanX + R.signed(w * 0.04), CY = y - H * sp.cy;
  const RX = w / 2, RYT = H * sp.ryT, RYB = H * sp.ryB;
  const sd = R() * 100;
  const lobe = (a) => 1 + (sp.rag ?? 1) * (0.08 * Math.sin(a * 3 + 1.2 + sd) + 0.06 * Math.sin(a * 5 + 0.4 + sd * 1.3) + 0.05 * Math.sin(a * 7 + 2.1 + sd * 0.7));
  // normalized distance from the crown centre: < 1 inside
  const envD = (px, py) => {
    const dx = px - CX, dy = py - CY;
    if (sp.cone) {
      const top = CY - RYT, bot = CY + RYB;
      if (py < top || py > bot) return 2;
      const rx = RX * ((py - top) / (RYT + RYB)) ** 0.9 * lobe(py * 0.05);
      return Math.abs(dx) / Math.max(1, rx);
    }
    const ry = dy < 0 ? RYT : RYB;
    const rx = RX * (1 - (sp.taper ?? 0) * Math.max(0, -dy / RYT) ** 2);
    return Math.hypot(dx / rx, dy / ry) / lobe(Math.atan2(dy, dx));
  };

  const wood = o.still ? {} : sway(pic, [x, y], H, { cls: sp.wind, amp: o.amp });
  const stem = wood.bone;
  const hang = (pv) => (stem ? cluster(pic, stem, pv, { height: H }) : {});
  const dCast = depth < 0.5 && o.cast;

  // ---- trunk (to the fork; conifers: all the way up)
  const trunkTop = sp.tiers ? 0.86 / sp.fork : 1;
  const tw = w * sp.tw * (o.girth ?? 1);
  const tpath = [];
  for (let i = 0; i <= 6; i++) tpath.push(trunkAt((i / 6) * trunkTop));
  pic.shape({
    points: SH.ribbon(tpath, (t) => tw * (1 - 0.45 * t) * (1 + 0.5 * Math.max(0, 1 - t / 0.12) ** 2), { cap: { start: 'flat', end: sp.tiers ? 'point' : 'flat' }, step: Math.max(3, H / 40) }),
    color: barkCol, depth, cast: dCast, ...wood, round: 0.95,
    shade: { mode: 'cut', at: 0.2, color: mix(barkCol, P.skyDeep, 0.5) }, texture: { amount: 1.1 },
    edge: { rough: 1.1, pool: 0.4 }, strokes: depth < 0.5 ? undefined : false,
  });

  // ---- leaf clusters: { x, y, rx, ry, pv (pivot), z (0 back .. 1 front) }
  const clusters = sp.tiers ? tierClusters() : grow();

  // tone of a cluster from its place in the crown (paintTree2's leafAt, in 2D)
  const toneOf = (c) => {
    const gx = (c.x - CX) / RX, gy = (c.y - CY) / (c.y < CY ? RYT : RYB);
    const nz = vnoise(c.x / (w * 0.18), c.y / (w * 0.16), sd) * 0.65 + vnoise(c.x / (w * 0.07), c.y / (w * 0.06), sd + 3) * 0.35;
    let v = 0.5 + 0.32 * (gx * key[0] + gy * key[1]) + (sstep(0.4, 0.62, nz) - 0.5) * 0.3 + (c.z - 0.5) * 0.22 + R.signed(0.04);
    v -= sstep(0.3, 0.95, gy) * 0.1;                                // under the crown
    v -= sstep(0.85, 1.05, envD(c.x, c.y)) * 0.08;                  // the rim is seen edge-on
    if (sp.tiers) v += 0.25 * (0.5 - (c.y - (CY - RYT)) / (RYT + RYB)) + 0.1;
    return Math.max(0, Math.min(0.999, v));
  };
  const isAlt = (c) => !!sp.accent && vnoise(c.x / (w * 0.25), c.y / (w * 0.22), sd + 7) < 0.2 + sp.accent[1] * 0.62;
  for (const c of clusters) { c.v = toneOf(c); c.alt = isAlt(c); }

  // painter's order: back clusters, then the wood, then the front ones darkest to lit
  const back = clusters.filter((c) => c.z < 0.35), front = clusters.filter((c) => c.z >= 0.35).sort((a, b) => a.v - b.v);
  // the back clusters, larger and darker, are the crown's dark body: scalloped like the rest
  // (one dark ellipse behind a sparse crown read as a ghost egg)
  back.forEach((c) => paintCluster(c, true));
  if (!sp.tiers) paintWood();
  front.forEach((c) => paintCluster(c, false));
  return { x, y, h: H, w, crown: [CX, CY, RX, RYT, RYB] };

  // ---------- skeleton by space colonization, in 2D ----------
  function grow() {
    const nA = Math.round((o.clusters ?? 70) * (sp.open ? 1 / sp.open : 1));
    const A = [];
    for (let k = 0; A.length < nA && k < nA * 30; k++) {
      const px = CX + R.signed(RX * 1.1), py = CY - RYT * 1.05 + R() * (RYT + RYB) * 1.05;
      if (envD(px, py) < 0.97) A.push([px, py]);
    }
    const S = Math.min(RX, (RYT + RYB) / 2), STEP = S * 0.085, DI = S * 1.1, DK = S * 0.14;
    const N = [];
    for (let i = 0; i <= 4; i++) N.push({ p: trunkAt(i / 4), parent: i - 1, kids: i < 4 ? 1 : 0 });
    const forkI = 4;
    const alive = A.map(() => true), best = A.map(() => -1), bestD = A.map(() => 1e9);
    let checked = forkI;
    for (let it = 0; it < 200; it++) {
      for (let a = 0; a < A.length; a++) if (alive[a]) {
        for (let n = checked; n < N.length; n++) {
          const d = Math.hypot(A[a][0] - N[n].p[0], A[a][1] - N[n].p[1]);
          if (d < bestD[a]) { bestD[a] = d; best[a] = n; }
        }
      }
      checked = N.length;
      const pull = new Map();
      for (let a = 0; a < A.length; a++) if (alive[a] && bestD[a] < DI) {
        const n = N[best[a]].p, dx = A[a][0] - n[0], dy = A[a][1] - n[1], l = Math.hypot(dx, dy) || 1;
        const v = pull.get(best[a]) ?? [0, 0]; v[0] += dx / l; v[1] += dy / l; pull.set(best[a], v);
      }
      if (pull.size === 0) break;
      for (const [ni, v] of pull) {
        const l = Math.hypot(v[0], v[1]) || 1;
        // a little randomness = angular, kinked branches; slight upward tendency
        let dx = v[0] / l + R.signed(0.25), dy = v[1] / l + R.signed(0.2) - 0.06;
        const l2 = Math.hypot(dx, dy) || 1; dx /= l2; dy /= l2;
        N.push({ p: [N[ni].p[0] + dx * STEP, N[ni].p[1] + dy * STEP], parent: ni, kids: 0 }); N[ni].kids++;
      }
      for (let a = 0; a < A.length; a++) if (alive[a]) {
        for (let n = checked; n < N.length; n++) if (Math.hypot(A[a][0] - N[n].p[0], A[a][1] - N[n].p[1]) < DK) { alive[a] = false; break; }
      }
    }
    // pipe model: tips thin, a parent carries its children
    const wq = N.map(() => 0);
    for (let i = N.length - 1; i >= 0; i--) {
      if (N[i].kids === 0) wq[i] = Math.max(wq[i], 1);
      N[i].w = Math.pow(wq[i], 1 / 2.4);
      if (N[i].parent >= 0) wq[N[i].parent] += Math.pow(N[i].w, 2.4);
    }
    const scale = (tw * 0.55) / Math.max(1, N[forkI].w);
    for (const n of N) n.px = n.w * scale;
    grow.N = N; grow.forkI = forkI;
    // clusters: climb from each tip while the branch is still thin; that node is the cluster
    // root, its parent (on the thicker branch) the pivot
    const CW = Math.max(1.6, tw * 0.09);
    const groups = new Map();
    for (let i = forkI + 1; i < N.length; i++) {
      if (N[i].kids !== 0) continue;
      let j = i;
      while (N[j].parent > forkI && N[N[j].parent].px < CW) j = N[j].parent;
      if (!groups.has(j)) groups.set(j, []);
      groups.get(j).push(i);
    }
    // a cluster can be long (a whole twig system): split it into blobs about leaf-mass size
    const out = [], mass = S * (o.mass ?? 0.34);
    for (const [j, tips] of groups) {
      const pv = N[Math.max(0, N[j].parent)].p;
      const pts = [];
      for (const t of tips) { let k = t; while (k !== N[j].parent && k >= 0) { pts.push(N[k].p); k = N[k].parent; } }
      // greedy cover: pick points at least `mass` apart
      const centers = [];
      for (const p of pts) if (!centers.some((c) => Math.hypot(c[0] - p[0], c[1] - p[1]) < mass * 0.9)) centers.push(p);
      for (const c of centers) {
        const r = mass * R.range(0.75, 1.15) * (1 - 0.3 * sstep(0.8, 1.05, envD(c[0], c[1])));
        out.push({ x: c[0] + R.signed(r * 0.2), y: c[1] + R.signed(r * 0.2), rx: r, ry: r * R.range(0.62, 0.8), pv, z: R() });
      }
    }
    return out;
  }

  function paintWood() {
    const N = grow.N, forkI = grow.forkI;
    const kids = N.map(() => []);
    N.forEach((n, i) => { if (n.parent >= 0) kids[n.parent].push(i); });
    const minW = 1.1;
    // chains: from each start follow the thickest kid; the other kids start chains of their own
    const starts = [forkI];
    while (starts.length) {
      const s = starts.pop();
      const ch = [s];
      let c = s;
      while (kids[c].length) {
        const ks = kids[c].slice().sort((a, b) => N[b].w - N[a].w);
        for (const k of ks.slice(1)) if (N[k].px > minW) starts.push(k);
        if (N[ks[0]].px < minW * 0.7) break;
        c = ks[0]; ch.push(c);
      }
      const first = N[ch[0]].parent >= 0 && ch[0] !== forkI ? [N[N[ch[0]].parent]] : [];
      const nodes = [...first, ...ch.map((i) => N[i])];
      if (nodes.length < 2) continue;
      const path = nodes.map((n) => n.p), ws = nodes.map((n) => Math.max(0.9, n.px * 2));
      pic.shape({
        points: SH.ribbon(path, (t) => { const f = t * (ws.length - 1), i = Math.min(ws.length - 2, Math.floor(f)); return ws[i] + (ws[i + 1] - ws[i]) * (f - i); },
          { cap: { start: 'round', end: 'point' }, step: Math.max(2.5, tw * 0.25) }),
        color: barkCol, depth, ...wood, cast: dCast && ws[0] > tw * 0.3, round: 0.9,
        shade: { mode: 'cut', at: 0.25, color: mix(barkCol, P.skyDeep, 0.5) }, texture: { amount: 0.8 },
        strokes: false, edge: { rough: 0.6, inner: Math.min(4, ws[0] * 0.4), pool: 0.35 },
      });
    }
  }

  // conifer: drooping ragged tiers up the trunk, wide at the bottom, each lit on top
  function tierClusters() {
    const out = [], n = sp.tiers, top = CY - RYT, bot = CY + RYB;
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1), yy = bot - (bot - y + H * sp.fork * trunkTop + RX * 0.06) * f, half = RX * (1 - f) ** 0.9 * lobe(i * 1.7) + RX * 0.08;
      const tx = trunkAt(Math.min(trunkTop, (y - yy) / (H * sp.fork)))[0];
      const parts = Math.max(1, Math.round(half / (RX * 0.28)));
      for (let k = -parts; k <= parts; k++) {
        if (k === 0 && parts > 1 && R() < 0.5) continue;
        const u = k / Math.max(1, parts);
        const r = (half / (parts + 0.6)) * R.range(1.0, 1.3), droop = Math.abs(u) * half * 0.18;
        out.push({ x: tx + u * half * 0.82, y: yy + droop + R.signed(r * 0.12), rx: r * 1.2, ry: r * 0.72, pv: [tx, yy], z: Math.abs(u) < 0.3 ? 0.9 : R() * 0.8 + 0.2 });
      }
    }
    return out;
  }

  function paintCluster(c, isBack) {
    const rmp = c.alt ? ramp2 : ramp;
    const v = isBack ? c.v * 0.5 : c.v;
    if (isBack) { c.rx *= 1.25; c.ry *= 1.25; }
    const col = rmp[Math.min(4, Math.floor(v * 5))];
    const bone = hang(c.pv);
    const sh = { depth, ...bone };
    const seed = R() * 1e6;
    pic.shape({
      points: clump(c.x, c.y, c.rx, c.ry, seed, sp.rag ?? 1), color: col, ...sh, step: Math.max(2, c.rx / 8),
      shade: { mode: 'soft', at: 0.2, soft: 0.7, color: mix(col, rmp[0], 0.6) }, 
      round: 0.75, cast: dCast && !isBack, texture: { amount: 0.8 }, strokes: depth < 0.5 ? { flow: 'contour', contrast: 0.6, accent: 0.08 } : false,
      edge: { rough: 1.2, pool: 0.3 },
    });
    // a few leaves at the rim, reaching out and up: the outline turns lacy
    // (spread round the upper half, small, pointing out of the clump: three big ones read as ears)
    const leafy = depth >= 0.5 ? 0 : (o.leafy ?? 0);
    for (let k = 0; k < leafy; k++) {
      const a = -Math.PI * (0.05 + 0.9 * ((k + 0.5 + R.signed(0.4)) / leafy)), ll = c.rx * R.range(0.28, 0.42);
      const bx = c.x + Math.cos(a) * c.rx * 0.78, by = c.y + Math.sin(a) * c.ry * 0.78;
      const tone = rmp[Math.min(4, Math.max(0, Math.floor(v * 5) + (R() < 0.6 ? 0 : -1)))];
      pic.shape({
        points: SH.leaf(bx, by, ll, ll * (sp.tiers ? 0.22 : 0.42), a + R.signed(0.4), { seed: R() * 1e6 }), color: tone, ...sh,
        shade: { mode: 'cut', at: 0.15 }, round: 0.5, texture: { amount: 0.6 }, strokes: false, edge: { rough: 0.6, inner: 3, pool: 0.3 },
      });
    }
  }
}

// A row of trees of mixed species between x0 and x1 standing on y (a grove or a tree line).
// o: { n, h, depth, mix, jitter (y), seed } + plant options
export function grove(pic, x0, x1, y, o = {}) {
  const R = rng(pic.seed, 'grove', Math.round(x0), Math.round(x1), Math.round(y), o.seed ?? 0);
  const n = o.n ?? 5, h = o.h ?? 300, out = [];
  for (let i = 0; i < n; i++) {
    const sp = o.species ?? pickSpecies(R, o.mix);
    const x = x0 + (x1 - x0) * ((i + 0.5 + R.signed(0.35)) / n);
    out.push(plant(pic, sp, x, y + R.signed(o.jitter ?? 0), h * R.range(0.8, 1.15) * (SPECIES[sp].tiers ? 0.95 : 1), { ...o, seed: i }));
  }
  return out;
}
