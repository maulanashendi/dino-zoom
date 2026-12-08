import { C } from './palette.js'
import { clamp, lerp } from '../engine/rng.js'
import { dense, ellipse } from '../engine/geom.js'
import { tube, spineRig, legRig } from './beast.js'
import { paintTube, paintShape } from './human.js'
import { bendOf } from './trex.js'

const SPINE = [
  [0, -440, 50, 52],
  [2, -500, 46, 48],
  [4, -565, 43, 46],
  [4, -630, 50, 58],
  [0, -690, 52, 60],
  [-4, -740, 44, 42],
  [-2, -772, 22, 22],
  [4, -808, 20, 20]
]
const HIP = 1
const HEAD = [[-44, -916], [-10, -934], [26, -922], [44, -896], [48, -870], [60, -852], [50, -842], [48, -826], [42, -814], [30, -800], [10, -796], [-12, -806], [-30, -824], [-46, -852], [-52, -884]]
const HAIR = [[-54, -884], [-46, -918], [-10, -938], [28, -924], [42, -902], [22, -906], [-2, -900], [-20, -882], [-30, -852], [-48, -850]]
const ARM = [[0, -742, 28], [2, -670, 24], [6, -592, 17], [10, -540, 19], [14, -470, 13]]
const LEG = [[0, -470, 46], [4, -370, 41], [6, -262, 26], [4, -200, 28], [0, -56, 15]]
const SHOE = [[-22, -62], [16, -64], [30, -36], [66, -26], [74, -10], [70, 4], [-20, 4], [-26, -22]]

const SHIRT = { base: C.ivory, shadow: C.stone, hi: '#FFFDF5', rim: C.butter }
const SHIRT_FAR = { base: C.stone, shadow: C.slate, hi: C.ivory, rim: C.sand }
const PANTS = { base: C.navy, shadow: C.black, hi: C.dusk, rim: C.peach }
const PANTS_FAR = { base: C.black, shadow: C.black, hi: C.navy, rim: C.umber }
const SKIN = { base: C.clay, shadow: C.umber, hi: C.peach, rim: C.butter }
const SHOES = { base: C.bark, shadow: C.black, hi: C.umber, rim: C.sand }

export function walker(S, name, o = {}) {
  const s = o.s ?? 0.18
  const W = (p) => [p[0] * s, p[1] * s]
  const { ink: k, rig, layer } = S.puppet(name, { rho: o.rho ?? 1.2, draw: o.draw })
  k.boilPen = 0.45
  k.boilWax = 0.22
  const lw = clamp(2.3 * Math.sqrt(s * 4), 2, 2.6)
  const base = { light: o.light ?? [-0.8, -0.6], line: true, lw, crayon: true, s, W, gap: 4.4 / s }

  rig.bone('hips', { at: W([2, -470]) })
  const sp = spineRig(rig, SPINE.map(([x, y, a, b]) => [x * s, y * s, a, b]), HIP, 'hips')
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: W([0, -800]) })
  const chest = sp.back[4]
  const arm = (tag) => {
    rig.bone(`arm${tag}`, { parent: chest, at: W(ARM[0]), tip: W(ARM[2]) })
    rig.bone(`fore${tag}`, { parent: `arm${tag}`, at: W(ARM[2]), tip: W(ARM[4]) })
    rig.bone(`hand${tag}`, { parent: `fore${tag}`, at: W(ARM[4]) })
    return [`arm${tag}`, `fore${tag}`, `hand${tag}`]
  }
  const legJ = [LEG[0], LEG[2], LEG[4], [60, -6]].map(([x, y]) => [x, y])
  const armF = arm('F')
  const legF = legRig(rig, 'F', legJ.map(W), 'hips')
  const legN = legRig(rig, 'N', legJ.map(W), 'hips')
  const armN = arm('N')

  const limb = (names, J, paint) => {
    const T = tube(J.map(([x, y, r]) => [x, y, r, r]), { step: 4, capStart: true, capEnd: true })
    const joints = J.map(([x, y]) => W([x, y]))
    k.bind(rig.along(joints, [names[0], names[0], names[1], names[1]], 0.3), () => paintTube(k, T, { ...base, paint }))
  }
  const hand = (bone, paint) => k.bind(rig.rigid(bone), () => paintShape(k, dense(ellipse(16, -452, 14, 22, 10, -0.2), true, 4), { ...base, paint, w: 8, rw: 5 }))
  const shoe = (bone, paint) => k.bind(rig.rigid(bone), () => paintShape(k, SHOE, { ...base, paint, w: 10, rw: 6 }))

  rig.bone('ground', { at: [0, 0] })
  k.bind(rig.rigid('ground'), () => {
    k.scribble(ellipse(14 * s + 26, -2, 60, 7, 16), { color: C.ash, w: 6, p: 0.55, angle: 4, register: 0 })
    k.hatch(ellipse(14 * s + 26, -2, 58, 6, 16), { angle: 14, gap: 4, p: 0.4, w: 2, ink: 'blue', len: 24 })
  })
  k.at({ s }, () => {
    limb(armF, ARM, SHIRT_FAR)
    hand(armF[2], { ...SKIN, base: C.umber, hi: C.clay })
    limb(legF, LEG, PANTS_FAR)
    shoe(legF[2], { ...SHOES, base: C.black })
    const T = tube(SPINE, { step: 4, capStart: true })
    k.bind(sp.bind, () => {
      paintTube(k, T, { ...base, paint: SHIRT, angle: 80 })
      k.wax([[-30, -742], [10, -640], [44, -520]], { color: C.umber, w: 12, p: 1, hand: 0.3 })
      k.pen([[-26, -748], [14, -644], [48, -526]], { ink: 'blue', w: lw * 0.8, p: 0.5 })
      k.pen([[-40, -440], [10, -436], [52, -442]], { ink: 'blue', w: lw, p: 0.6 })
    })
    limb(legN, LEG, PANTS)
    shoe(legN[2], SHOES)
    k.bind(rig.rigid('hips'), () => {
      const bag = [[22, -540], [86, -536], [92, -470], [84, -440], [26, -444], [18, -480]]
      paintShape(k, bag, { ...base, paint: { base: C.umber, shadow: C.bark, hi: C.clay, rim: C.sand }, w: 14, rw: 8, shadow: [[60, -536], [86, -536], [92, -470], [84, -440], [62, -444]] })
      k.pen([[24, -514], [88, -510]], { ink: 'blue', w: lw * 0.8, p: 0.45 })
    })
    k.bind(rig.rigid('head'), () => {
      paintShape(k, dense(HEAD, true, 4), { ...base, paint: SKIN, w: 12, rw: 9, shadow: dense([[-44, -916], [-10, -934], [-8, -900], [-14, -860], [-12, -806], [-30, -824], [-46, -852], [-52, -884]], true, 4) })
      paintShape(k, dense(ellipse(-8, -862, 10, 15, 10), true, 3), { ...base, paint: SKIN, w: 5, rw: 4 })
      paintShape(k, dense(HAIR, true, 4), { ...base, paint: { base: C.black, shadow: C.black, hi: C.bark, rim: C.umber }, w: 10, rw: 6 })
      k.dot(30, -866, 3.6, { tool: 'wax', color: C.black })
      k.dot(31, -867, 1.4, { ink: 'white' })
      k.pen([[18, -882], [28, -884], [38, -880]], { ink: 'night', w: lw, p: 0.85 })
      k.pen([[38, -822], [46, -824]], { ink: 'blue', w: lw * 0.9, p: 0.6 })
      k.wax([[10, -846], [24, -842]], { color: C.rose, w: 7, p: 0.35 })
    })
    limb(armN, ARM, SHIRT)
    hand(armN[2], SKIN)
  })
  const bend = bendOf(legJ.map(W))
  const ankle = W(LEG[4])
  const stride = (o.speed ?? 46) * (o.period ?? 1.15)
  const st = { x: o.x ?? 0, y: o.y ?? 0 }
  function walk(t) {
    const P = o.period ?? 1.15
    const v = o.speed ?? 46
    const span = o.wrap ?? [-720, 720]
    const L = span[1] - span[0]
    const u = t / P
    const xu = st.x + v * t
    const shift = Math.floor((xu - span[0]) / L) * L
    const bob = 2.2 * s * 10 * Math.cos(4 * Math.PI * (u - 0.3))
    rig.place({ x: xu - shift, y: st.y })
    rig.set('hips', { ty: -bob * 0.3, rot: 0.025 * Math.sin(2 * Math.PI * u) })
    rig.set(sp.back[1], { rot: 0.05 })
    rig.set(sp.back[4], { rot: 0.02 * Math.sin(2 * Math.PI * u) })
    rig.set('head', { rot: -0.06 + 0.02 * Math.sin(4 * Math.PI * u) })
    const sw = Math.sin(2 * Math.PI * u)
    rig.set('armN', { rot: -0.42 * sw })
    rig.set('foreN', { rot: -0.22 - 0.2 * Math.max(0, -sw) })
    rig.set('armF', { rot: 0.42 * sw })
    rig.set('foreF', { rot: -0.22 - 0.2 * Math.max(0, sw) })
    rig.solve()
    for (const [tag, off] of [['N', 0], ['F', 0.5]]) {
      const uu = u + off
      const c = Math.floor(uu)
      const f = uu - c
      const plant = (cc) => st.x + stride * (cc - off + 0.3) + ankle[0]
      let fx
      let lift = 0
      let tilt = 0
      if (f < 0.6) {
        fx = plant(c)
        tilt = f > 0.42 ? 0.5 * ((f - 0.42) / 0.18) : 0
      } else {
        const q = (f - 0.6) / 0.4
        fx = lerp(plant(c), plant(c + 1), q * q * (3 - 2 * q))
        lift = Math.sin(Math.PI * q) * 70 * s
        tilt = 0.5 * (1 - q) * (1 - q) - 0.25 * Math.sin(Math.PI * Math.max(0, q - 0.6) / 0.4)
      }
      rig.ik(`thigh${tag}`, `shin${tag}`, [fx - shift, st.y + ankle[1] - lift], bend)
      const shin = rig.get(`shin${tag}`)
      const thigh = rig.get(`thigh${tag}`)
      rig.set(`foot${tag}`, { rot: -(shin.rot + thigh.rot) - rig.get('hips').rot + tilt })
    }
    return rig.solve()
  }
  return { ink: k, rig, layer, walk, state: st, s }
}
