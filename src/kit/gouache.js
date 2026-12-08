import { rng, clamp } from '../engine/rng.js'
import { spans, resample } from '../engine/geom.js'
import { shrink } from './beast.js'

const DEG = Math.PI / 180

// A flat opaque shape painted the way a gouache painter would: the edge first, traced just inside the outline in
// brush-length runs, then the inside in parallel strokes along one direction. The edge is what keeps the shape clean;
// the strokes inside give it the visible brush texture. colors may vary a little per stroke (o.vary, 0..1).
export function fill(ink, poly, o = {}) {
  const w = o.w ?? 18
  const p = o.p ?? 0.95
  const R = rng(ink.seed, 'fill', poly[0][0], poly[0][1], poly.length)
  const a0 = (o.angle ?? 20) * DEG
  const ca = Math.cos(a0)
  const sa = Math.sin(a0)
  const uv = poly.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca])
  let vmin = Infinity
  let vmax = -Infinity
  for (const q of uv) {
    vmin = Math.min(vmin, q[1])
    vmax = Math.max(vmax, q[1])
  }
  const back = ([u, v]) => [u * ca - v * sa, u * sa + v * ca]
  const gap = w * (o.tight ?? 0.7)
  const len = o.len ?? w * 9
  for (let v = vmin + gap * 0.5; v < vmax - gap * 0.3; v += gap * (0.9 + 0.2 * R())) {
    // a stroke is w wide, so clip each row to the shape at its upper and lower edge too, or its ends poke out of
    // slanted sides as teeth
    const above = spans(uv, v - w * 0.45)
    const below = spans(uv, v + w * 0.45)
    // keep only the parts of the row that are inside at all three heights (a row can cross several spans above)
    const cross = (A, B) => A.flatMap(([a, b]) => B.filter(([c, d]) => d > a && c < b).map(([c, d]) => [Math.max(a, c), Math.min(b, d)]))
    for (let [lo, hi] of cross(cross(spans(uv, v), above), below)) {
      lo += w * 0.4
      hi -= w * 0.4
      if (hi - lo < w * 0.3) continue
      let x = lo
      while (x < hi) {
        const x2 = Math.min(hi, x + len * (0.7 + 0.6 * R()))
        const vv = v + (R() - 0.5) * gap * 0.25
        const bow = (R() - 0.5) * w * 0.3
        ink.gouache([back([x, vv]), back([(x + x2) / 2, vv + bow]), back([x2, vv + (R() - 0.5) * w * 0.2])], { color: o.color, w, p: clamp(p + (R() - 0.5) * 0.1, 0.1, 1.2), hand: 0.4, boil: o.boil ?? 0.08 })
        if (x2 >= hi) break
        x = x2 - w * 0.5
      }
    }
  }
  const ew = o.edge ?? Math.max(4, w * 0.9)
  // straight resampling, not a spline: a spline rounds the corners of a box into big arcs
  const line = shrink(resample(poly, 5, true), ew * 0.48)
  const n = line.length
  const run = o.run ?? 18
  for (let i = 0; i < n; i += run - 2) {
    const seg = []
    for (let k = 0; k <= run && seg.length < n + 1; k++) seg.push(line[(i + k) % n])
    if (seg.length > 2) ink.gouache(seg, { color: o.color, w: ew, p: clamp(p + 0.05, 0.1, 1.2), hand: 0.25, boil: o.boil ?? 0.08 })
  }
}

// Texture over a filled area: a few dry strokes of a second color, all leaning one way, like the cliff and grass
// strokes of a painted background.
export function strokes(ink, poly, o = {}) {
  const R = rng(ink.seed, 'strokes', poly[0][0], poly[0][1])
  const xs = poly.map((q) => q[0])
  const ys = poly.map((q) => q[1])
  const x0 = Math.min(...xs)
  const x1 = Math.max(...xs)
  const y0 = Math.min(...ys)
  const y1 = Math.max(...ys)
  const n = o.n ?? 30
  const a = (o.angle ?? -70) * DEG
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * R()
    const y = y0 + (y1 - y0) * R()
    const hit = spans(poly, y).some(([l, r]) => x > l && x < r)
    if (!hit) continue
    const l = (o.len ?? 80) * (0.5 + R())
    const dx = Math.cos(a) * l * 0.5
    const dy = Math.sin(a) * l * 0.5
    ink.gouache([[x - dx, y - dy], [x + (R() - 0.5) * 6, y], [x + dx, y + dy]], { color: o.color, w: (o.w ?? 14) * (0.7 + 0.6 * R()), p: o.p ?? 0.5, hand: 0.6 })
  }
}
