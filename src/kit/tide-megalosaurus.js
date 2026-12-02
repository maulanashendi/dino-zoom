import { C } from './palette.js'
import { rng, clamp, TAU } from '../engine/rng.js'
import { dense, ellipse } from '../engine/geom.js'
import { tube, coat, tint, stripes, eye, blinkAt, spineRig, legRig, wave, scaleSpec } from './beast.js'

const LINE = '#2B1D17'
const SHADE = '#5A3A29'

const SPINE = [
  [-232, -100, 2, 2],
  [-190, -104, 6, 6.5],
  [-148, -108, 11, 12.5],
  [-104, -112, 16.5, 19],
  [-62, -116, 22, 26],
  [-22, -119, 27, 33],
  [14, -118, 30, 38],
  [52, -113, 29, 38],
  [84, -114, 25, 31],
  [106, -128, 19, 23],
  [120, -148, 15, 17],
  [130, -166, 13.5, 14.5]
]
const HIP = 6
const HEAD = [130, -166]
const SKULL = [
  [121, -158],
  [118, -174],
  [126, -186],
  [141, -190],
  [151, -196],
  [160, -190],
  [182, -188],
  [208, -184],
  [226, -177],
  [232, -166],
  [227, -158],
  [206, -156],
  [178, -155],
  [150, -155],
  [132, -156]
]
const CROWN = [
  [118, -174],
  [126, -186],
  [141, -190],
  [151, -196],
  [160, -190],
  [182, -188],
  [208, -184],
  [226, -177],
  [210, -174],
  [182, -176],
  [152, -178],
  [128, -176]
]
const JAW = [
  [124, -160],
  [152, -156],
  [184, -156],
  [224, -157],
  [229, -150],
  [215, -142],
  [186, -137],
  [152, -135],
  [134, -140],
  [122, -149]
]
const HINGE = [128, -158]
const LEG = [
  [8, -108],
  [40, -64],
  [12, -31],
  [27, -6.5]
]
const LEG_R = [29, 18, 9.5, 7.5]
const ARM = [
  [88, -100],
  [80, -82],
  [96, -72]
]

export function megalosaurus(S, name, o = {}) {
  const s = o.s ?? 1
  const P = (p) => [p[0] * s, p[1] * s]
  const H = (p) => P(p)
  const J = scaleSpec(SPINE, s)
  const colors = { base: C.umber, back: C.bark, warm: C.clay, belly: C.sand, stripe: C.bark, far: SHADE, rim: C.peach, iris: C.marigold, ...(o.colors ?? {}) }
  const ground = o.ground ?? (() => 0)
  const { ink, rig, layer } = S.puppet(name, { rho: o.rho ?? 1, draw: o.draw, hold: o.hold })
  ink.boilPen = 0.4
  ink.boilWax = 0.2
  rig.bone('body', { at: [J[HIP][0], J[HIP][1]] })
  const sp = spineRig(rig, J, HIP)
  const HB = J[J.length - 1]
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [HB[0], HB[1]] })
  rig.bone('jaw', { parent: 'head', at: H(HINGE) })
  const mkLeg = (tag, dx, dy, k) => {
    const joints = LEG.map((p) => P([p[0] + dx, p[1] + dy]))
    return { tag, joints, radii: LEG_R.map((r) => r * s * k), names: legRig(rig, tag, joints) }
  }
  const legF = mkLeg('F', 15, -1, 0.92)
  const legN = mkLeg('N', 0, 0, 1)
  const mkArm = (tag, dx, dy) => {
    const pts = ARM.map((p) => P([p[0] + dx, p[1] + dy]))
    rig.bone(`arm${tag}`, { parent: 'back1', at: pts[0], tip: pts[1] })
    rig.bone(`hand${tag}`, { parent: `arm${tag}`, at: pts[1], tip: pts[2] })
    return { tag, pts }
  }
  const armF = mkArm('F', 9, -2)
  const armN = mkArm('N', 0, 0)
  const lw = clamp(2.5 * Math.sqrt(s), 2.1, 3)
  const R = rng(name)
  const pen = (pts, q = {}) => ink.pen(pts, { color: LINE, body: 0.85, w: lw, p: 0.68, ...q })
  const rim = (pts, q = {}) => {
    let i = 0
    while (i < pts.length - 2) {
      const run = 3 + Math.floor(R() * 9)
      const seg = pts.slice(i, Math.min(pts.length, i + run + 1))
      if (seg.length > 2) ink.wax(seg, { color: R() < 0.7 ? colors.rim : C.butter, w: Math.max(2.2, (q.w ?? 3.4) * s) * (0.8 + 0.4 * R()), p: 0.6 + 0.4 * R(), hand: 0.5 })
      i += run + (R() < (q.gap ?? 0.45) ? 1 + Math.floor(R() * 3) : 0)
    }
  }

  const drawLeg = (L, far) => {
    const Jl = L.joints.map((p, i) => [p[0], p[1], L.radii[i], L.radii[i]])
    const Tl = tube(Jl, { step: Math.max(2.4, 4 * s), capStart: true, capEnd: true })
    const col = far ? colors.far : colors.base
    ink.bind(rig.along(L.joints, L.names, 0.3), () => {
      coat(ink, Tl.poly, { color: col, w: Math.max(4, L.radii[1] * 0.9), angle: 72, inset: 1 })
      ink.wax(Tl.cut(0.42, 1).mid, { color: col, w: L.radii[2] * 2, p: 1.15, hand: 0.2 })
      if (!far) {
        tint(ink, Tl.cut(0, 0.48).poly, colors.back, { w: Math.max(3.6, L.radii[0] * 0.5), p: 0.7, angle: 60, coverage: 0.9 })
        for (let i = 0; i < 4; i++) {
          const a = Tl.pointAt(0.07 + i * 0.1, -0.95)
          const b = Tl.pointAt(0.1 + i * 0.1, 0.1 + 0.5 * R())
          ink.wax([[a[0], a[1]], [b[0], b[1]]], { color: colors.stripe, w: Math.max(3, 5 * s), p: 0.75, hand: 0.5 })
        }
        tint(ink, Tl.cut(0.45, 1).poly, colors.warm, { w: Math.max(3.4, L.radii[2] * 0.7), p: 0.45, angle: 70, coverage: 0.7 })
        pen(Tl.cut(0.3, 1).top, { p: 0.75 })
        pen(Tl.cut(0.14, 1).bot, { p: 0.8 })
        ink.hatch(Tl.cut(0.05, 0.5).belly, { tool: 'wax', angle: 62, gap: 5.5, p: 0.8, w: 2.6, color: SHADE, len: 22, coverage: 0.85 })
        ink.wax(Tl.cut(0.1, 0.5).top.map((p) => [p[0] - 2 * s, p[1]]), { color: C.peach, w: 2.4, p: 0.7, hand: 0.4 })
      }
    })
    ink.bind(rig.rigid(L.names[2]), () => {
      const tb = L.joints[3]
      const an = L.joints[2]
      const toe = (len, up, w) => {
        const tip = [tb[0] + len * s, tb[1] + (5 - up) * s]
        const mid = [tb[0] + len * 0.55 * s, tb[1] - (1 + up) * s]
        ink.wax([[tb[0] - 3 * s, tb[1]], mid, tip], { color: col, w: w * s + 1.4, p: 1.15, hand: 0.3 })
        if (!far) pen([[tb[0], tb[1] - 5 * s], [mid[0], mid[1] - 3.4 * s], [tip[0], tip[1] - 2 * s]], { p: 0.7, w: lw * 0.9, hand: 0.3 })
        ink.pen([[tip[0] - 1 * s, tip[1] - 1.5 * s], [tip[0] + 4.5 * s, tip[1] + 1 * s]], { ink: 'white', w: 2, p: far ? 0.35 : 0.7, hand: 0.2 })
      }
      toe(23, 6, 7)
      toe(31, 0, 8)
      ink.wax([[an[0] - 1 * s, an[1] + 4 * s], [an[0] - 8 * s, an[1] + 12 * s]], { color: col, w: 3 * s + 1.2, p: 1.1, hand: 0.2 })
    })
  }

  const drawArm = (A, far) => {
    const [sh, el, wr] = A.pts
    const col = far ? colors.far : colors.base
    ink.bind(rig.rigid(`arm${A.tag}`), () => {
      ink.wax([sh, el], { color: col, w: 15 * s + 1.5, p: 1.15, hand: 0.3 })
      if (!far) {
        ink.wax([[sh[0] + 2 * s, sh[1] + 2 * s], [el[0] + 2 * s, el[1] - 2 * s]], { color: colors.back, w: 5 * s + 1, p: 0.6, hand: 0.3 })
        pen([[sh[0] - 8 * s, sh[1] + 2 * s], [el[0] - 7.5 * s, el[1] + 1 * s]], { p: 0.7, hand: 0.4 })
      }
    })
    ink.bind(rig.rigid(`hand${A.tag}`), () => {
      ink.wax([el, wr], { color: col, w: 10 * s + 1.4, p: 1.15, hand: 0.3 })
      for (const [dx, dy] of [[15, -2], [16, 6], [11, 13]]) {
        const tip = [wr[0] + dx * s, wr[1] + dy * s]
        ink.wax([wr, tip], { color: col, w: 3.4 * s + 1.2, p: 1.15, hand: 0.2 })
        ink.pen([[tip[0] - 1.5 * s, tip[1] - 1 * s], [tip[0] + 2 * s, tip[1] + 4.5 * s]], { ink: 'white', w: 2, p: far ? 0.35 : 0.75, hand: 0.2 })
      }
      if (!far) pen([[el[0] + 1 * s, el[1] + 7 * s], [wr[0], wr[1] + 5 * s]], { p: 0.7, hand: 0.4 })
    })
  }

  const teeth = (x0, x1, y, len, n, lean) => {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n
      const x = x0 + (x1 - x0) * u + (R() - 0.5) * 1.2
      const l = len * (0.7 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.6)))
      ink.wax([H([x, y]), H([x + lean, y + l])], { color: C.ivory, w: 2.4, p: 1.15, hand: 0 })
    }
  }

  ink.bind(rig.rigid('root'), () => {
    const sh = ellipse(30 * s, 3 * s, 124 * s, 9 * s + 2, 22)
    ink.scribble(sh, { color: SHADE, w: 8 * s + 3, p: 0.7, angle: 2, register: 0.15 })
    ink.hatch(ellipse(36 * s, 5 * s, 100 * s, 6 * s + 2, 18), { angle: 8, gap: 5, p: 0.6, w: 2.2, color: LINE, body: 0.9, len: 30, coverage: 0.8 })
  })
  drawLeg(legF, true)
  drawArm(armF, true)

  const T = tube(J, { step: 4 * Math.max(0.6, s), capStart: false })
  ink.bind(sp.bind, () => {
    coat(ink, T.poly, { color: colors.base, w: 12 * s, angle: 16 })
    tint(ink, T.back, colors.back, { w: 9 * s, p: 0.75, angle: -22 })
    tint(ink, T.cut(0.12, 0.96).back, colors.warm, { w: 6 * s, p: 0.4, angle: 14, coverage: 0.55 })
    tint(ink, T.cut(0.16, 0.92).belly, colors.belly, { w: 8 * s, p: 0.8, angle: 8, coverage: 0.95 })
    stripes(ink, T, { color: colors.stripe, n: 14, from: 0.06, to: 0.9, w: 4.6 * s, p: 0.7, reach: 0.05 })
    pen(T.bot, { p: 0.8 })
    pen(T.cut(0.03, 0.97).top, { p: 0.6 })
    ink.hatch(T.cut(0.4, 0.84).belly, { tool: 'wax', angle: 58, gap: 5.5, p: 0.8, w: 2.6, color: SHADE, len: 24, coverage: 0.9 })
    rim(T.cut(0.02, 0.985).top.map((p) => [p[0], p[1] + 1.2 * s]))
  })

  ink.bind(rig.rigid('jaw'), () => {
    const jaw = dense(JAW.map(H), true, 3)
    coat(ink, jaw, { color: colors.base, w: Math.max(3.6, 6 * s), angle: 4, inset: 1 })
    tint(ink, dense(JAW.slice(4, 9).map(H), true, 3), colors.belly, { w: Math.max(3, 4 * s), p: 0.7, coverage: 0.9 })
    teeth(152, 226, -156, -6, 9, 1)
    pen(dense(JAW.slice(3).map(H), false, 3), { p: 0.8 })
  })

  ink.bind(rig.rigid('head'), () => {
    const skull = dense(SKULL.map(H), true, 3)
    coat(ink, skull, { color: colors.base, w: Math.max(4, 9 * s), angle: 12, inset: 1 })
    tint(ink, dense(CROWN.map(H), true, 3), colors.back, { w: Math.max(3.4, 6 * s), p: 0.9, angle: -14, register: 0.1 })
    tint(ink, dense([[160, -190], [182, -188], [208, -184], [226, -177], [200, -178], [172, -182]].map(H), true, 3), colors.warm, { w: Math.max(3, 4 * s), p: 0.5, angle: 10, register: 0.1 })
    pen(dense(SKULL.slice(8).concat([SKULL[0], SKULL[1]]).map(H), false, 3), { p: 0.8 })
    teeth(150, 228, -155, 8, 10, -1)
    rim(dense(SKULL.slice(1, 10).map(H), false, 3).map((p) => [p[0], p[1] + 0.8 * s]), { gap: 0.25 })
    ink.dot(...H([221, -174]), 0.9 * s + 0.6, { color: LINE, body: 0.95 })
    for (const [fx, fy] of [[176, -172], [188, -168], [200, -166]]) ink.dot(...H([fx, fy]), 0.5 * s + 0.4, { color: LINE, body: 0.8 })
  })
  const eyeAt = H([150, -176])
  const look = eye(ink, rig, { at: eyeAt, r: 5.2 * s, skin: colors.back, iris: colors.iris, white: C.sand, pupilR: 0.5, lw: 2.1, ink: 'night', slit: true, squash: 0.86 })
  ink.bind(rig.rigid('head'), () => {
    pen(dense([[136, -181], [145, -186], [156, -185], [162, -180]].map(H), false, 2), { p: 0.9, w: lw * 1.1 })
  })

  drawLeg(legN, false)
  drawArm(armN, false)

  const phase = o.phase ?? R() * 10
  const st = { x: o.x ?? 0, y: 0, flip: !!o.flip, snout: [0, 0], feet: { F: [0, 0], N: [0, 0] }, eye: [0, 0] }
  const stride = (o.stride ?? 100) * s
  const DUTY = 0.62
  const half = (DUTY * stride) / 2
  const neck = sp.back.slice(2)
  const plant = { N: LEG[3][0] * s + half, F: (LEG[3][0] + 15) * s + half }

  function pose(t, q = {}) {
    const tt = t + phase
    const x = q.x ?? st.x
    st.x = x
    const dir = st.flip ? -1 : 1
    const gy = ground(x)
    st.y = gy
    const cyc = (x * dir) / stride + (o.gait ?? 0)
    const crouch = q.crouch ?? 0
    const pitch = q.pitch ?? 0
    const bob = Math.sin(cyc * TAU * 2) * 1.6 * s * (q.walk ?? 1)
    rig.place({ x, y: gy, flip: st.flip })
    rig.set('body', { ty: bob + crouch * 20 * s, rot: pitch })
    const breath = 0.022 * Math.sin(tt * 1.9)
    rig.set('back0', { sy: 1 + breath })
    rig.set('back1', { sy: 1 + breath * 0.8 })
    wave(rig, sp.tail, tt, { amp: 0.03 + (q.wag ?? 0) * 0.06, speed: 1.2 + (q.wag ?? 0) * 3, lag: 0.7, grow: 1.2, bias: (q.tail ?? 0) - pitch * 0.75 })
    const reach = q.reach ?? 0
    const sway = 0.02 * Math.sin(tt * 0.9)
    const n0 = 0.2 * reach + sway
    const n1 = 0.34 * reach + sway
    const n2 = 0.2 * reach
    rig.set(neck[0], { rot: n0 })
    rig.set(neck[1], { rot: n1 })
    rig.set(neck[2], { rot: n2 })
    rig.set('head', { rot: -(n0 + n1 + n2) * (q.headHold ?? 0.55) - pitch * 0.9 + (q.nod ?? 0) + 0.03 * Math.sin(tt * 1.1 + 1) })
    rig.set('jaw', { rot: q.jaw ?? 0 })
    const arms = q.arms ?? 0
    rig.set('armN', { rot: 0.08 * Math.sin(tt * 1.7) - arms * 0.7 })
    rig.set('handN', { rot: 0.1 * Math.sin(tt * 2.3) - arms * 0.5 })
    rig.set('armF', { rot: 0.08 * Math.sin(tt * 1.7 + 1.2) - arms * 0.6 })
    rig.set('handF', { rot: 0.1 * Math.sin(tt * 2.3 + 1.2) - arms * 0.5 })
    look.blink(Math.max(q.blink ?? 0, blinkAt(tt, 4.1, phase)))
    rig.solve()
    const e = rig.point('head', eyeAt)
    st.eye[0] = e[0]
    st.eye[1] = e[1]
    if (q.look) look.look((q.look[0] - e[0]) * dir, q.look[1] - e[1])
    const sn = rig.point('head', H([232, -166]))
    st.snout[0] = sn[0]
    st.snout[1] = sn[1]
    const bodyRot = rig.get('body').rot
    for (const L of [legF, legN]) {
      const ph = (((cyc + (L.tag === 'F' ? 0.5 : 0)) % 1) + 1) % 1
      let fx
      let lift = 0
      let phi = 0
      if (ph < DUTY) {
        const u = ph / DUTY
        fx = half - u * 2 * half
        phi = (0.5 * Math.max(0, u - 0.7)) / 0.3
      } else {
        const u = (ph - DUTY) / (1 - DUTY)
        fx = -half + (0.5 - 0.5 * Math.cos(Math.PI * u)) * 2 * half
        lift = Math.sin(Math.PI * u) * 15 * s
        phi = 0.5 * (1 - u) + 0.5 * Math.sin(Math.PI * u)
      }
      const tb = L.joints[3]
      const an = L.joints[2]
      const wx = x + dir * (tb[0] + fx)
      const ty = tb[1] - lift + crouch * 0
      const ox = tb[0] - an[0]
      const oy = tb[1] - an[1]
      const c = Math.cos(phi)
      const sn2 = Math.sin(phi)
      const ankle = [tb[0] + fx - (ox * c - oy * sn2), ty - (ox * sn2 + oy * c)]
      rig.ik(L.names[0], L.names[1], rig.point('root', ankle), -1)
      const th = rig.get(L.names[0])
      const sh = rig.get(L.names[1])
      rig.set(L.names[2], { rot: phi - th.rot - sh.rot - bodyRot })
      st.feet[L.tag][0] = wx
      st.feet[L.tag][1] = gy
    }
  }

  return { ink, rig, layer, pose, state: st, P, phase, stride, plant }
}
