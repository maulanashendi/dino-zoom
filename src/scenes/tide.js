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
const HALF = STRIDE * 11.5
const SPAN = HALF * 2
const PAUSE = 12
const H = 22
const CYCLE = 2 * H + PAUSE
const speed = (tau) => smooth(0, 3, tau) * (1 + 1.4 * smooth(4, H, tau))
const TAB = [0]
for (let i = 1; i <= H * 20; i++) TAB.push(TAB[i - 1] + (speed((i - 0.5) / 20) / 20))
const K = HALF / TAB[TAB.length - 1]
const along = (tau) => {
  const f = Math.min(H * 20, Math.max(0, tau * 20))
  const i = Math.min(H * 20 - 1, Math.floor(f))
  return K * (TAB[i] + (TAB[i + 1] - TAB[i]) * (f - i))
}

function path(t) {
  const c = Math.floor(t / CYCLE)
  const u = t - c * CYCLE
  const pos = u < H ? -along(H - u) : u < H + PAUSE ? 0 : along(u - H - PAUSE)
  const v = u < H ? K * speed(H - u) : u < H + PAUSE ? 0 : K * speed(u - H - PAUSE)
  return { X: c * SPAN + pos, v, up: u - H }
}

const wrap = (x) => ((((x + HALF) % SPAN) + SPAN) % SPAN) - HALF

function crawl(t, per, from) {
  const u = (((t % per) + per) % per)
  const born = smooth(0, 1.3, u)
  const sink = smooth(per - 3, per - 0.6, u)
  const run = smooth(from, per - 3, u)
  return { u: run, scale: u > per - 3 ? 1 - sink : born, walk: smooth(from - 1, from + 1, u) * (1 - smooth(per - 4, per - 3, u)) }
}

function sniff(up) {
  const k = smooth(0.3, 2, up) * (1 - smooth(6.4, 8, up))
  const bob = up > 2 && up < 6.4 ? Math.sin((up - 2) * 5.5) : 0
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
      const cyc = path(t).X / STRIDE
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
          k.scribble([[wx - 8, y - 2], [wx + 8, y - 4], [wx + 18, y], [wx + 8, y + 4], [wx - 8, y + 3]], { color: C.bark, w: 4.4, p: 0.95 * (0.5 + 0.5 * fade), angle: 0, register: 0, seed: sd, boil: 0 })
          for (const [dx, dy] of [[19, -3], [21, 1], [16, 5]]) k.wax([[wx + 6, y], [wx + dx, y + dy]], { color: C.black, w: 2.6, p: 0.9 * fade, seed: sd + dy + 20, hand: 0.2, boil: 0 })
          k.wax([[wx - 8, y + 5.5], [wx + 4, y + 7], [wx + 16, y + 7]], { color: C.peach, w: 2.4, p: 0.7 * fade, seed: sd + 50, hand: 0.2, boil: 0 })
        }
      }
    }
    shoreLive(S, prints)
    const dino = megalosaurus(S, 'megalosaurus', { s: S_DINO, rho: 0.8, ground: () => GY, x: 0, stride: 100 })
    S.portal()
    rimAndVeil(S, hole)
    near(S)
    const cr = S.puppet('crabs', { rho: 1.2 })
    const A = crab(cr.ink, cr.rig, 'A', { s: 1.35 })
    const B = crab(cr.ink, cr.rig, 'B', { s: 1.1, colors: { base: C.bark, back: C.moss } })
    const Cc = crab(cr.ink, cr.rig, 'C', { s: 0.8 })
    const fl = dragonfly(S, 'dragonfly', { rho: 1.2, s: 0.95, center: [210, 150], rx: 70, ry: 24, period: 11 })
    algae(S)
    S.tick((t, env) => {
      pt.fly(t)
      fl.fly(t)
      const pa = path(t)
      const x = wrap(pa.X)
      const sn = sniff(pa.up)
      const standing = pa.up > 8
      const moving = clamp(pa.v / 30)
      const look = env.pointing ? env.pointer : null
      dino.pose(t, {
        x,
        reach: sn.k * 2.1 + sn.bob * 0.14 * sn.k,
        crouch: sn.k * 0.22,
        pitch: sn.k * 0.06,
        jaw: sn.k * 0.05 + (sn.bob > 0 ? 0.06 * Math.max(0, Math.sin((pa.up - 2) * 5.5 + 1.2)) : 0),
        arms: sn.k * 0.35,
        tail: sn.k * -0.1,
        wag: moving,
        nod: 0.03 * Math.sin(t * 1.8) * moving,
        look: standing || pa.v > 0 ? look : null
      })
      const a = crabLife(t, 'back')
      A.pose(t, { x: -170 + a.x, y: 240, rot: a.rot, theta: a.theta, scale: a.scale, walk: a.walk, flail: a.flail, tel: a.tel })
      const b = crawl(t, 40, 6)
      B.pose(t, { x: 250 + b.u * 150, y: 262 - b.u * 6, rot: 0.05 * Math.sin(t * 0.6), walk: b.walk, scale: b.scale })
      const c = crawl(t + 14, 52, 2)
      Cc.pose(t, { x: -30 + c.u * 90, y: 258 - c.u * 4, rot: 0.06 * Math.sin(t * 0.5 + 1), walk: c.walk * 0.8, scale: c.scale })
    })
  }
}
