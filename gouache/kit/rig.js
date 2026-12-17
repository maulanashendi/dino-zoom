// Wind: a plant is built once, standing; a second bone that pivots at its root bends it.
// Vertices blend from the still root bone (weight 0 at the root) to the pivot bone (weight 1
// at the top), so the stem curves instead of rotating stiffly. Like dino-zoom's ink.sway().
import { rng } from '../engine/hash.js';

const rigs = new WeakMap();

// returns { bones, weight } to spread into pic.shape({...})
export function sway(pic, root, height, o = {}) {
  const b = pic.bone({});
  const R = rng(pic.seed, 'sway', Math.round(root[0]), Math.round(root[1]));
  const s = { b, root, amp: o.amp ?? 0.035, speed: (o.speed ?? 1) * (0.8 + 0.4 * R()), phase: R() * Math.PI * 2 };
  if (!rigs.has(pic)) rigs.set(pic, []);
  rigs.get(pic).push(s);
  // by distance from the root, so hanging sprays bend as well as standing stems
  const [rx, ry] = root, h = Math.max(1, height);
  const weight = (x, y) => { const t = Math.min(1, Math.hypot(x - rx, y - ry) / h); return t * t * (3 - 2 * t); };
  return { bones: [pic.root, b], weight };
}

// rotate bone b about point (rx, ry): world = T(r) R T(-r)
export function pivot(b, rx, ry, rot) {
  const c = Math.cos(rot), s = Math.sin(rot);
  b.set({ rot, x: rx - (c * rx - s * ry), y: ry - (s * rx + c * ry) });
}

// call once per frame: every sway of the picture moves with its own phase (a breeze, not a metronome)
export function animate(pic, t, wind = 1) {
  for (const s of rigs.get(pic) ?? []) {
    const a = s.amp * wind * (Math.sin(t * s.speed + s.phase) + 0.35 * Math.sin(t * s.speed * 2.3 + s.phase * 1.7));
    pivot(s.b, s.root[0], s.root[1], a);
  }
}
