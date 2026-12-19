// Light at night (owner, 2026-12-18: kit Cahaya): a pelita whose flame lives, a moon that rises behind
// clouds, and the time of day running from maghrib into night on ONE plate (no second build, no cut).
//   const p = K.pelita(pic, x, y, s, { bone, intensity, range, floor })   (x, y) = its foot; s = 1: ~130 px with flame
//   p.tick(t, { k, wind })   per frame: the flame flickers and leans; k 0..1 its size (0 = out, the light too)
//   p.flame                  the flame's bone (an aperture can sit on it: K.aperture(pic, { kind: K.FLAME(w, h, true), bone: p.flame }))
//   const m = K.bulan(pic, x, y, r, { sky, glow, light, core })   -> { bone, tick(t), rise(k, y0) }
//   K.awan(pic, box, { n, color, light, seed }) -> { tick(t) }       thin clouds that drift (put them after the moon)
//   K.waktu(pic, k, { from, to, lamps, stars })  per frame: k 0 = maghrib .. 1 = malam. Moves the picture's
//                            dusk glaze, sky fill, haze, key and bloom between two presets (K.MAGHRIB, K.MALAM),
//                            brings the given lamps up (light indices) and the stars out (sparkle indices)
//   K.FLAME(w, h, centred)   the flame's outline (base at 0, tip at -h; centred: round its middle)
import { shapes as SH } from '../engine/index.js';
import { mix } from '../engine/color.js';
import { rng } from '../engine/hash.js';
import { noise1 } from './motion.js';

const clamp = (u) => Math.max(0, Math.min(1, u));
const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const hx = (c) => '#' + c.map((v) => Math.round(clamp(v) * 255).toString(16).padStart(2, '0')).join('');

// a flame: round at its foot, widest a third of the way up, drawn to a point
export function FLAME(w, h, centred = false) {
  const pts = [], n = 22, dy = centred ? h * 0.42 : 0;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, u = (1 - Math.cos(a)) / 2;           // u: 0 at the foot .. 1 at the tip
    pts.push([w * Math.sin(a) * Math.pow(1 - u, 0.85) * (1 + 0.5 * u), -u * h + dy]);
  }
  return pts;
}

const TIN = ['#8a8478', '#5e5a54', '#3a3834', '#24221f'];
export function pelita(pic, x, y, s = 1, o = {}) {
  const root = pic.bone({ x, y, parent: o.bone });
  const metal = { ramp: o.tin ?? TIN, rampVariety: 0.3, shade: { mode: 'cut', at: 0.15 }, round: 0.6, receive: 0.3, texture: { amount: 0.7 }, strokes: false, edge: { rough: 1, pool: 0.5, inner: 4 } };
  // a tin of oil, a narrower neck soldered on it, the wick's tube
  pic.shape({ bone: root, points: SH.slab(0, -24 * s, 56 * s, 48 * s, 0.3), ...metal });
  pic.shape({ bone: root, points: SH.slab(0, -50 * s, 30 * s, 10 * s, 0.4), ...metal });
  pic.shape({ bone: root, points: SH.slab(0, -60 * s, 9 * s, 16 * s, 0.3), ...metal, ramp: TIN.slice(1) });
  pic.shape({ bone: root, points: SH.slab(-4 * s, -24 * s, 34 * s, 4 * s, 0.5), color: '#2a2824', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.8, inner: 2 }, receive: 0.4 });   // a seam
  pic.shape({ bone: root, points: SH.ribbon([[0, -66 * s], [0.5 * s, -72 * s]], 3 * s, { cap: { start: 'flat', end: 'round' } }), color: '#1a1412', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.3, inner: 1 }, receive: 0 });
  // the flame: an outer orange, a pale core, a blue foot; built round its bone (lesson 77)
  const fy = -70 * s, flame = pic.bone({ x: 0, y: fy, parent: root });
  const fl = (w, h, color, emissive, dy = 0) => pic.shape({ bone: flame, points: FLAME(w * s, h * s).map(([a, b]) => [a, b + dy * s]), color, emissive, shade: null, round: 0,
    texture: { amount: 0.4, angle: -1.57 }, strokes: false, edge: { soft: 3 * s, rough: 1.2 }, receive: 0 });
  fl(11, 50, o.flame ?? '#f39a3a', 1.3);
  fl(6.5, 30, '#ffe7a6', 1.7, -2);
  fl(4, 6, '#5d7cc8', 0.8, 1);
  const light = pic.light({ x: x, y: y + fy - 14 * s, z: 40 * s, color: o.light ?? '#ffb45c', intensity: o.intensity ?? 2.6, range: o.range ?? 520 * s, rim: 1, bloom: 34 * s, floor: o.floor ?? y });
  const seed = (x * 7 + y * 13) % 97;
  return { root, flame, light,
    tick(t, q = {}) {
      const k = q.k ?? 1, f = 1 + 0.09 * noise1(t * 6.5, seed) + 0.05 * noise1(t * 15, seed + 3);   // a flame never holds still
      const lean = (q.wind ?? 0) * 0.35 + 0.07 * noise1(t * 2.3, seed + 7);
      flame.set({ sx: k > 0 ? Math.sqrt(k) * (1 - 0.4 * (f - 1)) : 0, sy: k > 0 ? k * f : 0, rot: lean });
      // the light stands a little above the wick: where the flame is, read from the bone
      const m = flame.matrix();
      pic.moveLight(light, m[4] + Math.sin(lean) * 18 * s, m[5] - 16 * s * k, k * (0.85 + 1.6 * (f - 1)));
    } };
}

// The moon: a pale disc with two faint seas, a halo round it in the sky's air, and a glow core.
export function bulan(pic, x, y, r, o = {}) {
  const bone = pic.bone({ x, y, parent: o.bone });
  const sky = o.sky ?? '#2c3656', pale = o.color ?? '#f2ecd6';
  // the halo: rings of the sky's own paint, lifted toward the moon (a wash, soft edges)
  [[3.4, 0.22], [2.3, 0.42], [1.55, 0.68]].forEach(([q, a], i) => pic.shape({ bone, points: SH.blob(0, 0, r * q, r * q, { seed: 11 + i, n: 14, irregular: 0.03 }),
    color: hx(mix(sky, pale, a * (o.glow ?? 1))), shade: null, round: 0, texture: null, strokes: false, edge: { soft: r * q * 0.35, rough: 0 }, receive: 0, emissive: 0.05 }));
  pic.shape({ bone, points: SH.blob(0, 0, r, r, { seed: 5, n: 16, irregular: 0.015 }), ramp: [pale, hx(mix(pale, '#c9c2b0', 0.6))], rampVariety: 0.2, shade: { mode: 'soft', at: 0.4, soft: 0.8 },
    round: 0.4, texture: { amount: 0.5 }, strokes: false, edge: { rough: 0.8, pool: 0.15, inner: 5 }, receive: 0, emissive: 0.95 });
  [[-0.3, -0.2, 0.32, 0.22], [0.25, 0.15, 0.24, 0.3], [0.05, -0.45, 0.14, 0.1]].forEach(([a, b, w, h], i) => pic.shape({ bone, points: SH.blob(a * r, b * r, w * r, h * r, { seed: 21 + i, n: 9, irregular: 0.2 }),
    color: '#cfc6ae', shade: null, round: 0, texture: { amount: 0.6 }, strokes: false, edge: { soft: r * 0.08, rough: 0 }, receive: 0, emissive: 0.45 }));
  const core = pic.sparkle({ x, y, size: r * 1.3, kind: 'core', color: '#cfd8ff', intensity: o.core ?? 0.5 });
  const light = o.light ? pic.light({ x, y, z: r * 8, color: '#9fb4e8', intensity: o.light, range: r * 40, rim: 1.4 }) : null;
  const at = (dy) => { bone.set({ y: y + dy }); const m = bone.matrix(); pic.moveSparkle(core, m[4], m[5]); if (light != null) pic.moveLight(light, m[4], m[5]); };
  return { bone, light,
    rise(k, y0 = y + r * 6) { at((y0 - y) * (1 - ease(k))); },              // from y0 (behind the roofs) up to its place
    tick(t) { pic.moveSparkle(core, bone.matrix()[4], bone.matrix()[5], 0.9 + 0.1 * noise1(t * 0.7, 3)); } };
}

// Thin clouds in long bands that drift sideways (and wrap): put them after the moon to cross it.
export function awan(pic, box, o = {}) {
  const [x0, y0, x1, y1] = box, R = rng(pic.seed, 'awan', o.seed ?? 1), n = o.n ?? 5, w = x1 - x0, list = [];
  for (let i = 0; i < n; i++) {
    const b = pic.bone({ x: x0 + R() * w, y: y0 + R() * (y1 - y0), parent: o.bone }), cw = R.range(0.07, 0.14) * w, ch = R.range(0.012, 0.022) * w;
    // a band of painted cloud: its top lit by the sky above, its belly darker; facets, a dry ragged edge
    // (a wide soft edge read as streaks over the moon)
    const c = o.color ?? '#3c4766', lit = o.light ?? hx(mix(c, '#ffffff', 0.25));
    pic.shape({ bone: b, points: SH.blob(0, 0, cw, ch, { seed: R() * 1e5, n: 13, irregular: 0.22 }).map(([px, py]) => [px, py > 0 ? py * 0.55 : py]), ramp: o.ramp ?? [lit, c, hx(mix(c, '#000000', 0.2))],
      rampVariety: 0.4, shade: { mode: 'soft', at: 0.1 }, round: 0.5, texture: { amount: 0.4, angle: 0 }, strokes: { flow: 'facet', size: 16, len: 3, straight: true }, edge: { rough: 2, pool: 0.2 }, receive: 0 });
    list.push({ b, x: b.x, v: R.range(6, 16) * (o.speed ?? 1) });
  }
  return { tick(t) { for (const c of list) { let x = c.x + c.v * t - x0; x = ((x % (w * 1.4)) + w * 1.4) % (w * 1.4) - w * 0.2; c.b.set({ x: x0 + x }); } } };
}

// The two ends of the evening. A preset is the picture's look: dusk (the glaze on every paint), the sky
// fill, haze, key light (toward it), bloom tint and vignette.
export const MAGHRIB = { dusk: ['#4a5a8c', 0], fill: ['#f0b890', 0.3], haze: '#c8a8a0', key: [-0.9, -0.35], bloomTint: '#ffc88a', vignette: 0.12, lightWarm: 0.16 };
export const MALAM = { dusk: ['#4a5a8c', 0.78], fill: ['#7088c0', 0.2], haze: '#4a5878', key: [0.3, -1], bloomTint: '#ffcf8a', vignette: 0.3, lightWarm: 0.24 };

export function waktu(pic, k, o = {}) {
  const A = o.from ?? MAGHRIB, B = o.to ?? MALAM, u = ease(k);
  const c = (a, b) => mix(a, b, u), n = (a, b) => a + (b - a) * u;
  pic.dusk = [...c(A.dusk[0], B.dusk[0]), n(A.dusk[1], B.dusk[1])];
  pic.fill = [...c(A.fill[0], B.fill[0]), n(A.fill[1], B.fill[1])];
  pic.haze = c(A.haze, B.haze); pic.bloomTint = c(A.bloomTint, B.bloomTint);
  const kx = n(A.key[0], B.key[0]), ky = n(A.key[1], B.key[1]), kl = Math.hypot(kx, ky) || 1;
  pic.key = [kx / kl, ky / kl]; pic.vignette = n(A.vignette, B.vignette); pic.lightWarm = n(A.lightWarm, B.lightWarm);
  // lamps come up as the light goes (from a third at maghrib), stars come out late
  for (const i of o.lamps ?? []) { const L = pic.lights[i]; pic.moveLight(i, L.x, L.y, 0.35 + 0.65 * ease(k * 1.4)); }
  for (const i of o.stars ?? []) { const s = pic.sparkles[i]; pic.moveSparkle(i, s[0], s[1], ease((k - 0.55) / 0.4)); }
  return pic;
}
