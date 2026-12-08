import { rng } from '../engine/rng.js'
import { Rig } from '../engine/rig.js'
import { circle, ellipse, capsule, union, sample, heightOf, lightOf, mapField, contours, area, fourier } from './field.js'
import { fill } from './gouache.js'
import { rim } from './rim.js'
import { C } from './palette.js'

// One standing man, built from about forty soft shapes that melt into each other (signed distance fields with a
// smooth union). The muscles are the shapes; where two of them melt there is a valley, and the light computed on the
// fake height of the field puts shadow in the valleys and on the far side. Units: feet at y 0, top of the head near
// -925 (7.4 heads). Weight on his left leg (screen right): that hip up, that shoulder down (contrapposto).

const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0])

// a limb: two capsules and the bellies of the muscles along them
function limb(top, mid, end, r, side, o = {}) {
  const [r0, r1, r2, r3] = r
  const a1 = ang(top, mid)
  const a2 = ang(mid, end)
  const nx1 = -Math.sin(a1) * side
  const ny1 = Math.cos(a1) * side
  const nx2 = -Math.sin(a2) * side
  const ny2 = Math.cos(a2) * side
  const b1 = lerp(top, mid, o.b1 ?? 0.38)
  const b2 = lerp(mid, end, o.b2 ?? 0.28)
  const L1 = Math.hypot(mid[0] - top[0], mid[1] - top[1])
  const L2 = Math.hypot(end[0] - mid[0], end[1] - mid[1])
  return [
    [capsule(top[0], top[1], r0, mid[0], mid[1], r1), 0],
    [ellipse(b1[0] + nx1 * r0 * 0.22, b1[1] + ny1 * r0 * 0.22, r0 * 0.82, L1 * 0.34, a1 - Math.PI / 2), o.k1 ?? 26],
    [circle(mid[0], mid[1], r1 * 0.98), 14],
    [capsule(mid[0], mid[1], r1 * 0.95, end[0], end[1], r2), 16],
    [ellipse(b2[0] + nx2 * r1 * 0.28, b2[1] + ny2 * r1 * 0.28, r1 * 0.95, L2 * 0.3, a2 - Math.PI / 2), o.k2 ?? 22],
    ...(r3 ? [[ellipse(o.tip[0], o.tip[1], r3, r3 * (o.tipK ?? 1.2), o.tipRot ?? 0), 10]] : [])
  ]
}

// the soft shapes, grouped by depth layer; segs are the bones each group is cut along for a rig (parent first)
export function chiefShapes() {
  const torso = union([
    [ellipse(0, -862, 50, 60), 0],
    [capsule(0, -845, 44, 2, -790, 25), 22],
    [circle(-50, -852, 12), 6],
    [circle(50, -850, 12), 6],
    [capsule(0, -800, 28, 0, -750, 35), 16],
    [capsule(0, -772, 24, -90, -742, 18), 24],
    [capsule(0, -772, 24, 90, -733, 18), 24],
    [ellipse(112, -706, 40, 47, 0.25), 18],
    [ellipse(-114, -716, 40, 47, -0.25), 18],
    [ellipse(-46, -668, 60, 40, 0.06), 20],
    [ellipse(46, -662, 60, 40, -0.06), 20],
    [capsule(0, -700, 92, 0, -588, 74), 24],
    [capsule(0, -586, 62, 3, -500, 58), 26],
    [ellipse(-62, -522, 25, 44, 0.16), 20],
    [ellipse(63, -512, 25, 44, -0.16), 20],
    [ellipse(4, -458, 80, 46, -0.07), 26]
  ])
  const legR = limb([42, -466], [50, -258], [44, -46], [56, 32, 18, 0], 1, { b1: 0.36, k1: 24 })
  const legL = limb([-42, -452], [-72, -252], [-60, -48], [56, 32, 18, 0], -1, { b1: 0.36, k1: 24 })
  const legs = union([...legR, [capsule(44, -46, 19, 88, -8, 11), 12], ...legL, [capsule(-60, -48, 19, -108, -10, 11), 12]])
  const farArm = union(limb([116, -704], [182, -566], [154, -492], [34, 24, 17, 24], 1, { tip: [152, -470], tipRot: 0.3 }))
  const nearArm = union([
    [ellipse(-116, -714, 42, 48, -0.2), 0],
    ...limb([-120, -706], [-148, -540], [-136, -394], [34, 25, 17, 25], -1, { tip: [-134, -364], tipK: 1.25 }).map(([f, k], i) => [f, i === 0 ? 18 : k])
  ])
  return {
    groups: [
      { name: 'legs', sdf: legs, box: [-170, -540, 170, 20], limbs: [
        [['legL_up', [-42, -452], [-72, -252]], ['legL_lo', [-72, -252], [-60, -48]]],
        [['legR_up', [42, -466], [50, -258]], ['legR_lo', [50, -258], [44, -46]]]
      ] },
      { name: 'staff' },
      { name: 'farArm', sdf: farArm, box: [70, -770, 240, -420], limbs: [[['armR_up', [116, -704], [182, -566]], ['armR_lo', [182, -566], [154, -492]], ['handR', [154, -492], [152, -446]]]] },
      { name: 'torso', sdf: torso, box: [-190, -950, 190, -390], limbs: [[['hips', [0, -420], [0, -560]], ['chest', [0, -560], [0, -785]], ['head', [0, -785], [0, -930]]]] },
      { name: 'nearArm', sdf: nearArm, box: [-200, -780, -60, -320], limbs: [[['armL_up', [-120, -706], [-148, -540]], ['armL_lo', [-148, -540], [-136, -394]], ['handL', [-136, -394], [-134, -334]]]] }
    ]
  }
}

// bones at the joints, in the coordinates the strokes end up in (after the figure's own placement)
export function chiefRig(x, y, s) {
  const W = (p) => [x + p[0] * s, y + p[1] * s]
  const rig = new Rig()
  const b = (name, at, parent) => rig.bone(name, { at: W(at), parent })
  b('hips', [0, -470], 'root')
  b('chest', [0, -560], 'hips')
  b('head', [0, -785], 'chest')
  b('armL_up', [-120, -706], 'chest')
  b('armL_lo', [-148, -540], 'armL_up')
  b('handL', [-136, -394], 'armL_lo')
  b('armR_up', [116, -704], 'chest')
  b('armR_lo', [182, -566], 'armR_up')
  b('handR', [154, -492], 'armR_lo')
  b('legL_up', [-42, -452], 'hips')
  b('legL_lo', [-72, -252], 'legL_up')
  b('legR_up', [42, -466], 'hips')
  b('legR_lo', [50, -258], 'legR_up')
  return { rig, W }
}

// a test gesture over 6 seconds: breathe, turn the head, raise the near arm out to level and bend the elbow hard
export function poseChief(rig, t) {
  const g = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 6)
  rig.set('armL_up', { rot: 1.25 * g })
  rig.set('armL_lo', { rot: 1.3 * g })
  rig.set('handL', { rot: 0.35 * g })
  rig.set('head', { rot: -0.14 * g })
  rig.set('chest', { rot: 0.05 * g, sy: 1 + 0.012 * Math.sin((2 * Math.PI * t) / 3) })
  rig.set('armR_up', { rot: -0.1 * g })
  rig.set('legL_up', { rot: 0.12 * g })
  rig.set('legL_lo', { rot: -0.12 * g })
  return rig.solve()
}

const segDist = (a, b) => (x, y) => {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u)
}

// split a group into pieces: in 'rigid' mode one per bone (the cut-out way: each piece turns with its bone, a child
// reaches `overlap` past the joint and is painted over its parent), in 'soft' mode one per limb, skinned across its
// joints. Without a rig the group is one piece.
function piecesOf(g, mode, rig, W) {
  if (!mode) return [{ region: null, bind: null }]
  const units = mode === 'rigid' ? g.limbs.flatMap((l) => l.map((sg, i) => ({ segs: [sg], child: i > 0 }))) : g.limbs.map((l) => ({ segs: l, child: false }))
  const ds = units.map((u) => u.segs.map(([, a, b]) => segDist(a, b)))
  const dist = (k, x, y) => Math.min(...ds[k].map((f) => f(x, y)))
  // every piece ends in a disc centred on each of its joints, as wide as the limb there (read off the field), so a
  // turning piece keeps covering the joint the way the round end of a cut-out does
  const joints = new Map()
  for (const l of g.limbs) for (let i = 1; i < l.length; i++) joints.set(l[i][1].join(), l[i][1])
  const caps = units.map((u) => u.segs.flatMap(([, a, b]) => [a, b]).filter((p) => joints.has(p.join())).map((p) => [p, -g.sdf(p[0], p[1]) * 1.02]))
  return units.map((u, k) => ({
    region: (x, y) => {
      let other = 1e9
      for (let j = 0; j < units.length; j++) if (j !== k) other = Math.min(other, dist(j, x, y))
      let r = dist(k, x, y) - other
      if (mode === 'rigid') for (const [p, rad] of caps[k]) r = Math.min(r, Math.hypot(x - p[0], y - p[1]) - rad)
      return r
    },
    bind: mode === 'rigid' ? rig.rigid(u.segs[0][0]) : rig.along([...u.segs.map(([, a]) => W(a)), W(u.segs[u.segs.length - 1][2])], u.segs.map(([n]) => n))
  }))
}

// paint one soft shape: flat base, then the cel shadow, the warm light bounced from the ground into the shadow, the
// highlight, then the rim. The light is worked out once on the whole group, so the pieces agree at rest.
// mode 'fourier' smooths every loop to K harmonics first.
function paintGroup(k, g, pieces, o) {
  const step = o.step ?? 4
  const t0 = performance.now()
  const s = sample(g.sdf, g.box, step)
  const h = heightOf(s, o.R ?? 46)
  const lit = lightOf(h, o.L)
  const up = lightOf(h, o.Lb)
  const S = 260
  const shape = (l) => (o.mode === 'fourier' ? fourier(l, o.K) : l)
  const whole = contours(s).filter((l) => Math.abs(area(l)) > (o.min ?? 140))
  const P = o.paint
  for (const pc of pieces) {
    const r = pc.region ? sample(pc.region, g.box, step) : null
    const gs = r ? [s, lit, up, r] : [s, lit, up]
    const cut = (f) => contours(mapField(gs, (d, l, b, rr) => f(rr == null ? d : Math.max(d, rr), l, b))).filter((l) => Math.abs(area(l)) > (o.min ?? 140)).map(shape)
    const outline = cut((d) => d)
    const shadow = cut((d, l) => Math.max(d + 2, (l - o.t1) * S))
    const bounce = cut((d, l, b) => Math.max(d + 6, (l - o.t1) * S, (o.tb - b) * S))
    const hi = cut((d, l) => Math.max(d + 4, (o.t2 - l) * S))
    o.stats.loops += outline.length + shadow.length + bounce.length + hi.length
    const paint = () => {
      for (const l of outline) fill(k, l, { color: P.base, w: 20, angle: 70 })
      for (const l of shadow) fill(k, l, { color: P.shadow, w: 14, angle: 60 })
      for (const l of bounce) fill(k, l, { color: P.bounce, w: 10, angle: 60 })
      for (const l of hi) fill(k, l, { color: P.hi, w: 10, angle: 70 })
      // the rim runs on the true outline only, never along a cut
      for (const l of whole) rim(k, shape(l), { light: [o.L[0], o.L[1]], w: 16, p: 0.75, reach: 0.35, colors: [C.tangerine, C.marigold], tool: 'gouache', keep: pc.region ? (x, y) => pc.region(x, y) < 0 : null })
    }
    if (pc.bind) k.bind(pc.bind, paint)
    else paint()
  }
  o.stats.fieldMs += performance.now() - t0
}

export const SKIN = { base: '#94583A', shadow: '#5A2F2C', bounce: '#86452E', hi: '#B9774C' }

// o.mode 'sdf' | 'fourier' (o.K), o.rig 'rigid' | 'soft' | undefined. Returns stats, and the rig when there is one.
export function chief(k, x, y, s, o = {}) {
  const stats = { fieldMs: 0, loops: 0 }
  const opts = { L: [-0.6, -0.7, 0.55], Lb: [0.35, 1, 0.15], t1: 0.5, t2: 0.93, tb: 0.35, paint: SKIN, stats, mode: o.mode, K: o.K }
  const R = rng('chief')
  const { rig, W } = o.rig ? chiefRig(x, y, s) : {}
  const on = (bone, fn) => (rig ? k.bind(rig.rigid(bone), fn) : fn())
  k.at({ x, y, s }, () => {
    const { groups } = chiefShapes()
    for (const g of groups) {
      if (g.name === 'staff') {
        on('handR', () => k.gouache([[160, -1010], [158, -520], [152, -20]], { color: C.bark, w: 18, p: 0.95, hand: 0.2 }))
        continue
      }
      paintGroup(k, g, piecesOf(g, o.rig, rig, W), opts)
      if (g.name !== 'torso') continue
      on('hips', () => {
        // skirt of flax over the hips, a woven band on top
        const hem = []
        for (let i = 0; i <= 12; i++) hem.push([120 - i * 20, -318 + (i % 2) * 16 + R() * 6])
        fill(k, [[-96, -500], [98, -508], ...hem, [-122, -322]], { color: '#3A2420', w: 16, angle: 88 })
        for (let i = 0; i < 18; i++) {
          const u = -0.92 + (i / 17) * 1.84
          k.gouache([[u * 96, -496], [u * 108 + 3, -410], [u * 118, -320]], { color: i % 3 ? '#5B2A2E' : '#22181A', w: 7, p: 0.85, hand: 0.6 })
        }
        k.gouache([[-98, -500], [0, -496], [100, -508]], { color: '#6B4A32', w: 22, p: 0.95, hand: 0.2 })
      })
      on('chest', () => {
        // cloak of white feathers around the shoulders, a necklace of teeth
        for (let i = 0; i < 26; i++) {
          const a = -1 + (i / 25) * 2
          const top = [a * 118, -748 + Math.abs(a) * 22 - (1 - a * a) * 10]
          k.gouache([top, [a * 124 + (R() - 0.5) * 6, top[1] + 46 + R() * 20]], { color: i % 4 ? C.ivory : '#E2D7BF', w: 15, p: 0.95, hand: 0.5 })
        }
        for (let i = 0; i < 7; i++) {
          const a = Math.PI * (0.28 + (i / 6) * 0.44)
          const cx = Math.cos(a) * 34
          const cy = -770 + Math.sin(a) * 30
          k.gouache([[cx, cy], [cx * 1.12, cy + 16]], { color: C.ivory, w: 6, p: 0.95, hand: 0 })
        }
      })
      on('head', () => {
        // hair: a cap, a knot and two feathers
        fill(k, [[-52, -868], [-48, -904], [-20, -924], [20, -924], [50, -902], [54, -868], [38, -890], [0, -898], [-38, -892]], { color: '#1E1715', w: 10, angle: 10 })
        fill(k, [[-18, -930], [-4, -952], [18, -950], [24, -928], [4, -918]], { color: '#1E1715', w: 8 })
        k.gouache([[0, -950], [-14, -1010], [-2, -1070]], { color: C.scarlet, w: 14, p: 0.95, hand: 0.4 })
        k.gouache([[10, -950], [24, -1000], [40, -1040]], { color: C.tangerine, w: 10, p: 0.95, hand: 0.4 })
        // face: brows down toward the nose, almond eyes looking left, a nose with its shadow side, a firm mouth
        for (const sx of [-1, 1]) {
          k.gouache([[sx * 36, -884], [sx * 22, -880], [sx * 8, -874]], { color: '#1E1715', w: 6, p: 0.95, hand: 0 })
          const ex = sx * 21
          fill(k, [[ex - 11, -862], [ex - 2, -868], [ex + 10, -864], [ex + 2, -857]], { color: '#EFE6D6', w: 3, edge: 3 })
          k.dot(ex - 3, -862, 3.2, { tool: 'wax', color: '#1E1715' })
        }
        k.gouache([[4, -866], [8, -842], [2, -830]], { color: SKIN.shadow, w: 5, p: 0.8, hand: 0 })
        k.gouache([[-8, -828], [0, -826], [8, -829]], { color: SKIN.shadow, w: 4, p: 0.9, hand: 0 })
        k.gouache([[-16, -808], [0, -806], [18, -810]], { color: '#4A2423', w: 4, p: 0.95, hand: 0 })
      })
    }
  })
  return { ...stats, rig }
}
