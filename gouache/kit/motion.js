// The principles of animation as small pure functions of time t (seconds). Everything here is
// deterministic and seekable: any frame can be rendered alone (a film tool jumps to t = 7.3).
// Simulated parts (springs, a pendulum) are integrated once at a fixed step from t0 and cached.
//
//   keys()        timing and spacing: poses on a timeline, each segment with its own ease
//                 (io = slow in / slow out and a stop, cr = flows through, back = overshoot)
//   anticipate()  the action curve: a small move against the action, the action, overshoot, settle
//   follow()      second-order dynamics on any signal: follow-through, drag, overlapping action
//                 (f = how fast, z = damping: < 1 overshoots, r < 0 anticipates the input)
//   pendulum()    a hanging thing (a lantern) swinging from a pivot that moves
//   squash()      squash and stretch that keeps the area: [sx, sy] for a stretch s along an axis
//   place()       put a bone so its rest pivot lands on a new point, rotated and scaled about it
//   tremor()      a fear tremble: smooth noise, never a sine (a sine reads as a machine)

const clamp01 = (u) => Math.max(0, Math.min(1, u));
const lerp = (a, b, u) => a + (b - a) * u;

export const ease = {
  linear: (u) => u,
  io: (u) => u * u * u * (u * (u * 6 - 15) + 10),            // smootherstep: slow in, slow out
  in: (u) => u * u * u,                                         // slow out of the key, fast into the next
  out: (u) => 1 - (1 - u) ** 3,                                 // fast out, slow into the next key
  back: (u, s = 1.6) => 1 + (s + 1) * (u - 1) ** 3 + s * (u - 1) ** 2,   // overshoot and settle
  antic: (u, s = 1.4) => (s + 1) * u ** 3 - s * u * u,          // pull back first, then go
  step: (u) => (u < 1 ? 0 : 1),
};

// A track of keys [t, value, easeName?]. value: a number, an array or an object of numbers.
// The ease of a key shapes the segment that ARRIVES at it. 'cr' segments pass through their
// keys on a Catmull-Rom curve (no stop): use them for a continuous gesture, 'io' for a hold.
export function keys(list) {
  const K = list.map(([t, v, e = 'io']) => ({ t, v, e }));
  const mapv = (f, ...vs) => {
    const a = vs[0];
    if (typeof a === 'number') return f(...vs);
    if (Array.isArray(a)) return a.map((_, i) => mapv(f, ...vs.map((v) => v[i])));
    const o = {}; for (const k in a) o[k] = mapv(f, ...vs.map((v) => v[k])); return o;
  };
  return (t) => {
    if (t <= K[0].t) return K[0].v;
    const n = K.length;
    if (t >= K[n - 1].t) return K[n - 1].v;
    let i = 0; while (K[i + 1].t < t) i++;
    const a = K[i], b = K[i + 1], u = (t - a.t) / (b.t - a.t);
    if (b.e === 'cr') {
      const p0 = K[Math.max(0, i - 1)], p3 = K[Math.min(n - 1, i + 2)];
      // non-uniform Catmull-Rom (tangents scaled by the neighbouring intervals)
      const d = b.t - a.t;
      return mapv((v0, v1, v2, v3) => {
        const m1 = a === p0 ? 0 : ((v2 - v0) / (b.t - p0.t)) * d, m2 = b === p3 ? 0 : ((v3 - v1) / (p3.t - a.t)) * d;
        const u2 = u * u, u3 = u2 * u;
        return (2 * u3 - 3 * u2 + 1) * v1 + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * v2 + (u3 - u2) * m2;
      }, p0.v, a.v, b.v, p3.v);
    }
    const w = (ease[b.e] ?? ease.io)(u);
    return mapv((x, y) => x + (y - x) * w, a.v, b.v);
  };
}

// The shape of one action from 0 to 1 over [t0, t0 + dur]: first `back` of the way AGAINST the
// action (anticipation, the first `ant` of the time), the action itself fast, an overshoot of
// `over`, then a settle. Returns 0 before, 1 long after.
export function anticipate(t, t0, dur, o = {}) {
  const ant = o.ant ?? 0.3, back = o.back ?? 0.12, over = o.over ?? 0.08, hit = o.hit ?? 0.3;
  const u = (t - t0) / dur;
  if (u <= 0) return 0;
  if (u < ant) return -back * ease.io(u / ant);                              // wind up
  if (u < ant + hit) return lerp(-back, 1 + over, ease.out((u - ant) / hit)); // the action
  const s = (u - ant - hit) / (1 - ant - hit);
  if (s < 1) return 1 + over * (1 - ease.io(s)) * Math.cos(s * Math.PI * 0.5);  // settle
  return 1;
}

// Second-order dynamics (after t3ssel8r): y follows x(t) like a mass on a damped spring.
// f: natural frequency (Hz), z: damping (1 = no overshoot, 0.3 = wobbly), r: initial response
// (> 1 overshoots at once, < 0 starts against the input: anticipation). x may return a number or
// an array. Integrated at 1/240 s from t0 to t1, cached, linearly read (240 Hz is far below a pop).
export function follow(x, o = {}) {
  const f = o.f ?? 2, z = o.z ?? 0.6, r = o.r ?? 0, dt = 1 / 240, t0 = o.t0 ?? 0, t1 = o.t1 ?? 30;
  const k1 = z / (Math.PI * f), k2 = 1 / ((2 * Math.PI * f) ** 2), k3 = (r * z) / (2 * Math.PI * f);
  const k2s = Math.max(k2, (dt * dt) / 2 + (dt * k1) / 2, dt * k1);
  const x0 = x(t0), arr = Array.isArray(x0), dim = arr ? x0.length : 1, n = Math.ceil((t1 - t0) / dt) + 1;
  const out = new Float32Array(n * dim);
  let xp = arr ? x0.slice() : [x0], y = xp.slice(), yd = new Array(dim).fill(0);
  for (let i = 0; i < n; i++) {
    const t = t0 + i * dt, xv = x(t), xa = arr ? xv : [xv];
    for (let d = 0; d < dim; d++) {
      const xd = (xa[d] - xp[d]) / dt;
      if (i > 0) { y[d] += dt * yd[d]; yd[d] += (dt * (xa[d] + k3 * xd - y[d] - k1 * yd[d])) / k2s; }
      out[i * dim + d] = y[d]; xp[d] = xa[d];
    }
  }
  return (t) => {
    const fi = Math.max(0, Math.min(n - 1, (t - t0) / dt)), i = Math.min(n - 2, Math.floor(fi)), u = fi - i;
    if (!arr) return lerp(out[i], out[i + 1], u);
    const v = []; for (let d = 0; d < dim; d++) v.push(lerp(out[i * dim + d], out[(i + 1) * dim + d], u)); return v;
  };
}

// A pendulum of length L (px) hanging from a pivot that moves along pivot(t) = [x, y]. Returns
// its angle from straight down as a bone rotation (rot > 0 swings the bottom toward -x). In the
// pivot's frame gravity becomes (-ax, g - ay), so a pivot that jerks right leaves the bob behind.
// g: px/s^2 (a 1.65 m man of 610 px: ~3600).
// damp: fraction of swing lost per second. kick(t) optional extra angular acceleration (a shake).
export function pendulum(pivot, o = {}) {
  const L = o.L ?? 100, g = o.g ?? 3600, damp = o.damp ?? 0.9, dt = 1 / 480, t0 = o.t0 ?? 0, t1 = o.t1 ?? 30;
  const n = Math.ceil((t1 - t0) / dt) + 1, out = new Float32Array(n);
  let th = o.th0 ?? 0, w = 0;
  const p = (t) => pivot(t);
  for (let i = 0; i < n; i++) {
    const t = t0 + i * dt;
    if (i > 0) {
      // pivot acceleration by central difference
      // over 1/60 s: the pivot path may be read from cached samples, whose kinks are noise at 1/480
      const hd = 1 / 60, a = p(t - hd), b = p(t), c = p(t + hd);
      const ax = (a[0] - 2 * b[0] + c[0]) / (hd * hd), ay = (a[1] - 2 * b[1] + c[1]) / (hd * hd);
      // bob at pivot + L * (-sin th, cos th) in a y-down picture; th = bone rotation (rot > 0 swings the bob to -x)
      let acc = (-(g - ay) * Math.sin(th) + ax * Math.cos(th)) / L - damp * (o.dampAt ? o.dampAt(t) : 1) * 2 * w + (o.kick ? o.kick(t) : 0);
      // a stop (a handle in a fist): past `limit` a stiff, damped spring pushes it back
      const lim = o.limit ?? 1.2, over = Math.abs(th) - lim;
      if (over > 0) acc -= Math.sign(th) * over * 260 + w * 10;   // soft: a hard stop is itself a pop
      w += acc * dt; th += w * dt;
    }
    out[i] = th;
  }
  return (t) => { const fi = Math.max(0, Math.min(n - 1, (t - t0) / dt)), i = Math.min(n - 2, Math.floor(fi)), u = fi - i; return lerp(out[i], out[i + 1], u); };
}

// squash and stretch keeping the area: s > 1 stretches along the axis, s < 1 squashes
export const squash = (s) => [1 / Math.sqrt(s), Math.sqrt(s)];   // [across, along]: area kept (sx * sy = 1)

// Put bone b so that its rest point `rest` lands on `now`, rotated by rot and scaled (sx, sy in the
// rest frame's axes) about that point. Returns the bone's map, to carry children's pivots.
export function place(b, rest, now, rot = 0, sx = 1, sy = 1) {
  const c = Math.cos(rot), s = Math.sin(rot);
  // world = R * S * p + T, with R*S*rest + T = now
  const m = [c * sx, s * sx, -s * sy, c * sy];
  const tx = now[0] - (m[0] * rest[0] + m[2] * rest[1]), ty = now[1] - (m[1] * rest[0] + m[3] * rest[1]);
  b.set({ x: tx, y: ty, rot, sx, sy });
  return (p) => [m[0] * p[0] + m[2] * p[1] + tx, m[1] * p[0] + m[3] * p[1] + ty];
}

// smooth value noise in -1..1 (cubic interpolation of hashed values): for tremors and drift
export function noise1(x, seed = 0) {
  const h = (i) => { const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  const i = Math.floor(x), u = x - i, w = u * u * (3 - 2 * u);
  return h(i) + (h(i + 1) - h(i)) * w;
}

// a tremble of amplitude 1 at `hz` (fear: 6-9 Hz, small), made of two noise octaves
export const tremor = (t, hz = 7, seed = 0) => 0.7 * noise1(t * hz, seed) + 0.3 * noise1(t * hz * 2.3, seed + 5);

// how far an envelope is in: 0 before t0, rising over `att`, holding, falling over `rel` after t1
export function envelope(t, t0, t1, att = 0.3, rel = 0.5) {
  if (t < t0 || t > t1 + rel) return 0;
  if (t < t0 + att) return ease.io((t - t0) / att);
  if (t <= t1) return 1;
  return 1 - ease.io((t - t1) / rel);
}

export { clamp01, lerp };
