import { C } from './palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { ellipse, dense, blob, arc, spline } from '../engine/geom.js'
import { shrink } from './beast.js'
import { conifer } from './plants.js'
import { lay, glow, bands, ridge, heightAt, streak, pebbles, spiral, contour } from './paint.js'

export const SUN = [-330, -168]
export const SR = 46
export const HORIZON = -138
export const GY = -62
export const AT = [10, 100]
export const RX = 142
export const RY = 116

export function pondHole() {
  const R = rng('tide-hole')
  return ellipse(AT[0], AT[1], RX, RY, 52).map((p, i) => {
    const k = 1 + 0.014 * Math.sin(i * 1.9) + 0.01 * (R() - 0.5)
    return [AT[0] + (p[0] - AT[0]) * k, AT[1] + (p[1] - AT[1]) * k]
  })
}

export function sky(S) {
  const k = S.layer('sky', { rho: 0.2 })
  const a0 = Math.PI - 0.6
  const a1 = TAU + 0.6
  glow(
    k,
    SUN[0],
    SUN[1],
    [
      { r: 60, color: C.butter, p: 0.95 },
      { r: 110, color: C.butter, p: 0.9 },
      { r: 175, color: C.peach, p: 0.85 },
      { r: 260, color: C.peach, p: 0.8 },
      { r: 350, color: C.rose, p: 0.6 },
      { r: 440, color: C.peach, p: 0.55 },
      { r: 540, color: C.mist, p: 0.7 },
      { r: 650, color: C.mist, p: 0.85 },
      { r: 800, color: C.mist, p: 0.85 },
      { r: 960, color: C.mist, p: 0.6 },
      { r: 1040, color: C.sky, p: 0.7 },
      { r: 1110, color: C.sky, p: 0.8 }
    ],
    { a0, a1, r0: SR + 4, r1: 1110, w: 30, mix: 170, len: 190 }
  )
  bands(k, 80, 940, [
    { y0: -330, y1: -150, color: C.mist, p: 0.6, w: 40, len: 520, sag: 10, tilt: 5 },
    { y0: -300, y1: -160, color: C.peach, p: 0.3, w: 36, len: 420, sag: 8, tilt: 4 },
    { y0: -330, y1: -190, color: C.sky, p: 0.35, w: 36, len: 460, sag: 8, tilt: 4 }
  ])
  glow(k, SUN[0], SUN[1], [{ r: 90, color: C.marigold, p: 0.5 }, { r: 140, color: C.marigold, p: 0.3 }], { a0, a1, r0: SR + 8, r1: 140, w: 16, pitch: 1.5, len: 120 })
  k.scribble(ellipse(SUN[0], SUN[1], SR, SR, 28), { color: C.marigold, w: 20, p: 1.1, angle: 20, register: 0, rows: 20 })
  k.scribble(ellipse(SUN[0] - 4, SUN[1] - 4, SR * 0.66, SR * 0.66, 22), { color: C.butter, w: 18, p: 1.1, angle: -30, register: 0, rows: 20 })
  k.ellipse(SUN[0], SUN[1], SR, SR, { tool: 'wax', color: C.marigold, w: 8, p: 1.1, n: 28 })
  const R = rng('tide-sky')
  const clouds = [
    [-120, -214, 260, C.peach],
    [210, -250, 220, C.rose],
    [-420, -260, 200, C.peach],
    [400, -168, 190, C.peach],
    [120, -332, 280, C.mist],
    [-330, -420, 300, C.mist],
    [330, -470, 280, C.mist],
    [-60, -560, 320, C.sky],
    [-250, -176, 150, C.rose],
    [470, -300, 160, C.rose],
    [20, -150, 200, C.peach]
  ]
  for (const [x, y, len, under] of clouds) streak(k, x, y, len, { color: C.ivory, under, n: 4 + Math.floor(R() * 3), h: 7 + R() * 3, p: 0.85 })
}

export function sea(S) {
  const k = S.layer('sea', { rho: 0.45 })
  const R = rng('tide-sea')
  const poly = [[-900, HORIZON], [900, HORIZON], [900, -80], [-900, -80]]
  lay(k, poly, [C.lagoon, C.teal, C.mist], { w: 16, p: 0.95, ps: [1, 0.55, 0.5], angle: 1, turn: 2, register: 0.2, cover: [1, 0.55, 0.5], ws: [1, 0.9, 0.9] })
  for (let i = 0; i < 30; i++) {
    const y = HORIZON + 4 + R() * 50
    const x = -800 + R() * 1600
    const near = Math.abs(x - SUN[0]) < 110
    const c = near ? R.pick([C.butter, C.peach, C.ivory]) : R.pick([C.mist, C.lagoon, C.teal, C.ivory])
    k.wax([[x - 20 - R() * 40, y], [x, y + (R() - 0.5) * 2], [x + 20 + R() * 40, y]], { color: c, w: 3.4 + (y - HORIZON) * 0.05, p: near ? 0.9 : 0.6, hand: 0.4 })
  }
  glitter(k, R, SUN[0], HORIZON + 2, HORIZON + 56, 16, 70, [C.marigold, C.butter, C.peach])
  const spit = [[120, HORIZON + 3], [230, HORIZON - 6], [330, HORIZON - 12], [430, HORIZON - 8], [560, HORIZON - 2], [700, HORIZON + 3]]
  ridge(k, spit, HORIZON + 10, { colors: [C.sky, C.lagoon, C.mist], w: 12, p: 0.95, ps: [0.9, 0.5, 0.4], angle: 4, line: false })
  contour(k, spit, { ink: 'light', p: 0.4, w: 2.2 })
  const isle = [[-700, HORIZON + 2], [-640, HORIZON - 6], [-590, HORIZON - 4], [-540, HORIZON + 2]]
  ridge(k, isle, HORIZON + 8, { colors: [C.sky, C.lagoon], w: 10, p: 0.9, ps: [0.9, 0.5], angle: 4, line: false })
  for (let i = 0; i < 6; i++) {
    const x = 170 + i * 82 + R() * 20
    const y = heightAt(spline(spit, false, 8), x)
    conifer(k, x, y + 2, 20 + R() * 22, { needles: false, line: false, colors: [C.lagoon, C.teal], amp: 1 })
  }
  for (let i = 0; i < 6; i++) {
    const x = 160 + R() * 460
    const y = heightAt(spline(spit, false, 8), x)
    k.pen([[x, y + 2], [x + (R() - 0.5) * 2, y - 5 - R() * 5]], { ink: 'light', w: 2, p: 0.45, hand: 0.3 })
  }
}

function glitter(k, R, cx, y0, y1, n, spread, colors) {
  for (let i = 0; i < n; i++) {
    const u = R()
    const y = lerp(y0, y1, u)
    const x = cx + (R() + R() - 1) * spread * (0.35 + u)
    const len = (6 + R() * 34) * (0.6 + u)
    const t = (R() - 0.5) * 0.18
    k.wax([[x - len / 2, y - t * len / 2], [x, y + (R() - 0.5) * 2 + 1], [x + len / 2, y + t * len / 2]], { color: R.pick(colors), w: 2.6 + u * 3 + R() * 1.5, p: 0.4 + 0.35 * R(), hand: 0.6 })
  }
}

function mudSheen(k, R, x0, x1, y0, y1, n) {
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, R())
    const y = lerp(y0, y1, Math.pow(R(), 1.3))
    const warm = Math.abs(x - SUN[0]) < 200 || R() < 0.3
    const c = warm ? R.pick([C.butter, C.peach, C.ivory, C.peach]) : R.pick([C.mist, C.ivory, C.peach])
    const len = (14 + R() * R() * 120) * (1 + clamp(y / 400) * 0.8)
    const t = (R() - 0.5) * 0.22
    const bow = (R() - 0.5) * 5
    k.wax([[x - len / 2, y - t * len / 2], [x, y + bow], [x + len / 2, y + t * len / 2]], { color: c, w: 2.6 + R() * 3.4 + y * 0.008, p: 0.3 + 0.25 * R(), hand: 0.7 })
  }
}

function ripples(k, R, x0, x1, y0, y1, n) {
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, R())
    const y = lerp(y0, y1, R())
    const len = 50 + R() * 110
    const amp = 1.2 + R() * 1.6 + y * 0.004
    const pts = []
    for (let j = 0; j <= 8; j++) pts.push([x + (j / 8 - 0.5) * len, y + Math.sin(j * 0.55 + i) * amp])
    k.wax(pts.map((p) => [p[0], p[1] + 3]), { color: R() < 0.5 ? C.stone : C.umber, w: 4 + y * 0.006, p: 0.4 + 0.2 * R(), hand: 0.5 })
    k.wax(pts.slice(1 + Math.floor(R() * 3), 5 + Math.floor(R() * 4)), { color: R() < 0.5 ? C.peach : C.ivory, w: 3.2, p: 0.4 + 0.25 * R(), hand: 0.5 })
  }
}

function puddle(k, x, y, rx, ry, R) {
  const poly = dense(blob(x, y, rx, ry, R, { n: 10, wob: 0.12 }), true, 6)
  k.scribble(poly, { color: C.mist, w: Math.max(5, ry * 0.9), p: 0.95, angle: 2, register: 0.1, boil: 0.1 })
  k.scribble(ellipse(x - rx * 0.2, y - ry * 0.1, rx * 0.55, ry * 0.5, 10), { color: C.peach, w: Math.max(4, ry * 0.7), p: 0.8, angle: 0, register: 0.1 })
  k.wax([[x - rx * 0.6, y + ry * 0.2], [x - rx * 0.1, y + ry * 0.1], [x + rx * 0.3, y + ry * 0.2]], { color: C.ivory, w: 3, p: 0.9, hand: 0.3 })
  const a = arc(x, y, rx * 1.02, 0.1, 2.9, 10, ry * 1.02)
  k.pen(a, { color: C.bark, body: 0.6, w: 2.4, p: 0.6, hand: 0.4 })
  k.pen(arc(x, y, rx * 1.02, 3.4, 5.9, 8, ry * 1.02), { ink: 'light', w: 2.2, p: 0.4, hand: 0.4 })
  if (rx > 100) {
    for (let i = 0; i < 4; i++) {
      const f = 0.25 + i * 0.17
      k.wax(arc(x - rx * 0.15, y, rx * f, 0.3 + i * 0.2, 2.5 - i * 0.1, 8, ry * f * 0.8), { color: i % 2 ? C.rose : C.butter, w: 3.6, p: 0.5, hand: 0.6 })
    }
    k.wax(arc(x + rx * 0.3, y - ry * 0.2, rx * 0.4, 3.6, 5.2, 6, ry * 0.3), { color: C.lagoon, w: 4, p: 0.55, hand: 0.5 })
  }
}

export function flat(S) {
  const k = S.layer('flat', { rho: 0.8 })
  const R = rng('tide-flat')
  const shallows = [[-950, -106], [-700, -102], [-400, -104], [-100, -100], [200, -104], [500, -100], [950, -104], [950, -72], [500, -76], [100, -72], [-300, -75], [-700, -72], [-950, -74]]
  lay(k, dense(shallows, true, 14), [C.lagoon, C.mist, C.ivory], { w: 14, p: 0.98, ps: [1, 0.8, 0.5], angle: 1, turn: 2, register: 0.2, cover: [1, 0.8, 0.5] })
  for (let i = 0; i < 12; i++) {
    const x = -820 + R() * 1640
    const y = -102 + R() * 26
    const near = Math.abs(x - SUN[0]) < 200
    k.wax([[x - 14 - R() * 30, y], [x, y + 1], [x + 16 + R() * 30, y]], { color: near ? R.pick([C.butter, C.peach, C.ivory]) : R.pick([C.ivory, C.mist, C.teal, C.lagoon]), w: 4, p: 0.8, hand: 0.5 })
  }
  const mud = [[-950, -78], [-400, -80], [100, -76], [500, -80], [950, -78], [950, 700], [-950, 700]]
  lay(k, dense(mud, true, 16), [C.sand, C.peach, C.sand], { w: 36, p: 1, ps: [1, 0.4, 0.5], angle: 2, turn: 5, register: 0.3, cover: [1, 0.5, 0.6] })
  const wet = [[-950, -80], [-400, -81], [100, -77], [500, -81], [950, -79], [950, -52], [500, -48], [100, -50], [-400, -47], [-950, -50]]
  lay(k, dense(wet, true, 14), [C.clay, C.stone], { w: 16, p: 0.85, ps: [0.7, 0.5], angle: 0, turn: 3, register: 0.2, cover: [0.8, 0.6] })
  bands(k, -900, 900, [
    { y0: 40, y1: 180, color: C.stone, p: 0.4, w: 34, len: 380, sag: 10, tilt: 6 },
    { y0: 120, y1: 320, color: C.umber, p: 0.3, w: 38, len: 400, sag: 12, tilt: 6 },
    { y0: 220, y1: 700, color: C.umber, p: 0.6, w: 40, len: 420, sag: 14, tilt: 6 },
    { y0: 360, y1: 700, color: C.bark, p: 0.45, w: 40, len: 420, sag: 14, tilt: 6 }
  ])
  mudSheen(k, R, -820, 820, -72, -40, 10)
  mudSheen(k, R, -820, 820, -20, 180, 16)
  mudSheen(k, R, -820, 820, 180, 560, 10)
  glitter(k, R, SUN[0], -74, 120, 26, 110, [C.marigold, C.butter, C.peach, C.ivory])
  ripples(k, R, -820, 820, -30, 200, 20)
  ripples(k, R, -820, 820, 200, 520, 22)
  for (const [x, y, rx, ry] of [[-640, 20, 58, 9], [320, 30, 54, 8], [-640, 190, 70, 11], [250, -20, 40, 7], [-150, -10, 34, 6]]) puddle(k, x, y, rx, ry, R)
  puddle(k, -420, 150, 190, 30, R)
  k.scribble(ellipse(-420, 160, 150, 12, 16), { color: C.lagoon, w: 8, p: 0.6, angle: 2, register: 0.1 })
  const bar = dense(blob(420, 130, 130, 24, R, { n: 12, wob: 0.1 }), true, 8)
  k.scribble(bar, { color: C.sand, w: 12, p: 1, angle: 2, register: 0.1 })
  k.scribble(dense(blob(400, 124, 90, 12, R, { n: 10, wob: 0.1 }), true, 8), { color: C.ivory, w: 8, p: 0.7, angle: 4, register: 0.1 })
  k.wax(arc(420, 136, 124, 0.2, 2.9, 14, 22), { color: C.umber, w: 7, p: 0.7, hand: 0.5 })
  k.hatch(dense(blob(440, 146, 100, 10, R, { n: 10, wob: 0.1 }), true, 8), { angle: 12, gap: 5, p: 0.45, w: 2.2, ink: 'sepia', len: 30, coverage: 0.8 })
  k.pen(arc(420, 130, 130, 3.3, 6.0, 14, 24), { ink: 'sepia', w: 2.4, p: 0.55, hand: 0.5 })
  for (const [x, y, h] of [[360, 130, 34], [440, 126, 40], [492, 134, 28]]) kelp(k, x, y, h, { n: 3, amp: 4, spread: 1.6, colors: [C.moss, C.umber, C.bark] })
  for (const [x0, y0, x1, y1, n] of [[-700, 40, -480, 150, 6], [-120, 190, 80, 215, 3], [-760, 220, -420, 420, 10], [380, 240, 760, 440, 10]]) pebbles(k, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { n, r: 6, ink: 'sepia', colors: [C.stone, C.ash, C.sand, C.ivory] })
  for (const [x, y, h] of [[-600, -44, 34], [-300, -38, 30], [300, -42, 28], [640, -30, 30], [-700, 60, 30]]) kelp(k, x, y, h, { n: 3, amp: 4, spread: 1.6, colors: [C.moss, C.umber, C.bark] })
  const edge = spline([[-900, -77], [-600, -79], [-300, -76], [0, -78], [300, -76], [600, -79], [900, -77]], false, 10)
  for (let i = 0; i < edge.length - 3; i += 2) if (R() < 0.7) k.wax([edge[i], edge[i + 1], edge[i + 2]].map((p) => [p[0], p[1] - 1]), { color: C.ivory, w: 3.4, p: 0.9, hand: 0.5 })
  contour(k, [[-900, -74], [-600, -76], [-300, -73], [0, -75], [300, -73], [600, -76], [900, -74]], { ink: 'sepia', p: 0.5, w: 2.4, run: 10, gap: 8 })
  for (let i = 0; i < 8; i++) {
    const x = -760 + R() * 1520
    const y = -40 + R() * 340
    const c = R.pick(['sepia', 'blue', 'sepia'])
    k.pen([[x, y], [x + 8 + R() * 10, y + (R() - 0.5) * 2]], { ink: c, w: 2.2, p: 0.45, hand: 0.4 })
  }
}

export function rimAndVeil(S, hole) {
  const veil = S.layer('pool', { rho: 1, veil: true, undraw: [0.16, 0.6] })
  const R = rng('tide-veil')
  const sq = RY / RX
  const at = AT
  const full = dense(hole, true, 8)
  veil.scribble(shrink(full, 5), { color: C.lagoon, w: 30, p: 1.05, angle: 2, register: 0, rows: 24 })
  veil.wax(spiral(at[0], at[1], RX * 0.97, 5.2, { inward: true, core: 0.04, start: R() * 6, squash: sq }), { color: C.teal, w: 32, p: 1.05, hand: 1.3, boil: 0.2 })
  veil.wax(spiral(at[0], at[1], RX * 0.9, 4.2, { inward: true, core: 0.08, start: R() * 6, dir: -1, squash: sq }), { color: C.lagoon, w: 28, p: 0.95, hand: 1.3, boil: 0.2 })
  veil.wax(spiral(at[0], at[1], RX * 0.8, 3.6, { inward: true, core: 0.1, start: R() * 6, squash: sq }), { color: C.mist, w: 24, p: 0.9, hand: 1.4, boil: 0.2 })
  veil.wax(spiral(at[0] - 8, at[1] - 6, RX * 0.62, 3, { inward: true, core: 0.1, start: R() * 6, dir: -1, squash: sq }), { color: C.peach, w: 22, p: 0.9, hand: 1.2, boil: 0.2 })
  veil.wax(spiral(at[0] - 30, at[1] - 22, RX * 0.4, 2, { inward: true, core: 0.1, start: R() * 6, squash: sq }), { color: C.butter, w: 16, p: 0.85, hand: 1.1, boil: 0.2 })
  for (const [rr, a0, a1, c] of [[48, 3.5, 4.9, C.butter], [82, 3.3, 4.5, C.ivory], [108, 3.7, 4.8, C.rose]]) veil.wax(arc(at[0] - 18, at[1] - 6, rr, a0, a1, 8, rr * sq), { color: c, w: 4, p: 0.5, hand: 0.8 })
  const rim = S.layer('pool-rim', { rho: 1 })
  const ring = hole.map((p) => [at[0] + (p[0] - at[0]) * 1.045, at[1] + (p[1] - at[1]) * 1.05])
  const path = [...ring, ring[0], ring[1]]
  for (let i = 0; i < ring.length; i += 2) {
    const seg = [ring[i], ring[(i + 1) % ring.length], ring[(i + 2) % ring.length]]
    const a = (i / ring.length) * TAU
    const lit = Math.cos(a - Math.PI * 1.1) > 0.2
    rim.wax(seg, { color: lit ? C.clay : R() < 0.5 ? C.umber : C.bark, w: 15, p: 0.98, hand: 0.5, boil: 0.15 })
  }
  for (let i = 1; i < ring.length; i += 2) {
    const seg = [ring[i], ring[(i + 1) % ring.length], ring[(i + 2) % ring.length]]
    rim.wax(seg, { color: R() < 0.5 ? C.umber : C.bark, w: 9, p: 0.9, hand: 0.6, boil: 0.15 })
  }
  const outer = ring.map((p) => [at[0] + (p[0] - at[0]) * 1.03, at[1] + (p[1] - at[1]) * 1.04])
  for (let i = 0; i < outer.length - 2; i += 3) rim.wax([outer[i], outer[i + 1], outer[i + 2]], { color: C.peach, w: 3.4, p: 0.7, hand: 0.5 })
  contour(rim, spline(path.filter((_, i) => i % 2 === 0), false, 5), { ink: 'sepia', p: 0.6, w: 2.6, run: 7, gap: 5 })
  const inner = hole.map((p) => [at[0] + (p[0] - at[0]) * 0.985, at[1] + (p[1] - at[1]) * 0.985])
  rim.pen(dense(inner, true, 8), { ink: 'light', w: 2.4, p: 0.5, hand: 0.4, closed: true })
  for (let i = 0; i < 22; i++) {
    const a = R() * TAU
    const rr = 1.075 + R() * 0.05
    const x = at[0] + Math.cos(a) * RX * rr
    const y = at[1] + Math.sin(a) * RY * rr
    const b = blob(x, y, 3.4 + R() * 4, 2.4 + R() * 2.4, R, { n: 7, wob: 0.2 })
    rim.scribble(b, { color: R.pick([C.sand, C.ivory, C.stone, C.peach]), w: 4, p: 0.9, register: 0.2 })
    rim.pen(b, { closed: true, ink: 'sepia', p: 0.55, w: 2.2, hand: 0.4 })
  }
  for (const a of [0.55, 2.35, 3.7]) {
    const x = at[0] + Math.cos(a) * RX * 1.1
    const y = at[1] + Math.sin(a) * RY * 1.1
    rim.pen(spiral(x, y, 7, 1.6, { inward: true, core: 0.2, start: a }), { ink: 'sepia', w: 2.2, p: 0.6, hand: 0.2 })
  }
  return veil
}

export function near(S) {
  const k = S.layer('near', { rho: 1.15 })
  const R = rng('tide-near')
  const top = [[-900, 120], [-680, 150], [-480, 198], [-320, 236], [-150, 248], [20, 252], [190, 246], [340, 228], [510, 188], [700, 150], [900, 124]]
  const r = ridge(k, top, 900, { colors: [C.umber, C.bark, C.stone], w: 40, p: 0.98, ps: [1.0, 0.6, 0.2], angle: 3, turn: 7, line: false })
  mudSheen(k, R, -820, 820, 262, 700, 12)
  ripples(k, R, -820, 820, 270, 700, 22)
  const edge = spline(top, false, 12)
  for (let i = 0; i < edge.length - 3; i += 2) if (R() < 0.75) k.wax([edge[i], edge[i + 1], edge[i + 2]].map((p) => [p[0], p[1] + 3]), { color: R() < 0.7 ? C.peach : C.sand, w: 5, p: 0.8, hand: 0.6 })
  contour(k, top, { ink: 'sepia', p: 0.55, w: 2.6, run: 10, gap: 6 })
  for (let i = 0; i < 30; i++) {
    const x = -760 + R() * 1520
    const y = heightAt(r.top, x) + 14 + R() * 30
    k.pen([[x, y], [x + 10 + R() * 14, y + (R() - 0.5) * 3]], { ink: 'sepia', w: 2.4, p: 0.5, hand: 0.4 })
  }
  for (let i = 0; i < 14; i++) {
    const x = -700 + R() * 1400
    if (Math.abs(x - 10) < 160 && R() < 0.8) continue
    const y = heightAt(r.top, x) + 40 + R() * 210
    const rr = 4 + R() * 3
    k.scribble(ellipse(x, y, rr * 1.6, rr, 9), { color: C.bark, w: 4, p: 0.9, register: 0.1 })
    k.pen(arc(x, y, rr * 2.1, 0.2, 5.4, 9, rr * 1.4), { ink: 'sepia', w: 2.2, p: 0.55, hand: 0.4 })
    k.wax([[x - rr, y - rr * 1.5], [x + rr, y - rr * 1.5]], { color: C.peach, w: 2.4, p: 0.8, hand: 0.2 })
  }
  for (let i = 0; i < 8; i++) {
    const x = -640 + R() * 1280
    if (Math.abs(x - 10) < 160) continue
    const y = heightAt(r.top, x) + 50 + R() * 200
    const pts = []
    for (let j = 0; j < 7; j++) pts.push([x + j * 4, y + Math.sin(j * 1.7 + i) * 3 - j * 0.6])
    k.wax(pts, { color: C.sand, w: 5.4, p: 0.9, hand: 0.4 })
    k.pen(pts, { ink: 'sepia', w: 2.2, p: 0.5, hand: 0.3 })
  }
  pebbles(k, [[-620, 280], [-300, 280], [-300, 480], [-620, 480]], { n: 8, r: 8, ink: 'sepia', colors: [C.stone, C.ash, C.sand, C.ivory] })
  pebbles(k, [[300, 300], [640, 300], [640, 500], [300, 500]], { n: 8, r: 8, ink: 'sepia', colors: [C.stone, C.ash, C.sand, C.ivory] })
  const coil = (x, y, rr) => {
    const sp = spiral(x, y, rr, 2.2, { inward: true, core: 0.12, start: 0.6, squash: 0.72 })
    k.scribble(ellipse(x, y, rr, rr * 0.72, 14), { color: C.ivory, w: Math.max(4, rr * 0.5), p: 0.95, register: 0.2 })
    k.wax(sp, { color: C.sand, w: rr * 0.34, p: 0.9, hand: 0.3 })
    k.pen(sp, { ink: 'sepia', w: 2.4, p: 0.65, hand: 0.2 })
    k.pen(arc(x, y, rr * 1.02, 0, TAU, 16, rr * 0.74), { ink: 'sepia', w: 2.4, p: 0.6, hand: 0.4 })
  }
  for (const [x, y, rx, ry] of [[-520, 330, 84, 13], [520, 292, 70, 11], [-120, 470, 90, 14], [250, 440, 64, 10]]) puddle(k, x, y, rx, ry, R)
  for (const [x, y, rx, ry] of [[-60, 540, 74, 12], [320, 560, 60, 10], [-330, 560, 56, 9]]) puddle(k, x, y, rx, ry, R)
  for (let i = 0; i < 16; i++) {
    const x = -640 + R() * 1280
    const y = 380 + R() * 240
    const pts = []
    for (let j = 0; j < 9; j++) pts.push([x + j * 7, y + Math.sin(j * 0.9 + i) * 3])
    for (let j = 0; j < pts.length; j += 2) k.dot(pts[j][0], pts[j][1], 1.6, { ink: 'sepia', p: 0.6 })
  }
  for (let i = 0; i < 10; i++) {
    const x = -600 + R() * 1200
    const y = 400 + R() * 200
    const rr = 6 + R() * 7
    const b = blob(x, y, rr * 1.4, rr, R, { n: 8, wob: 0.18 })
    k.scribble(b, { color: R.pick([C.stone, C.ash, C.sand]), w: 5, p: 0.9, register: 0.2 })
    k.pen(b, { closed: true, ink: 'sepia', p: 0.6, w: 2.4, hand: 0.4 })
    k.hatch(b, { angle: -50, gap: 4, p: 0.4, w: 2, coverage: 0.6, ink: 'sepia' })
    k.wax([[x - rr, y - rr * 0.7], [x + rr * 0.3, y - rr * 0.8]], { color: C.peach, w: 2.4, p: 0.8, hand: 0.2 })
  }
  coil(-220, 330, 22)
  coil(420, 384, 16)
  coil(-540, 420, 12)
  for (const [x, y, w] of [[-380, 300, 20], [150, 300, 14], [520, 330, 18]]) {
    k.scribble(dense(blob(x, y, w, w * 0.7, R, { n: 8, wob: 0.14 }), true, 6), { color: C.ivory, w: 5, p: 0.95, register: 0.2 })
    for (let i = -2; i <= 2; i++) k.pen([[x + i * w * 0.3, y - w * 0.5], [x + i * w * 0.4, y + w * 0.4]], { ink: 'sepia', w: 2, p: 0.5, hand: 0.2 })
    k.pen(arc(x, y, w, Math.PI, TAU, 10, w * 0.7), { ink: 'sepia', w: 2.4, p: 0.65, hand: 0.3 })
  }
  return r
}

export function kelp(k, x, y, h, o = {}) {
  const R = rng(k.seed, 'kelp', x, y)
  const colors = o.colors ?? [C.moss, C.deep, C.teal, C.leaf]
  const n = o.n ?? 6
  k.sway({ root: [x, y], height: h, amp: o.amp ?? 8, phase: R() }, () => {
    for (let i = 0; i < n; i++) {
      const lean = ((i - (n - 1) / 2) / n) * (o.spread ?? 1.2) + (o.lean ?? 0)
      const len = h * (0.55 + 0.45 * R())
      const bx = x + (R() - 0.5) * 26
      const stem = []
      for (let j = 0; j <= 8; j++) {
        const t = j / 8
        stem.push([bx + Math.sin(t * 2.6 + i) * 8 * t + lean * len * t * 0.6, y - len * t])
      }
      const c = R.pick(colors)
      k.wax(stem, { color: c, w: 5 + R() * 2, p: 1, hand: 0.4 })
      for (let j = 1; j < 8; j++) {
        const t = j / 8
        const side = j % 2 ? 1 : -1
        const [px, py] = stem[j]
        const bl = (22 + 22 * R()) * (1 - t * 0.5)
        const tip = [px + side * bl, py - bl * 0.35 - 4]
        k.wax([[px, py], [px + side * bl * 0.5, py - bl * 0.05 + 4], tip], { color: R.pick(colors), w: 7 * (1 - t * 0.4), p: 0.9, hand: 0.5 })
      }
      if (R() < 0.5) k.pen(stem, { ink: 'sepia', w: 2.2, p: 0.45, hand: 0.5 })
      if (o.bulbs && i % 2 === 0) {
        const [px, py] = stem[6]
        k.scribble(ellipse(px + 4, py, 5, 6.5, 9), { color: C.sand, w: 4, p: 0.95, register: 0.1 })
        k.pen(ellipse(px + 4, py, 5, 6.5, 9), { ink: 'sepia', w: 2.2, p: 0.6, hand: 0.3, closed: true })
      }
    }
  })
}

export function algae(S) {
  const k = S.layer('algae', { rho: 1.3 })
  const R = rng('tide-algae')
  kelp(k, -470, 500, 150, { n: 7, bulbs: true, lean: 0.3 })
  kelp(k, -400, 590, 120, { n: 5, colors: [C.deep, C.teal, C.moss] })
  kelp(k, 470, 520, 160, { n: 7, bulbs: true, lean: -0.3 })
  kelp(k, 400, 580, 120, { n: 5, colors: [C.deep, C.teal, C.moss] })
  kelp(k, -250, 640, 140, { n: 5, bulbs: true })
  kelp(k, 230, 650, 150, { n: 6, lean: -0.1 })
  kelp(k, 0, 680, 120, { n: 4, colors: [C.deep, C.pine, C.teal] })
  kelp(k, -690, 330, 100, { n: 4, lean: 0.3 })
  kelp(k, 690, 340, 110, { n: 5, lean: -0.3 })
}

export function shoreLive(S, dino) {
  S.live('shore-live', { rho: 0.8 }, (k, t) => {
    for (let i = 0; i < 7; i++) {
      const R = rng('rip', i)
      const per = 7 + R() * 4
      const u = ((t / per + R()) % 1)
      const x = -660 + i * 215 + R() * 90
      const y = -94 + R() * 14
      const rx = 8 + u * 46
      const p = 0.9 * Math.sin(Math.PI * u) * 0.9
      if (p < 0.08) continue
      k.wax(arc(x, y, rx, 0.15, Math.PI - 0.15, 8, rx * 0.17), { color: C.ivory, w: 3.2, p, seed: 10 + i, boil: 0.3, hand: 0.3 })
      if (u > 0.25) k.wax(arc(x, y, rx * 0.55, 0.3, Math.PI - 0.3, 6, rx * 0.1), { color: C.ivory, w: 2.8, p: p * 0.8, seed: 20 + i, boil: 0.3, hand: 0.3 })
    }
    const beat = Math.floor(t * 3)
    for (let i = 0; i < 12; i++) {
      const R = rng('glint', i)
      const x = SUN[0] + (R() - 0.5) * 240 * (0.4 + R())
      const y = -132 + R() * 56
      if (rng('gl', i, beat)() > 0.4) continue
      k.pen([[x, y], [x + 4 + R() * 8, y - 1 + R() * 2]], { ink: 'white', w: 2.6, p: 0.7, hand: 0.3, seed: i, boil: 0 })
    }
    for (let i = 0; i < 6; i++) {
      const R = rng('bub', i)
      const per = 6 + R() * 5
      const u = ((t / per + R()) % 1)
      const x = [-520, -380, -230, 330, 470, 600][i] + (R() - 0.5) * 30
      const y = [60, 150, 110, 80, 170, 40][i]
      k.ellipse(x, y, 5, 2.4, { ink: 'sepia', w: 2.2, p: 0.55, seed: 40 + i, n: 9, start: i })
      if (u > 0.55) {
        const v = (u - 0.55) / 0.45
        const r = 3 + v * 10
        k.ellipse(x, y - v * 3, r, r * 0.55, { ink: 'light', w: 2.2, p: 0.7 * (1 - v), seed: 50 + i, n: 10, start: i + 1 })
        if (v < 0.4) k.ellipse(x - 1, y - 7 - v * 12, 3, 3, { ink: 'white', w: 2.2, p: 0.9, seed: 60 + i, n: 7, start: i + 2 })
      }
    }
    if (dino) dino(k, t)
  })
}
