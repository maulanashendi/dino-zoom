import { createRenderer } from './engine/gl.js'
import { createStage } from './engine/stage.js'
import { clamp, smooth } from './engine/rng.js'
import { load } from './scenes/index.js'

const mark = window.__mark || (() => {})
const fail = window.__fail || mark
mark('app running')
const canvas = document.getElementById('zoom')
const when = document.getElementById('when')
const status = document.getElementById('scene')
const pauseButton = document.getElementById('pause')
const params = new URLSearchParams(location.search)
const shot = params.has('shot')
const r1 = document.documentElement.dataset.device === 'r1'
const probing = params.has('probe') && !shot
const still = window.matchMedia('(prefers-reduced-motion: reduce)')

let R = null
let failure = ''
const r0 = performance.now()
try {
  R = createRenderer(canvas, { lite: r1 || params.has('lite') })
} catch (err) {
  failure = String((err && err.message) || err)
}
if (R) mark(`renderer ready in ${Math.round(performance.now() - r0)} ms`)
else fail(`renderer failed: ${failure.slice(0, 140) || 'no webgl2 context'}`)
canvas.addEventListener('webglcontextlost', () => fail('webgl context lost'))
if (!R) {
  document.getElementById('tag').hidden = true
  const sorry = document.getElementById('sorry')
  if (r1 || probing) {
    const { capabilities, report } = await import('./probe.js')
    report(sorry, { ...capabilities(), error: failure })
    const diag = document.getElementById('diag')
    if (diag) diag.style.display = 'none'
  } else sorry.hidden = false
  window.__ready = true
  throw new Error(failure || 'no webgl2')
}

const only = params.get('only')
const list = await load(only ? only.split(',') : null)
mark(`${list.length} scenes loaded`)
if (params.has('solo')) for (const d of list) d.solo = true
const stage = createStage(R, list)
for (const note of stage.check()) console.warn(note)

const state = {
  pos: Number(params.get('pos') ?? 0),
  goal: null,
  time: Number(params.get('time') ?? 0),
  paused: false,
  touched: 0,
  started: false,
  pointer: [0, 0],
  look: [0, 0],
  point: null,
  pointed: -1e9,
  poke: null,
  intro: shot || still.matches || params.has('pos') || r1 ? 1 : 0.2,
  loop: null,
  rush: false,
  drawn: false,
  res: r1 ? 1 / Math.min(Math.max(window.devicePixelRatio || 1, 1), 2) : 1
}
const LOWEST = r1 ? 0.75 / Math.min(Math.max(window.devicePixelRatio || 1, 1), 2) : 0.5
state.goal = state.pos

const builder = (() => {
  if (shot || params.has('sync') || typeof Worker === 'undefined') return null
  try {
    const w = new Worker(new URL('./engine/builder.js', import.meta.url), { type: 'module' })
    const b = { ready: new Map(), pending: new Set(), alive: true }
    w.onmessage = (e) => {
      const m = e.data
      b.pending.delete(m.i)
      if (m.kind === 'built') b.ready.set(m.i, m.layers)
      else if (m.kind === 'failed') {
        console.warn(`scene ${m.i} failed in the background: ${m.error}`)
        mark(`worker build ${m.i} failed: ${m.error}`)
        b.ready.set(m.i, null)
      }
    }
    w.onerror = (e) => {
      b.alive = false
      console.warn(`background builder stopped: ${e.message}`)
      mark(`worker stopped: ${e.message || 'no message'}`)
    }
    b.ask = (i) => {
      if (!b.alive || b.pending.has(i) || b.ready.has(i)) return
      b.pending.add(i)
      w.postMessage({ kind: 'build', i })
    }
    w.postMessage({ kind: 'init', only: only ? only.split(',') : null })
    return b
  } catch {
    return null
  }
})()

const DRIFT = 0.115
const WHEEL = 0.16
const RUSH = 0.9
if (!r1 && window.matchMedia('(pointer: coarse)').matches) when.textContent = 'Drag to travel through time'
const meter = probing ? await (async () => {
  const p = await import('./probe.js')
  return p.meter(document.getElementById('probe'), p.capabilities(R.gl))
})() : null
let last = 0
let slow = 0
let good = 0
let settled = -1

function size() {
  const css = Math.max(1, canvas.clientWidth * canvas.clientHeight)
  const cap = Math.sqrt(4.2e6 / css)
  const dpr = shot ? window.devicePixelRatio || 1 : Math.min(window.devicePixelRatio || 1, 2, cap) * state.res
  R.state.grainPx = 0.8 * Math.max(1, dpr * 0.72)
  const w = Math.max(2, Math.round(canvas.clientWidth * dpr))
  const h = Math.max(2, Math.round(canvas.clientHeight * dpr))
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  return [w, h]
}

function years(pos) {
  const j = Math.floor(pos)
  const f = pos - j
  const a = stage.scenes[stage.mod(j)].def.ma
  const b = stage.scenes[stage.mod(j + 1)].def.ma
  const u = smooth(0.25, 0.92, f)
  if (b > a) return u < 0.5 ? a : b
  return a + (b - a) * u
}

function caption() {
  if (!state.started) return
  const y = years(state.pos)
  const text = r1 && state.paused ? 'Paused' : y < 0.5 ? 'Today' : `${Math.round(y)} million years ago`
  if (when.textContent !== text) when.textContent = text
  const j = stage.mod(Math.round(state.pos))
  if (Math.abs(state.pos - Math.round(state.pos)) < 0.12 && j !== settled) {
    settled = j
    status.textContent = stage.scenes[j].def.alt ?? ''
  }
}

function built(i) {
  const s = stage.scenes[stage.mod(i)]
  const b = stage.stats.build[s.def.id]
  if (b) mark(`built ${s.def.id} in ${b.ms} ms${b.worker ? ' (worker)' : ''}`)
}

function ensure() {
  const j = Math.floor(state.pos)
  const far = (i) => {
    const d = stage.mod(i - j)
    return d > (r1 ? 2 : 4) && d < stage.count - (r1 ? 1 : 2)
  }
  for (const s of stage.scenes) if (s.built && far(s.i)) stage.release(s.i)
  if (builder) for (const i of [...builder.ready.keys()]) if (far(i)) builder.ready.delete(i)
  const bg = builder && builder.alive
  for (const d of r1 ? [0, 1, 2] : [0, 1, 2, -1, 3]) {
    const s = stage.scenes[stage.mod(j + d)]
    if (s.built) continue
    if (bg) {
      if (builder.ready.has(s.i)) {
        const pre = builder.ready.get(s.i)
        builder.ready.delete(s.i)
        stage.build(s.i, pre || undefined)
        built(s.i)
        return true
      }
      builder.ask(s.i)
      if (d === 0 || (d === 1 && state.pos - j > 0.1)) {
        stage.build(s.i)
        built(s.i)
        return true
      }
      continue
    }
    if (d !== 3 && !(r1 && d === 2)) {
      stage.build(j + d)
      built(j + d)
      return true
    }
  }
  return false
}

function loopClock({ length, per }) {
  return (i) => {
    let d = state.time - i * per
    d = ((((d + length / 2) % length) + length) % length) - length / 2
    return 1000 + d
  }
}

function paint() {
  const [w, h] = size()
  R.state.time = Math.floor(state.time * 12) / 12
  R.state.boilK = Math.floor(state.time * 6)
  R.state.boil = still.matches && !shot ? 0 : 1
  const k = canvas.width / Math.max(1, canvas.clientWidth)
  return stage.paint(w, h, state.pos, state.time, {
    look: state.look,
    intro: state.intro,
    point: state.point ? [state.point[0] * k, state.point[1] * k] : null,
    pointing: performance.now() - state.pointed < 4000,
    poke: state.poke ? { x: state.poke.x * k, y: state.poke.y * k, time: state.poke.time } : null,
    clock: state.loop ? loopClock(state.loop) : null,
    liveRate: r1 ? 8 : 12,
    liveBudget: r1 ? 1 : Infinity
  })
}

function frame(now) {
  const dt = Math.min(r1 ? 0.34 : 0.1, (now - last) / 1000 || 0)
  last = now
  const idle = now - state.touched > 2200
  const speed = Math.log(stage.scenes[stage.mod(Math.floor(state.pos))].R)
  const ff = state.goal - Math.floor(state.goal)
  const pace = 0.42 + 1.25 * Math.pow(Math.sin(Math.PI * ff), 2)
  if (!state.paused && !still.matches && idle && state.started) state.goal += ((DRIFT * pace) / speed) * dt
  if (state.rush) state.goal += (RUSH / speed) * dt
  if (state.intro < 1) state.intro = Math.min(1, state.intro + dt * 0.16)
  const d = state.goal - state.pos
  state.pos += d * (1 - Math.exp(-dt * 7))
  if (!still.matches || Math.abs(d) > 1e-4) state.time += dt
  state.look[0] += (state.pointer[0] - state.look[0]) * (1 - Math.exp(-dt * 4))
  state.look[1] += (state.pointer[1] - state.look[1]) * (1 - Math.exp(-dt * 4))
  const t0 = performance.now()
  paint()
  caption()
  const cost = performance.now() - t0
  if (!state.drawn) {
    state.drawn = true
    mark(`first frame drawn in ${Math.round(cost)} ms`)
  }
  if (dt > 0.026) {
    slow++
    good = 0
  } else {
    slow = Math.max(0, slow - 0.5)
    good++
  }
  if (slow > 30 && state.res > LOWEST) {
    state.res = Math.max(LOWEST, state.res * 0.85)
    slow = 0
  }
  if (good > 300 && state.res < 1) {
    state.res = Math.min(1, state.res * 1.08)
    good = 0
  }
  if (cost < 8) ensure()
  if (meter) {
    if (meter.length < 3) meter(dt, probeRows)
    else meter(dt, cost, probeRows)
  }
  requestAnimationFrame(frame)
}

function probeRows() {
  const built = Object.values(stage.stats.build)
  const slowest = built.reduce((a, b) => Math.max(a, b.ms), 0)
  return {
    canvas: `${canvas.width}×${canvas.height}${R.lite ? ' lite' : ''}`,
    live: stage.stats.live,
    tick: stage.stats.tick,
    builds: `${built.length} built, slowest ${slowest} ms, ${built.filter((b) => b.worker).length} in worker`,
    scene: `${stage.scenes[stage.mod(Math.floor(state.pos))].def.id} ${(state.pos - Math.floor(state.pos)).toFixed(2)}`
  }
}

function tilt() {
  let base = null
  const feed = (x, y) => {
    if (!base) base = [x, y]
    base[0] += (x - base[0]) * 0.02
    base[1] += (y - base[1]) * 0.02
    state.pointer = [clamp((x - base[0]) * 2.4, -1, 1), clamp((y - base[1]) * 2.4, -1, 1)]
  }
  const acc = window.creationSensors && window.creationSensors.accelerometer
  if (acc) {
    Promise.resolve(acc.isAvailable())
      .then((ok) => ok && acc.start((d) => feed(d.x, -d.y), { frequency: 30 }))
      .catch(() => {})
    return
  }
  window.addEventListener('devicemotion', (e) => {
    const g = e.accelerationIncludingGravity
    if (g && g.x != null) feed(-g.x / 9.81, g.y / 9.81)
  })
}

function travel(delta) {
  const speed = Math.log(stage.scenes[stage.mod(Math.floor(state.pos))].R)
  state.goal += delta / speed
  state.touched = performance.now()
  begin()
}

function begin() {
  if (state.started) return
  state.started = true
}

function setPaused(p) {
  state.paused = p
  pauseButton.setAttribute('aria-pressed', String(p))
  pauseButton.textContent = p ? 'Play' : 'Pause'
}

if (shot) {
  document.documentElement.classList.add('shot')
  stage.build(Math.floor(state.pos))
  stage.build(Math.floor(state.pos) + 1)
  paint()
  // the synchronous part of __set: pose the page at o and paint once (HyperFrames seeks frames out of order)
  window.__frame = (o = {}) => {
    if (o.pos != null) state.pos = o.pos
    if (o.time != null) state.time = o.time
    if (o.intro != null) state.intro = o.intro
    if (o.loop) state.loop = { length: o.loop, per: o.per }
    if (o.lookx != null) state.look = [o.lookx, o.looky ?? 0]
    if (o.px != null) {
      state.point = [o.px, o.py]
      state.pointed = performance.now()
    }
    if (o.poke) state.poke = { x: o.px, y: o.py, time: state.time - (o.pokeAge ?? 0) }
    const j = Math.floor(state.pos)
    for (const sc of stage.scenes) {
      if (!sc.built) continue
      const d = stage.mod(sc.i - j)
      if (d > 2 && d < stage.count - 1) stage.release(sc.i)
    }
    stage.build(j - 1)
    stage.build(j)
    stage.build(j + 1)
    stage.build(j + 2)
    paint()
  }
  window.__set = async (o = {}) => {
    window.__frame(o)
    const t0 = performance.now()
    let frames = 0
    if (o.bench) {
      R.gl.finish()
      const b0 = performance.now()
      for (let i = 0; i < 30; i++) {
        paint()
        frames++
      }
      R.gl.finish()
      await new Promise((r) => requestAnimationFrame(r))
      return { ms: (performance.now() - b0) / frames, draws: stage.stats.draws, tris: Math.round(stage.stats.tris), build: stage.stats.build }
    }
    paint()
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    return { draws: stage.stats.draws, tris: Math.round(stage.stats.tris), build: stage.stats.build, wait: Math.round(performance.now() - t0) }
  }
  window.__bench = async (n = 90, p0 = 0, p1 = 1) => {
    const j0 = Math.floor(p0)
    for (const sc of stage.scenes) {
      if (!sc.built) continue
      const d = stage.mod(sc.i - j0)
      if (d > 3 && d < stage.count - 1) stage.release(sc.i)
    }
    for (const d of [-1, 0, 1, 2, 3]) stage.build(j0 + d)
    const times = []
    let lastT = performance.now()
    let tick = 0
    let live = 0
    let lives = 0
    let js = 0
    for (let i = 0; i < n; i++) {
      state.pos = p0 + ((p1 - p0) * i) / n
      state.time += 1 / 60
      const c0 = performance.now()
      paint()
      js += performance.now() - c0
      tick += stage.stats.tick
      live += stage.stats.live
      lives += stage.stats.lives
      await new Promise((r) => requestAnimationFrame(r))
      const now = performance.now()
      times.push(now - lastT)
      lastT = now
    }
    const worst = times.indexOf(Math.max(...times))
    times.sort((a, b) => a - b)
    return { js: +(js / n).toFixed(2), tick: +(tick / n).toFixed(2), live: +(live / n).toFixed(2), livePerUpdate: +(live / Math.max(1, lives)).toFixed(2), worstAt: +(p0 + ((p1 - p0) * worst) / n).toFixed(2), median: +times[n >> 1].toFixed(1), p90: +times[Math.floor(n * 0.9)].toFixed(1), max: +times[n - 1].toFixed(1), size: [canvas.width, canvas.height] }
  }
  window.__ready = true
} else {
  const b0 = performance.now()
  stage.build(Math.floor(state.pos))
  mark(`built ${stage.scenes[stage.mod(Math.floor(state.pos))].def.id} in ${Math.round(performance.now() - b0)} ms`)
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 600 : 1
      travel(clamp(e.deltaY * unit, -400, 400) * 0.0016)
    },
    { passive: false }
  )
  let drag = null
  const touches = new Map()
  let spread = 0
  const gap = () => {
    const [a, b] = [...touches.values()]
    return Math.hypot(a[0] - b[0], a[1] - b[1])
  }
  canvas.addEventListener('pointerdown', (e) => {
    touches.set(e.pointerId, [e.clientX, e.clientY])
    if (touches.size === 2) spread = gap()
    drag = { y: e.clientY, moved: 0 }
    canvas.setPointerCapture(e.pointerId)
    const r = canvas.getBoundingClientRect()
    state.point = [e.clientX - r.left, e.clientY - r.top]
    state.pointed = performance.now()
  })
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect()
    state.pointer = [((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2]
    state.point = [e.clientX - r.left, e.clientY - r.top]
    state.pointed = performance.now()
    if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY])
    if (touches.size === 2) {
      const g = gap()
      if (spread > 0 && g > 0) travel(Math.log(g / spread) * 1.1)
      spread = g
      if (drag) drag.moved = 99
      return
    }
    if (!drag) return
    const dy = drag.y - e.clientY
    drag.y = e.clientY
    drag.moved += Math.abs(dy)
    travel(dy * 0.0042)
  })
  const drop = () => {
    drag = null
  }
  canvas.addEventListener('pointerup', (e) => {
    if (drag && drag.moved < 7) {
      const r = canvas.getBoundingClientRect()
      state.poke = { x: e.clientX - r.left, y: e.clientY - r.top, time: state.time }
      begin()
    }
    touches.delete(e.pointerId)
    drop()
  })
  canvas.addEventListener('pointercancel', (e) => {
    touches.delete(e.pointerId)
    drop()
  })
  canvas.addEventListener('pointerleave', () => {
    if (!drag) state.pointer = [0, 0]
  })
  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter')) return
    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault()
      travel(e.key === 'PageDown' ? 0.7 : 0.22)
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault()
      travel(e.key === 'PageUp' ? -0.7 : -0.22)
    } else if (e.key === ' ') {
      e.preventDefault()
      begin()
      setPaused(!state.paused)
    }
  })
  pauseButton.addEventListener('click', () => {
    begin()
    setPaused(!state.paused)
  })
  if (r1) {
    window.addEventListener('scrollDown', () => travel(WHEEL))
    window.addEventListener('scrollUp', () => travel(-WHEEL))
    window.addEventListener('sideClick', () => {
      begin()
      setPaused(!state.paused)
    })
    window.addEventListener('longPressStart', () => {
      begin()
      state.rush = true
    })
    window.addEventListener('longPressEnd', () => {
      state.rush = false
    })
    tilt()
  }
  setTimeout(begin, 5200)
  window.__deep = { stage, state, builder }
  window.__ready = true
  requestAnimationFrame(frame)
}
