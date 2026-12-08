import { createRenderer } from './engine/gl.js'
import { Ink } from './engine/ink.js'
import { rng } from './engine/rng.js'
import { blob, dense, ellipse } from './engine/geom.js'
import { C } from './kit/palette.js'
import { tube, coat, tint } from './kit/beast.js'
import { lay, contour } from './kit/paint.js'
import { rim } from './kit/rim.js'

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

const ink = new Ink('lab-' + sheet)
if (sheet === 'rim') sheetRim(ink)
else sheetA(ink)
const mesh = R.mesh(ink.data())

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
  R.draw(mesh, [s, 0, 0, s, w / 2 - state.cx * s, h / 2 - state.cy * s], w, h, { zoom: state.zoom })
  R.gl.flush()
}

window.__set = (o) => {
  Object.assign(state, o)
  frame()
  return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res({ verts: ink.nv, strokes: ink.strokes }))))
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
