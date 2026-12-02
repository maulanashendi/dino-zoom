import { C } from '../kit/palette.js'
import { clamp, smooth } from '../engine/rng.js'
import { dragonfly } from '../kit/bugs.js'
import { megalosaurus } from '../kit/tide-megalosaurus.js'
import { crab, crabLife } from '../kit/tide-crab.js'
import { longtail } from '../kit/tide-ptero.js'
import { SUN, GY, AT, pondHole, sky, sea, flat, rimAndVeil, near, algae, shoreLive } from '../kit/tide-shore.js'

const hole = pondHole()
const S_DINO = 0.78
const STRIDE = 100 * S_DINO
const SPAN = STRIDE * 24
const X0 = -2 * STRIDE
const LOOP = 30
const STEP = 140

function dist(t) {
  const c = Math.floor(t / LOOP)
  const u = t - c * LOOP
  return STEP * (2 * c + smooth(0, 8, u) + smooth(15, 23, u))
}

const wrap = (x) => ((((x + SPAN / 2) % SPAN) + SPAN) % SPAN) - SPAN / 2

function crawl(t, per, from, to) {
  const u = (((t % per) + per) % per)
  const born = smooth(0, 1.3, u)
  const sink = smooth(per - 3, per - 0.6, u)
  const run = smooth(from, per - 3, u)
  return { u: run, scale: u > per - 3 ? 1 - sink : born, walk: smooth(from - 1, from + 1, u) * (1 - smooth(per - 4, per - 3, u)) }
}

function sniff(t) {
  const u = t % LOOP
  const k = smooth(8, 9.6, u) * (1 - smooth(13.4, 15, u))
  const bob = u > 9.6 && u < 13.4 ? Math.sin((u - 9.6) * 5.5) : 0
  return { k, bob }
}

export default {
  id: 'tide',
  ma: 166,
  ratio: 6,
  center: [0, 10],
  alt: 'Dawn on a tidal flat 166 million years ago. A big two-legged Megalosaurus walks the wet mud at the edge of the sea, leaving three-toed tracks, and stops to sniff the ground. Horseshoe crabs crawl in the foreground, one on its back until it levers itself over with its tail, and a small long-tailed pterosaur crosses the pale sky.',
  portal: { at: AT, hole },
  build(S) {
    sky(S)
    const fly = S.puppet('longtail', { rho: 0.3 })
    const pt = longtail(fly.ink, fly.rig, 'A', { s: 0.62, y: -222, x: -300, speed: 8, dir: 1 })
    sea(S)
    flat(S)
    const prints = (k, t) => {
      const d = dist(t)
      const cyc = (X0 + d) / STRIDE
      for (const foot of ['N', 'F']) {
        const off = foot === 'N' ? 0 : -0.5
        const top = Math.floor(cyc - off)
        for (let n = top; n > top - 7; n--) {
          const X = (n + off) * STRIDE + (foot === 'N' ? dino.plant.N : dino.plant.F)
          const age = (cyc - (n + off)) * STRIDE
          if (age < 0 || age > 380) continue
          const wx = wrap(X)
          if (Math.abs(wx) > 700) continue
          const fade = clamp(1 - age / 380)
          const y = GY + (foot === 'N' ? 5 : -1)
          const sd = 100 + n * 7 + (foot === 'N' ? 1 : 2)
          k.scribble([[wx - 8, y - 2], [wx + 8, y - 4], [wx + 18, y], [wx + 8, y + 4], [wx - 8, y + 3]], { color: '#5A3A29', w: 4.4, p: 0.95 * (0.5 + 0.5 * fade), angle: 0, register: 0, seed: sd, boil: 0 })
          for (const [dx, dy] of [[19, -3], [21, 1], [16, 5]]) k.wax([[wx + 6, y], [wx + dx, y + dy]], { color: '#3E2A1E', w: 2.6, p: 0.9 * fade, seed: sd + dy + 20, hand: 0.2, boil: 0 })
          k.wax([[wx - 8, y + 5.5], [wx + 4, y + 7], [wx + 16, y + 7]], { color: C.peach, w: 2.4, p: 0.7 * fade, seed: sd + 50, hand: 0.2, boil: 0 })
        }
      }
    }
    const dino = megalosaurus(S, 'megalosaurus', { s: S_DINO, rho: 0.8, ground: () => GY, x: X0, stride: 100 })
    shoreLive(S, prints)
    S.portal()
    rimAndVeil(S, hole)
    near(S)
    const cr = S.puppet('crabs', { rho: 1.2 })
    const A = crab(cr.ink, cr.rig, 'A', { s: 1.35 })
    const B = crab(cr.ink, cr.rig, 'B', { s: 1.1, colors: { base: '#6A5A33', back: '#8B8A55' } })
    const Cc = crab(cr.ink, cr.rig, 'C', { s: 0.8 })
    const fl = dragonfly(S, 'dragonfly', { rho: 1.2, s: 0.95, center: [210, 150], rx: 70, ry: 24, period: 11 })
    algae(S)
    S.tick((t, env) => {
      pt.fly(t)
      fl.fly(t)
      const x = wrap(X0 + dist(t))
      const u = t % LOOP
      const sn = sniff(t)
      const moving = clamp(Math.abs(dist(t + 0.1) - dist(t - 0.1)) / 0.2 / 30)
      const look = env.pointing ? env.pointer : null
      dino.pose(t, {
        x,
        reach: sn.k * 2.1 + sn.bob * 0.14 * sn.k,
        crouch: sn.k * 0.22,
        pitch: sn.k * 0.06,
        jaw: sn.k * 0.05 + (u > 9.6 && u < 13.4 ? 0.06 * Math.max(0, Math.sin((u - 9.6) * 5.5 + 1.2)) : 0),
        arms: sn.k * 0.35,
        tail: sn.k * -0.1,
        wag: moving,
        nod: 0.03 * Math.sin(t * 1.8) * moving,
        look: u > 22 || u < 8 ? look : null
      })
      const a = crabLife(t, 'back')
      A.pose(t, { x: -250 + a.x, y: 266, rot: a.rot, theta: a.theta, scale: a.scale, walk: a.walk, flail: a.flail, tel: a.tel })
      const b = crawl(t, 40, 6, 1)
      B.pose(t, { x: 250 + b.u * 150, y: 262 - b.u * 6, rot: 0.05 * Math.sin(t * 0.6), walk: b.walk, scale: b.scale })
      const c = crawl(t + 14, 52, 2, 1)
      Cc.pose(t, { x: -30 + c.u * 90, y: 300 - c.u * 4, rot: 0.06 * Math.sin(t * 0.5 + 1), walk: c.walk * 0.8, scale: c.scale })
    })
  }
}
