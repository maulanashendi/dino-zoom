// Hair that acts (owner, 2026-12-18: the wewe's hair touches Bayu's shoulder, wraps him, tightens and is
// drawn back up into the randu). A strand is a ribbon built straight down in its own rest frame and
// skinned over a chain of bones, one per segment (each vertex blends the two bones round its joint), so
// it bends anywhere along its length. Every frame it is laid along a path: any polyline or function of
// arc length s (0 = root .. len = tip); the kit has the paths the story needs.
//   const h = K.hair(pic, { root: [x, y], n: 7, len, w, spread, paint: { color, shade, light }, seed })
//   h.pose((i, s) => [x, y, z]) per frame: strand i's point at arc length s (use the paths below); z < 0 = behind
//   To pass behind a body: build the same hair (same seed) before the body, then this one after it with
//   { behind: thatHair }: its pieces vanish where z < 0, and the copy behind the body shows there.
//   K.HAIR.hang(root, t, { sway, seed })         falls from root, swinging more toward the tip
//   K.HAIR.reach(root, target, len, k)           bends from hanging toward target (k 0..1), tip on it at 1
//   K.HAIR.wrap(root, c, rx, ry, len, k, { turns, tight }) down to c, then round an ellipse (rx, ry) about it
//   K.HAIR.up(path, k, len)                      the same path drawn up by k * len (the root's side swallows it)
import { shapes as SH } from '../engine/index.js';
import { rng } from '../engine/hash.js';

const clamp = (u) => Math.max(0, Math.min(1, u));
const sm = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };

// one strand: ribbon from (0, 0) down to (0, len) in rest space; n segments, each a bone
export function rope(pic, o = {}) {
  const len = o.len ?? 300, n = o.n ?? 12, seg = len / n, w = o.w ?? 10;
  const bones = [...Array(n)].map(() => pic.bone({}));
  const width = typeof w === 'function' ? w : (t) => w * (1 - 0.75 * t * t) + 1;
  // blend the two bones round the nearest joint; B(j) is the bone of segment j for this piece (a piece that
  // can be cut away, o.cut, has its own copies of the three bones it uses, so it can vanish alone)
  const skinOf = (B) => (x, y) => {
    const f = Math.max(0, Math.min(n - 1e-6, y / seg)), i = Math.floor(f), u = f - i;
    if (u < 0.5) return i === 0 ? [B(0), B(0), 0] : [B(i - 1), B(i), 0.5 + u];
    return i === n - 1 ? [B(i), B(i), 0] : [B(i), B(i + 1), u - 0.5];
  };
  const own = [];
  const paint = { color: o.color ?? '#14121c', shade: { mode: 'soft', at: 0.3, color: o.shade ?? '#07060c' }, light: { amount: 0.35, color: o.light ?? '#3e4656' }, round: 0.5,
    texture: { amount: 0.7, angle: Math.PI / 2 }, strokes: false, edge: { rough: 1.1, pool: 0.3 }, receive: o.receive ?? 0.5, cast: !!o.cast, depth: o.depth ?? 0 };
  // one short piece per segment, overlapping its neighbours by a round cap: a long ribbon is triangulated
  // end to end, and bent those long triangles cut across the bend (a coil filled as one black sheet)
  const ids = [];
  for (let i = 0; i < n; i++) {
    const ya = Math.max(0, (i - 0.15) * seg), yb = Math.min(len, (i + 1.15) * seg), pts = [];
    for (let k = 0; k <= 4; k++) pts.push([0, ya + (yb - ya) * k / 4]);
    let B = (j) => bones[j];
    if (o.cut) { const m = {}; for (let j = Math.max(0, i - 1); j <= Math.min(n - 1, i + 1); j++) m[j] = pic.bone({}); own.push({ i, m }); B = (j) => m[j]; }
    ids.push(pic.shape({ points: SH.ribbon(pts, (t) => width((ya + (yb - ya) * t) / len), { cap: { start: i === 0 ? o.cap ?? 'round' : 'round', end: i === n - 1 ? 'point' : 'round' } }), skin: skinOf(B), ...paint }));
  }
  // lay it along at(s) (picture coords): bone i maps its rest segment onto the chord from at(i seg) to at((i + 1) seg)
  // at(s) may give a third value, z: below 0 the strand is behind (a cut piece there vanishes)
  const pose = (at) => {
    let a = at(0); const T = [];
    for (let i = 0; i < n; i++) {
      const b = at((i + 1) * seg), dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1e-6, rot = Math.atan2(-dx, dy), sy = d / seg;
      const c = Math.cos(rot), s = Math.sin(rot), y0 = i * seg;
      T.push({ rot, sx: 1, sy, x: a[0] + s * sy * y0, y: a[1] - c * sy * y0 });
      if (!o.cut) bones[i].set(T[i]);
      a = b;
    }
    for (const { i, m } of own) {
      const mid = at((i + 0.5) * seg), back = (mid[2] ?? 1) < 0;
      for (const j in m) m[j].set(back ? { rot: 0, sx: 0, sy: 0, x: mid[0], y: mid[1] } : T[j]);
    }
  };
  pose((s) => [o.root?.[0] ?? 0, (o.root?.[1] ?? 0) + s]);
  return { pose, len, n, ids, bones };
}

// a lock of strands from one root, each its own length, width, shade and phase
export function hair(pic, o = {}) {
  const R = rng(pic.seed, 'hair', o.seed ?? 1), N = o.n ?? 7, len = o.len ?? 400, root = o.root ?? [0, 0], sp = o.spread ?? 30, p = o.paint ?? {};
  const strands = [...Array(N)].map((_, i) => {
    const k = N > 1 ? i / (N - 1) - 0.5 : 0, L = len * R.range(0.85, 1.08), dx = k * sp + R.signed(sp * 0.12);
    const r = rope(pic, { cut: !!o.behind, len: L, n: o.segs ?? 14, w: (o.w ?? 12) * R.range(0.7, 1.15), color: R() < 0.5 ? p.color ?? '#14121c' : p.alt ?? p.color ?? '#1a1826', shade: p.shade, light: p.light, depth: o.depth, cast: o.cast });
    return { r, dx, L, ph: R.range(0, 6.28), k };
  });
  return {
    strands,
    // f(i, s, strand) -> [x, y]: strand i's point at arc length s; strand carries { dx, L, ph, k }
    pose(f) { strands.forEach((st, i) => st.r.pose((s) => f(i, Math.min(s, st.L), st))); o.behind?.pose(f); },
    root,
  };
}

// ---- the paths (arc length s from the root; every path keeps the strand's length)
// resample a dense polyline at arc length s
function along(pts) {
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return (s) => {
    if (s <= 0) return pts[0];
    let i = 1; while (i < pts.length - 1 && cum[i] < s) i++;
    if (s >= cum[pts.length - 1]) { const a = pts[pts.length - 2], b = pts[pts.length - 1], d = cum[pts.length - 1] - cum[pts.length - 2] || 1, e = (s - cum[pts.length - 1]) / d; return [b[0] + (b[0] - a[0]) * e, b[1] + (b[1] - a[1]) * e]; }
    const u = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), a = pts[i - 1], b = pts[i];
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (a[2] ?? 1) + ((b[2] ?? 1) - (a[2] ?? 1)) * u];
  };
}
export const HAIR = {
  along,
  // hanging: straight down, swinging as a pendulum whose lower part lags (more toward the tip)
  hang: (root, t, o = {}) => (s, st = {}) => {
    const q = s / (st.L ?? 400), ph = (st.ph ?? 0) + (o.seed ?? 0);
    const x = root[0] + (st.dx ?? 0) * (1 - 0.4 * q) + (o.sway ?? 12) * (Math.sin(t * 0.9 + ph - q * 1.6) * q * q + 0.3 * Math.sin(t * 2.1 + ph * 2 - q * 3) * q);
    return [x, root[1] + s * (1 - 0.02 * q)];
  },
  // reaching: a curve from the root that bends toward the target; at k = 1 the tip lies on it (if it can)
  reach: (root, target, len, k) => {
    const pts = [], c = [root[0] + (target[0] - root[0]) * 0.1, root[1] + (target[1] - root[1]) * 0.75];
    for (let i = 0; i <= 32; i++) {
      const u = i / 32, hang = [root[0], root[1] + len * u];
      const bz = [(1 - u) * (1 - u) * root[0] + 2 * u * (1 - u) * c[0] + u * u * target[0], (1 - u) * (1 - u) * root[1] + 2 * u * (1 - u) * c[1] + u * u * target[1]];
      const e = sm(k) * Math.min(1, u * 1.4 + 0.2); pts.push([hang[0] + (bz[0] - hang[0]) * e, hang[1] + (bz[1] - hang[1]) * e]);
    }
    return along(pts);
  },
  // wrapping: down from the root to the top of the ellipse round c, then round it (turns, front and back
  // crossing as a lattice), drawn in by `tight` (1 = the ellipse at its size, smaller = squeezing)
  wrap: (root, c, rx, ry, len, k, o = {}) => {
    const turns = o.turns ?? 2, tight = o.tight ?? 1, ph = o.ph ?? 0, pts = [root];
    const top = [c[0] + (o.side ?? 0.3) * rx, c[1] - ry];
    for (let i = 1; i <= 12; i++) { const u = i / 12; pts.push([root[0] + (top[0] - root[0]) * u, root[1] + (top[1] - root[1]) * u]); }
    const coil = Math.max(0, len - Math.hypot(top[0] - root[0], top[1] - root[1])) * sm(k);
    for (let i = 1, s = 0; s < coil && i < 400; i++) {
      // round a cylinder seen a little from above: the near half of each turn sags, the far half rises;
      // the turns go down the body by 2 ry over `turns`
      const a = Math.asin(Math.max(-1, Math.min(1, (o.side ?? 0.3)))) + i * 0.1, drop = (i * 0.1) / (2 * Math.PI * turns) * ry * 2;
      const p = [c[0] + Math.sin(a) * rx * tight, c[1] - ry + drop + (1 - Math.cos(a)) * ry * 0.28 * tight, -Math.cos(a)];   // the sagging half is the near one
      s += Math.hypot(p[0] - pts[pts.length - 1][0], p[1] - pts[pts.length - 1][1]); pts.push(p);
    }
    // what is left of the strand hangs from where the coil ends
    const e = pts[pts.length - 1]; for (let i = 1; i <= 8; i++) pts.push([e[0], e[1] + len * i / 8, e[2] ?? 1]);
    return along(pts);
  },
  // drawn up: the strand slides back along its path toward the root (its root side is lost in the leaves)
  up: (path, k, len) => (s) => { const p = path(s); return [p[0], p[1] - sm(k) * len]; },
};
