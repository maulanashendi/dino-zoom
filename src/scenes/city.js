import { C } from '../kit/palette.js'
import { rng, TAU } from '../engine/rng.js'
import { ellipse, arc, rect } from '../engine/geom.js'
import { lay, bands, streak, spiral, contour } from '../kit/paint.js'
import { bush } from '../kit/plants.js'
import { coat, tint } from '../kit/beast.js'
import { dragonfly } from '../kit/bugs.js'
import { walker } from '../kit/city-walker.js'

const CLOCK = [0, -40]
const CR = 114
const R0 = rng('city-hole')
const hole = ellipse(CLOCK[0], CLOCK[1], CR, CR, 44).map((p, i) => {
  const k = 1 + 0.01 * Math.sin(i * 1.9) + 0.006 * (R0() - 0.5)
  return [CLOCK[0] + (p[0] - CLOCK[0]) * k, CLOCK[1] + (p[1] - CLOCK[1]) * k]
})
const WALK = 250

function sky(S) {
  const k = S.layer('sky', { rho: 0.3 })
  bands(k, -900, 900, [
    { y0: -800, y1: -560, color: C.dusk, w: 60, p: 0.75 },
    { y0: -560, y1: -400, color: C.sky, w: 54, p: 0.8 },
    { y0: -400, y1: -260, color: C.mist, w: 48, p: 0.85 },
    { y0: -260, y1: -140, color: C.peach, w: 44, p: 0.85 },
    { y0: -140, y1: -40, color: C.rose, w: 40, p: 0.7 },
    { y0: -40, y1: 120, color: C.butter, w: 40, p: 0.85 }
  ])
  bands(k, -900, 900, [
    { y0: -470, y1: -330, color: C.mist, w: 30, p: 0.45, len: 260 },
    { y0: -200, y1: -90, color: C.rose, w: 28, p: 0.4, len: 240 },
    { y0: -60, y1: 60, color: C.peach, w: 26, p: 0.5, len: 220 }
  ])
  const R = rng('city-sky')
  for (const [x, y, len, under] of [[-420, -330, 230, C.rose], [360, -380, 200, C.peach], [-180, -470, 170, C.mist], [520, -230, 150, C.rose], [-600, -200, 160, C.peach], [160, -560, 260, C.sky], [-520, -620, 300, C.sky]]) streak(k, x, y, len, { color: C.ivory, under, n: 4 + Math.floor(R() * 3), h: 7 + R() * 3, p: 0.8 })
}

function skyline(S) {
  const k = S.layer('skyline', { rho: 0.55 })
  const R = rng('city-skyline')
  let x = -900
  while (x < 900) {
    const w = 60 + R() * 110
    const top = -70 - R() * 150 - (Math.abs(x) < 300 ? 30 : 0)
    const c = R() < 0.5 ? C.sky : C.mist
    lay(k, [[x, top], [x + w, top], [x + w, 160], [x, 160]], [c, C.dusk], { w: 26, p: 0.7, ps: [0.7, 0.18], angle: 8, turn: 14, cover: [1, 0.5] })
    if (R() < 0.35) k.wax([[x + w * 0.5, top], [x + w * 0.5, top - 40 - R() * 50]], { color: C.dusk, w: 6, p: 0.7, hand: 0.2 })
    if (R() < 0.3) lay(k, arc(x + w / 2, top, w * 0.32, Math.PI, TAU, 10, w * 0.28), [c], { w: 14, p: 0.7 })
    for (let wy = top + 22; wy < 120; wy += 26) for (let wx = x + 12; wx < x + w - 10; wx += 20) if (R() < 0.18) k.wax([[wx, wy], [wx + 7, wy]], { color: C.butter, w: 6, p: 0.55, hand: 0 })
    x += w + 6 + R() * 20
  }
  contour(k, [[-900, 40], [-400, 36], [0, 44], [400, 38], [900, 42]], { ink: 'light', p: 0.4, run: 8, gap: 12 })
}

function tower(S) {
  const k = S.layer('tower', { rho: 1 })
  const R = rng('city-tower')
  const body = [[-140, -176], [140, -176], [148, 270], [-148, 270]]
  lay(k, body, [C.sand, C.clay, C.stone], { w: 30, p: 0.85, ps: [0.95, 0.35, 0.3], angle: 84 })
  lay(k, [[56, -176], [140, -176], [148, 270], [64, 270]], [C.stone, C.dusk], { w: 22, p: 0.55, ps: [0.6, 0.25], angle: 70 })
  k.scribble([[-164, -196], [164, -196], [164, -172], [-164, -172]], { color: C.ivory, w: 14, p: 1, angle: 4, register: 0 })
  k.scribble([[-168, -212], [168, -212], [164, -196], [-164, -196]], { color: C.stone, w: 12, p: 0.9, angle: 4, register: 0 })
  const roof = [[-160, -212], [0, -274], [160, -212]]
  lay(k, roof, [C.teal, C.lagoon], { w: 22, p: 0.9, ps: [0.95, 0.4], angle: 60 })
  lay(k, [[0, -274], [160, -212], [40, -212]], [C.pine], { w: 16, p: 0.55, angle: 30 })
  k.wax([[0, -274], [0, -292]], { color: C.bark, w: 6, p: 1, hand: 0.1 })
  k.pen([[-160, -212], [0, -274], [160, -212]], { ink: 'blue', p: 0.6 })
  for (let y = 100; y < 260; y += 34) {
    const off = (Math.round((y + 220) / 34) % 2) * 26
    for (let x = -140 + off; x < 140; x += 52) if (R() < 0.35) k.pen([[x, y], [x + 30 + R() * 14, y + (R() - 0.5) * 2]], { ink: 'light', w: 2.2, p: 0.4, hand: 0.6 })
  }
  for (const wx of [-96, 96]) {
    const win = [[wx - 16, 190], [wx - 16, 140], ...arc(wx, 140, 16, Math.PI, TAU, 8), [wx + 16, 190]]
    coat(k, win, { color: C.navy, w: 7, angle: 80 })
    tint(k, [[wx - 12, 186], [wx - 12, 146], [wx, 136], [wx, 186]], C.butter, { w: 6, p: 0.55 })
    k.pen(win, { ink: 'blue', p: 0.6, closed: true })
  }
  const door = [[-44, 214], [-44, 140], ...arc(0, 140, 44, Math.PI, TAU, 10), [44, 214]]
  coat(k, door, { color: C.bark, w: 10, angle: 86 })
  tint(k, door, C.umber, { w: 7, p: 0.5, angle: 20 })
  k.pen(door, { ink: 'blue', p: 0.62 })
  k.pen([[0, 98], [0, 214]], { ink: 'blue', p: 0.45, w: 2.4 })
  contour(k, [[-140, -176], [-145, 40], [-148, 270]], { p: 0.55 })
  contour(k, [[140, -176], [145, 40], [148, 270]], { p: 0.65 })
  k.hatch([[96, 90], [140, 90], [146, 210], [102, 210]], { angle: 64, gap: 8, p: 0.3, w: 2.1, ink: 'blue', len: 24, coverage: 0.6 })
}

function clockFace(S) {
  const k = S.layer('face', { rho: 1, veil: true, undraw: [0.16, 0.58] })
  const R = rng('city-face')
  k.wax(spiral(CLOCK[0], CLOCK[1], CR + 2, 5.2, { inward: true, core: 0.05, start: R() * 6 }), { color: C.butter, w: 34, p: 1.1, hand: 1.3, boil: 0.18 })
  k.wax(spiral(CLOCK[0], CLOCK[1], CR - 10, 3.6, { inward: true, core: 0.1, start: R() * 6, dir: -1 }), { color: C.ivory, w: 26, p: 0.8, hand: 1.4, boil: 0.18 })
  k.wax(arc(CLOCK[0], CLOCK[1], CR - 18, 0, TAU, 40), { color: C.marigold, w: 10, p: 0.85, hand: 0.8 })
  k.wax(spiral(CLOCK[0] - 26, CLOCK[1] - 30, CR * 0.4, 2, { inward: true, core: 0.12, start: R() * 6 }), { color: C.ivory, w: 16, p: 0.7, hand: 1.2 })
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU - Math.PI / 2
    const r0 = CR - 34
    const r1 = CR - (i % 3 === 0 ? 14 : 22)
    k.wax([[CLOCK[0] + Math.cos(a) * r0, CLOCK[1] + Math.sin(a) * r0], [CLOCK[0] + Math.cos(a) * r1, CLOCK[1] + Math.sin(a) * r1]], { color: i % 3 === 0 ? C.tangerine : C.umber, w: i % 3 === 0 ? 10 : 6, p: 1.05, hand: 0.2 })
  }
  const hands = S.puppet('hands', {
    rho: 1,
    veil: true,
    undraw: [0.12, 0.4],
    animate: (t, rig) => {
      rig.set('minute', { rot: t * 0.16 })
      rig.set('hour', { rot: 2.1 + t * 0.014 })
    }
  })
  const { ink: h, rig } = hands
  rig.get('root').at = CLOCK
  rig.bone('minute', { at: CLOCK })
  rig.bone('hour', { at: CLOCK })
  h.bind(rig.rigid('minute'), () => {
    h.wax([[CLOCK[0], CLOCK[1] + 12], [CLOCK[0], CLOCK[1] - CR + 26]], { color: C.navy, w: 7, p: 1.1, hand: 0.15 })
    h.pen([[CLOCK[0], CLOCK[1] + 12], [CLOCK[0], CLOCK[1] - CR + 26]], { ink: 'night', w: 2.6, p: 0.8, hand: 0.15 })
  })
  h.bind(rig.rigid('hour'), () => {
    h.wax([[CLOCK[0], CLOCK[1] + 8], [CLOCK[0], CLOCK[1] - CR * 0.5]], { color: C.navy, w: 11, p: 1.1, hand: 0.15 })
  })
  h.dot(CLOCK[0], CLOCK[1], 7, { tool: 'wax', color: C.tangerine })
  const rim = S.layer('clockrim', { rho: 1 })
  rim.ellipse(CLOCK[0], CLOCK[1], CR + 8, CR + 8, { tool: 'wax', color: C.bark, w: 16, p: 1, n: 44 })
  rim.ellipse(CLOCK[0], CLOCK[1], CR + 4, CR + 4, { tool: 'wax', color: C.tangerine, w: 6, p: 0.9, n: 44 })
  rim.ellipse(CLOCK[0], CLOCK[1], CR + 2, CR + 2, { ink: 'blue', p: 0.6, n: 44 })
  rim.ellipse(CLOCK[0], CLOCK[1], CR + 15, CR + 15, { ink: 'light', p: 0.5, n: 44 })
}

function house(k, x0, x1, top, o) {
  const R = rng('city-house', x0, top)
  const base = 214
  const face = [[x0, top], [x1, top], [x1, base], [x0, base]]
  lay(k, face, o.colors, { w: 26, p: 0.85, ps: o.ps ?? [0.95, 0.35, 0.25], angle: 84 })
  const lit = o.side < 0
  const edge = lit ? [[x1 - (x1 - x0) * 0.22, top], [x1, top], [x1, base], [x1 - (x1 - x0) * 0.22, base]] : [[x0, top], [x0 + (x1 - x0) * 0.22, top], [x0 + (x1 - x0) * 0.22, base], [x0, base]]
  lay(k, edge, [C.dusk], { w: 18, p: 0.35, angle: 70 })
  k.scribble([[x0 - 8, top - 18], [x1 + 8, top - 18], [x1 + 8, top + 2], [x0 - 8, top + 2]], { color: o.trim, w: 12, p: 1, angle: 4, register: 0 })
  const floors = Math.max(1, Math.floor((86 - top) / 70))
  const cols = Math.max(2, Math.round((x1 - x0) / 74))
  const ww = (x1 - x0) / cols
  for (let f = 0; f < floors; f++) {
    const wy = top + 26 + f * 70
    for (let c = 0; c < cols; c++) {
      const cx = x0 + ww * (c + 0.5)
      const win = rect(cx - ww * 0.2, wy, ww * 0.4, 40)
      const on = R() < 0.45
      coat(k, win, { color: on ? C.butter : C.navy, w: 6, angle: 80 })
      if (on) tint(k, win, C.marigold, { w: 5, p: 0.4, coverage: 0.6 })
      else tint(k, win, C.dusk, { w: 5, p: 0.6 })
      k.wax([[cx - ww * 0.28, wy + 45], [cx + ww * 0.28, wy + 45]], { color: C.ivory, w: 7, p: 1, hand: 0.2 })
      for (const sx of [-1, 1]) k.scribble(rect(cx + sx * ww * 0.28 - 5, wy, 10, 40), { color: o.shutter, w: 5, p: 0.95, angle: 90, register: 0 })
      k.pen(win, { ink: 'blue', w: 2.2, p: 0.5, closed: true })
      if (R() < 0.3) bush(k, cx, wy + 45, 11, { colors: [C.leaf, C.deep] })
    }
  }
  const n = Math.max(4, Math.round((x1 - x0) / 26))
  for (let i = 0; i < n; i++) {
    const a = x0 + 8 + ((x1 - x0 - 16) * i) / n
    const b = x0 + 8 + ((x1 - x0 - 16) * (i + 1)) / n
    k.scribble([[a, 96], [b, 96], [b + 6, 126], [a - 2, 126]], { color: i % 2 ? C.ivory : o.awning, w: 9, p: 1, angle: 80, register: 0 })
  }
  k.pen([[x0 - 4, 127], [(x0 + x1) / 2, 129], [x1 + 4, 127]], { ink: 'blue', p: 0.55 })
  const shop = [[x0 + 14, 134], [x1 - 14, 134], [x1 - 14, base], [x0 + 14, base]]
  coat(k, shop, { color: C.navy, w: 10, angle: 80 })
  tint(k, [[x0 + 14, 170], [x1 - 14, 170], [x1 - 14, base], [x0 + 14, base]], C.butter, { w: 8, p: 0.5, angle: 10, coverage: 0.8 })
  tint(k, shop, C.dusk, { w: 7, p: 0.4, angle: 70, coverage: 0.6 })
  for (let i = 0; i < 3; i++) k.dot(x0 + 30 + R() * (x1 - x0 - 60), 186 + R() * 14, 5 + R() * 4, { tool: 'wax', color: R.pick([C.rose, C.tangerine, C.leaf, C.ivory]) })
  for (let x = x0 + 14 + (x1 - x0 - 28) / 3; x < x1 - 20; x += (x1 - x0 - 28) / 3) k.pen([[x, 134], [x, base]], { ink: 'blue', w: 2.2, p: 0.5 })
  contour(k, [[o.side < 0 ? x0 : x1, top], [o.side < 0 ? x0 : x1, base]], { p: 0.55, run: 10 })
}

function street(S) {
  const k = S.layer('houses', { rho: 1.08 })
  house(k, -760, -560, -60, { colors: [C.rose, C.peach, C.clay], trim: C.ivory, shutter: C.teal, awning: C.teal, side: -1 })
  house(k, -556, -380, -110, { colors: [C.sand, C.butter, C.clay], trim: C.ivory, shutter: C.dusk, awning: C.rose, side: -1 })
  house(k, -376, -180, -36, { colors: [C.lagoon, C.mist, C.teal], trim: C.ivory, shutter: C.pine, awning: C.tangerine, side: -1 })
  house(k, 180, 376, -50, { colors: [C.peach, C.rose, C.clay], trim: C.ivory, shutter: C.teal, awning: C.teal, side: 1 })
  house(k, 380, 570, -120, { colors: [C.mist, C.sky, C.dusk], trim: C.ivory, shutter: C.navy, awning: C.rose, side: 1 })
  house(k, 574, 780, -70, { colors: [C.sand, C.clay, C.umber], trim: C.ivory, shutter: C.pine, awning: C.teal, side: 1 })
  const g = S.layer('ground', { rho: 1.14 })
  lay(g, [[-900, 214], [900, 214], [900, 290], [-900, 290]], [C.stone, C.sand, C.ash], { w: 22, p: 0.85, ps: [0.9, 0.45, 0.3], angle: 6 })
  for (let x = -880; x < 900; x += 54) g.pen([[x, 216], [x - 6, 288]], { ink: 'light', w: 2.2, p: 0.35, hand: 0.6 })
  g.scribble([[-900, 286], [900, 286], [900, 302], [-900, 302]], { color: C.ivory, w: 10, p: 1, angle: 2, register: 0 })
  contour(g, [[-900, 288], [0, 290], [900, 287]], { p: 0.6, run: 18 })
  lay(g, [[-900, 302], [900, 302], [900, 800], [-900, 800]], [C.slate, C.ash, C.dusk], { w: 40, p: 0.85, ps: [0.9, 0.4, 0.3], angle: 4 })
  const R = rng('city-road')
  for (let x = -880; x < 900; x += 150) g.wax([[x, 452], [x + 84, 450]], { color: C.ivory, w: 12, p: 0.9, hand: 0.3 })
  for (let i = 0; i < 70; i++) {
    const x = -880 + R() * 1760
    const y = 320 + R() * 440
    g.pen([[x, y], [x + 10 + R() * 14, y + (R() - 0.5) * 3]], { ink: 'light', w: 2.2, p: 0.3, hand: 0.6 })
  }
  for (let i = 0; i < 7; i++) {
    const y = 330 + i * 52
    g.scribble([[160 + i * 6, y], [330 + i * 8, y], [336 + i * 8, y + 26], [164 + i * 6, y + 26]], { color: C.ivory, w: 12, p: 1, angle: 4, register: 0 })
  }
  const puddle = ellipse(-150, 470, 140, 30, 24)
  coat(g, puddle, { color: C.dusk, w: 12, angle: 4 })
  tint(g, ellipse(-150, 466, 112, 20, 20), C.peach, { w: 9, p: 0.6, angle: 2 })
  tint(g, ellipse(-130, 462, 46, 9, 14), C.butter, { w: 7, p: 0.8, angle: 2 })
  g.pen(arc(-150, 470, 140, 0.2, Math.PI - 0.2, 14, 30), { ink: 'blue', p: 0.5 })
  for (const x of [-520, -130, 260, 640]) g.hatch(ellipse(x, 296, 70, 9, 14), { angle: 10, gap: 5, p: 0.35, w: 2.1, ink: 'blue', len: 40 })
  return g
}

function lamp(k, x, top, base) {
  k.wax([[x, base], [x, top]], { color: C.navy, w: 9, p: 1.1, hand: 0.15 })
  k.pen([[x + 4, base], [x + 4, top]], { ink: 'night', w: 2.4, p: 0.6, hand: 0.2 })
  k.wax([[x, top], [x + 24, top - 18], [x + 46, top - 10]], { color: C.navy, w: 7, p: 1.1, hand: 0.2 })
  const shade = [[x + 30, top - 14], [x + 62, top - 14], [x + 56, top + 8], [x + 36, top + 8]]
  coat(k, shade, { color: C.butter, w: 7, angle: 80 })
  tint(k, shade, C.marigold, { w: 5, p: 0.6 })
  k.pen(shade, { ink: 'blue', p: 0.6, closed: true })
}

function front(S) {
  const k = S.layer('front', { rho: 1.45 })
  lamp(k, -470, 40, 330)
  lamp(k, 430, 60, 330)
  for (const [x, y] of [[-640, 330], [600, 334]]) {
    const pot = [[x - 46, y - 40], [x + 46, y - 40], [x + 36, y + 30], [x - 36, y + 30]]
    coat(k, pot, { color: C.clay, w: 12, angle: 80 })
    tint(k, pot, C.umber, { w: 10, p: 0.5, angle: 30 })
    k.pen(pot, { ink: 'blue', p: 0.6, closed: true })
    bush(k, x, y - 44, 52, { colors: [C.leaf, C.deep, C.pine], flowers: C.rose })
  }
}

export default {
  id: 'city',
  ma: 0,
  ratio: 6,
  center: [0, 0],
  alt: 'Evening in an old town. The sun is low behind the rooftops, the shop windows are lit, and a man with a satchel walks home along the pavement under the big clock of the town tower.',
  portal: { at: CLOCK, hole },
  build(S) {
    sky(S)
    skyline(S)
    tower(S)
    S.portal()
    clockFace(S)
    street(S)
    const man = walker(S, 'walker', { s: 0.135, rho: 1.2, x: -340, y: WALK + 6, speed: 34, period: 1.1 })
    const fly = dragonfly(S, 'dragonfly', { rho: 1.2, s: 0.6, center: [-300, 70], rx: 50, ry: 16, period: 9 })
    S.tick((t) => {
      man.walk(t)
      fly.fly(t)
    })
    front(S)
  }
}
