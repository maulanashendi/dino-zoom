import { rng, clamp } from '../engine/rng.js'
import { dense } from '../engine/geom.js'

// Rim light: a band of light crayon just inside the edges of a silhouette that face the light.
// poly is a closed outline in scene units (y down). light is the direction toward the light, e.g. [-1, -1] for upper
// left. The band is broken into hand-sized runs, widest where the edge looks straight at the light, and it never
// leaves the silhouette, so it reads as light on the form rather than a halo. Draw it inside the same ink.bind as the
// coat so it follows the bones. colors: outer to inner, e.g. [C.tangerine, C.marigold, C.butter].
export function rim(ink, poly, o = {}) {
  const pts = dense(poly, true, o.step ?? 5)
  const n = pts.length
  if (n < 4) return
  const R = rng(ink.seed, 'rim', pts[0][0], pts[0][1])
  let lx = o.light?.[0] ?? -1
  let ly = o.light?.[1] ?? -1
  const ll = Math.hypot(lx, ly) || 1
  lx /= ll
  ly /= ll
  let area = 0
  for (let i = 0; i < n; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % n]
    area += a[0] * b[1] - b[0] * a[1]
  }
  // y points down, so a positive shoelace area winds clockwise on screen and (-ty, tx) points inward
  const out = area > 0 ? -1 : 1
  const reach = o.reach ?? 0.3
  const w = o.w ?? 9
  const colors = o.colors ?? [o.color ?? '#F3B733']
  const nrm = []
  const face = []
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 2 + n) % n]
    const b = pts[(i + 2) % n]
    const tx = b[0] - a[0]
    const ty = b[1] - a[1]
    const l = Math.hypot(tx, ty) || 1
    const nx = (-ty / l) * out
    const ny = (tx / l) * out
    nrm.push([nx, ny])
    // o.keep limits the band to part of the outline (a piece of a cut-out figure), with normals from the whole
    face.push(o.keep && !o.keep(pts[i][0], pts[i][1]) ? -2 : nx * lx + ny * ly)
  }
  // start the walk on a dark point so no lit run is cut at the seam of the loop
  let i0 = 0
  for (let i = 1; i < n; i++) if (face[i] < face[i0]) i0 = i
  const runs = []
  let cur = null
  for (let k = 0; k <= n; k++) {
    const i = (i0 + k) % n
    if (face[i] > reach && k < n) (cur ??= []).push(i)
    else if (cur) {
      runs.push(cur)
      cur = null
    }
  }
  const minRun = o.min ?? 4
  const piece = o.run ?? 24
  for (const run of runs) {
    if (run.length < minRun) continue
    let j = 0
    while (j < run.length - 2) {
      const len = Math.max(4, Math.round(piece * (0.6 + 0.8 * R())))
      const ids = run.slice(j, Math.min(run.length, j + len + 1))
      j += len - 2 - Math.round(2 * R())
      if (ids.length < 3 || R() < (o.gap ?? 0.15)) continue
      let f = 0
      for (const i of ids) f += face[i]
      f = clamp((f / ids.length - reach) / (1 - reach)) ** 1.5
      colors.forEach((color, c) => {
        // each inner color is thinner and sits a little deeper inside, so the light grades in from the edge
        const k = 1 - c * (o.narrow ?? 0.45)
        const ww = w * k * (0.3 + 0.7 * f) * (0.8 + 0.4 * R())
        const d = (o.inset ?? 0.32) * w + c * w * (o.step2 ?? 0.12)
        const line = ids.map((i) => [pts[i][0] - nrm[i][0] * d, pts[i][1] - nrm[i][1] * d])
        ink[o.tool ?? 'wax'](line, { color, w: ww, p: (o.p ?? 0.85) * (0.6 + 0.4 * f) * (c === 0 ? 0.75 : 1), hand: 0.25, boil: o.boil ?? 0.12 })
      })
    }
  }
}
