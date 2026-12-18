// Shape geometry: closed spline silhouette -> interior triangles + edge ribbon.
//
// Mesh layout per shape (all in shape-local units, before bones):
//   inner ring  (d = -w_i)   : silhouette pushed inward by w_i (clamped by local thickness)
//   silhouette  (d = 0)
//   outer ring  (d = +outW)  : silhouette pushed outward, room for the ragged edge
// Interior = ear-clipped inner ring (d = -w_i). The fragment shader reads d to make the
// ragged / thinning / pooling edge, and the outward normal n for rim light.

import { noise1 } from './hash.js';

// centripetal Catmull-Rom, closed, resampled roughly every `step` units
export function splineClosed(pts, step = 3) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const d = (a, b) => Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1]) + 1e-6, 0.5);
    const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const segs = Math.max(1, Math.ceil(len / step));   // 1, not 2: dense control points (ribbons) would double
    for (let k = 0; k < segs; k++) {
      const t = t1 + ((t2 - t1) * k) / segs;
      const L = (a, b, ta, tb) => {
        const u = (t - ta) / (tb - ta || 1e-6);
        return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
      };
      const A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
      const B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3);
      out.push(L(B1, B2, t1, t2));
    }
  }
  return out;
}

// centripetal Catmull-Rom through an OPEN path (end points repeated), every ~`step` units
export function splineOpen(pts, step = 3) {
  if (pts.length < 3) {
    const out = [], [a, b] = [pts[0], pts.at(-1)], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    return out;
  }
  const first = pts[0], last = pts.at(-1);
  const ext = [[2 * first[0] - pts[1][0], 2 * first[1] - pts[1][1]], ...pts, [2 * last[0] - pts.at(-2)[0], 2 * last[1] - pts.at(-2)[1]]];
  const out = splineClosed(ext, step);
  // splineClosed walks every segment of the (closed) ring: keep only the real ones
  const seg = [];
  for (let i = 0, n = ext.length; i < n; i++) {
    const p1 = ext[i], p2 = ext[(i + 1) % n];
    seg.push(Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step)));
  }
  let start = seg[0], count = 0;
  for (let i = 1; i < pts.length; i++) count += seg[i];
  const res = out.slice(start, start + count);
  res.push([last[0], last[1]]);
  return res;
}

// A painted band along an open path: stems, branches, handles, blades, tails.
// width: number, or (t in 0..1) => width. o.cap: 'round' (default) | 'point' | 'flat' at each end
// ({ start, end }). Returns closed control points for Picture.shape({ points }).
export function ribbon(path, width, o = {}) {
  const step = o.step ?? 4;
  const P = splineOpen(path, step);
  const n = P.length, wf = typeof width === 'function' ? width : () => width;
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const hw = Math.max(0.3, wf(i / (n - 1)) / 2);
    L.push([P[i][0] - ty * hw, P[i][1] + tx * hw]); R.push([P[i][0] + ty * hw, P[i][1] - tx * hw]);
  }
  const cap = (c, end) => {               // points between the two sides at one end
    const i = end ? n - 1 : 0, p = P[i], q = P[end ? n - 2 : 1];
    let tx = p[0] - q[0], ty = p[1] - q[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const hw = Math.max(0.3, wf(end ? 1 : 0) / 2), kind = c ?? 'round';
    if (kind === 'flat') return [];
    if (kind === 'point') return [[p[0] + tx * hw * 1.6, p[1] + ty * hw * 1.6]];
    const out = [];
    for (let k = 1; k < 4; k++) {         // half circle from L side over the tip to R side
      const a = Math.PI / 2 - (k / 4) * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
      out.push([p[0] + (tx * ca - ty * sa) * hw, p[1] + (ty * ca + tx * sa) * hw]);
    }
    return end ? out : out.reverse();
  };
  const c = o.cap ?? {};
  const startCap = cap(c.start, false).reverse();
  // already a dense outline: marked raw so buildShapeMesh does not spline it again (a spline
  // through the sharp turn at a pointed tip overshoots into a dark little loop: a flag)
  const out = [...L, ...cap(c.end, true).reverse(), ...R.reverse(), ...startCap];
  out.raw = true;
  return out;
}

export function area(poly) {
  let a = 0;
  for (let i = 0, n = poly.length; i < n; i++) {
    const p = poly[i], q = poly[(i + 1) % n];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

function dedupe(poly, eps = 0.25) {
  const out = [];
  for (const p of poly) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > eps) out.push(p);
  }
  if (out.length > 2 && Math.hypot(out[0][0] - out.at(-1)[0], out[0][1] - out.at(-1)[1]) < eps) out.pop();
  return out;
}

export function normals(poly) {
  const n = poly.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = poly[(i - 1 + n) % n], b = poly[i], c = poly[(i + 1) % n];
    let e1x = b[0] - a[0], e1y = b[1] - a[1], e2x = c[0] - b[0], e2y = c[1] - b[1];
    const l1 = Math.hypot(e1x, e1y) || 1, l2 = Math.hypot(e2x, e2y) || 1;
    // CCW (positive area): outward normal of edge (dx,dy) is (dy,-dx)
    let nx = e1y / l1 + e2y / l2, ny = -e1x / l1 - e2x / l2;
    const l = Math.hypot(nx, ny);
    // a cusp (the outline turns back on itself, as at a pointed tip): the two edge normals
    // cancel and the sum is noise. The outward normal there points along the incoming edge.
    if (l < 0.35) { out.push([e1x / l1, e1y / l1]); continue; }
    out.push([nx / l, ny / l]);
  }
  return out;
}

function rayHit(o, d, poly, skip) {
  let best = Infinity;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    if (i === skip || (i + 1) % n === skip) continue;
    const a = poly[i], b = poly[(i + 1) % n];
    const ex = b[0] - a[0], ey = b[1] - a[1];
    const den = d[0] * ey - d[1] * ex;
    if (Math.abs(den) < 1e-9) continue;
    const ax = a[0] - o[0], ay = a[1] - o[1];
    const t = (ax * ey - ay * ex) / den;
    const u = (ax * d[1] - ay * d[0]) / den;
    if (t > 1e-4 && u >= 0 && u <= 1 && t < best) best = t;
  }
  return best;
}

function pointInTri(p, a, b, c) {
  const s = (p1, p2, p3) => (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1]);
  const d1 = s(p, a, b), d2 = s(p, b, c), d3 = s(p, c, a);
  const neg = d1 < 0 || d2 < 0 || d3 < 0, pos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(neg && pos);
}

// ear clipping on a CCW polygon; returns index triples
export function earClip(poly) {
  const idx = poly.map((_, i) => i), tris = [];
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = 0;
  while (idx.length > 3 && guard++ < 100000) {
    let clipped = false;
    for (let k = 0; k < idx.length; k++) {
      const i0 = idx[(k - 1 + idx.length) % idx.length], i1 = idx[k], i2 = idx[(k + 1) % idx.length];
      const a = poly[i0], b = poly[i1], c = poly[i2];
      if (cross(a, b, c) <= 1e-9) continue; // reflex
      let inside = false;
      for (const j of idx) {
        if (j === i0 || j === i1 || j === i2) continue;
        if (pointInTri(poly[j], a, b, c)) { inside = true; break; }
      }
      if (inside) continue;
      tris.push(i0, i1, i2); idx.splice(k, 1); clipped = true; break;
    }
    if (!clipped) { // degenerate: clip the least-bad vertex to keep going
      let bestK = 0, best = -Infinity;
      for (let k = 0; k < idx.length; k++) {
        const a = poly[idx[(k - 1 + idx.length) % idx.length]], b = poly[idx[k]], c = poly[idx[(k + 1) % idx.length]];
        const cr = cross(a, b, c); if (cr > best) { best = cr; bestK = k; }
      }
      const k = bestK;
      tris.push(idx[(k - 1 + idx.length) % idx.length], idx[k], idx[(k + 1) % idx.length]);
      idx.splice(k, 1);
    }
  }
  if (idx.length === 3) tris.push(idx[0], idx[1], idx[2]);
  return tris;
}

// principal frame: angle of major axis, center and half extents in that frame
export function frameOf(poly, angle) {
  let cx = 0, cy = 0;
  for (const p of poly) { cx += p[0]; cy += p[1]; }
  cx /= poly.length; cy /= poly.length;
  if (angle === undefined) {
    let sxx = 0, syy = 0, sxy = 0;
    for (const p of poly) { const x = p[0] - cx, y = p[1] - cy; sxx += x * x; syy += y * y; sxy += x * y; }
    angle = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  }
  const c = Math.cos(angle), s = Math.sin(angle);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of poly) {
    const x = (p[0] - cx) * c + (p[1] - cy) * s, y = -(p[0] - cx) * s + (p[1] - cy) * c;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  return {
    cx: cx + mx * c - my * s, cy: cy + mx * s + my * c,
    hx: Math.max(1, (x1 - x0) / 2), hy: Math.max(1, (y1 - y0) / 2), angle,
  };
}

// Build the mesh for one closed shape.
// returns { pos:[x,y...], d:[...], nrm:[...], tris:[...], poly, frame }
export function buildShapeMesh(points, o = {}) {
  // adaptive sampling: the ragged edge lives in the fragment shader, so the silhouette only
  // needs enough vertices for its curvature. Big shapes get long steps.
  let step = o.step;
  if (step === undefined) {
    // ...and long thin ones (stems, ribbons) by their length: ~160 vertices along a long
    // outline is plenty, area alone would give a 400 px stem the minimum step everywhere
    const a = Math.abs(area(points));
    let per = 0;
    for (let i = 0; i < points.length; i++) { const p = points[i], q = points[(i + 1) % points.length]; per += Math.hypot(q[0] - p[0], q[1] - p[1]); }
    step = Math.min(10, Math.max(2.5, Math.sqrt(a) / 16, per / 160));
  }
  let poly = points.raw ? points.map((p) => [p[0], p[1]]) : splineClosed(points, step);
  // hand wobble: a painted silhouette is never the ideal curve
  const wob = o.wobble ?? 0.7;
  if (wob > 0) {
    const n0 = normals(poly);
    let acc = 0; const per = [];
    for (let i = 0; i < poly.length; i++) {
      per.push(acc);
      const q = poly[(i + 1) % poly.length];
      acc += Math.hypot(q[0] - poly[i][0], q[1] - poly[i][1]);
    }
    const L = acc, cells = Math.max(3, Math.round(L / 28));
    poly = poly.map((p, i) => {
      const u = (per[i] / L) * cells;
      const w = noise1(u, o.seed ?? 1, cells) * wob + noise1(u * 3.1, (o.seed ?? 1) + 7, cells * 3) * wob * 0.35;
      return [p[0] + n0[i][0] * w, p[1] + n0[i][1] * w];
    });
  }
  poly = dedupe(poly);
  if (area(poly) < 0) poly.reverse();
  const N = normals(poly), n0 = poly.length;
  const inW = o.inner ?? 10, outW = o.outer ?? 4;
  const n = poly.length;
  // local thickness: the inward ray's hit distance, then the minimum over a few neighbours.
  // At a pointed tip the tip vertex's ray runs down the whole blade while its neighbours'
  // cross it; without the minimum the inner ring folds over itself there and ear clipping
  // spills triangles outside the silhouette (flags on every grass blade, kit round K6).
  const ray = poly.map((p, i) => rayHit(p, [-N[i][0], -N[i][1]], poly, i));
  const tMin = ray.map((_, i) => { let m = Infinity; for (let k = -3; k <= 3; k++) m = Math.min(m, ray[(i + k + n0) % n0]); return m; });
  const thick = tMin.map((t) => Math.min(t * 0.5, 1e4));   // local half-thickness
  const wIn = tMin.map((t) => Math.max(0.15, Math.min(inW, 0.42 * t)));
  // every inner point must lie inside: one outside makes the band ring stick out of the shape.
  // A ring that still folds (sharp tips) is tried again narrower (f): a narrower band keeps the
  // ragged, pooled edge; only if even a thin one folds does the silhouette itself fill (below)
  const ringAt = (f) => {
    const w = wIn.map((x) => x * f);
    const q = poly.map((p, i) => {
      let r = [p[0] - N[i][0] * w[i], p[1] - N[i][1] * w[i]];
      if (!pointInPoly(r, poly)) { w[i] = 0.15; r = [p[0] - N[i][0] * 0.15, p[1] - N[i][1] * 0.15]; }
      return r;
    });
    let rg = q, rev = false;
    if (area(rg) < 0) { rg = q.slice().reverse(); rev = true; }
    const it = earClip(rg);
    let triA = 0;
    for (let k = 0; k < it.length; k += 3) {
      const a = rg[it[k]], b = rg[it[k + 1]], c = rg[it[k + 2]];
      triA += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
      if (!pointInPoly([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3], poly)) return null;
    }
    if (triA > Math.abs(area(rg)) * 1.02 + 1) return null;
    return { w, q, rg, rev, it };
  };
  const wAllow = wIn.slice();   // the depth the thickness allows: the interior keeps it, however narrow the band ring
  let R0 = null;
  for (const f of [1, 0.5, 0.25, 0.12]) if ((R0 = ringAt(f))) break;
  if (R0) for (let i = 0; i < n; i++) wIn[i] = R0.w[i];
  const inner = R0 ? R0.q : poly.map((p, i) => [p[0] - N[i][0] * 0.15, p[1] - N[i][1] * 0.15]);
  const outer = poly.map((p, i) => [p[0] + N[i][0] * outW, p[1] + N[i][1] * outW]);

  // thk per vertex: the fragment shader limits the ragged edge by it, or the edge noise eats
  // through a thin shape (a grass blade fell apart into floating pieces, kit round K6)
  const pos = [], d = [], nrm = [], tris = [], thk = [];
  const push = (p, dd, nn, th) => { pos.push(p[0], p[1]); d.push(dd); nrm.push(nn[0], nn[1]); thk.push(th); return d.length - 1; };
  const I = [], S = [], O = [];
  for (let i = 0; i < n; i++) {
    I.push(push(inner[i], -wIn[i], N[i], thick[i]));
    S.push(push(poly[i], 0, N[i], thick[i]));
    O.push(push(outer[i], outW, N[i], thick[i]));
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tris.push(I[i], I[j], S[i], S[i], I[j], S[j]);
    tris.push(S[i], S[j], O[i], O[i], S[j], O[j]);
  }
  // interior: the inner ring ear-clipped (ringAt checked it stays inside the silhouette)
  if (!R0) {
    // even a thin ring folds: triangulate the silhouette itself (always simple); its vertices keep
    // the inner depth so the fill stays solid
    const C = poly.map((p, i) => push(p, -wAllow[i], [0, 0], thick[i]));
    for (const k of earClip(poly)) tris.push(C[k]);
    return { pos, d, nrm, tris, thk, poly, frame: frameOf(poly, o.angle), band: Math.min(...wIn) };
  }
  const map = R0.rev ? I.slice().reverse() : I;
  // interior vertices: own copies with zero normal so rim/edge terms vanish inside
  // (a band narrowed at a sharp tip must not leave the whole fill reading as edge: the shader breaks
  // an edge's paint on the tooth, and a fill at depth -0.15 was all holes, the snow in scene 1's crown)
  const C = R0.rg.map((p, k) => { const j = I.indexOf(map[k]); return push(p, -wAllow[j], [0, 0], thick[j]); });
  for (const k of R0.it) tris.push(C[k]);
  return { pos, d, nrm, tris, thk, poly, frame: frameOf(poly, o.angle), band: Math.min(...wIn) };
}

// ------------------------------------------------------------------ brush strokes
// Strokes are placed inside the silhouette so its ragged edge stays the shape's own;
// near the edge the shape's base fill shows, which reads as the first wash.

export function pointInPoly(p, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1] + 1e-12) + a[0]) c = !c;
  }
  return c;
}

export function distToPoly(p, poly) {
  let best = Infinity;
  for (let i = 0, n = poly.length; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    const ex = b[0] - a[0], ey = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / (ex * ex + ey * ey + 1e-12)));
    const dx = p[0] - a[0] - ex * t, dy = p[1] - a[1] - ey * t;
    best = Math.min(best, dx * dx + dy * dy);
  }
  return Math.sqrt(best);
}

// Signed distance to the polygon (inside > 0) on a grid, exact within `band` of the edge
// and clamped beyond it. Built once per shape: placing thousands of strokes then costs one
// lookup each instead of a point-in-polygon and a distance against every edge.
export function distanceGrid(poly, band, cell) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of poly) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  x0 -= cell; y0 -= cell;
  const nx = Math.ceil((x1 - x0) / cell) + 2, ny = Math.ceil((y1 - y0) / cell) + 2;
  const g = new Float32Array(nx * ny).fill(band);
  const n = poly.length;
  for (let i = 0; i < n; i++) {           // distance near each edge
    const a = poly[i], b = poly[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], ee = ex * ex + ey * ey + 1e-12;
    const ia = Math.max(0, Math.floor((Math.min(a[0], b[0]) - band - x0) / cell)), ib = Math.min(nx - 1, Math.ceil((Math.max(a[0], b[0]) + band - x0) / cell));
    const ja = Math.max(0, Math.floor((Math.min(a[1], b[1]) - band - y0) / cell)), jb = Math.min(ny - 1, Math.ceil((Math.max(a[1], b[1]) + band - y0) / cell));
    for (let j = ja; j <= jb; j++) for (let k = ia; k <= ib; k++) {
      const px = x0 + k * cell, py = y0 + j * cell;
      const t = Math.max(0, Math.min(1, ((px - a[0]) * ex + (py - a[1]) * ey) / ee));
      const d = Math.hypot(px - a[0] - ex * t, py - a[1] - ey * t), o = j * nx + k;
      if (d < g[o]) g[o] = d;
    }
  }
  for (let j = 0; j < ny; j++) {          // sign: scanline crossings per row
    const py = y0 + j * cell, xs = [];
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n];
      if ((a[1] > py) !== (b[1] > py)) xs.push(a[0] + ((py - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k < nx; k++) {
      const px = x0 + k * cell; let c = 0;
      for (const x of xs) { if (x < px) c++; else break; }
      if (!(c & 1)) g[j * nx + k] = -g[j * nx + k];
    }
  }
  // nearest-cell lookup, made conservative by half a cell diagonal
  const slack = cell * 0.71;
  return (x, y) => {
    const k = Math.round((x - x0) / cell), j = Math.round((y - y0) / cell);
    if (k < 0 || j < 0 || k >= nx || j >= ny) return -band;
    return g[j * nx + k] - slack;
  };
}

// returns [{x,y,angle,len,wid,kind,seed}] in shape-local space, in draw order
export function buildStrokes(poly, frame, o, rnd) {
  // Stroke size follows the shape's proportions: long forms (trunks, blades) are painted
  // with long, narrow strokes along the form; round forms with shorter, broader ones.
  const A = Math.abs(area(poly));
  const minHalf = Math.min(frame.hx, frame.hy), aspect = Math.max(frame.hx, frame.hy) / minHalf;
  const el = Math.min(1, Math.max(0, (aspect - 1.4) / 1.6));
  const Wauto = (1 - el) * (Math.sqrt(A) / 11) + el * (minHalf * 0.13 + 2.5);
  const W0 = o.size ?? Math.min(24, Math.max(5, Wauto));
  const facets = o.flow === 'facet';   // flat-brush planes: nearly square, turning with the form
  const L0 = W0 * (o.len ?? (facets ? 1.5 : 3.0 + el * 9.0));
  if (minHalf < W0 * 0.8) return [];
  const dens = o.density ?? 1, flow = o.flow ?? 'axis', base = o.angle ?? frame.angle;
  const jit = o.jitter ?? (facets ? 0.45 : 0.25 - el * 0.17), accent = o.accent ?? (facets ? 0 : 0.18 - el * 0.12);
  const ca = Math.cos(base), sa = Math.sin(base);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const p of poly) {
    const u = (p[0] - frame.cx) * ca + (p[1] - frame.cy) * sa, v = -(p[0] - frame.cx) * sa + (p[1] - frame.cy) * ca;
    u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
  }
  const du = (L0 * 0.45) / dens, dv = (W0 * 0.5) / dens;
  const sd = distanceGrid(poly, W0 * 1.2 + 4, Math.max(0.75, Math.min(4, W0 * 0.2)));
  const ok = (q, m) => sd(q[0], q[1]) >= m;
  // facets are laid in patches, as a painter loads one mix and lays several planes of it side by side
  // in one direction: neighbours in a patch share the paint (the seed the ramp step reads) and a turn.
  // One paint per stroke in even rows read as brick walls (bus wall, kitchen, every big ground).
  const P = L0 * 2.6, patches = new Map();
  const patchOf = (u, v) => {
    const wu = u + Math.sin(v * 0.013 + 1.7) * P * 0.35, wv = v + Math.sin(u * 0.011 + 0.4) * P * 0.35;   // wavy borders, not a grid
    const k = Math.floor(wu / P) * 7919 + Math.floor(wv / (P * 0.75));
    if (!patches.has(k)) patches.set(k, { seed: rnd() * 1000, turn: rnd.signed(o.straight ? 0.1 : 0.3), share: 0.55 + rnd() * 0.35 });
    return patches.get(k);
  };
  const make = (Wb, Lb, kind) => {
    const out = [];
    // jittered rows with a random phase per row: a regular stagger reads as bricks/scales
    for (let v = v0 + dv * 0.5; v < v1; v += dv) {
      for (let u = u0 - rnd() * du; u < u1; u += du * rnd.range(0.7, 1.3)) {
        const uu = u + rnd.signed(du * 0.45), vv = v + rnd.signed(dv * 0.5);
        const x = frame.cx + uu * ca - vv * sa, y = frame.cy + uu * sa + vv * ca;
        const pa = facets ? patchOf(uu, vv) : null;
        const wid = Wb * (facets ? rnd.range(0.7, 1.3) : rnd.range(0.8, 1.15));
        if (!ok([x, y], wid * (facets ? 0.3 : 0.42))) continue;   // facets are laid closer to the edge, never over it
        const blades = flow === 'blades';
        let ang = blades ? -Math.PI / 2 : flow === 'contour' || (facets && !o.straight) ? Math.atan2(y - frame.cy, x - frame.cx) + Math.PI / 2 : base;
        ang += rnd.signed(jit) * (pa ? 0.5 : 1) + (pa ? pa.turn : 0);
        let len = Lb * (pa ? rnd.range(0.5, 1.6) : rnd.range(0.55, 1.4)) * (blades ? rnd.range(0.45, 1.5) : 1);
        const dx = Math.cos(ang), dy = Math.sin(ang);
        while (len > wid * 1.1) {
          const e1 = [x - dx * len * 0.5, y - dy * len * 0.5], e2 = [x + dx * len * 0.5, y + dy * len * 0.5];
          if (ok(e1, wid * (facets ? 0.22 : 0.3)) && ok(e2, wid * (facets ? 0.22 : 0.3))) break;
          len *= 0.75;
        }
        if (len <= wid * 1.1) len = wid * 1.1;
        // random stroke direction (start end) so loads/tails don't all line up
        // (blades always start loaded at the root and lift off at the tip)
        if (!blades && rnd() < 0.5) ang += Math.PI;
        const own = rnd() * 1000;
        out.push({ x, y, angle: ang, len, wid, kind: blades ? 3 : facets ? 4 : kind, seed: pa && rnd() < pa.share ? pa.seed : own });
      }
    }
    // shuffle: painters don't lay strokes in raster order
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  };
  const strokes = make(W0, L0, 1);
  if (accent > 0) {
    const acc = make(W0 * 0.7, L0 * 0.7, 2).filter(() => rnd() < accent * 2.2);
    strokes.push(...acc);
  }
  return strokes;
}
