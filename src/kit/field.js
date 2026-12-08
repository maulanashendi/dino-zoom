// Shapes from math: signed distance fields (negative inside), smooth union, contour extraction by marching squares,
// a fake height and normal for shading, and Fourier smoothing of an outline.

// --- signed distances (2D, y down) ---
export const circle = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) - r

export function ellipse(cx, cy, rx, ry, rot = 0) {
  const c = Math.cos(-rot)
  const s = Math.sin(-rot)
  return (x, y) => {
    const dx = x - cx
    const dy = y - cy
    const u = (dx * c - dy * s) / rx
    const v = (dx * s + dy * c) / ry
    const k = Math.hypot(u, v)
    // a cheap, well-behaved approximation: exact on the axes, close elsewhere
    return (k - 1) * Math.min(rx, ry)
  }
}

// a capsule whose radius goes from ra at a to rb at b (Inigo Quilez, "uneven capsule")
export function capsule(ax, ay, ra, bx, by, rb) {
  const dx = bx - ax
  const dy = by - ay
  const h = Math.hypot(dx, dy) || 1e-6
  const ux = dx / h
  const uy = dy / h
  const b = (ra - rb) / h
  const a = Math.sqrt(Math.max(0, 1 - b * b))
  return (x, y) => {
    const px = x - ax
    const py = y - ay
    const qx = Math.abs(px * uy - py * ux)
    const qy = px * ux + py * uy
    const k = -b * qx + a * qy
    if (k < 0) return Math.hypot(qx, qy) - ra
    if (k > a * h) return Math.hypot(qx, qy - h) - rb
    return qx * a + qy * b - ra
  }
}

// smooth minimum: two shapes melt into each other over a width k, which is what makes a join look like flesh
export function smin(a, b, k) {
  if (k <= 0) return Math.min(a, b)
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

// a group: parts melt together with their own k (each part is [sdf, k])
export function union(parts) {
  return (x, y) => {
    let d = 1e9
    for (const [f, k] of parts) d = smin(d, f(x, y), k)
    return d
  }
}

// --- sampling ---
export function sample(fn, box, step) {
  const [x0, y0, x1, y1] = box
  const nx = Math.ceil((x1 - x0) / step) + 1
  const ny = Math.ceil((y1 - y0) / step) + 1
  const v = new Float32Array(nx * ny)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = fn(x0 + i * step, y0 + j * step)
  return { v, nx, ny, x0, y0, step }
}

// height of a rounded form above the paper: a quarter circle of radius R across the distance from the edge, so thin
// parts are round all over and wide parts get a flat front. Valleys appear where parts melt together.
export function heightOf(g, R) {
  const h = new Float32Array(g.v.length)
  for (let i = 0; i < h.length; i++) {
    const t = Math.min(Math.max(-g.v[i], 0), R)
    h[i] = Math.sqrt(t * (2 * R - t))
  }
  return { ...g, v: h }
}

// light on that height: 1 facing the light, 0 facing away. L = [x, y, z] toward the light (z toward the viewer)
export function lightOf(hg, L) {
  const { v, nx, ny, step } = hg
  const l = Math.hypot(...L)
  const out = new Float32Array(v.length)
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = v[j * nx + Math.max(0, i - 1)]
      const b = v[j * nx + Math.min(nx - 1, i + 1)]
      const c = v[Math.max(0, j - 1) * nx + i]
      const d = v[Math.min(ny - 1, j + 1) * nx + i]
      const gx = (b - a) / (2 * step)
      const gy = (d - c) / (2 * step)
      const n = Math.hypot(gx, gy, 1)
      out[j * nx + i] = (-gx * L[0] - gy * L[1] + L[2]) / (n * l)
    }
  return { ...hg, v: out }
}

// combine sampled fields cell by cell
export function mapField(gs, fn) {
  const out = new Float32Array(gs[0].v.length)
  for (let i = 0; i < out.length; i++) out[i] = fn(...gs.map((g) => g.v[i]))
  return { ...gs[0], v: out }
}

// --- contours: marching squares, the loops where the field crosses zero (inside is negative) ---
export function contours(g, minLen = 6) {
  const { v, nx, ny, x0, y0, step } = g
  const key = (i, j, e) => (j * nx + i) * 2 + e // e 0: edge to the right of (i,j), 1: edge below (i,j)
  const pt = new Map()
  const at = (i, j, e) => {
    const k = key(i, j, e)
    let p = pt.get(k)
    if (!p) {
      const a = v[j * nx + i]
      const b = e === 0 ? v[j * nx + i + 1] : v[(j + 1) * nx + i]
      const t = a / (a - b)
      p = e === 0 ? [x0 + (i + t) * step, y0 + j * step] : [x0 + i * step, y0 + (j + t) * step]
      pt.set(k, p)
    }
    return k
  }
  const next = new Map()
  const link = (a, b) => next.set(a, b)
  for (let j = 0; j < ny - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const c = (v[j * nx + i] < 0 ? 8 : 0) | (v[j * nx + i + 1] < 0 ? 4 : 0) | (v[(j + 1) * nx + i + 1] < 0 ? 2 : 0) | (v[(j + 1) * nx + i] < 0 ? 1 : 0)
      if (c === 0 || c === 15) continue
      const T = () => at(i, j, 0)
      const B = () => at(i, j + 1, 0)
      const Lf = () => at(i, j, 1)
      const Rt = () => at(i + 1, j, 1)
      // segments run with the inside on one side, so loops chain consistently
      switch (c) {
        case 1: link(B(), Lf()); break
        case 2: link(Rt(), B()); break
        case 3: link(Rt(), Lf()); break
        case 4: link(T(), Rt()); break
        case 5: link(T(), Lf()); link(B(), Rt()); break
        case 6: link(T(), B()); break
        case 7: link(T(), Lf()); break
        case 8: link(Lf(), T()); break
        case 9: link(B(), T()); break
        case 10: link(Lf(), B()); link(Rt(), T()); break
        case 11: link(Rt(), T()); break
        case 12: link(Lf(), Rt()); break
        case 13: link(B(), Rt()); break
        case 14: link(Lf(), B()); break
      }
    }
  const loops = []
  const seen = new Set()
  for (const start of next.keys()) {
    if (seen.has(start)) continue
    const loop = []
    let k = start
    while (k != null && !seen.has(k)) {
      seen.add(k)
      loop.push(pt.get(k))
      k = next.get(k)
    }
    if (loop.length >= minLen) loops.push(loop)
  }
  return loops
}

export function area(poly) {
  let a = 0
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) a += poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1]
  return a / 2
}

// --- Fourier: an outline as a sum of K circles turning at whole-number speeds (the "epicycles" drawing) ---
export function fourier(poly, K, n = 256) {
  // resample by arc length
  const L = []
  let tot = 0
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    L.push(tot)
    tot += Math.hypot(b[0] - a[0], b[1] - a[1])
  }
  const pts = []
  let seg = 0
  for (let m = 0; m < n; m++) {
    const s = (m / n) * tot
    while (seg < poly.length - 1 && L[seg + 1] <= s) seg++
    const a = poly[seg]
    const b = poly[(seg + 1) % poly.length]
    const sl = (seg + 1 < L.length ? L[seg + 1] : tot) - L[seg] || 1
    const t = (s - L[seg]) / sl
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
  }
  const coef = []
  for (let f = -K; f <= K; f++) {
    let re = 0
    let im = 0
    for (let m = 0; m < n; m++) {
      const ang = (-2 * Math.PI * f * m) / n
      const c = Math.cos(ang)
      const s = Math.sin(ang)
      re += pts[m][0] * c - pts[m][1] * s
      im += pts[m][0] * s + pts[m][1] * c
    }
    coef.push([f, re / n, im / n])
  }
  const out = []
  const M = Math.max(64, K * 8)
  for (let m = 0; m < M; m++) {
    let x = 0
    let y = 0
    for (const [f, re, im] of coef) {
      const ang = (2 * Math.PI * f * m) / M
      const c = Math.cos(ang)
      const s = Math.sin(ang)
      x += re * c - im * s
      y += re * s + im * c
    }
    out.push([x, y])
  }
  return out
}
