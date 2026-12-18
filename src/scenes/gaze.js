import { C } from '../kit/palette.js'
import { rng, TAU, lerp, clamp, smooth } from '../engine/rng.js'
import { ellipse, arc, blob, dense } from '../engine/geom.js'
import { lay, glow, contour } from '../kit/paint.js'
import { coat, tint, blinkAt } from '../kit/beast.js'
import { blossom } from '../kit/garden.js'
import { dragonfly } from '../kit/bugs.js'
import { SKIN, lids, eyeWhite, iris, pupil, catchlight, lashLine, eyelid, brow, nose, mouth, freckles, headShape, headArc, crescent, ear, lock, hairLocks } from '../kit/human.js'

const EL = [-122, -26]
const ER = [138, -26]
const HW = 98
const HH = 66
const IR = 60
const PR = 32
const LL = lids(EL[0], EL[1], HW, HH, { side: -1, lift: 0.08 })
const LR = lids(ER[0], ER[1], HW, HH, { side: 1, lift: 0.08 })
const HEAD = [8, 40, 336, 410]
const HO = { chin: 0.42, cheek: 0.05 }
const MOUTH = [10, 200]
const CLIP = [318, -300]
const HAIR = '#3A2A20'
const R0 = rng('gaze-hole')
const hole = ellipse(EL[0], EL[1], PR, PR, 40).map((p, i) => {
  const k = 1 + 0.01 * Math.sin(i * 1.9) + 0.006 * (R0() - 0.5)
  return [EL[0] + (p[0] - EL[0]) * k, EL[1] + (p[1] - EL[1]) * k]
})
const fringeY = (x) => -196 + 18 * Math.sin(x * 0.021 + 0.6) + 10 * Math.sin(x * 0.057)

function sky(S) {
  const k = S.layer('sky', { rho: 0.3 })
  lay(k, [[-900, -900], [900, -900], [900, 900], [-900, 900]], [C.sky, C.mist, C.butter], { w: 60, p: 0.7, angle: 14, cover: [1, 0.8, 0.4] })
  glow(k, -560, -600, [{ r: 60, color: C.butter }, { r: 300, color: C.ivory }, { r: 700, color: C.mist }], { p: 0.6, r1: 900 })
  const g = S.layer('hedge', { rho: 0.55 })
  const hedge = [[-900, 120], [-600, 40], [-420, 90], [-200, 30], [0, 70], [260, 20], [520, 80], [900, 30], [900, 900], [-900, 900]]
  lay(g, hedge, [C.leaf, C.deep, C.moss], { w: 46, p: 0.75, angle: -20 })
  const R = rng('gaze-hedge')
  for (let i = 0; i < 26; i++) blossom(g, -860 + i * 68 + R() * 30, 60 + R() * 60, 14 + R() * 8, {})
  const b = S.layer('bough', { rho: 0.7 })
  const bough = dense([[-900, -520], [-700, -470], [-560, -500], [-470, -600], [-430, -760]], false, 20)
  b.wax(bough, { color: C.bark, w: 26, p: 1 })
  b.wax(bough.map(([x, y]) => [x + 3, y - 8]), { color: C.umber, w: 12, p: 0.8 })
  contour(b, bough.map(([x, y]) => [x, y + 12]), { ink: 'sepia', w: 2.4, p: 0.6 })
  const Rb = rng('gaze-bough')
  for (let i = 0; i < 12; i++) {
    const p = bough[Math.floor(Rb() * bough.length)]
    blossom(b, p[0] + (Rb() - 0.5) * 70, p[1] + (Rb() - 0.5) * 60, 18 + Rb() * 10, {})
  }
}

function body(S) {
  const k = S.layer('body', { rho: 0.96 })
  const sweater = [[-900, 560], [-520, 470], [-200, 430], [0, 470], [200, 430], [520, 470], [900, 560], [900, 900], [-900, 900]]
  lay(k, sweater, [C.marigold, C.butter, C.tangerine], { w: 44, p: 0.85, angle: 70, cover: [1, 0.6, 0.3] })
  k.hatch([[200, 600], [600, 520], [900, 600], [900, 900], [300, 900]], { angle: 60, gap: 7, p: 0.4, w: 2.2, ink: 'sepia', len: 40 })
  const neck = [[-120, 340], [130, 340], [150, 500], [10, 540], [-130, 500]]
  coat(k, neck, { color: SKIN.base, w: 18, angle: 80 })
  tint(k, [[-120, 360], [140, 360], [140, 460], [-120, 460]], SKIN.shade, { w: 14, p: 0.7, angle: 0 })
  const collar = arc(10, 440, 210, 0.1, Math.PI - 0.1, 16, 110)
  k.wax(collar, { color: C.ivory, w: 26, p: 1 })
  k.pen(collar.map(([x, y]) => [x, y + 13]), { ink: 'blue', w: 2.4, p: 0.6 })
}

function hairBack(S) {
  const k = S.layer('hairback', { rho: 0.98 })
  const mass = blob(8, -60, 460, 480, rng('gaze-hairback'), { n: 16, wob: 0.05 })
  lay(k, mass.map(([x, y]) => [x, Math.min(y, 250)]), [HAIR, C.bark], { w: 44, p: 1, angle: 75 })
}

function face(S) {
  const { ink: k, rig } = S.puppet('face', { rho: 1 })
  const sh = headShape(HEAD[0], HEAD[1], HEAD[2], HEAD[3], HO)
  coat(k, sh, { color: SKIN.base, w: 34, angle: 70 })
  coat(k, sh, { color: SKIN.base, w: 30, angle: 12, p: 0.9 })
  tint(k, crescent(HEAD[0], HEAD[1], HEAD[2], HEAD[3], 1, 130, HO), SKIN.shade, { w: 26, p: 0.34, angle: 96, register: 0 })
  tint(k, crescent(HEAD[0], HEAD[1], HEAD[2], HEAD[3], 1, 56, { ...HO, from: 0.6, to: 1.25 }), SKIN.deep, { w: 18, p: 0.24, angle: 96, register: 0 })
  tint(k, headShape(HEAD[0], 150, 230, 230, HO).map(([x, y]) => [x, Math.max(y, 260)]), SKIN.shade, { w: 22, p: 0.22, angle: 10, register: 0 })
  tint(k, ellipse(-170, -40, 120, 150, 20, -0.2), SKIN.light, { w: 30, p: 0.2, angle: 70, register: 0 })
  ear(k, HEAD[0] - HEAD[2] + 6, 60, 110, -1)
  ear(k, HEAD[0] + HEAD[2] - 6, 60, 110, 1)
  for (const [x, y] of [[-196, 104], [218, 104]]) tint(k, ellipse(x, y, 58, 32, 14), SKIN.blush, { w: 12, p: 0.22, angle: 20 })
  tint(k, ellipse(EL[0], EL[1] - 50, HW * 0.9, 26, 14), SKIN.shade, { w: 12, p: 0.3, angle: 0 })
  tint(k, ellipse(ER[0], ER[1] - 50, HW * 0.9, 26, 14), SKIN.shade, { w: 12, p: 0.36, angle: 0 })
  eyeWhite(k, LL)
  eyeWhite(k, LR)
  iris(k, LL, { r: IR })
  iris(k, LR, { r: IR })
  pupil(k, ER[0], ER[1], PR)
  sunspot(k, ER[0], ER[1], PR)
  catchlight(k, ER[0], ER[1], PR)
  nose(k, 12, 100, 62)
  freckles(k, EL[0] + 4, EL[1] + 104, 1.2)
  freckles(k, ER[0] - 4, ER[1] + 104, 1.2, { flip: true })
  contour(k, headArc(HEAD[0], HEAD[1], HEAD[2], HEAD[3], 0.55, Math.PI - 0.55, HO), { ink: 'sepia', w: 2.6, p: 0.55, run: 10, gap: 3 })
  const browL = brow(k, rig, 'browL', [EL[0] + 4, EL[1] - 112], 150, { side: -1, w: 12, color: C.bark })
  const browR = brow(k, rig, 'browR', [ER[0] - 4, ER[1] - 112], 150, { side: 1, w: 12, color: C.bark })
  const say = mouth(k, rig, MOUTH, 66)
  return { rig, browL, browR, say }
}

function sunspot(k, x, y, r) {
  const c = [x + r * 0.3, y + r * 0.34]
  k.pen([[c[0] - r * 0.34, c[1]], [c[0] + r * 0.34, c[1]]], { color: C.peach, w: 2, p: 0.8, body: 0.8, hand: 0.3 })
  coat(k, arc(c[0], c[1] - 1, r * 0.14, Math.PI, TAU, 8), { color: C.marigold, w: 3, angle: 0, inset: 0 })
}

function hair(S) {
  const k = S.layer('fringe', { rho: 1 })
  const R = rng('gaze-fringe')
  const cap = arc(8, -260, 470, Math.PI, TAU, 20, 520).concat([[478, -240], [-462, -240]])
  lay(k, cap, [HAIR, C.bark], { w: 44, p: 1, angle: 80 })
  const locks = []
  for (let i = 0; i < 14; i++) {
    const x = -420 + i * 64 + (R() - 0.5) * 16
    const root = [x * 0.8, -640 + Math.abs(x) * 0.25]
    const tip = [x + (x - 10) * 0.08 + (R() - 0.5) * 16, fringeY(x) + (R() - 0.5) * 12]
    locks.push(lock(root, tip, 110 + R() * 26, (R() - 0.5) * 30 + (x > 0 ? 12 : -12)))
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const root = [side * (300 + j * 26), -420 + j * 20]
      const tip = [side * (360 + j * 30 + R() * 16), 170 + j * 26 - R() * 40]
      locks.push(lock(root, tip, 130 - j * 10, side * (24 + R() * 20)))
    }
  }
  hairLocks(k, locks, { colors: [C.umber, C.bark, HAIR], sheen: C.sand, w: 14 })
  const edge = []
  for (let x = -440; x <= 450; x += 22) edge.push([x, fringeY(x) + (R() - 0.5) * 8])
  contour(k, edge, { ink: 'sepia', w: 2.6, p: 0.7, run: 4, gap: 2 })
  const shine = []
  for (let x = -330; x <= 330; x += 30) shine.push([x, -470 + Math.pow(x / 330, 2) * 70])
  for (let i = 0; i < shine.length - 2; i += 2) k.wax(shine.slice(i, i + 3).map(([x, y]) => [x + (R() - 0.5) * 8, y + (R() - 0.5) * 10]), { color: C.sand, w: 10, p: 0.5 + R() * 0.25 })
  k.at({ x: CLIP[0], y: CLIP[1] }, () => {
    for (const [dx, dy, r] of [[0, 0, 30], [44, 24, 24], [-30, 36, 20]]) blossom(k, dx, dy, r, {})
    for (const a of [2.4, 3.4]) {
      const tip = [Math.cos(a) * 70, Math.sin(a) * 60]
      const lf = lock([0, 0], tip, 34, 8)
      coat(k, lf.poly, { color: C.leaf, w: 8, angle: 30, inset: 0 })
      k.pen(lf.spine, { ink: 'blue', w: 2, p: 0.5 })
    }
  })
}

function eyes(S) {
  S.portal()
  const v = S.layer('pupil', { rho: 1, veil: true, undraw: [0.12, 0.46] })
  pupil(v, EL[0], EL[1], PR + 1)
  sunspot(v, EL[0], EL[1], PR)
  catchlight(v, EL[0], EL[1], PR)
  const rim = S.layer('iris', { rho: 1 })
  rim.ellipse(EL[0], EL[1], PR + 2, PR + 2, { color: '#2E1F1A', body: 0.95, p: 0.85, w: 2.6, n: 40 })
  const R = rng('gaze-irisrim')
  for (let i = 0; i < 52; i++) {
    const a = (i / 52) * TAU + R() * 0.05
    const r1 = PR + 6 + R() * 7
    const p0 = [EL[0] + Math.cos(a) * (PR + 1), EL[1] + Math.sin(a) * (PR + 1)]
    const p1 = [EL[0] + Math.cos(a + 0.04) * r1, EL[1] + Math.sin(a + 0.04) * r1]
    if (p1[1] < LL.top(p1[0]) + 2 || p1[1] > LL.bot(p1[0]) - 2) continue
    rim.pen([p0, p1], { color: i % 3 ? C.bark : C.marigold, w: 1.8, p: 0.7, body: 0.9 })
  }
  const { ink: k, rig } = S.puppet('lids', { rho: 1 })
  const blinkL = eyelid(k, rig, 'lidL', LL)
  const blinkR = eyelid(k, rig, 'lidR', LR)
  lashLine(k, LL, { side: -1 })
  lashLine(k, LR, { side: 1 })
  return (b) => {
    blinkL(b)
    blinkR(b)
  }
}

function shell(S) {
  const k = S.layer('shell', { rho: 1.35 })
  const R = rng('gaze-shell')
  const edge = []
  const base = (x) => 300 - 330 * Math.pow(Math.abs(x / 980), 1.6)
  const corners = []
  let x = -980
  while (x < 980) {
    corners.push([x, base(x) + (R() - 0.5) * 50 - (R() < 0.3 ? 40 : 0)])
    x += 70 + R() * 110
  }
  corners.push([980, base(980)])
  for (let i = 0; i < corners.length - 1; i++) {
    const [a, b] = [corners[i], corners[i + 1]]
    for (let j = 0; j < 4; j++) edge.push([a[0] + ((b[0] - a[0]) * j) / 4, a[1] + ((b[1] - a[1]) * j) / 4])
  }
  edge.push(corners[corners.length - 1])
  const poly = edge.concat([[980, 1000], [-980, 1000]])
  coat(k, poly, { color: C.ivory, w: 36, angle: 20 })
  tint(k, poly.map(([x, y]) => [x, y + 40]), C.sand, { w: 30, p: 0.5, angle: -30 })
  tint(k, edge.map(([x, y]) => [x, y + 6]).concat(edge.slice().reverse().map(([x, y]) => [x, y + 60])), C.mist, { w: 18, p: 0.45, angle: 0 })
  for (let i = 0; i < 70; i++) {
    const x = (R() - 0.5) * 1900
    const y0 = 300 - 330 * Math.pow(Math.abs(x / 980), 1.6)
    k.dot(x, y0 + 70 + R() * 400, 2 + R() * 5, { color: i % 3 ? C.umber : C.bark, boil: 0.1 })
  }
  k.pen(edge, { ink: 'sepia', w: 2.6, p: 0.7, hand: 0.3 })
  k.pen(edge.map(([x, y]) => [x + 2, y + 10]), { ink: 'sepia', w: 1.8, p: 0.3, hand: 0.3 })
}

function petals(S) {
  S.live('petals', { rho: 1.15 }, (k, t) => {
    for (let i = 0; i < 9; i++) {
      const R = rng('petal', i)
      const sp = 0.03 + R() * 0.02
      const u = (t * sp + R()) % 1
      const x = lerp(-700, 760, u) + Math.sin(t * 0.9 + i) * 40
      const y = lerp(-620, 520, u) + Math.sin(t * 1.3 + i * 2) * 50
      const a = t * (0.8 + R()) + i
      const p = ellipse(x, y, 13, 7, 8, a)
      k.scribble(p, { color: i % 3 ? '#F6D2CC' : '#FFF6EE', w: 6, p: 0.9, seed: 40 + i, rows: 4 })
      k.pen([[x - Math.cos(a) * 12, y - Math.sin(a) * 12], [x + Math.cos(a) * 12, y + Math.sin(a) * 12]], { color: C.rose, w: 1.4, p: 0.5, seed: 80 + i })
    }
  })
}

export default {
  id: 'gaze',
  ma: 0,
  ratio: 22,
  center: [0, 0],
  alt: 'Seen from inside a cracked egg: a child bends over the robin\'s nest and looks straight in, wide brown eyes, three freckles under each, blossom in the hair. In the dark of one pupil there is a tiny rising sun.',
  portal: { at: EL, hole, open: { span: [0.14, 0.5], from: 0.1 } },
  build(S) {
    sky(S)
    body(S)
    hairBack(S)
    const f = face(S)
    hair(S)
    const fly = dragonfly(S, 'dragonfly', { rho: 1.08, s: 0.9, center: [330, -380], rx: 150, ry: 40, period: 13 })
    const blink = eyes(S)
    shell(S)
    petals(S)
    S.tick((t, env) => {
      const zf = env.f ?? 0
      const wide = smooth(0.02, 0.3, zf)
      const poke = env.poke && env.poke.age < 1.6 ? Math.sin(Math.PI * clamp(env.poke.age / 1.6)) : 0
      const b = zf > 0.08 ? 0 : Math.max(blinkAt(t, 4.6, 3), poke * 0.55)
      blink(b)
      const hum = 0.5 + 0.5 * Math.sin(t * 0.7)
      f.browL(6 + wide * 16 + poke * 6, 0.04 - poke * 0.06)
      f.browR(6 + wide * 16 + poke * 6 + hum * 3, 0.04)
      f.say(clamp(0.3 + hum * 0.15 + poke * 0.6 - wide * 0.35), clamp(wide * 0.7 + poke * 0.3))
      fly.fly(t)
    })
  }
}
