import { C } from './palette.js'
import { rng, TAU, clamp } from '../engine/rng.js'
import { ellipse, arc } from '../engine/geom.js'
import { coat, tint } from './beast.js'

export const SKIN = { base: '#F2C29A', light: '#FADCC0', shade: '#D9906A', deep: '#B8694C', blush: C.rose, line: 'sepia' }

export function lids(cx, cy, hw, hh, o = {}) {
  const c = -(o.lift ?? 0) * (o.side ?? 1)
  const ix = (o.inner ?? 0) * hh * (o.side ?? 1)
  const top = (x) => {
    const u = clamp((x - cx) / hw, -1, 1)
    return cy - hh * Math.pow(1 - u * u, 0.62) + c * hh * u - ix * 0
  }
  const bot = (x) => {
    const u = clamp((x - cx) / hw, -1, 1)
    return cy + hh * (o.low ?? 0.74) * Math.pow(1 - u * u, 0.9) + c * hh * u
  }
  return { cx, cy, hw, hh, top, bot }
}

export function almond(L, n = 16) {
  const pts = []
  for (let i = 0; i <= n; i++) {
    const x = L.cx - L.hw + (2 * L.hw * i) / n
    pts.push([x, L.top(x)])
  }
  for (let i = n - 1; i > 0; i--) {
    const x = L.cx - L.hw + (2 * L.hw * i) / n
    pts.push([x, L.bot(x)])
  }
  return pts
}

export function within(L, poly) {
  return poly.map(([x, y]) => {
    const cx = clamp(x, L.cx - L.hw + 2, L.cx + L.hw - 2)
    return [cx, clamp(y, L.top(cx) + 1, L.bot(cx) - 1)]
  })
}

export function upperLine(L, a = 0, b = 1, n = 14) {
  const pts = []
  for (let i = 0; i <= n; i++) {
    const x = L.cx - L.hw + 2 * L.hw * (a + ((b - a) * i) / n)
    pts.push([x, L.top(x)])
  }
  return pts
}

export function lowerLine(L, a = 0, b = 1, n = 12) {
  const pts = []
  for (let i = 0; i <= n; i++) {
    const x = L.cx - L.hw + 2 * L.hw * (a + ((b - a) * i) / n)
    pts.push([x, L.bot(x)])
  }
  return pts
}

export function eyeWhite(k, L, o = {}) {
  const sh = almond(L)
  coat(k, sh, { color: o.white ?? '#FFF9EC', w: Math.max(4, L.hh * 0.32), angle: 8, inset: 1 })
  const shade = []
  for (const p of upperLine(L, 0.04, 0.96)) shade.push([p[0], p[1] - 2])
  for (const p of upperLine(L, 0.96, 0.04)) shade.push([p[0], p[1] + L.hh * 0.42])
  tint(k, within(L, shade), o.shade ?? C.mist, { w: Math.max(4, L.hh * 0.2), p: 0.55, angle: 4, register: 0 })
}

export function iris(k, L, o = {}) {
  const [x, y] = o.at ?? [L.cx, L.cy]
  const r = o.r
  const R = rng(k.seed, 'iris', x, y)
  const disc = within(L, ellipse(x, y, r, r, 30))
  coat(k, disc, { color: o.base ?? C.umber, w: Math.max(4, r * 0.16), angle: 60, inset: Math.max(4, r * 0.12) })
  tint(k, within(L, ellipse(x - r * 0.06, y + r * 0.22, r * 0.72, r * 0.56, 24)), o.light ?? C.marigold, { w: Math.max(3, r * 0.1), p: 0.75, angle: -40, register: 0 })
  const n = o.fibers ?? 46
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + R() * 0.08
    const r0 = r * (o.inner ?? 0.36) * (1 + R() * 0.12)
    const r1 = r * (0.7 + R() * 0.26)
    const pts = [[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a + 0.05) * (r0 + r1) / 2, y + Math.sin(a + 0.05) * (r0 + r1) / 2], [x + Math.cos(a) * r1, y + Math.sin(a) * r1]]
    const inside = pts.every(([px, py]) => py > L.top(px) + 2 && py < L.bot(px) - 2)
    if (!inside) continue
    k.pen(pts, { color: i % 3 ? o.fiber ?? C.bark : o.fleck ?? C.butter, w: 1.5 + R() * 0.8, p: 0.5 + R() * 0.3, body: 0.8, boil: 0.2 })
  }
  const ring = ellipse(x, y, r, r, 30).filter(([px, py]) => py > L.top(px) + 1 && py < L.bot(px) - 1)
  if (ring.length > 3) {
    const runs = [[]]
    const all = ellipse(x, y, r, r, 30)
    for (const p of all) {
      const ok = p[1] > L.top(p[0]) + 1 && p[1] < L.bot(p[0]) - 1
      if (ok) runs[runs.length - 1].push(p)
      else if (runs[runs.length - 1].length) runs.push([])
    }
    if (runs.length > 1 && runs[0].length && runs[runs.length - 1].length) runs[0] = runs.pop().concat(runs[0])
    for (const run of runs) if (run.length > 2) k.pen(run, { color: o.ring ?? '#3B2A22', w: Math.max(2.2, r * 0.05), p: 0.85, body: 0.9, boil: 0.2 })
  }
}

export function pupil(k, x, y, r, o = {}) {
  coat(k, ellipse(x, y, r, r, 20), { color: o.dark ?? '#1E1B2E', w: Math.max(3, r * 0.3), angle: 30, inset: 0 })
  k.ellipse(x, y, r, r, { color: '#2E1F1A', body: 0.95, p: 0.9, w: Math.max(2.4, r * 0.06), boil: 0.2, n: 24 })
}

export function catchlight(k, x, y, r, o = {}) {
  const g = [x + r * (o.dx ?? -0.34), y + r * (o.dy ?? -0.36)]
  coat(k, ellipse(g[0], g[1], r * 0.26, r * 0.22, 12, -0.4), { color: '#FFFFFF', w: Math.max(2.4, r * 0.12), angle: 40, inset: 0 })
  k.dot(x + r * 0.32, y + r * 0.34, Math.max(1.6, r * 0.07), { ink: 'white', boil: 0.1 })
}

export function lashLine(k, L, o = {}) {
  const side = o.side ?? 1
  const w = o.w ?? Math.max(3, L.hh * 0.075)
  const line = upperLine(L, 0.02, 0.98, 18).map(([x, y]) => [x, y - 0.5])
  const lc = { color: o.color ?? '#2E1F1A', body: 0.95 }
  k.pen(line, { ...lc, w, p: 0.95, boil: 0.25 })
  k.pen(upperLine(L, side > 0 ? 0.3 : 0.14, side > 0 ? 0.86 : 0.7, 10).map(([x, y]) => [x, y - w * 0.45]), { ...lc, w: w * 1.1, p: 0.8, boil: 0.25 })
  const n = o.lashes ?? 4
  for (let i = 0; i < n; i++) {
    const t = side > 0 ? 0.7 + i * 0.075 : 0.3 - i * 0.075
    const x = L.cx - L.hw + 2 * L.hw * t
    const y = L.top(x)
    const out = side * (0.5 + i * 0.25)
    k.pen([[x, y - 1], [x + out * L.hh * 0.12, y - L.hh * 0.16], [x + out * L.hh * 0.26, y - L.hh * 0.22]], { ...lc, w: w * 0.62, p: 0.85, boil: 0.3 })
  }
  k.pen(lowerLine(L, side > 0 ? 0.3 : 0.12, side > 0 ? 0.88 : 0.7, 10), { ink: o.soft ?? 'sepia', w: Math.max(1.8, w * 0.5), p: 0.45, boil: 0.25 })
  const cr = upperLine(L, side > 0 ? 0.24 : 0.12, side > 0 ? 0.88 : 0.76, 10).map(([x, y]) => [x, y - L.hh * 0.34 - L.hh * 0.06 * Math.sin(((x - L.cx + L.hw) / (2 * L.hw)) * Math.PI)])
  k.pen(cr, { ink: o.soft ?? 'sepia', w: Math.max(1.8, w * 0.55), p: 0.42, boil: 0.25 })
}

export function eyelid(k, rig, name, L, o = {}) {
  const skin = o.skin ?? SKIN
  rig.bone(name, { parent: o.parent ?? null, at: [L.cx, L.top(L.cx) - 2] })
  k.bind(rig.rigid(name), () => {
    const sh = []
    for (const p of upperLine(L, 0, 1, 14)) sh.push([p[0], p[1] - L.hh * 0.2])
    for (const p of lowerLine(L, 1, 0, 14)) sh.push([p[0], p[1] + 2])
    coat(k, sh, { color: skin.base, w: Math.max(4, L.hh * 0.3), angle: 4, inset: 1 })
    tint(k, sh, skin.shade, { w: Math.max(3, L.hh * 0.2), p: 0.4, angle: -10 })
    k.pen(lowerLine(L, 0.02, 0.98, 14), { color: '#2E1F1A', body: 0.95, w: Math.max(3, L.hh * 0.07), p: 0.9, boil: 0.25 })
  })
  rig.set(name, { sy: 0.02, sx: 0 })
  return (v) => rig.set(name, { sy: 0.02 + 0.98 * clamp(v), sx: v > 0.02 ? 1 : 0 })
}

export function brow(k, rig, name, at, len, o = {}) {
  const side = o.side ?? 1
  const R = rng(k.seed, 'brow', at[0], at[1])
  rig.bone(name, { parent: o.parent ?? null, at })
  k.bind(rig.rigid(name), () => {
    const arch = o.arch ?? 0.16
    const pts = []
    for (let i = 0; i <= 8; i++) {
      const t = i / 8
      const x = at[0] + side * (t - 0.5) * len
      const y = at[1] - Math.sin(t * Math.PI * 0.92 + 0.12) * len * arch + (t - 0.5) * len * 0.08
      pts.push([x, y])
    }
    for (let j = 0; j < (o.hairs ?? 14); j++) {
      const t = j / ((o.hairs ?? 14) - 1)
      const i = Math.min(7, Math.floor(t * 8))
      const p = pts[i]
      const q = pts[i + 1]
      const th = (1 - Math.abs(t - 0.28) * 1.2) * (o.w ?? 9)
      const ang = Math.atan2(q[1] - p[1], q[0] - p[0])
      const lean = side * 0.5
      k.pen([[p[0] - Math.cos(ang + lean) * th * 0.6, p[1] + th * 0.5], [p[0] + Math.cos(ang - lean) * th * 0.9, p[1] - th * 0.4 + R() * 2]], { color: o.color ?? C.bark, w: 2.4, p: 0.7 + R() * 0.2, body: 0.85, boil: 0.3 })
    }
    k.wax(pts, { color: o.color ?? C.bark, w: (o.w ?? 9) * 0.9, p: 0.55, boil: 0.2 })
  })
  return (lift = 0, tilt = 0) => rig.set(name, { ty: -lift, rot: tilt * side })
}

export function nose(k, x, y, s, o = {}) {
  const skin = o.skin ?? SKIN
  const side = o.light ?? -1
  tint(k, ellipse(x - side * s * 0.34, y - s * 0.5, s * 0.22, s * 0.9, 12), skin.shade, { w: s * 0.18, p: 0.5, angle: 80 })
  tint(k, ellipse(x, y + s * 0.04, s * 0.62, s * 0.36, 14), skin.shade, { w: s * 0.2, p: 0.42, angle: 10 })
  coat(k, ellipse(x + side * s * 0.12, y - s * 0.12, s * 0.2, s * 0.14, 10), { color: skin.light, w: s * 0.1, angle: 20, inset: 0, p: 0.8 })
  for (const d of [-1, 1]) {
    const nx = x + d * s * 0.3
    k.pen([[nx - d * s * 0.04, y + s * 0.02], [nx + d * s * 0.1, y + s * 0.14], [nx + d * s * 0.02, y + s * 0.26]], { ink: o.ink ?? 'sepia', w: 2.6, p: 0.75, boil: 0.25 })
  }
  k.pen([[x - side * s * 0.5, y + s * 0.02], [x - side * s * 0.54, y - s * 0.3], [x - side * s * 0.36, y - s * 0.8]], { ink: o.ink ?? 'sepia', w: 2, p: 0.35, boil: 0.25 })
}

export function mouth(k, rig, at, hw, o = {}) {
  const [x, y] = at
  const skin = o.skin ?? SKIN
  const parent = o.parent ?? null
  rig.bone('mouthL', { parent, at: [x, y], tip: [x - hw, y] })
  rig.bone('mouthR', { parent, at: [x, y], tip: [x + hw, y] })
  rig.bone('jaw', { parent, at: [x, y + 2] })
  rig.bone('gape', { parent, at: [x, y] })
  k.bind(rig.rigid('gape'), () => {
    const inner = ellipse(x, y + hw * 0.26, hw * 0.62, hw * 0.34, 18)
    coat(k, inner, { color: '#5A2630', w: hw * 0.12, angle: 10, inset: 0 })
    tint(k, ellipse(x, y + hw * 0.46, hw * 0.38, hw * 0.14, 12), C.rose, { w: hw * 0.1, p: 0.9, angle: 0, register: 0 })
    k.pen([[x - hw * 0.4, y + hw * 0.02], [x, y - hw * 0.02], [x + hw * 0.4, y + hw * 0.02]], { ink: 'white', w: hw * 0.1, p: 0.7, boil: 0.2 })
  })
  k.bind(rig.rigid('jaw'), () => {
    const lip = arc(x, y + hw * 0.08, hw * 0.46, 0.2, Math.PI - 0.2, 10, hw * 0.26)
    tint(k, [...lip, ...arc(x, y + hw * 0.08, hw * 0.34, Math.PI - 0.3, 0.3, 8, hw * 0.12)], o.lip ?? C.rose, { w: hw * 0.1, p: 0.6, angle: 0 })
    k.pen(arc(x, y + hw * 0.1, hw * 0.4, 0.45, Math.PI - 0.45, 8, hw * 0.26), { ink: o.ink ?? 'sepia', w: 2.2, p: 0.45, boil: 0.25 })
    tint(k, ellipse(x, y + hw * 0.62, hw * 0.42, hw * 0.12, 12), skin.shade, { w: hw * 0.1, p: 0.45, angle: 0 })
  })
  const J = [[x - hw, y - hw * 0.02], [x - hw * 0.5, y + hw * 0.12], [x, y + hw * 0.14], [x + hw * 0.5, y + hw * 0.12], [x + hw, y - hw * 0.02]]
  k.bind(rig.along([[x - hw, y], [x, y], [x + hw, y]], ['mouthL', 'mouthR'], 0.5), () => {
    k.pen(J, { ink: o.ink ?? 'sepia', w: 3, p: 0.85, boil: 0.3 })
    for (const d of [-1, 1]) k.pen([[x + d * hw * 1.02, y - hw * 0.1], [x + d * hw * 1.1, y + hw * 0.02], [x + d * hw * 1.02, y + hw * 0.12]], { ink: o.ink ?? 'sepia', w: 2, p: 0.4, boil: 0.3 })
  })
  rig.set('gape', { sy: 0.04, sx: 0.6 })
  return (smile = 0, open = 0) => {
    rig.set('mouthL', { rot: smile * 0.34, sx: 1 + smile * 0.06 })
    rig.set('mouthR', { rot: -smile * 0.34, sx: 1 + smile * 0.06 })
    rig.set('gape', { sy: 0.04 + open * 1.1, sx: 0.6 + open * 0.3 - smile * 0.1, ty: -smile * hw * 0.04 })
    rig.set('jaw', { ty: open * hw * 0.5 - smile * hw * 0.06 })
  }
}

export function freckles(k, x, y, s = 1, o = {}) {
  const pts = o.flip ? [[-1, 0], [0.6, -0.5], [1.2, 0.7]] : [[1, 0], [-0.6, -0.5], [-1.2, 0.7]]
  for (const [dx, dy] of pts) k.dot(x + dx * 10 * s, y + dy * 10 * s, 2.6 * s, { ink: o.ink ?? 'sepia', boil: 0.15 })
}

export function headArc(cx, cy, hw, hh, a0, a1, o = {}) {
  const n = o.n ?? 32
  const pts = []
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    const s = Math.sin(a)
    const c = Math.cos(a)
    const chin = s > 0 ? 1 - (o.chin ?? 0.3) * Math.pow(s, 3) : 1
    const cheek = 1 + (o.cheek ?? 0.06) * Math.exp(-Math.pow((s - 0.35) / 0.3, 2))
    pts.push([cx + hw * c * chin * cheek, cy + hh * s])
  }
  return pts
}

export function headShape(cx, cy, hw, hh, o = {}) {
  return headArc(cx, cy, hw, hh, 0, TAU, { ...o, n: o.n ?? 48 }).slice(0, -1)
}

export function crescent(cx, cy, hw, hh, side, depth, o = {}) {
  const a0 = side > 0 ? -(o.from ?? 1.2) : Math.PI + (o.from ?? 1.2)
  const a1 = side > 0 ? o.to ?? 1.35 : Math.PI - (o.to ?? 1.35)
  const outer = headArc(cx, cy, hw, hh, a0, a1, o)
  const inner = headArc(cx - side * depth, cy + hh * 0.03, hw - depth * 0.3, hh * 0.97, a1, a0, o)
  return outer.concat(inner)
}

export function ear(k, x, y, s, side, o = {}) {
  const skin = o.skin ?? SKIN
  const sh = ellipse(x + side * s * 0.3, y, s * 0.42, s * 0.62, 16, side * 0.2)
  coat(k, sh, { color: skin.base, w: s * 0.14, angle: 70 })
  tint(k, ellipse(x + side * s * 0.34, y + s * 0.04, s * 0.22, s * 0.4, 12, side * 0.2), skin.shade, { w: s * 0.1, p: 0.6, angle: 70 })
  const rim = arc(x + side * s * 0.3, y, s * 0.42, side > 0 ? -1.9 : Math.PI - 1.2, side > 0 ? 1.2 : Math.PI + 1.9, 10, s * 0.62)
  k.pen(rim, { ink: o.ink ?? 'sepia', w: 2.6, p: 0.7, boil: 0.25 })
  k.pen([[x + side * s * 0.36, y - s * 0.26], [x + side * s * 0.5, y - s * 0.04], [x + side * s * 0.38, y + s * 0.24]], { ink: o.ink ?? 'sepia', w: 2, p: 0.45, boil: 0.25 })
}

export function lock(root, tip, w, bend = 0, n = 10) {
  const dx = tip[0] - root[0]
  const dy = tip[1] - root[1]
  const L = Math.hypot(dx, dy) || 1
  const nx = -dy / L
  const ny = dx / L
  const mid = (t) => [root[0] + dx * t + nx * bend * Math.sin(Math.PI * t), root[1] + dy * t + ny * bend * Math.sin(Math.PI * t)]
  const left = []
  const right = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const m = mid(t)
    const h = (w / 2) * Math.pow(1 - t, 0.7) * (0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, t * 1.6 + 0.3)))
    left.push([m[0] + nx * h, m[1] + ny * h])
    right.push([m[0] - nx * h, m[1] - ny * h])
  }
  const spine = []
  for (let i = 0; i <= n; i++) spine.push(mid(i / n))
  return { poly: left.concat(right.reverse()), spine, mid }
}

export function hairLocks(k, locks, o = {}) {
  const R = rng(k.seed, 'locks', locks.length)
  const colors = o.colors ?? [C.umber, C.bark, '#3A2A20']
  for (const [i, L] of locks.entries()) {
    tint(k, L.poly, colors[i % 2], { w: o.w ?? 16, p: 0.95, angle: o.angle ?? 80, register: 0.1, gap: (o.w ?? 16) * 0.5 })
  }
  for (const L of locks) {
    const off = (R() - 0.5) * 0.3
    const s = L.spine.map((p, j) => [p[0] + off * 20 * Math.sin((j / L.spine.length) * Math.PI), p[1]])
    k.pen(s.slice(0, -1), { color: colors[2], w: 2.2, p: 0.55 + R() * 0.2, body: 0.9, boil: 0.25 })
    if (R() < 0.6) k.pen(L.spine.slice(1, Math.ceil(L.spine.length * 0.6)).map(([x, y]) => [x + 6, y]), { color: o.sheen ?? C.sand, w: 3, p: 0.5, body: 0.6, boil: 0.25 })
  }
}
