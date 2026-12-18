import { Ink } from './ink.js'
import { Rig } from './rig.js'
import { hex } from './gl.js'
import { clamp, smooth } from './rng.js'
import { bbox, inside } from './geom.js'

export const DIAG = 620
export const HOLE = 660

const ramp = (x, a, b) => clamp((x - a) / (b - a))

export function aperture(s, f) {
  if (!s.open) return [1, 1, 1]
  const u = smooth(s.open.span[0], s.open.span[1], f)
  const k = u * u * (3 - 2 * u)
  return [s.open.from[0] + (1 - s.open.from[0]) * k, s.open.from[1] + (1 - s.open.from[1]) * k, u]
}

const narrow = (Nx, at, k) => [Nx[0] * k[0], 0, 0, Nx[3] * k[1], Nx[4] + Nx[0] * at[0] * (1 - k[0]), Nx[5] + Nx[3] * at[1] * (1 - k[1])]

class SceneBuilder {
  constructor(def, env, dry = false) {
    this.def = def
    this.env = env
    this.dry = dry
    this.layers = []
    this.ticks = []
    this.portalAt = null
  }

  layer(name, o = {}) {
    const ink = new Ink(`${this.def.id}/${name}`)
    ink.dry = this.dry
    this.layers.push({ name, ink, rho: o.rho ?? 1, veil: !!o.veil, draw: o.draw ?? null, undraw: o.undraw ?? [0.16, 0.6], span: o.span ?? 0.3, rig: null, live: null, hold: !!o.hold, wind: o.wind ?? 1 })
    return ink
  }

  portal() {
    this.portalAt = this.layers.length
  }

  puppet(name, o = {}) {
    const ink = this.layer(name, o)
    const rig = new Rig()
    const layer = this.layers[this.layers.length - 1]
    layer.rig = rig
    if (o.animate) this.ticks.push((t, env) => o.animate(t, rig, env))
    return { ink, rig, layer }
  }

  live(name, o, fn) {
    const ink = this.layer(name, o)
    const layer = this.layers[this.layers.length - 1]
    layer.live = fn
    ink.dry = false
    return ink
  }

  tick(fn) {
    this.ticks.push(fn)
  }
}

export function layout(defs) {
  return defs.map((def, i) => {
    const s = { def, i, built: false, R: def.ratio ?? 4 }
    const c = def.center ?? [0, 0]
    s.center = c
    const raw = def.portal?.at ?? [0, 0]
    const at = [raw[0] - c[0], raw[1] - c[1]]
    s.at = at
    s.hole = def.portal.hole.map((p) => [p[0] - c[0], p[1] - c[1]])
    s.P = [(at[0] * s.R) / (s.R - 1), (at[1] * s.R) / (s.R - 1)]
    s.paper = hex(def.paper ?? '#F5F0E3').map((v) => v / 255)
    const op = def.portal.open
    if (op) {
      const from = Array.isArray(op.from) ? op.from : [op.from ?? 0.2, op.from ?? 0.2]
      s.open = { span: op.span ?? [0.14, 0.5], from }
    }
    return s
  })
}

export function envOf(scenes, i) {
  const N = scenes.length
  const s = scenes[i]
  const prev = scenes[(i - 1 + N) % N]
  const rim = prev.hole.map((p) => [(p[0] - prev.at[0]) * prev.R + s.center[0], (p[1] - prev.at[1]) * prev.R + s.center[1]])
  return { rim, at: s.def.portal.at, ratio: s.R, hole: s.def.portal.hole, index: s.i, center: s.center }
}

export function runBuild(def, env, dry = false) {
  const B = new SceneBuilder(def, env, dry)
  def.build(B, env)
  return B
}

export function createStage(R, defs) {
  const N = defs.length
  const mod = (i) => ((i % N) + N) % N
  const scenes = layout(defs)
  const stats = { draws: 0, tris: 0, build: {}, live: 0, lives: 0, tick: 0 }
  let liveRate = 12
  let liveBudget = Infinity
  let liveSpent = 0

  function build(j, pre) {
    const s = scenes[mod(j)]
    if (s.built) return s
    const t0 = performance.now()
    const env = envOf(scenes, s.i)
    let B = runBuild(s.def, env, !!pre)
    if (pre) {
      const ok = pre.length === B.layers.length && B.layers.every((l, k) => l.live || (pre[k] && pre[k].strokes === Math.max(1, l.ink.maxBorn + 1)))
      if (!ok) {
        console.warn(`scene ${s.def.id}: the background build did not match, building it here`)
        pre = null
        B = runBuild(s.def, env, false)
      }
    }
    const n = B.layers.filter((l) => !l.veil).length
    let k = 0
    let verts = 0
    s.layers = B.layers.map((l, li) => {
      const data = pre && !l.live ? pre[li] : l.ink.data()
      verts += data.vertices.byteLength / 52
      const mesh = R.mesh(data, !!l.live)
      const out = { ...l, mesh, order: k }
      if (!l.veil) {
        if (!out.draw) {
          const r0 = 0.26 + (0.38 * k) / Math.max(1, n)
          out.draw = [r0, r0 + 0.2]
        }
        k++
      }
      if (!l.live) out.ink = null
      return out
    })
    s.portalAt = B.portalAt ?? s.layers.length
    s.ticks = B.ticks
    s.holeShape = R.shape(s.hole)
    s.built = true
    s.liveKey = -1
    stats.build[s.def.id] = { ms: Math.round(performance.now() - t0), verts, strokes: B.layers.reduce((a, l) => a + l.ink.strokes, 0), worker: !!pre }
    return s
  }

  function release(j) {
    const s = scenes[mod(j)]
    if (!s.built) return
    for (const l of s.layers) l.mesh.free()
    R.gl.deleteVertexArray(s.holeShape.vao)
    s.layers = null
    s.ticks = null
    s.built = false
  }

  function check() {
    const notes = []
    for (const s of scenes) {
      let min = Infinity
      for (const p of s.hole) min = Math.min(min, Math.hypot(p[0] - s.at[0], p[1] - s.at[1]) * s.R)
      if (min < HOLE - 1) notes.push(`${s.def.id}: the window comes within ${min.toFixed(0)} of its center once enlarged, under ${HOLE}`)
      if (!inside(s.hole, s.at[0], s.at[1])) notes.push(`${s.def.id}: the window does not hold its own center`)
      if (Math.hypot(s.at[0], s.at[1]) > 130) notes.push(`${s.def.id}: the window sits ${Math.hypot(s.at[0], s.at[1]).toFixed(0)} from the view center, past 130`)
    }
    return notes
  }

  const depthScale = (m, rho) => {
    if (m <= 1 || rho === 1) return m
    const d = m + rho * (1 - m)
    if (d <= 0.02) return Infinity
    return m / d
  }

  let W = 1
  let H = 1
  let frameTime = 0
  let clock = null
  const timeOf = (s) => (clock ? clock(s.i) : frameTime)
  let look = [0, 0]
  let point = null
  let pointing = false
  let poke = null

  function drawLayer(s, l, Nx, m, a, f) {
    const sc = depthScale(m, l.rho)
    if (!(sc < 14)) return
    let reveal = 1
    if (l.veil) reveal = (1 - ramp(f, l.undraw[0], l.undraw[1])) * (a < 1 ? ramp(a, 0.5, 0.86) : 1)
    else if (a < 1) reveal = ramp(a, l.draw[0], l.draw[1])
    if (reveal <= 0) return
    let fade = 1
    if (sc > 6) fade *= 1 - smooth(6, 12, sc)
    if (l.rho > 1 && !l.hold) fade *= 1 - smooth(0.86, 0.99, f)
    if (fade <= 0.01) return
    const k = sc / m
    const n0 = Nx[0]
    const lean = (sc - m) * 0.02
    const X = [n0 * k, 0, 0, n0 * k, Nx[4] + n0 * (s.P[0] * (1 - k) - k * s.center[0]) + look[0] * lean * n0, Nx[5] + n0 * (s.P[1] * (1 - k) - k * s.center[1]) + look[1] * lean * n0]
    const st = timeOf(s)
    if (l.live) {
      const key = Math.floor(st * liveRate)
      if (key !== l.liveKey && liveSpent < liveBudget) {
        const t0 = performance.now()
        l.liveKey = key
        l.ink.reset()
        l.live(l.ink, key / liveRate, s.env ?? { f, a, m })
        l.mesh.update(l.ink.data())
        liveSpent++
        stats.lives++
        stats.live += performance.now() - t0
      }
    }
    R.draw(l.mesh, X, W, H, { zoom: sc, reveal, span: l.veil ? 0.45 : l.span, fade, bones: l.rig ? l.rig.mats : undefined, paper: s.paper, wind: l.wind, time: clock ? Math.floor(st * 12) / 12 : undefined })
    stats.draws++
    stats.tris += l.mesh.count / 3
  }

  function drawScene(j, Nx, m, a, f, level, depth) {
    const s = scenes[mod(j)]
    if (!s.built) return
    if (point) s.pointer = [(point[0] - Nx[4]) / Nx[0] + s.center[0], (point[1] - Nx[5]) / Nx[3] + s.center[1]]
    const st = timeOf(s)
    const ap = aperture(s, f)
    const env = { f, a, m, time: st, open: ap[2], pointer: s.pointer ?? [s.center[0], s.center[1]], pointing, poke: null }
    if (poke) env.poke = { x: (poke.x - Nx[4]) / Nx[0] + s.center[0], y: (poke.y - Nx[5]) / Nx[3] + s.center[1], age: frameTime - poke.time }
    s.env = env
    const k0 = performance.now()
    for (const fn of s.ticks) fn(st, env)
    stats.tick += performance.now() - k0
    for (const l of s.layers) if (l.rig) l.rig.solve()
    const next = scenes[mod(j + 1)]
    const open = f > 0.14 && depth < 2 && !s.def.solo
    const Nh = s.open ? narrow(Nx, s.at, ap) : Nx
    if (open) {
      R.cut(s.holeShape, Nh, W, H, level)
      R.only(level)
    }
    for (let i = 0; i < s.portalAt; i++) drawLayer(s, s.layers[i], Nx, m, a, f)
    if (open) {
      R.level(level + 1)
      R.fill(s.holeShape, Nh, W, H, next.paper)
      if (next.built) {
        const cN = [Nx[0] / s.R, 0, 0, Nx[3] / s.R, Nx[4] + Nx[0] * s.at[0], Nx[5] + Nx[3] * s.at[1]]
        const cm = m / s.R
        const cf = Math.log(cm) / Math.log(next.R)
        drawScene(j + 1, cN, cm, clamp(f), cf, level + 1, depth + 1)
      }
      R.level(level)
    }
    for (let i = s.portalAt; i < s.layers.length; i++) drawLayer(s, s.layers[i], Nx, m, a, f)
  }

  function paint(w, h, pos, time, o = {}) {
    W = w
    H = h
    frameTime = time
    clock = o.clock ?? null
    look = o.look ?? [0, 0]
    point = o.point ?? null
    pointing = !!o.pointing
    poke = o.poke ?? null
    liveRate = o.liveRate ?? 12
    liveBudget = o.liveBudget ?? Infinity
    liveSpent = 0
    stats.live = 0
    stats.lives = 0
    stats.tick = 0
    stats.draws = 0
    stats.tris = 0
    const j = Math.floor(pos)
    const f = pos - j
    const s = scenes[mod(j)]
    const Sc = Math.hypot(w, h) / (2 * DIAG)
    const m = Math.pow(s.R, f)
    R.state.paper = s.paper
    R.begin(w, h)
    const Nx = [Sc * m, 0, 0, Sc * m, w / 2 + Sc * s.P[0] * (1 - m), h / 2 + Sc * s.P[1] * (1 - m)]
    drawScene(j, Nx, m, o.intro ?? 1, f, 0, 0)
    const prev = scenes[mod(j - 1)]
    if (f < 0.16 && prev.built && N > 1) {
      const p0 = Nx[0] * prev.R
      const Np = [p0, 0, 0, p0, Nx[4] - p0 * prev.at[0], Nx[5] - p0 * prev.at[1]]
      const pm = m * prev.R
      const pf = 1 + (f * Math.log(s.R)) / Math.log(prev.R)
      const pt = timeOf(prev)
      const penv = { f: 1, a: 1, open: 1, m: pm, time: pt, pointer: prev.pointer ?? [prev.center[0], prev.center[1]], pointing, poke: null }
      prev.env = penv
      for (const fn of prev.ticks) fn(pt, penv)
      for (const l of prev.layers) if (l.rig) l.rig.solve()
      for (let i = prev.portalAt; i < prev.layers.length; i++) if (!prev.layers[i].veil && prev.layers[i].rho === 1) drawLayer(prev, prev.layers[i], Np, pm, 1, pf)
    }
    return stats
  }

  return { scenes, build, release, paint, check, stats, count: N, mod, bounds: (pts) => bbox(pts) }
}
