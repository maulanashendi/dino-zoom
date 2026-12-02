import { C } from './palette.js'
import { rng, TAU } from '../engine/rng.js'
import { dense } from '../engine/geom.js'

export function longtail(ink, rig, tag, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const PP = (pts) => pts.map(P)
  const body = `body${tag}`
  const near = `near${tag}`
  const far = `far${tag}`
  const tail = `tail${tag}`
  rig.bone(body, { at: [0, 0] })
  rig.bone(far, { parent: body, at: P([3, -1]) })
  rig.bone(near, { parent: body, at: P([1, -1]) })
  rig.bone(tail, { parent: body, at: P([-8, 1]) })
  const skin = o.color ?? C.umber
  const dark = o.dark ?? C.bark
  const wing = (bone, pts, lead, col, p) => {
    ink.bind(rig.rigid(bone), () => {
      ink.scribble(dense(PP(pts), true, 4), { color: col, w: 4.4 * s, p, gap: 2.6 * s, angle: 60, register: 0, rows: 30 })
      ink.wax(PP(lead), { color: dark, w: 2.6 * s, p: 0.9, hand: 0.4 })
      ink.pen(PP(lead), { ink: 'sepia', w: 2.2, p: 0.55, hand: 0.5 })
    })
  }
  wing(far, [[3, -1], [10, -11], [9, -21], [27, -30], [16, -16], [8, -5], [2, 1]], [[3, -1], [10, -11], [9, -21], [27, -30]], C.clay, 0.85)
  ink.bind(rig.rigid(tail), () => {
    ink.wax(PP([[-8, 1], [-24, 4], [-40, 2], [-56, 5]]), { color: dark, w: 1.6 * s + 0.4, p: 0.95, hand: 0.3 })
    const fin = PP([[-56, 5], [-62, 1], [-69, 5], [-62, 9]])
    ink.scribble(dense(fin, true, 3), { color: C.rose, w: 3.4 * s + 0.6, p: 0.9, gap: 2.2 * s, angle: 50, register: 0 })
    ink.pen(fin, { closed: true, ink: 'sepia', w: 2, p: 0.6, hand: 0.3 })
  })
  ink.bind(rig.rigid(body), () => {
    ink.wax(PP([[-9, 1.5], [0, -0.5], [8, -1.5]]), { color: skin, w: 4.6 * s, p: 1.1, hand: 0.3 })
    ink.wax(PP([[7, -1.5], [12, -4], [16, -6]]), { color: skin, w: 2.6 * s, p: 1.1, hand: 0.3 })
    ink.wax(PP([[15, -6.5], [24, -5.5], [34, -3]]), { color: dark, w: 2.4 * s, p: 1.05, hand: 0.2 })
    ink.pen(PP([[6, -2.5], [12, -5.5], [16, -8], [26, -7], [34, -3.6]]), { ink: 'sepia', w: 2, p: 0.5, hand: 0.4 })
  })
  wing(near, [[1, -1], [-5, -12], [-1, -24], [-22, -38], [-14, -20], [-9, -7], [-7, 1]], [[1, -1], [-5, -12], [-1, -24], [-22, -38]], skin, 1.0)
  const R = rng('longtail', tag)
  const ph = R() * TAU
  const span = o.span ?? 760
  const st = { x: 0, y: 0 }
  function fly(t) {
    const speed = o.speed ?? 9
    const dir = o.dir ?? 1
    const u = ((((o.x ?? 0) + dir * speed * t + span) % (2 * span)) + 2 * span) % (2 * span) - span
    const y = (o.y ?? 0) + Math.sin(t * 0.31 + ph) * 12 + Math.sin(t * 0.77 + ph * 2) * 4
    rig.set(body, { tx: u, ty: y, rot: dir * 0.07 * Math.sin(t * 0.23 + ph + 1.2), sx: dir, sy: 1 })
    const cyc = (t * 0.2 + ph) % 1
    const flap = cyc < 0.3 ? Math.sin((cyc / 0.3) * TAU * 2) : 0
    const glide = 0.05 * Math.sin(t * 0.9 + ph)
    rig.set(near, { rot: glide + flap * 0.3, sy: 1 - Math.max(0, -flap) * 0.3 })
    rig.set(far, { rot: -glide - flap * 0.3, sy: 1 - Math.max(0, -flap) * 0.3 })
    rig.set(tail, { rot: 0.12 * Math.sin(t * 1.4 + ph) })
    st.x = u
    st.y = y
  }
  return { fly, state: st }
}
