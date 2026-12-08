import { createRenderer } from './engine/gl.js'
import { Ink } from './engine/ink.js'
import { rng } from './engine/rng.js'
import { blob, dense, ellipse, move } from './engine/geom.js'
import { C } from './kit/palette.js'
import { tube, coat, tint, shrink } from './kit/beast.js'
import { lay, contour } from './kit/paint.js'
import { rim } from './kit/rim.js'
import { fill, strokes } from './kit/gouache.js'
import { chief, poseChief, poseClip, clipAt, RAISED } from './kit/figure.js'
import { human } from './kit/human.js'
import { Rig } from './engine/rig.js'
import hatchDef from './scenes/s01-hatch.js'
import cityDef from './scenes/city.js'
import { runBuild, layout, envOf } from './engine/stage.js'

const canvas = document.getElementById('c')
const R = createRenderer(canvas)
const params = new URLSearchParams(location.search)
const sheet = params.get('sheet') || 'a'

function sheetA(k) {
  const r = rng('lab')
  const cols = [C.scarlet, C.tangerine, C.marigold, C.leaf, C.deep, C.teal, C.sky, C.umber, C.rose, C.black]
  cols.forEach((c, i) => {
    const y = 60 + i * 52
    k.wax([[40, y], [200, y - 8], [380, y + 6]], { color: c, w: 10 + i * 6, p: 0.3 })
    k.wax([[420, y], [580, y + 8], [760, y - 6]], { color: c, w: 10 + i * 6, p: 0.6 })
    k.wax([[800, y], [960, y - 8], [1140, y + 6]], { color: c, w: 10 + i * 6, p: 0.95 })
  })
  k.scribble(dense(blob(1380, 170, 170, 120, r), true), { color: C.tangerine, w: 26, p: 0.6 })
  k.scribble(dense(blob(1380, 170, 110, 70, r), true), { color: C.scarlet, w: 22, p: 0.5, angle: -40 })
  k.pen(dense(blob(1380, 170, 172, 122, r), true), { closed: true })
  k.scribble(dense(blob(1700, 170, 120, 120, r), true), { color: C.teal, w: 30, p: 0.85 })
  k.scribble(dense(blob(1700, 170, 120, 120, r), true), { color: C.marigold, w: 18, p: 0.4, angle: 70 })
  for (let i = 0; i < 9; i++) {
    const y = 640 + i * 26
    k.pen([[40, y], [200, y - 6 + r() * 12], [420, y + r() * 8], [700, y - 4]], { p: 0.25 + i * 0.09, ink: i % 3 === 0 ? 'light' : i % 3 === 1 ? 'blue' : 'deep' })
  }
  k.hatch(dense(blob(900, 760, 130, 110, r), true), { angle: -55, gap: 9 })
  k.cross(dense(blob(1180, 760, 130, 110, r), true), { angle: -50, gap: 8 })
  k.ellipse(1450, 760, 110, 90, {})
  k.hatch(ellipse(1450, 760, 105, 86, 24), { angle: 30, gap: 7, ink: 'light' })
  k.stipple(ellipse(1700, 760, 100, 100, 24), { gap: 12, r: 1.6 })
  k.scribble([[1300, 380], [1880, 360], [1890, 560], [1290, 570]], { color: C.sky, w: 44, p: 0.55, angle: 4 })
  k.scribble([[1300, 470], [1880, 450], [1890, 560], [1290, 570]], { color: C.leaf, w: 30, p: 0.7, angle: -8 })
  k.scribble([[1300, 520], [1880, 500], [1890, 560], [1290, 570]], { color: C.deep, w: 20, p: 0.6, angle: 40 })
  k.ellipse(1480, 420, 50, 50, { tool: 'wax', color: C.marigold, w: 14, p: 0.9 })
  k.scribble(ellipse(1480, 420, 46, 46, 20), { color: C.marigold, w: 16, p: 0.8 })
  k.wax([[60, 900], [500, 880], [900, 910], [1500, 890], [1860, 905]], { color: C.black, w: 60, p: 0.9 })
  k.wax([[60, 980], [500, 960], [900, 990], [1500, 970], [1860, 985]], { color: C.ivory, w: 30, p: 0.9 })
  k.pen([[100, 1000], [300, 960], [520, 1010], [760, 950], [1000, 1005]], { ink: 'white', w: 4, p: 0.9 })
  k.wax([[100, 905], [600, 895], [1200, 905]], { color: C.marigold, w: 12, p: 0.9 })
  k.pen([[100, 880], [600, 925], [1200, 885]], { ink: 'white', w: 4, p: 0.9 })
}

// Rim light: the same animal twice under one light from the upper left. Left: the house way (coat, shadow, pen line).
// Right: no pen line, a cool shadow and a warm rim on the edges that face the light.
function sheetRim(k) {
  const r = rng('lab-rim')
  lay(k, [[-40, -40], [1960, -40], [1960, 520], [-40, 560]], [C.sky, C.mist], { w: 60, p: 0.6 })
  lay(k, [[-40, 300], [520, 180], [900, 260], [1300, 150], [1960, 240], [1960, 760], [-40, 760]], [C.clay, C.tangerine, C.umber], { w: 50, p: 0.7, ps: [0.8, 0.35, 0.3] })
  lay(k, [[-40, 700], [1960, 680], [1960, 1120], [-40, 1120]], [C.sand, C.clay], { w: 56, p: 0.75, ps: [0.85, 0.3] })
  const beast = (cx, cy, lit) => {
    const at = (J) => J.map(([x, y, a, b]) => [cx + x, cy + y, a, b ?? a])
    const far = tube(at([[-10, -40, 34], [-20, 60, 22], [-40, 140, 13], [-10, 172, 9]]), { step: 4 })
    const body = tube(at([[-360, -20, 3], [-240, -40, 14], [-120, -60, 32], [0, -70, 58, 64], [120, -50, 50, 62], [180, -110, 26], [205, -170, 22], [255, -195, 30, 24], [320, -185, 15, 12]]), { step: 4 })
    const leg = tube(at([[20, -30, 44], [50, 60, 26], [30, 140, 15], [62, 172, 10]]), { step: 4 })
    const arm = tube(at([[130, -10, 11], [160, 25, 8], [172, 40, 5]]), { step: 3 })
    const skin = C.umber
    const shade = C.bark
    k.scribble(ellipse(cx + 40, cy + 182, 190, 16, 20), { color: lit ? C.dusk : C.umber, w: 12, p: 0.55, angle: 4 })
    for (const [T, dark] of [[far, true], [body, false], [leg, false], [arm, false]]) {
      coat(k, T.poly, { color: dark ? C.bark : skin, w: 12 })
      tint(k, T.belly, shade, { p: 0.6, w: 10 })
      if (lit) tint(k, T.belly, C.dusk, { p: 0.16, w: 9, gap: 4, angle: 35, coverage: 0.6 })
      if (lit) {
        if (!dark) rim(k, T.poly, { light: [-1, -1.2], w: 22, p: 0.7, reach: 0.4, colors: [C.tangerine, C.marigold] })
      } else contour(k, T.poly, { w: 2.6 })
    }
    k.dot(cx + 262, cy - 205, 4.5, { ink: lit ? 'night' : 'blue' })
  }
  beast(560, 560, false)
  beast(1420, 560, true)
  void r
}

// People under one light from the upper left, drawn the painterly way: no pen line, a cel shadow on the far side of
// every part (the lit part is the shape shrunk and pushed toward the light), a warm rim on the edges facing the light,
// a pale low-contrast background and dark figures cropped in the near corners.
// ?paint=gouache draws the same sheet with the opaque paint tool instead of crayon
let PAINT_FORCE = false
const PAINT_Q = params.get('paint') === 'gouache'
const painting = () => PAINT_Q || PAINT_FORCE
const solid = (k, poly, o) => (painting() ? fill(k, poly, { color: o.color, w: Math.min(22, (o.w ?? 10) * 1.6), angle: o.angle }) : coat(k, poly, o))
const brush = (k, pts, o) => (painting() ? k.gouache(pts, o) : k.wax(pts, o))
function ground(k, poly, colors, o) {
  if (!painting()) return lay(k, poly, colors, o)
  fill(k, poly, { color: colors[0], w: 40, angle: o.angle ?? 8 })
  if (o.tex) colors.slice(1).forEach((c) => strokes(k, poly, { color: c, n: o.tex, w: 26, len: 130, angle: o.texAngle ?? -10, p: 0.3 }))
}

const LIGHT = [-1, -1.2]
function part(k, poly, o) {
  const l = Math.hypot(LIGHT[0], LIGHT[1])
  const d = o.shade ?? 10
  solid(k, poly, { color: o.dark, w: o.w ?? 10, angle: o.angle ?? 60 })
  solid(k, move(shrink(poly, d), (LIGHT[0] / l) * d, (LIGHT[1] / l) * d), { color: o.base, w: o.w ?? 10, angle: o.angle ?? 60, inset: 0 })
  if (o.rim !== false) rim(k, poly, { light: LIGHT, w: o.rimW ?? 14, p: 0.75, reach: 0.35, colors: [C.tangerine, C.marigold], tool: painting() ? 'gouache' : 'wax' })
}

function person(k, x, y, s, o = {}) {
  const P = (pts) => pts.map(([a, b]) => [x + a * s * (o.flip ? -1 : 1), y + b * s])
  const T = (J) => tube(J.map(([a, b, r]) => [x + a * s * (o.flip ? -1 : 1), y + b * s, r * s]), { step: 3 }).poly
  const skin = { base: o.skin ?? C.umber, dark: C.bark, w: Math.max(5, 9 * s), shade: 9 * s, rimW: 13 * s }
  const arms = o.arms ?? 'down'
  const back = arms === 'staff' ? [[74, -350, 22], [112, -296, 16], [96, -376, 12], [82, -400, 13]] : [[74, -350, 22], [100, -262, 16], [94, -184, 12], [90, -160, 13]]
  // far leg and far arm first, a little darker
  part(k, T([[22, -196, 32], [30, -100, 21], [32, -14, 13], [52, 0, 11]]), { ...skin, base: C.bark, dark: C.black, rim: false })
  part(k, T(back), { ...skin, base: o.skin ?? C.umber })
  if (arms === 'staff') brush(k, P([[96, -470], [82, -300], [62, -60]]), { color: C.bark, w: 12 * s, p: 0.95 })
  part(k, T([[-22, -196, 32], [-30, -100, 21], [-34, -14, 13], [-54, 0, 11]]), skin)
  part(k, P([[-74, -360], [-40, -376], [40, -376], [74, -360], [90, -336], [86, -306], [66, -272], [46, -232], [50, -192], [-50, -192], [-46, -232], [-66, -272], [-86, -306], [-90, -336]]), { ...skin, shade: 14 * s })
  part(k, T([[-12, -392, 14], [-10, -362, 15]]), skin)
  part(k, ellipse(x, y - 422 * s, 31 * s, 37 * s, 22), { ...skin, shade: 7 * s })
  part(k, T(o.fist ? [[-74, -350, 22], [-110, -284, 16], [-70, -250, 12], [-56, -246, 13]] : [[-74, -350, 22], [-100, -262, 16], [-94, -184, 12], [-90, -160, 13]]), skin)
  // skirt of flax strands, a woven band at the waist
  const skirt = P([[-54, -204], [54, -204], [74, -96], [58, -104], [44, -90], [26, -102], [8, -88], [-10, -100], [-28, -88], [-46, -102], [-62, -92], [-76, -100]])
  solid(k, skirt, { color: o.skirt ?? C.black, w: 10 * s, angle: 85 })
  for (let i = 0; i < 9; i++) {
    const u = -0.85 + (i / 8) * 1.7
    brush(k, P([[u * 52, -196], [u * 62 + 2, -150], [u * 72, -92]]), { color: i % 2 ? C.navy : C.bark, w: 5 * s, p: 0.7, hand: 0.6 })
  }
  rim(k, skirt, { light: LIGHT, w: 10 * s, p: 0.5, reach: 0.4, colors: [C.umber], tool: painting() ? 'gouache' : 'wax' })
  brush(k, P([[-54, -204], [0, -200], [54, -204]]), { color: o.band ?? C.rose, w: 13 * s, p: 0.8 })
  // hair: a cap and a knot, the knot holds a red feather when o.feather
  solid(k, P([[-32, -430], [-26, -455], [0, -462], [26, -455], [32, -430], [20, -446], [-20, -446]]), { color: C.black, w: 7 * s, angle: 10 })
  solid(k, ellipse(x, y - 470 * s, 15 * s, 13 * s, 14), { color: C.black, w: 6 * s })
  if (o.feather) {
    brush(k, P([[-2, -478], [-14, -530], [-4, -578]]), { color: C.scarlet, w: 11 * s, p: 0.95 })
    brush(k, P([[6, -478], [16, -520], [30, -556]]), { color: C.tangerine, w: 8 * s, p: 0.9 })
  }
  // face: brows and eyes only, set toward the side it turns to
  const fx = o.look ?? 0
  for (const e of [-11, 11]) {
    k.dot(x + (e + fx) * s * (o.flip ? -1 : 1), y - 422 * s, 3.2 * s, { ink: 'night' })
    brush(k, P([[e + fx - 8, -432], [e + fx + 8, -434]]), { color: C.black, w: 4 * s, p: 0.9, hand: 0 })
  }
  if (o.cloak) {
    for (let i = 0; i < 16; i++) {
      const a = -1 + (i / 15) * 2
      const top = [a * 70, -368 + Math.abs(a) * 6]
      brush(k, P([top, [a * 74, -338 + (i % 2) * 6]]), { color: C.ivory, w: 13 * s, p: 0.95, hand: 0.4 })
    }
  }
  if (o.necklace) {
    brush(k, P([[-30, -368], [-16, -346], [0, -340], [16, -346], [30, -368]]), { color: C.bark, w: 3 * s, p: 0.8, hand: 0.3 })
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.3 + (i / 4) * 0.4)
      const cx = Math.cos(a) * 30
      const cy = -372 + Math.sin(a) * 30
      brush(k, P([[cx, cy], [cx * 1.15, cy + 14]]), { color: C.ivory, w: 6 * s, p: 0.95, hand: 0 })
    }
  }
}

function sheetPeople(k) {
  // pale far world, low contrast, so the people read in front of it
  ground(k, [[-40, -40], [1960, -40], [1960, 420], [-40, 460]], [C.sky, C.mist], { w: 60, p: 0.55, ps: [0.55, 0.45] })
  ground(k, [[-40, 330], [400, 250], [900, 300], [1400, 220], [1960, 280], [1960, 660], [-40, 660]], [C.moss, C.leaf], { w: 50, p: 0.45, ps: [0.5, 0.25], tex: 14, texAngle: -15 })
  ground(k, [[-40, 200], [220, 120], [520, 160], [640, 420], [600, 640], [-40, 680]], [C.sand, C.clay], { w: 50, p: 0.55, ps: [0.6, 0.35], tex: 16, texAngle: -80 })
  ground(k, [[-40, 600], [1960, 560], [1960, 1120], [-40, 1120]], [C.sand, C.butter], { w: 56, p: 0.7, ps: [0.75, 0.4], tex: 22, texAngle: -4 })
  // shadows on the ground fall to the lower right, away from the light
  for (const [x, y, s] of [[520, 820, 0.95], [1330, 830, 0.95], [960, 930, 1.25]]) k.scribble(ellipse(x + 70 * s, y + 6, 120 * s, 16 * s, 18), { color: C.clay, w: 12, p: 0.7, angle: 4 })
  person(k, 520, 820, 0.95, { arms: 'staff', look: 4, band: C.rose })
  person(k, 1330, 830, 0.95, { arms: 'down', fist: true, flip: true, look: -4, skirt: C.bark, band: C.ivory, necklace: true })
  person(k, 960, 930, 1.25, { arms: 'staff', feather: true, cloak: true, necklace: true, skirt: C.black, band: C.bark })
  // near figures cropped by the frame: a head on the left, a shoulder and head on the right, seen from behind
  const nearL = [[-60, 1120], [-40, 960], [40, 880], [150, 860], [250, 900], [300, 1000], [320, 1120]]
  part(k, nearL, { base: C.bark, dark: C.black, w: 16, shade: 30, rimW: 22 })
  const nearR = [[1500, 1120], [1520, 980], [1600, 900], [1680, 870], [1700, 720], [1760, 620], [1860, 590], [1960, 600], [1960, 1120]]
  part(k, nearR, { base: C.umber, dark: C.bark, w: 16, shade: 36, rimW: 26 })
  solid(k, [[1690, 690], [1740, 600], [1850, 570], [1960, 580], [1960, 700], [1840, 650], [1760, 720]], { color: C.black, w: 12, angle: 20 })
}

// One figure, drawn by different methods for comparison: ?sheet=fig&m=poly|sdf|fourier&K=20
// poly: joints and hand-typed polygons (the people sheet). sdf: forty soft shapes melted with a smooth union, shaded
// from the field. fourier: the same field outlines, each rebuilt from K turning circles.
let stats = {}
function sheetFig(k) {
  const m = params.get('m') || 'sdf'
  fill(k, [[-40, -40], [1960, -40], [1960, 640], [-40, 640]], { color: C.sky, w: 40, angle: 6 })
  fill(k, [[-40, 520], [500, 430], [1100, 480], [1960, 420], [1960, 760], [-40, 760]], { color: C.moss, w: 40, angle: 6 })
  fill(k, [[-40, 700], [1960, 680], [1960, 1120], [-40, 1120]], { color: C.sand, w: 40, angle: 4 })
  k.scribble(ellipse(1010, 1050, 190, 22, 20), { color: C.clay, w: 14, p: 0.7, angle: 4 })
  if (m === 'poly') {
    const keep = PAINT_FORCE
    PAINT_FORCE = true
    person(k, 960, 1050, 2.05, { arms: 'staff', feather: true, cloak: true, necklace: true, skirt: C.black, band: C.bark })
    PAINT_FORCE = keep
  } else {
    const r = chief(k, 960, 1050, 1.0, { mode: m === 'fourier' ? 'fourier' : 'sdf', K: Number(params.get('K') || 20), rig: params.get('rig') || undefined })
    RIG = r.rig
    delete r.rig
    stats = r
  }
}
let RIG = null

// The clip: ?sheet=clip&dissolve=0.15. A background, and two key drawings of the man, each with its own rig.
let CLIP = null
function buildClip() {
  const bg = new Ink('lab-clip-bg')
  fill(bg, [[-40, -40], [1960, -40], [1960, 640], [-40, 640]], { color: C.sky, w: 40, angle: 6 })
  fill(bg, [[-40, 520], [500, 430], [1100, 480], [1960, 420], [1960, 760], [-40, 760]], { color: C.moss, w: 40, angle: 6 })
  fill(bg, [[-40, 700], [1960, 680], [1960, 1120], [-40, 1120]], { color: C.sand, w: 40, angle: 4 })
  bg.scribble(ellipse(1010, 1050, 190, 22, 20), { color: C.clay, w: 14, p: 0.7, angle: 4 })
  const keys = {}
  for (const [name, pose] of [['A', {}], ['B', RAISED]]) {
    const k = new Ink('lab-clip-' + name)
    const r = chief(k, 960, 1050, 1.0, { mode: 'sdf', rig: 'rigid', pose })
    keys[name] = { ink: k, rig: r.rig, buildMs: Math.round(r.fieldMs) }
  }
  CLIP = { bg: R.mesh(bg.data()), keys, dissolve: Number(params.get('dissolve') || 0) }
  for (const v of Object.values(keys)) v.mesh = R.mesh(v.ink.data())
  stats = { buildA: keys.A.buildMs, buildB: keys.B.buildMs, verts: bg.nv + keys.A.ink.nv + keys.B.ink.nv }
}

// The man built part by part the dino-zoom way: ?sheet=human&line=1 (pen line like the animals). He plays the same
// 6 second gesture as the clip, from one drawing.
let MAN = null
function buildMan() {
  const bg = new Ink('lab-man-bg')
  fill(bg, [[-40, -40], [1960, -40], [1960, 640], [-40, 640]], { color: C.sky, w: 40, angle: 6 })
  fill(bg, [[-40, 520], [500, 430], [1100, 480], [1960, 420], [1960, 760], [-40, 760]], { color: C.moss, w: 40, angle: 6 })
  fill(bg, [[-40, 700], [1960, 680], [1960, 1120], [-40, 1120]], { color: C.sand, w: 40, angle: 4 })
  bg.scribble(ellipse(1010, 1050, 190, 22, 20), { color: C.clay, w: 14, p: 0.7, angle: 4 })
  const k = new Ink('lab-man')
  const t0 = performance.now()
  const api = human(k, { rig: new Rig(), x: 960, y: 1050, line: params.get('line') === '1' })
  stats = { manMs: Math.round(performance.now() - t0), manVerts: k.nv, manStrokes: k.strokes }
  MAN = { bg: R.mesh(bg.data()), mesh: R.mesh(k.data()), api }
}

// The man inside a real scene: ?sheet=dawn&tool=crayon|gouache. The Dawn scene is built through the same builder
// the site uses, unchanged; the man is one more puppet, put in just before the scene's front layer, posed in a tick.
// Drawn flat (the scene filling the screen, no zoom), with the live layers redrawn and the clock on twos.
let SCENE = null
function buildDawn(def = hatchDef, withMan = true) {
  const L = layout([def])
  const env0 = envOf(L, 0)
  const tool = params.get('tool') || 'crayon'
  let man = null
  const wrapped = {
    ...def,
    build(S, e) {
      const layer = S.layer.bind(S)
      S.layer = (name, o) => {
        if (withMan && name === 'front' && !man && params.get('man') !== '0') {
          const { ink, rig } = S.puppet('man', { rho: 1.3 })
          const t0 = performance.now()
          man = human(ink, { rig, tool, s: Number(params.get('s') || 0.24), x: Number(params.get('mx') || -250), y: Number(params.get('my') || 300) })
          stats.manMs = Math.round(performance.now() - t0)
          stats.manStrokes = ink.strokes
          S.tick((t) => {
            const { g, wave } = clipAt(t % 6)
            man.pose(t, { raise: g, wave })
          })
        }
        return layer(name, o)
      }
      def.build(S, e)
    }
  }
  const B = runBuild(wrapped, env0, false)
  let verts = 0
  let strokes = 0
  const layers = B.layers.map((l) => {
    const data = l.ink.data()
    verts += l.ink.nv
    strokes += l.ink.strokes
    return { ...l, mesh: R.mesh(data, !!l.live), key: -1 }
  })
  SCENE = { layers, ticks: B.ticks, paper: L[0].paper, center: L[0].center }
  stats.sceneVerts = verts
  stats.sceneStrokes = strokes
}

const ink = new Ink('lab-' + sheet)
const tb = performance.now()
if (sheet === 'clip') buildClip()
else if (sheet === 'dawn') buildDawn()
else if (sheet === 'scene') buildDawn({ city: cityDef, hatch: hatchDef }[params.get('id') || 'city'], false)
else if (sheet === 'human') buildMan()
else if (sheet === 'rim') sheetRim(ink)
else if (sheet === 'fig') sheetFig(ink)
else if (sheet === 'people') sheetPeople(ink)
else sheetA(ink)
const mesh = R.mesh(ink.data())
stats.buildMs = Math.round(performance.now() - tb)
if (stats.fieldMs) stats.fieldMs = Math.round(stats.fieldMs)

const state = { zoom: 1, cx: 960, cy: 540, time: 0 }

function frame() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = Math.round(canvas.clientWidth * dpr)
  const h = Math.round(canvas.clientHeight * dpr)
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  const s = (w / 1920) * state.zoom
  R.state.time = state.time
  R.state.boilK = Math.floor(state.time * 6)
  R.begin(w, h)
  let bones
  if (RIG) {
    const t0 = performance.now()
    bones = poseChief(RIG, state.time)
    stats.poseMs = +(performance.now() - t0).toFixed(3)
  }
  const X = [s, 0, 0, s, w / 2 - state.cx * s, h / 2 - state.cy * s]
  if (SCENE) {
    // the scene is 1080 units across a landscape screen
    const k = (Math.hypot(w, h) / 1240) * state.zoom
    // without a cx/cy from the shot, frame the scene on its own center
    const cx = state.cx === 960 && state.cy === 540 ? SCENE.center[0] : state.cx
    const cy = state.cx === 960 && state.cy === 540 ? SCENE.center[1] : state.cy
    const XS = [k, 0, 0, k, w / 2 - cx * k, h / 2 - cy * k]
    const t = state.time
    const env = { f: 0, a: 1, m: 0, time: t, pointer: [SCENE.center[0], SCENE.center[1]], pointing: false, poke: null }
    const t0 = performance.now()
    for (const fn of SCENE.ticks) fn(t, env)
    for (const l of SCENE.layers) if (l.rig) l.rig.solve()
    stats.tickMs = +(performance.now() - t0).toFixed(2)
    for (const l of SCENE.layers) {
      if (l.live) {
        const key = Math.floor(t * 12)
        if (key !== l.key) {
          l.key = key
          l.ink.reset()
          l.live(l.ink, key / 12, env)
          l.mesh.update(l.ink.data())
        }
      }
      R.draw(l.mesh, XS, w, h, { zoom: state.zoom, bones: l.rig ? l.rig.mats : undefined, paper: SCENE.paper, wind: l.wind, time: Math.floor(t * 12) / 12 })
    }
    R.gl.flush()
    return
  }
  if (MAN) {
    const t = state.time % 6
    const { g, wave } = clipAt(t)
    R.draw(MAN.bg, X, w, h, { zoom: state.zoom })
    const t0 = performance.now()
    const bones = MAN.api.pose(state.time, { raise: g, wave })
    stats.poseMs = +(performance.now() - t0).toFixed(3)
    R.draw(MAN.mesh, X, w, h, { zoom: state.zoom, bones })
    R.gl.flush()
    return
  }
  if (CLIP) {
    // the key drawing whose half of the move this is; across the switch, optionally dissolve the next one over it
    const t = state.time % 6
    const { key, g } = clipAt(t)
    R.draw(CLIP.bg, X, w, h, { zoom: state.zoom })
    const t0 = performance.now()
    const other = key === 'A' ? 'B' : 'A'
    const near = CLIP.dissolve > 0 ? 1 - Math.min(1, Math.abs(g - 0.5) / CLIP.dissolve) : 0
    R.draw(CLIP.keys[key].mesh, X, w, h, { zoom: state.zoom, bones: poseClip(CLIP.keys[key].rig, key, t) })
    if (near > 0) R.draw(CLIP.keys[other].mesh, X, w, h, { zoom: state.zoom, bones: poseClip(CLIP.keys[other].rig, other, t), fade: near * 0.5 })
    stats.poseMs = +(performance.now() - t0).toFixed(3)
    R.gl.flush()
    return
  }
  R.draw(mesh, X, w, h, { zoom: state.zoom, bones })
  R.gl.flush()
}

window.__set = (o) => {
  Object.assign(state, o)
  frame()
  return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res({ verts: ink.nv, strokes: ink.strokes, ...stats }))))
}
frame()
window.__ready = true
if (!params.get('shot')) {
  const loop = (t) => {
    state.time = t / 1000
    frame()
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
