import { C } from './palette.js'
import { rng, clamp } from '../engine/rng.js'
import { dense, ellipse } from '../engine/geom.js'
import { tube, spineRig, legRig } from './beast.js'
import { fill } from './gouache.js'
import { rim } from './rim.js'

// A standing man drawn the way the dino-zoom animals are: each part of the body is a small piece of data (a spine with
// a width on each side, limbs as joints with radii, a head and feet as outlines), bound to its own bones, painted with
// one recipe per part, and posed by pose(t, q) with the feet kept on the ground by IK.
// Front view, feet at y 0, top of the head at -926 (7.4 heads). Light from the upper left.

// spine from the bottom of the pelvis to the top of the neck: [x, y, width on the left, width on the right]
const SPINE = [
  [6, -420, 74, 74],
  [4, -480, 70, 72],
  [2, -540, 61, 63],
  [0, -600, 76, 78],
  [-2, -660, 93, 95],
  [-2, -712, 101, 104],
  [0, -748, 70, 72],
  [0, -775, 32, 32],
  [0, -812, 27, 27]
]
const HIP = 1
const HEAD = [
  [0, -926], [30, -920], [48, -900], [54, -870], [52, -848], [46, -826], [32, -806], [16, -794], [0, -790],
  [-16, -794], [-32, -806], [-46, -826], [-52, -848], [-54, -870], [-48, -900], [-30, -920]
]
// limbs: [x, y, radius]; extra joints carry the bellies of the muscles (deltoid, biceps, forearm, thigh, calf)
const ARM_N = [[-114, -724, 45], [-130, -650, 37], [-142, -562, 22], [-146, -506, 31], [-138, -420, 16]]
const ARM_F = [[114, -716, 45], [138, -648, 37], [176, -574, 22], [172, -534, 29], [152, -488, 16]]
const LEG_N = [[-44, -452, 58], [-56, -360, 50], [-68, -258, 30], [-68, -196, 36], [-60, -58, 17]]
const LEG_F = [[44, -464, 60], [50, -362, 51], [52, -262, 30], [54, -200, 36], [44, -56, 17]]
// which joints the bones sit on: [upper, lower, end]
const ARM_BONES = [0, 2, 4]
const LEG_BONES = [0, 2, 4]

export const SKIN = { base: '#94583A', shadow: '#5A2F2C', bounce: '#86452E', hi: '#B9774C', line: '#3A2018' }
const DARK = '#1E1715'

// a band along a tube between two offsets across it: -1 is the top edge, 0 the middle, 1 the bottom edge
function band(T, v0, v1, t0 = 0, t1 = 1, n = 28) {
  const at = (t, v) => (v === 0 ? T.pointAt(t, 1e-6) : T.pointAt(t, v))
  const A = []
  const B = []
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n
    A.push(at(t, v0).slice(0, 2))
    B.push(at(t, v1).slice(0, 2))
  }
  return [...A, ...B.reverse()]
}

// the painting recipe of a part, the same for every part: base, the shadow side, the light bounced from the ground at
// the edge of the shadow, a soft highlight on the lit side, the rim, and the pen line when there is one.
// The sides are fixed to the part, like the belly and the back of a dinosaur, so they turn with it.
function paintTube(k, T, o) {
  const L = o.light
  const a = T.pointAt(0.5, -1)
  const b = T.pointAt(0.5, 1)
  const topLit = (a[0] - b[0]) * L[0] + (a[1] - b[1]) * L[1] > 0
  const sg = topLit ? 1 : -1
  const r = Math.max(...T.ra, ...T.rb)
  const w = clamp(r * 0.5, 6, 20)
  const P = o.paint
  fill(k, T.poly, { color: P.base, w, angle: o.angle ?? 70 })
  fill(k, band(T, 0.22 * sg, 1 * sg, 0.02, 0.98), { color: P.shadow, w: w * 0.8, angle: o.angle ?? 70 })
  fill(k, band(T, 0.8 * sg, 0.98 * sg, 0.12, 0.88), { color: P.bounce, w: clamp(r * 0.14, 3, 8), angle: o.angle ?? 70 })
  fill(k, band(T, -0.78 * sg, -0.42 * sg, 0.1, 0.9), { color: P.hi, w: clamp(r * 0.25, 4, 12), angle: o.angle ?? 70 })
  rim(k, T.poly, { light: L, w: clamp(r * 0.34, 7, 16), p: 0.75, reach: 0.35, colors: [C.tangerine, C.marigold], tool: 'gouache' })
  if (o.line) {
    k.pen(T.top, { ink: 'blue', w: o.lw, p: 0.62 })
    k.pen(T.bot, { ink: 'blue', w: o.lw, p: 0.62 })
  }
}

function paintShape(k, poly, o) {
  const P = o.paint
  fill(k, poly, { color: P.base, w: o.w ?? 12, angle: 60 })
  if (o.shadow) fill(k, o.shadow, { color: P.shadow, w: (o.w ?? 12) * 0.7, angle: 60 })
  rim(k, poly, { light: o.light, w: o.rw ?? 10, p: 0.75, reach: 0.35, colors: [C.tangerine, C.marigold], tool: 'gouache' })
  if (o.line) k.pen(poly, { ink: 'blue', w: o.lw, p: 0.62, closed: true })
}

// a limb: one tube through all its joints, skinned along its three bones
function limb(k, rig, names, J, o) {
  const T = tube(J.map(([x, y, r]) => [x, y, r, r]), { step: 4, capStart: true, capEnd: true })
  const joints = J.map(([x, y]) => [x, y])
  const segNames = joints.slice(0, -1).map((_, i) => (i < o.split ? names[0] : names[1]))
  k.bind(rig.along(joints, segNames, 0.3), () => paintTube(k, T, o))
  return T
}

export function human(k, o = {}) {
  const R = rng(o.seed ?? 'human')
  const rig = o.rig
  const line = !!o.line
  const lw = 2.8
  const opt = { light: [-0.75, -0.66], paint: SKIN, line, lw }
  // --- bones ---
  rig.bone('hips', { at: [2, -470] })
  const J = SPINE.map((p) => p.slice())
  const sp = spineRig(rig, J, HIP, 'hips')
  rig.bone('head', { parent: sp.back[sp.back.length - 1], at: [0, -806] })
  const top = sp.back[4]
  const armBones = (tag, J0) => {
    const [a, b, c] = ARM_BONES.map((i) => J0[i])
    rig.bone(`arm${tag}`, { parent: top, at: [a[0], a[1]], tip: [b[0], b[1]] })
    rig.bone(`fore${tag}`, { parent: `arm${tag}`, at: [b[0], b[1]], tip: [c[0], c[1]] })
    rig.bone(`hand${tag}`, { parent: `fore${tag}`, at: [c[0], c[1]] })
    return [`arm${tag}`, `fore${tag}`, `hand${tag}`]
  }
  const armN = armBones('N', ARM_N)
  const armF = armBones('F', ARM_F)
  const legJ = (J0) => LEG_BONES.map((i) => [J0[i][0], J0[i][1]]).concat([[J0[4][0] + (J0 === LEG_N ? -40 : 40), -4]])
  const legN = legRig(rig, 'N', legJ(LEG_N), 'hips')
  const legF = legRig(rig, 'F', legJ(LEG_F), 'hips')

  // --- legs and feet (behind the skirt and the torso) ---
  for (const [J0, names, dir] of [[LEG_F, legF, 1], [LEG_N, legN, -1]]) {
    limb(k, rig, names, J0, { ...opt, split: 2 })
    const an = J0[4]
    // seen from the front: narrow at the ankle, wide at the toes, turned a little out
    const tx = an[0] + dir * 12
    const foot = [[an[0] - 15, -46], [an[0] + 15, -46], [tx + 30, -8], [tx + 24, 5], [tx - 24, 5], [tx - 30, -8]]
    k.bind(rig.rigid(names[2]), () => paintShape(k, foot, { ...opt, w: 10, rw: 7 }))
  }

  // --- torso, skinned along the spine ---
  const T = tube(J, { step: 4, capStart: false })
  k.bind(sp.bind, () => {
    paintTube(k, T, { ...opt, angle: 80 })
    // the forms of the front, painted in the shadow colour like the stripes of an animal
    const mark = (pts, w, c = SKIN.shadow, p = 0.75) => k.gouache(pts, { color: c, w, p, hand: 0.3 })
    mark([[-86, -672], [-60, -640], [-24, -636], [-6, -646]], 9)
    mark([[86, -666], [60, -636], [24, -632], [6, -642]], 11)
    mark([[-74, -742], [-40, -734], [-10, -748]], 5, SKIN.shadow, 0.55)
    mark([[74, -738], [40, -730], [10, -744]], 5, SKIN.shadow, 0.55)
    mark([[0, -632], [1, -560], [2, -500]], 4, SKIN.shadow, 0.5)
    for (const y of [-604, -572, -540]) {
      mark([[-30, y], [-8, y + 4]], 5, SKIN.shadow, 0.55)
      mark([[8, y + 4], [32, y]], 6, SKIN.shadow, 0.65)
    }
    k.dot(2, -508, 4, { tool: 'wax', color: SKIN.shadow })
    mark([[-60, -560], [-54, -520]], 6, SKIN.hi, 0.5)
  })

  // --- skirt of flax over the hips, a woven band on top ---
  k.bind(rig.rigid('hips'), () => {
    const hem = []
    for (let i = 0; i <= 12; i++) hem.push([122 - i * 20.5, -318 + (i % 2) * 16 + R() * 6])
    fill(k, [[-98, -500], [100, -508], ...hem, [-124, -322]], { color: '#3A2420', w: 16, angle: 88 })
    for (let i = 0; i < 18; i++) {
      const u = -0.92 + (i / 17) * 1.84
      k.gouache([[u * 98, -496], [u * 110 + 3, -410], [u * 120, -320]], { color: i % 3 ? '#5B2A2E' : '#22181A', w: 7, p: 0.85, hand: 0.6 })
    }
    k.gouache([[-100, -500], [0, -496], [102, -508]], { color: '#6B4A32', w: 22, p: 0.95, hand: 0.2 })
    if (line) k.pen([[-100, -488], [0, -484], [102, -496]], { ink: 'blue', w: lw, p: 0.5 })
  })

  // --- head: ears behind, then the face; everything on the head bone ---
  k.bind(rig.rigid('head'), () => {
    for (const sx of [-1, 1]) paintShape(k, ellipse(sx * 55, -858, 10, 17, 12), { ...opt, w: 5, rw: 5 })
    const head = dense(HEAD, true, 4)
    const shade = dense([[2, -925], [30, -920], [48, -900], [54, -870], [52, -848], [46, -826], [32, -806], [16, -794], [4, -792], [12, -820], [8, -846], [16, -880], [10, -906]], true, 4)
    paintShape(k, head, { ...opt, w: 12, rw: 12, shadow: shade })
    // cheek, brow and jaw planes in the shadow colour
    k.gouache([[-44, -846], [-30, -830], [-20, -808]], { color: SKIN.shadow, w: 6, p: 0.5, hand: 0.3 })
    k.gouache([[-40, -838], [-28, -842]], { color: SKIN.hi, w: 7, p: 0.6, hand: 0.2 })
    // hair: a cap, a knot and two feathers
    fill(k, [[-52, -868], [-48, -904], [-20, -926], [20, -926], [50, -902], [54, -868], [38, -890], [0, -898], [-38, -892]], { color: DARK, w: 10, angle: 10 })
    fill(k, [[-18, -932], [-4, -954], [18, -952], [24, -930], [4, -920]], { color: DARK, w: 8 })
    k.gouache([[0, -952], [-14, -1012], [-2, -1072]], { color: C.scarlet, w: 14, p: 0.95, hand: 0.4 })
    k.gouache([[10, -952], [24, -1002], [40, -1042]], { color: C.tangerine, w: 10, p: 0.95, hand: 0.4 })
    // brows down toward the nose, almond eyes, a nose with its shadow side, a firm mouth
    for (const sx of [-1, 1]) {
      k.gouache([[sx * 36, -884], [sx * 22, -880], [sx * 8, -874]], { color: DARK, w: 6, p: 0.95, hand: 0 })
      const ex = sx * 21
      fill(k, [[ex - 11, -862], [ex - 2, -868], [ex + 10, -864], [ex + 2, -857]], { color: '#EFE6D6', w: 3, edge: 3 })
      k.dot(ex - 3, -862, 3.2, { tool: 'wax', color: DARK })
    }
    k.gouache([[4, -866], [8, -842], [2, -830]], { color: SKIN.shadow, w: 5, p: 0.8, hand: 0 })
    k.gouache([[-8, -828], [0, -826], [8, -829]], { color: SKIN.shadow, w: 4, p: 0.9, hand: 0 })
    k.gouache([[-16, -808], [0, -806], [18, -810]], { color: '#4A2423', w: 4, p: 0.95, hand: 0 })
    if (line) k.pen(head, { ink: 'blue', w: lw, p: 0.62, closed: true })
  })

  // --- cloak of white feathers and a necklace, on the top of the chest ---
  k.bind(rig.rigid(top), () => {
    for (let i = 0; i < 26; i++) {
      const a = -1 + (i / 25) * 2
      const t0 = [a * 118, -750 + Math.abs(a) * 22 - (1 - a * a) * 10]
      k.gouache([t0, [a * 124 + (R() - 0.5) * 6, t0[1] + 46 + R() * 20]], { color: i % 4 ? C.ivory : '#E2D7BF', w: 15, p: 0.95, hand: 0.5 })
    }
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.28 + (i / 6) * 0.44)
      const cx = Math.cos(a) * 34
      const cy = -772 + Math.sin(a) * 30
      k.gouache([[cx, cy], [cx * 1.12, cy + 16]], { color: C.ivory, w: 6, p: 0.95, hand: 0 })
    }
  })

  // --- the staff, held in the far hand, then the arms, far first ---
  k.bind(rig.rigid('handF'), () => k.gouache([[160, -1010], [158, -520], [152, -20]], { color: C.bark, w: 18, p: 0.95, hand: 0.2 }))
  for (const [J0, names, fist] of [[ARM_F, armF, [150, -468]], [ARM_N, armN, [-137, -390]]]) {
    limb(k, rig, names, J0, { ...opt, split: 2 })
    const f = fist
    const hand = dense([[f[0] - 22, f[1] - 22], [f[0] + 20, f[1] - 24], [f[0] + 26, f[1] + 4], [f[0] + 16, f[1] + 30], [f[0] - 14, f[1] + 30], [f[0] - 26, f[1] + 6]], true, 4)
    k.bind(rig.rigid(names[2]), () => {
      paintShape(k, hand, { ...opt, w: 9, rw: 8, shadow: dense([[f[0] + 4, f[1] - 22], [f[0] + 20, f[1] - 24], [f[0] + 26, f[1] + 4], [f[0] + 16, f[1] + 30], [f[0] + 2, f[1] + 28]], true, 4) })
      for (const dy of [-8, 4, 16]) k.gouache([[f[0] - 18, f[1] + dy], [f[0] + 4, f[1] + dy + 2]], { color: SKIN.shadow, w: 3, p: 0.6, hand: 0.2 })
    })
  }

  // --- pose: breathe, sway the hips, the head, the arms; IK keeps the feet where they stand ---
  const feet = { N: legJ(LEG_N)[2], F: legJ(LEG_F)[2] }
  function pose(t, q = {}) {
    const breathe = Math.sin(t * 1.3)
    const raise = q.raise ?? 0
    rig.place({ x: o.x ?? 0, y: o.y ?? 0, s: o.s ?? 1 })
    rig.set('hips', { tx: 5 * Math.sin(t * 0.5) + raise * 6, rot: 0.015 * Math.sin(t * 0.5) })
    rig.set(sp.back[2], { sy: 1 + 0.012 * breathe, rot: -0.015 * raise })
    rig.set(sp.back[3], { rot: 0.01 * Math.sin(t * 0.7) - 0.02 * raise })
    rig.set('head', { rot: 0.03 * Math.sin(t * 0.6) - 0.12 * raise })
    rig.set('armN', { rot: 0.04 * Math.sin(t * 1.1) + 1.25 * raise })
    rig.set('foreN', { rot: 1.3 * raise + (q.wave ?? 0) })
    rig.set('handN', { rot: 0.35 * raise + (q.wave ?? 0) * 0.6 })
    rig.set('armF', { rot: 0.02 * Math.sin(t * 1.1 + 1) - 0.08 * raise })
    rig.solve()
    for (const tag of ['N', 'F']) {
      const target = rig.point('root', feet[tag])
      rig.ik(`thigh${tag}`, `shin${tag}`, target, tag === 'N' ? 1 : -1)
      const shin = rig.get(`shin${tag}`)
      const thigh = rig.get(`thigh${tag}`)
      rig.set(`foot${tag}`, { rot: -(shin.rot + thigh.rot) - rig.get('hips').rot })
    }
    return rig.solve()
  }
  return { rig, pose }
}
