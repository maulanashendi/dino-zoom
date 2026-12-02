import { C } from './palette.js'
import { rng, clamp, smooth, lerp } from '../engine/rng.js'
import { dense, ellipse } from '../engine/geom.js'
import { tube, coat, tint } from './beast.js'

const LINE = C.black
const PROS = [[-24, -24], [-10, -22], [6, -25], [21, -21], [32, -11], [37, 0], [32, 11], [21, 21], [6, 25], [-10, 22], [-24, 24], [-15, 12], [-9, 0], [-15, -12]]
const OPIS = [[-10, -12], [-24, -12], [-34, -7], [-38, 0], [-34, 7], [-24, 12], [-10, 12], [-5, 0]]
const LEGX = [22, 12, 3, -7, -17]

export function crab(ink, rig, tag, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const n = (k) => `${k}${tag}`
  const R = rng('crab', tag)
  const lw = clamp(2.3 * Math.sqrt(s), 1.8, 2.6)
  const pen = (pts, q = {}) => ink.pen(pts, { color: LINE, body: 0.95, w: lw, p: 0.66, hand: 0.5, ...q })
  const col = { base: C.umber, back: C.moss, dark: C.bark, rim: C.sand, belly: C.peach, ...(o.colors ?? {}) }

  rig.bone(n('body'), { at: [0, 0] })
  rig.bone(n('top'), { parent: n('body'), at: [0, 0] })
  rig.bone(n('under'), { parent: n('body'), at: [0, 0] })
  rig.bone(n('tA'), { parent: n('top'), at: [0, 0] })
  rig.bone(n('tB'), { parent: n('top'), at: [0, 0] })
  rig.bone(n('uA'), { parent: n('under'), at: [0, 0] })
  rig.bone(n('uB'), { parent: n('under'), at: [0, 0] })
  rig.bone(n('tel'), { parent: n('body'), at: P([-37, 0]) })

  ink.bind(rig.rigid(n('body')), () => {
    ink.scribble(ellipse(-12 * s, 7 * s, 58 * s, 15 * s, 18), { color: C.bark, w: 7 * s + 2, p: 0.55, angle: 2, register: 0.15 })
    ink.hatch(ellipse(-6 * s, 9 * s, 46 * s, 9 * s, 14), { angle: 10, gap: 4.5, p: 0.5, w: 2.1, color: LINE, body: 0.9, len: 22, coverage: 0.7 })
  })

  const leg = (x, side, grp, under) => {
    const y0 = side * (under ? 6 : 14)
    const bend = under ? 0.7 : 0.3
    const a = [x, y0]
    const m = [x + 3, side * (under ? 14 : 20)]
    const b = [x + (under ? 6 : 5), side * (under ? 22 : 27)]
    const pts = PP([a, m, b])
    ink.wax(pts, { color: under ? col.rim : col.base, w: (under ? 5.4 : 4.2) * s + 0.6, p: 1.1, hand: 0.25 })
    pen(pts.map((p, i) => [p[0] + (i ? 1.2 * s : 0), p[1]]), { p: 0.6, w: lw * 0.85 })
    const t = P([b[0] + 3, b[1] + side * bend * 2])
    pen([pts[2], t], { p: 0.7, w: lw * 0.85 })
    pen([pts[2], P([b[0] + 6, b[1] - side * 1])], { p: 0.7, w: lw * 0.85 })
  }

  ink.bind(rig.rigid(n('under')), () => {
    const pro = dense(PP(PROS), true, 4)
    coat(ink, pro, { color: C.sand, w: 7 * s + 2, angle: 14 })
    tint(ink, dense(PP([[2, -14], [24, -11], [30, 0], [24, 11], [2, 14], [-4, 0]]), true, 4), col.belly, { w: 5 * s + 1.5, p: 0.6, angle: -20 })
    tint(ink, ellipse(10 * s, 0, 8 * s, 6 * s, 10), col.dark, { w: 3.4 * s + 1, p: 0.5, register: 0.1 })
    pen(pro, { closed: true })
    const op = dense(PP(OPIS), true, 4)
    coat(ink, op, { color: C.sand, w: 6 * s + 2, angle: 80 })
    tint(ink, op, col.belly, { w: 4 * s + 1.5, p: 0.55, angle: 80 })
    for (let i = 0; i < 5; i++) {
      const x = -10 - i * 5
      const h = 12 - i * 1.6
      pen(PP([[x, -h], [x - 1, 0], [x, h]]), { p: 0.5, w: lw * 0.8, hand: 0.3 })
    }
    pen(op, { closed: true })
    for (let i = 0; i < 6; i++) {
      const x = -12 - i * 4.2
      const h = 13 - i * 1.5
      pen(PP([[x, -h], [x - 3, -h - 3]]), { p: 0.6, w: lw * 0.8, hand: 0 })
      pen(PP([[x, h], [x - 3, h + 3]]), { p: 0.6, w: lw * 0.8, hand: 0 })
    }
  })

  ink.bind(rig.rigid(n('uA')), () => {
    LEGX.forEach((x, i) => {
      if (i % 2 === 0) leg(x, -1, 0, true)
      else leg(x, 1, 0, true)
    })
  })
  ink.bind(rig.rigid(n('uB')), () => {
    LEGX.forEach((x, i) => {
      if (i % 2 === 0) leg(x, 1, 1, true)
      else leg(x, -1, 1, true)
    })
  })
  ink.bind(rig.rigid(n('tel')), () => {
    ink.wax(PP([[-37, 0], [-48, 0.4], [-58, 0]]), { color: col.base, w: 6.4 * s, p: 1.15, hand: 0.15 })
    ink.wax(PP([[-56, 0], [-70, 0], [-86, -0.6]]), { color: col.base, w: 3.8 * s, p: 1.15, hand: 0.15 })
    ink.wax(PP([[-36, -1.4], [-62, -1.2]]), { color: col.dark, w: 2 * s + 0.6, p: 0.8, hand: 0.2 })
    pen(PP([[-37, -3.6], [-46, -3.2], [-58, -2.2], [-72, -1.4], [-88, -0.6]]), { p: 0.8 })
    pen(PP([[-37, 3.6], [-46, 3.2], [-58, 2.2], [-72, 1.4], [-88, -0.2]]), { p: 0.8 })
  })

  ink.bind(rig.rigid(n('tA')), () => {
    LEGX.forEach((x, i) => (i % 2 === 0 ? leg(x, -1, 0, false) : leg(x, 1, 0, false)))
  })
  ink.bind(rig.rigid(n('tB')), () => {
    LEGX.forEach((x, i) => (i % 2 === 0 ? leg(x, 1, 1, false) : leg(x, -1, 1, false)))
  })
  ink.bind(rig.rigid(n('top')), () => {
    const op = dense(PP(OPIS), true, 4)
    coat(ink, op, { color: col.base, w: 6 * s + 2, angle: 80 })
    tint(ink, op, col.back, { w: 4.4 * s + 1.5, p: 0.6, angle: 70 })
    for (let i = 0; i < 4; i++) pen(PP([[-12 - i * 6, -12 + i * 1.6], [-13 - i * 6, 0], [-12 - i * 6, 12 - i * 1.6]]), { p: 0.4, w: lw * 0.8, hand: 0.3 })
    for (let i = 0; i < 6; i++) {
      const x = -13 - i * 3.8
      const h = 13.5 - i * 1.4
      ink.wax(PP([[x, -h], [x - 3.5, -h - 3.5]]), { color: col.dark, w: 2 * s + 0.6, p: 1, hand: 0 })
      ink.wax(PP([[x, h], [x - 3.5, h + 3.5]]), { color: col.dark, w: 2 * s + 0.6, p: 1, hand: 0 })
    }
    pen(op, { closed: true })
    const pro = dense(PP(PROS), true, 4)
    coat(ink, pro, { color: col.base, w: 8 * s + 2, angle: 16 })
    tint(ink, dense(PP([[-4, -17], [8, -21], [22, -17], [33, -8], [36, 0], [28, 0], [16, -8], [4, -11], [-6, -8]]), true, 4), col.back, { w: 6 * s + 1.5, p: 0.55, angle: -24, register: 0.15 })
    tint(ink, dense(PP([[-6, 10], [6, 14], [20, 15], [30, 8], [32, 12], [22, 20], [6, 22], [-6, 19]]), true, 4), col.dark, { w: 5 * s + 1, p: 0.45, angle: 12, register: 0.15 })
    ink.wax(PP([[-22, -22], [-8, -21], [6, -24], [20, -20], [31, -10]]), { color: col.rim, w: 3.2 * s + 0.8, p: 0.85, hand: 0.35 })
    ink.wax(PP([[-8, 0], [8, 0.5], [26, 0]]), { color: col.dark, w: 3 * s + 0.8, p: 0.9, hand: 0.3 })
    ink.wax(PP([[-4, -9], [10, -13], [22, -12]]), { color: col.dark, w: 2.2 * s + 0.6, p: 0.7, hand: 0.3 })
    ink.wax(PP([[-4, 9], [10, 13], [22, 12]]), { color: col.dark, w: 2.2 * s + 0.6, p: 0.7, hand: 0.3 })
    pen(pro, { closed: true })
    pen(PP([[-8, 0], [8, 0.5], [26, 0]]), { p: 0.45, w: lw * 0.8 })
    for (const sd of [-1, 1]) {
      ink.ellipse(...P([14, sd * 9]), 3.4 * s, 2.4 * s, { color: LINE, body: 0.9, p: 0.8, w: lw * 0.9, rot: sd * 0.3, n: 10 })
      ink.dot(...P([14, sd * 9]), 0.9 * s + 0.4, { color: LINE, body: 0.95 })
    }
    ink.dot(...P([29, 0]), 0.7 * s + 0.4, { color: LINE, body: 0.9 })
    ink.hatch(dense(PP([[-6, 10], [8, 16], [20, 17], [28, 10], [20, 14], [6, 12]]), true, 3), { angle: 50, gap: 4, p: 0.4, w: 2, color: LINE, body: 0.8, len: 14, coverage: 0.8 })
  })

  const st = { x: 0, y: 0 }
  const ph = R() * 10

  function pose(t, q = {}) {
    const x = q.x ?? 0
    const y = q.y ?? 0
    const sc = q.scale ?? 1
    const theta = q.theta ?? 0
    const lift = Math.sin(clamp(theta / Math.PI) * Math.PI) * 10 * s
    rig.set(n('body'), { tx: x, ty: y - lift, rot: q.rot ?? 0, sx: sc, sy: sc })
    const c = Math.cos(theta)
    rig.set(n('top'), c > 0 ? { sy: Math.max(0.04, c), tx: 0 } : { sy: 1, tx: 1e5 / Math.max(sc, 1e-5) })
    rig.set(n('under'), c < 0 ? { sy: Math.max(0.04, -c), tx: 0 } : { sy: 1, tx: 1e5 / Math.max(sc, 1e-5) })
    const walk = q.walk ?? 0
    const ps = (t + ph) * 5.2
    rig.set(n('tA'), { tx: Math.sin(ps) * 5 * s * walk })
    rig.set(n('tB'), { tx: -Math.sin(ps) * 5 * s * walk })
    const fl = q.flail ?? 0
    const fs = (t + ph) * 6.5
    rig.set(n('uA'), { rot: Math.sin(fs) * 0.4 * fl + 0.03 * Math.sin(t * 2 + ph), sy: 1 + 0.12 * Math.sin(fs * 1.3) * fl })
    rig.set(n('uB'), { rot: -Math.sin(fs + 1.2) * 0.4 * fl + 0.03 * Math.sin(t * 1.7 + ph), sy: 1 + 0.12 * Math.sin(fs * 1.1 + 1) * fl })
    rig.set(n('tel'), { rot: q.tel ?? 0.03 * Math.sin(t * 0.7 + ph) })
    st.x = x
    st.y = y
  }

  return { pose, state: st }
}

export function crabLife(t, tag) {
  const T = 36
  const u = ((t % T) + T) % T
  const wig = (a, b, k) => smooth(a, b, k)
  if (tag === 'back') {
    const tilt = Math.sin(Math.PI * clamp((u - 9) / 2.4)) * 0.55
    const flipU = wig(14, 16.2, u)
    const theta = (Math.PI - tilt) * (1 - flipU)
    const walkU = wig(16.5, 18, u) * (1 - wig(28, 30, u))
    const attempt = (u > 9 && u < 11.4 ? 1 : 0) + (u > 13.4 && u < 16 ? 1 : 0)
    const sink = wig(32, 34.6, u)
    const born = wig(0, 1.1, u)
    const dx = lerp(0, 48, wig(16.5, 30, u))
    return {
      x: dx,
      y: 0,
      rot: 0.05 * Math.sin(u * 0.9) + (u > 9 && u < 11.4 ? 0.1 * Math.sin(u * 7) : 0),
      theta,
      scale: u > 32 ? 1 - sink : born,
      walk: walkU,
      flail: 1 - flipU * 0.9,
      tel: attempt ? -0.5 - 0.3 * Math.sin(u * 9) : 0.05
    }
  }
  return null
}
