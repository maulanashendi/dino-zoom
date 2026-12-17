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
    const segs = Math.max(2, Math.ceil(len / step));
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
    const l = Math.hypot(nx, ny) || 1;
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
    const a = Math.abs(area(points));
    step = Math.min(10, Math.max(2.5, Math.sqrt(a) / 16));
  }
  let poly = splineClosed(points, step);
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
  const N = normals(poly);
  const inW = o.inner ?? 10, outW = o.outer ?? 4;
  const n = poly.length;
  const wIn = poly.map((p, i) => {
    const t = rayHit(p, [-N[i][0], -N[i][1]], poly, i);
    return Math.max(0.15, Math.min(inW, 0.42 * t));
  });
  const inner = poly.map((p, i) => [p[0] - N[i][0] * wIn[i], p[1] - N[i][1] * wIn[i]]);
  const outer = poly.map((p, i) => [p[0] + N[i][0] * outW, p[1] + N[i][1] * outW]);

  const pos = [], d = [], nrm = [], tris = [];
  const push = (p, dd, nn) => { pos.push(p[0], p[1]); d.push(dd); nrm.push(nn[0], nn[1]); return d.length - 1; };
  const I = [], S = [], O = [];
  for (let i = 0; i < n; i++) {
    I.push(push(inner[i], -wIn[i], N[i]));
    S.push(push(poly[i], 0, N[i]));
    O.push(push(outer[i], outW, N[i]));
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tris.push(I[i], I[j], S[i], S[i], I[j], S[j]);
    tris.push(S[i], S[j], O[i], O[i], S[j], O[j]);
  }
  // interior: ear clip inner ring (orientation may flip on degenerate rings; fix)
  let ring = inner, map = I;
  if (area(ring) < 0) { ring = inner.slice().reverse(); map = I.slice().reverse(); }
  const it = earClip(ring);
  // interior vertices: own copies with zero normal so rim/edge terms vanish inside
  const C = ring.map((p, k) => push(p, -wIn[I.indexOf(map[k])], [0, 0]));
  for (const k of it) tris.push(C[k]);
  return { pos, d, nrm, tris, poly, frame: frameOf(poly, o.angle) };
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

// returns [{x,y,angle,len,wid,kind,seed}] in shape-local space, in draw order
export function buildStrokes(poly, frame, o, rnd) {
  // Stroke size follows the shape's proportions: long forms (trunks, blades) are painted
  // with long, narrow strokes along the form; round forms with shorter, broader ones.
  const A = Math.abs(area(poly));
  const minHalf = Math.min(frame.hx, frame.hy), aspect = Math.max(frame.hx, frame.hy) / minHalf;
  const el = Math.min(1, Math.max(0, (aspect - 1.4) / 1.6));
  const Wauto = (1 - el) * (Math.sqrt(A) / 11) + el * (minHalf * 0.13 + 2.5);
  const W0 = o.size ?? Math.min(24, Math.max(5, Wauto));
  const L0 = W0 * (o.len ?? 3.0 + el * 9.0);
  if (minHalf < W0 * 0.8) return [];
  const dens = o.density ?? 1, flow = o.flow ?? 'axis', base = o.angle ?? frame.angle;
  const jit = o.jitter ?? (0.25 - el * 0.17), accent = o.accent ?? (0.18 - el * 0.12);
  const ca = Math.cos(base), sa = Math.sin(base);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const p of poly) {
    const u = (p[0] - frame.cx) * ca + (p[1] - frame.cy) * sa, v = -(p[0] - frame.cx) * sa + (p[1] - frame.cy) * ca;
    u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
  }
  const du = (L0 * 0.45) / dens, dv = (W0 * 0.5) / dens;
  const ok = (q, m) => pointInPoly(q, poly) && distToPoly(q, poly) >= m;
  const make = (Wb, Lb, kind) => {
    const out = [];
    // jittered rows with a random phase per row: a regular stagger reads as bricks/scales
    for (let v = v0 + dv * 0.5; v < v1; v += dv) {
      for (let u = u0 - rnd() * du; u < u1; u += du * rnd.range(0.7, 1.3)) {
        const uu = u + rnd.signed(du * 0.45), vv = v + rnd.signed(dv * 0.5);
        const x = frame.cx + uu * ca - vv * sa, y = frame.cy + uu * sa + vv * ca;
        const wid = Wb * rnd.range(0.8, 1.15);
        if (!ok([x, y], wid * 0.42)) continue;
        const blades = flow === 'blades';
        let ang = blades ? -Math.PI / 2 : flow === 'contour' ? Math.atan2(y - frame.cy, x - frame.cx) + Math.PI / 2 : base;
        ang += rnd.signed(jit);
        let len = Lb * rnd.range(0.55, 1.4) * (blades ? rnd.range(0.45, 1.5) : 1);
        const dx = Math.cos(ang), dy = Math.sin(ang);
        while (len > wid * 1.1) {
          const e1 = [x - dx * len * 0.5, y - dy * len * 0.5], e2 = [x + dx * len * 0.5, y + dy * len * 0.5];
          if (ok(e1, wid * 0.3) && ok(e2, wid * 0.3)) break;
          len *= 0.75;
        }
        if (len <= wid * 1.1) len = wid * 1.1;
        // random stroke direction (start end) so loads/tails don't all line up
        // (blades always start loaded at the root and lift off at the tip)
        if (!blades && rnd() < 0.5) ang += Math.PI;
        out.push({ x, y, angle: ang, len, wid, kind: blades ? 3 : kind, seed: rnd() * 1000 });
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
