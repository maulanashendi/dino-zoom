import { draw } from './hand.js'
import { hash, seedOf, rng, clamp, TAU } from './rng.js'
import { spans, ellipse as ellipsePts, bbox, inside } from './geom.js'
import { STRIDE } from './gl.js'

const WAX = 0
const PEN = 1
const GOUACHE = 2
const DEG = Math.PI / 180
const FPV = STRIDE / 4

export const INKS = {
  blue: { color: [43, 65, 144], body: 0.585 },
  light: { color: [43, 65, 144], body: 0.215 },
  deep: { color: [43, 65, 144], body: 0.83 },
  night: { color: [28, 36, 78], body: 0.9 },
  graphite: { color: [72, 70, 74], body: 0.45 },
  sepia: { color: [104, 66, 44], body: 0.6 },
  white: { color: [255, 252, 243], body: 0.9 },
  red: { color: [190, 44, 40], body: 0.6 }
}

const colorCache = new Map()
function rgb(c) {
  if (Array.isArray(c)) return c
  let v = colorCache.get(c)
  if (!v) {
    const n = parseInt(c.slice(1), 16)
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    colorCache.set(c, v)
  }
  return v
}

export class Ink {
  constructor(seed = 1) {
    this.seed = seedOf(seed)
    this.buf = new ArrayBuffer(STRIDE * 16384)
    this.f = new Float32Array(this.buf)
    this.b = new Uint8Array(this.buf)
    this.nv = 0
    this.idx = new Uint32Array(65536)
    this.ni = 0
    this.strokes = 0
    this.maxBorn = -1
    this.m = [1, 0, 0, 1, 0, 0]
    this.stack = []
    this.binder = null
    this.swayer = null
    this.order = null
    this.boilPen = 0.4
    this.boilWax = 0.22
    this.handK = 1
    this.dry = false
  }

  grow(nv, ni) {
    if ((this.nv + nv) * STRIDE > this.buf.byteLength) {
      const size = Math.max(this.buf.byteLength * 2, (this.nv + nv) * STRIDE)
      const nb = new ArrayBuffer(size)
      new Uint8Array(nb).set(this.b)
      this.buf = nb
      this.f = new Float32Array(nb)
      this.b = new Uint8Array(nb)
    }
    if (this.ni + ni > this.idx.length) {
      const ni2 = new Uint32Array(Math.max(this.idx.length * 2, this.ni + ni))
      ni2.set(this.idx)
      this.idx = ni2
    }
  }

  reset() {
    this.nv = 0
    this.ni = 0
    this.strokes = 0
    this.maxBorn = -1
    this.m = [1, 0, 0, 1, 0, 0]
    this.stack.length = 0
    return this
  }

  data() {
    return { vertices: new Uint8Array(this.buf, 0, this.nv * STRIDE), indices: this.idx.subarray(0, this.ni), strokes: Math.max(1, this.maxBorn + 1) }
  }

  push(t = {}) {
    this.stack.push({ m: this.m, binder: this.binder, swayer: this.swayer, handK: this.handK })
    const s = t.s ?? 1
    const sx = (t.sx ?? s) * (t.flip ? -1 : 1)
    const sy = t.sy ?? s
    const c = Math.cos(t.rot ?? 0)
    const n = Math.sin(t.rot ?? 0)
    const L = [c * sx, n * sx, -n * sy, c * sy, t.x ?? 0, t.y ?? 0]
    const M = this.m
    this.m = [M[0] * L[0] + M[2] * L[1], M[1] * L[0] + M[3] * L[1], M[0] * L[2] + M[2] * L[3], M[1] * L[2] + M[3] * L[3], M[0] * L[4] + M[2] * L[5] + M[4], M[1] * L[4] + M[3] * L[5] + M[5]]
    return this
  }

  pop() {
    const s = this.stack.pop()
    this.m = s.m
    this.binder = s.binder
    this.swayer = s.swayer
    this.handK = s.handK
    return this
  }

  at(t, fn) {
    this.push(t)
    fn(this)
    this.pop()
    return this
  }

  bind(binder, fn) {
    const prev = this.binder
    this.binder = binder
    fn(this)
    this.binder = prev
    return this
  }

  sway(o, fn) {
    const prev = this.swayer
    const M = this.m
    const rx = M[0] * o.root[0] + M[2] * o.root[1] + M[4]
    const ry = M[1] * o.root[0] + M[3] * o.root[1] + M[5]
    const sc = Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2]))
    const h = (o.height ?? 100) * sc
    const amp = (o.amp ?? 6) * sc
    const phase = o.phase ?? 0
    const pow = o.pow ?? 1.6
    this.swayer = (x, y) => [amp * Math.pow(clamp(Math.hypot(x - rx, y - ry) / h, 0, 1.4), pow), phase]
    fn(this)
    this.swayer = prev
    return this
  }

  scale() {
    const M = this.m
    return Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2]))
  }

  stroke(tool, aim, o = {}) {
    if (!aim || aim.length < 1) return this
    const id = this.strokes++
    if (this.dry) {
      const b = this.order != null ? this.order : id
      if (b > this.maxBorn) this.maxBorn = b
      return this
    }
    const seed = o.seed != null ? hash(this.seed, seedOf(o.seed)) : hash(this.seed, id)
    const M = this.m
    const ident = M[0] === 1 && M[1] === 0 && M[2] === 0 && M[3] === 1 && M[4] === 0 && M[5] === 0
    const pts = ident ? aim : aim.map((p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]])
    const sc = ident ? 1 : Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2]))
    const isWax = tool !== PEN
    const w = isWax ? (o.w ?? 26) * (o.ws ?? sc) : o.w ?? 3
    const path = draw(pts, {
      seed,
      closed: o.closed,
      hand: (o.hand ?? 1) * this.handK * (isWax ? 1.25 : 1),
      step: isWax ? (w > 14 ? 3.5 : 2.5) : 2,
      tol: isWax ? (w > 14 ? 0.3 : 0.16) : 0.1
    })
    if (!path) return this
    const n = path.n
    const X = path.x
    const Y = path.y
    const S = path.s
    const L = path.L
    this.grow((n + 2) * 2, (n + 1) * 6)
    const col = rgb(o.color ?? (isWax ? '#26221F' : INKS.blue.color))
    const press = Math.round(clamp((o.p ?? (isWax ? 0.6 : 0.6)) / 1.3, 0, 1) * 255)
    const body = Math.round(clamp(o.body ?? INKS.blue.body, 0, 1) * 255)
    const boil = Math.round(clamp(o.boil ?? (isWax ? this.boilWax : this.boilPen), 0, 1) * 255)
    const sd = (seed % 4096) / 8
    const born = this.order != null ? this.order : id
    if (born > this.maxBorn) this.maxBorn = born
    const f = this.f
    const b = this.b
    const binder = this.binder
    const swayer = this.swayer
    const base = this.nv
    let v = this.nv
    const emit = (i, cap) => {
      const i0 = i > 0 ? i - 1 : 0
      const i1 = i < n - 1 ? i + 1 : n - 1
      let tx = X[i1] - X[i0]
      let ty = Y[i1] - Y[i0]
      const tl = Math.hypot(tx, ty) || 1
      tx /= tl
      ty /= tl
      const x = X[i]
      const y = Y[i]
      let b0 = 0
      let b1 = 0
      let wt = 0
      if (binder) {
        const r = binder(x, y)
        b0 = r[0]
        b1 = r[1]
        wt = r[2]
      }
      let sw = 0
      let ph = 0
      if (swayer) {
        const r = swayer(x, y)
        sw = r[0]
        ph = r[1]
      }
      for (let side = 0; side < 2; side++) {
        const o4 = v * FPV
        f[o4] = x
        f[o4 + 1] = y
        f[o4 + 2] = -ty
        f[o4 + 3] = tx
        f[o4 + 4] = S[i]
        f[o4 + 5] = L
        f[o4 + 6] = w / 2
        f[o4 + 7] = sd
        f[o4 + 8] = born
        f[o4 + 9] = sw
        const o1 = v * STRIDE + 40
        b[o1] = col[0]
        b[o1 + 1] = col[1]
        b[o1 + 2] = col[2]
        b[o1 + 3] = tool
        b[o1 + 4] = side + cap * 2
        b[o1 + 5] = press
        b[o1 + 6] = b0
        b[o1 + 7] = b1
        b[o1 + 8] = Math.round(wt * 255)
        b[o1 + 9] = boil
        b[o1 + 10] = Math.round((((ph % 1) + 1) % 1) * 255)
        b[o1 + 11] = body
        v++
      }
    }
    emit(0, 1)
    for (let i = 0; i < n; i++) emit(i, 0)
    emit(n - 1, 2)
    this.nv = v
    const idx = this.idx
    let k = this.ni
    for (let i = 0; i < n + 1; i++) {
      const a = base + i * 2
      idx[k++] = a
      idx[k++] = a + 1
      idx[k++] = a + 2
      idx[k++] = a + 1
      idx[k++] = a + 3
      idx[k++] = a + 2
    }
    this.ni = k
    return this
  }

  wax(pts, o = {}) {
    return this.stroke(WAX, pts, o)
  }

  // opaque paint, the third tool: same options as wax (w, p, color); low p runs dry sooner
  gouache(pts, o = {}) {
    return this.stroke(GOUACHE, pts, o)
  }

  pen(pts, o = {}) {
    if (o.ink) {
      const k = INKS[o.ink]
      return this.stroke(PEN, pts, { color: k.color, body: k.body, ...o })
    }
    return this.stroke(PEN, pts, o)
  }

  loop(pts, o = {}) {
    return (o.tool === 'wax' ? this.wax : this.pen).call(this, pts, { ...o, closed: true })
  }

  ellipse(cx, cy, rx, ry, o = {}) {
    const n = o.n ?? Math.max(8, Math.min(28, Math.round((rx + ry) / 6)))
    const R = rng(this.seed, 'ell', this.strokes)
    const start = o.start ?? -Math.PI / 2 - 0.3 + R() * 0.6
    const pts = ellipsePts(cx, cy, rx, ry, n, o.rot ?? 0, start)
    if (o.dir === 1) pts.reverse()
    return (o.tool === 'wax' ? this.wax : this.pen).call(this, pts, { ...o, closed: true })
  }

  dot(x, y, r = 2, o = {}) {
    if (o.tool === 'wax') {
      const R = rng(this.seed, 'dot', this.strokes)
      const a = R() * TAU
      const d = r * 0.5
      return this.wax(
        [
          [x - Math.cos(a) * d, y - Math.sin(a) * d],
          [x + Math.cos(a) * d, y + Math.sin(a) * d]
        ],
        { w: r * 2, p: 0.85, hand: 0, ...o }
      )
    }
    const R = rng(this.seed, 'dot', this.strokes)
    const turns = 1.6 + R() * 0.8
    const pts = []
    const m = Math.max(6, Math.round(r * 5))
    const a0 = R() * TAU
    for (let i = 0; i <= m; i++) {
      const t = i / m
      const a = a0 + t * turns * TAU
      const rr = r * 0.62 * (0.25 + 0.75 * t)
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr])
    }
    return this.pen(pts, { w: Math.max(2.4, r * 0.9), p: 0.85, hand: 0, boil: 0.2, ...o })
  }

  sweep(a, b, o = {}) {
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const L = Math.hypot(dx, dy) || 1
    const nx = -dy / L
    const ny = dx / L
    const R = rng(this.seed, 'sweep', this.strokes)
    const bow = (o.bow ?? 0.05) * L * (o.bowSign ?? R.sign())
    const sg = (R() - 0.5) * 0.04 * L
    const pts = []
    for (let i = 0; i <= 4; i++) {
      const t = i / 4
      const k = bow * Math.sin(Math.PI * t) + sg * Math.sin(TAU * t)
      pts.push([a[0] + dx * t + nx * k, a[1] + dy * t + ny * k])
    }
    return this.wax(pts, { w: 48, p: 0.7, ...o })
  }

  scribble(poly, o = {}) {
    const w = o.w ?? 26
    const gap = Math.max(3, o.gap ?? w * 0.72)
    const angle = (o.angle ?? 18) * DEG
    const cover = o.coverage ?? 1
    const R = rng(this.seed, 'scribble', o.seed ?? this.strokes)
    let off = o.off
    if (!off) {
      const a = R() * TAU
      const d = (o.register ?? 1) * (3 + 6 * R())
      off = [Math.cos(a) * d, Math.sin(a) * d]
    }
    const ca = Math.cos(angle)
    const sa = Math.sin(angle)
    const uv = poly.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca])
    let vmin = Infinity
    let vmax = -Infinity
    for (const p of uv) {
      if (p[1] < vmin) vmin = p[1]
      if (p[1] > vmax) vmax = p[1]
    }
    const inset = o.inset ?? 0.45
    const chains = []
    const open = []
    let v = vmin + w * 0.2 + gap * 0.3 * R()
    let row = 0
    const maxRows = o.rows ?? 12
    while (v < vmax + w * 0.2) {
      const ivs = spans(uv, clamp(v, vmin + 0.01, vmax - 0.01))
      const used = new Set()
      if (R() <= cover) {
        for (const [a0, b0] of ivs) {
          if (b0 - a0 < w * 0.3) continue
          let ch = null
          for (const c of open) {
            if (!used.has(c) && c.last === row - 1 && Math.min(c.hi, b0) - Math.max(c.lo, a0) > 0.3 * (b0 - a0)) {
              ch = c
              break
            }
          }
          if (!ch) {
            ch = { pts: [], dir: R() < 0.5 ? 1 : -1, lo: a0, hi: b0, rows: 0, max: Math.max(2, Math.round(maxRows * (0.45 + 0.55 * R()))), last: row }
            open.push(ch)
          }
          used.add(ch)
          const a = a0 + (R() - inset) * w * 0.5
          const b = b0 - (R() - inset) * w * 0.5
          const vv = v + (R() - 0.5) * gap * 0.35
          const pa = [a, vv + (R() - 0.5) * 3]
          const pb = [b, vv + (R() - 0.5) * 3]
          if (ch.dir > 0) ch.pts.push(pa, pb)
          else ch.pts.push(pb, pa)
          ch.dir = -ch.dir
          ch.lo = a0
          ch.hi = b0
          ch.rows++
          ch.last = row
        }
      }
      for (let i = open.length - 1; i >= 0; i--) {
        const c = open[i]
        if (c.last < row || c.rows >= c.max) {
          if (c.pts.length >= 2) chains.push(c)
          open.splice(i, 1)
        }
      }
      v += gap * (0.8 + 0.4 * R())
      row++
    }
    for (const c of open) if (c.pts.length >= 2) chains.push(c)
    const p0 = o.p ?? 0.55
    const jit = o.pj ?? 0.16
    for (const c of chains) {
      const xy = c.pts.map(([pu, pv]) => [pu * ca - pv * sa + off[0], pu * sa + pv * ca + off[1]])
      this.wax(xy, { ...o, w, p: clamp(p0 + (R() - 0.5) * jit, 0.12, 1.2), seed: undefined })
    }
    return this
  }

  hatch(poly, o = {}) {
    const wax = o.tool === 'wax'
    const angle = (o.angle ?? -55) * DEG
    const gap = Math.max(wax ? 5 : 4, o.gap ?? 9)
    const maxLen = o.len ?? 80
    const curve = o.curve ?? 0.06
    const drift = o.drift ?? 6
    const cover = o.coverage ?? 1
    const R = rng(this.seed, 'hatch', o.seed ?? this.strokes)
    const ca = Math.cos(angle)
    const sa = Math.sin(angle)
    const uv = poly.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca])
    let vmin = Infinity
    let vmax = -Infinity
    for (const p of uv) {
      if (p[1] < vmin) vmin = p[1]
      if (p[1] > vmax) vmax = p[1]
    }
    const bow = R() < 0.5 ? -1 : 1
    const p0 = o.p ?? 0.55
    const tone = o.tone
    let v = vmin + gap * (0.25 + 0.5 * R())
    let ang = 0
    let inBundle = 0
    let bundle = 3 + Math.floor(R() * 5)
    const put = (xy, opt) => (wax ? this.wax(xy, opt) : this.pen(xy, opt))
    while (v < vmax) {
      ang = ang * 0.92 + (R() - 0.5) * drift * 0.55
      for (const iv of spans(uv, v)) {
        if (R() > cover) continue
        let u0 = iv[0] + (R() * 1.05 - 0.35) * gap * 0.8
        let u1 = iv[1] - (R() * 1.05 - 0.35) * gap * 0.8
        if (u1 - u0 < 1.5) continue
        const total = u1 - u0
        const np = maxLen && total > maxLen * 1.25 ? Math.ceil(total / maxLen) : 1
        const cuts = [u0]
        for (let c = 1; c < np; c++) cuts.push(u0 + (total * (c + (R() - 0.5) * 0.5)) / np)
        cuts.push(u1)
        for (let c = 0; c < np; c++) {
          let a = cuts[c]
          const b = cuts[c + 1]
          if (c > 0) a -= (R() - 0.35) * 3
          if (b - a < 2) continue
          const cu = (a + b) / 2
          const h = (b - a) / 2
          const dl = (ang + (R() - 0.5) * 1.6) * DEG
          const cd = Math.cos(dl)
          const sd = Math.sin(dl)
          const sag = bow * curve * (b - a) * (0.55 + 0.9 * R())
          const P = [
            [cu - h * cd, v - h * sd],
            [cu, v + sag],
            [cu + h * cd, v + h * sd]
          ]
          const xy = P.map(([pu, pv]) => [pu * ca - pv * sa, pu * sa + pv * ca])
          const keep = R()
          if (tone && keep > tone(xy[1][0], xy[1][1])) continue
          if (R() < 0.1) xy.reverse()
          put(xy, { ...o, p: clamp(p0 + (R() - 0.5) * 0.22, 0.15, 1.1), hand: o.hand ?? 0.5, seed: undefined })
        }
      }
      let step = gap * (0.74 + 0.5 * R())
      if (++inBundle >= bundle) {
        step += gap * (0.25 + 0.4 * R())
        inBundle = 0
        bundle = 3 + Math.floor(R() * 5)
      }
      v += step
    }
    return this
  }

  cross(poly, o = {}) {
    const angle = o.angle ?? -55
    this.hatch(poly, { ...o, angle })
    return this.hatch(poly, { ...o, angle: angle + (o.cross ?? 68), coverage: (o.coverage ?? 1) * 0.62, p: (o.p ?? 0.55) * 0.9 })
  }

  stipple(poly, o = {}) {
    const gap = o.gap ?? 14
    const R = rng(this.seed, 'stipple', o.seed ?? this.strokes)
    const bb = bbox(poly)
    const W = bb[2] - bb[0]
    const H = bb[3] - bb[1]
    const target = Math.min(o.n ?? Infinity, 1500, Math.round((W * H) / (gap * gap * 0.9)))
    const pts = []
    const md2 = gap * 0.62 * gap * 0.62
    const cell = gap
    const grid = new Map()
    for (let tries = 0; pts.length < target && tries < target * 30; tries++) {
      const x = bb[0] + R() * W
      const y = bb[1] + R() * H
      if (!inside(poly, x, y)) continue
      if (o.tone && R() > o.tone(x, y)) continue
      const gx = Math.floor(x / cell)
      const gy = Math.floor(y / cell)
      let ok = true
      for (let j = gy - 1; j <= gy + 1 && ok; j++) {
        for (let i = gx - 1; i <= gx + 1 && ok; i++) {
          const list = grid.get(i * 73856093 + j * 19349663)
          if (!list) continue
          for (const q of list) {
            const dx = q[0] - x
            const dy = q[1] - y
            if (dx * dx + dy * dy < md2) {
              ok = false
              break
            }
          }
        }
      }
      if (!ok) continue
      const key = gx * 73856093 + gy * 19349663
      if (!grid.has(key)) grid.set(key, [])
      grid.get(key).push([x, y])
      pts.push([x, y])
    }
    const r = o.r ?? 1.4
    for (const p of pts) this.dot(p[0], p[1], r * (0.8 + 0.5 * R()), { ...o, seed: undefined })
    return this
  }
}

export { WAX, PEN, GOUACHE }
