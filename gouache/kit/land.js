// The stage a scene stands on: sky wash, layers of forest receding into haze, a meadow, the
// small lights in the air. Coordinates are picture units; W x H is the picture.
import { rng } from '../engine/hash.js';
import { NIGHT as P } from './palette.js';
import { tree, grassTuft } from './plants.js';

export function sky(pic, W, H, o = {}) {
  pic.shape({ points: [[-40, -40], [W + 40, -40], [W + 40, H * 0.75], [-40, H * 0.8]], color: o.color ?? P.sky,
    shade: { mode: 'soft', at: 0.2, soft: 0.9, color: o.deep ?? P.skyDeep }, round: 0, texture: { amount: 0.6, angle: 1.4 }, depth: o.depth ?? 0.4 });
}

// n trunks across the picture at one depth (0 near .. 1 far), standing on the line y.
export function forest(pic, W, o) {
  const R = rng(pic.seed, 'forest', o.seed ?? 0, o.n);
  for (let i = 0; i < o.n; i++) {
    const x = (i + 0.5) * (W / o.n) + R.signed((W / o.n) * 0.3), w = o.width * R.range(0.8, 1.2);
    tree(pic, x, o.y, o.y + 120, w, { depth: o.depth, color: o.color, cast: o.cast, lean: R.signed(0.06), flare: 0.3, detail: o.detail ?? o.depth < 0.5, still: true });
  }
}

// A strip of far ground (a flat, hazed band where the far trunks stand).
export function bank(pic, W, y, o = {}) {
  pic.shape({ points: [[-40, y], [W * 0.3, y - 15], [W * 0.7, y - 5], [W + 40, y - 20], [W + 40, y + 60], [-40, y + 65]], color: o.color ?? '#2f6a6a',
    shade: null, texture: { amount: 1, angle: 0 }, depth: o.depth ?? 0.45, round: 0, ground: true });
}

// The near ground: a receding floor painted in grass-blade strokes, then tufts in front,
// back tufts darker and hazier. top: y of its far edge; the floor runs to H.
export function meadow(pic, W, H, top, o = {}) {
  const R = rng(pic.seed, 'meadow', top);
  pic.shape({
    points: [[-40, top + 12], [W * 0.25, top], [W * 0.5, top + 8], [W * 0.75, top - 3], [W + 40, top + 8], [W + 40, H + 40], [-40, H + 40]],
    color: o.color ?? P.grassDark, shade: { mode: 'soft', at: 0.5, soft: 0.8, color: o.shade ?? '#1a4143' }, round: 0.05, ground: true,
    texture: { amount: 1.1, angle: 0.05 }, edge: { rough: 1.5 },
    strokes: { flow: 'blades', size: 4, len: 7, accent: 0, jitter: 0.22, density: 1.3, contrast: 1 },
  });
  const n = o.tufts ?? Math.round(W / 40);
  const ys = [...Array(n)].map(() => R.range(top + 20, H)).sort((a, b) => a - b);   // back to front
  for (const y of ys) {
    const back = 1 - (y - top) / (H - top);
    grassTuft(pic, R.range(-20, W + 20), y, R.range(28, 60) * (1.15 - back * 0.5), { depth: back * 0.25, still: o.still });
  }
}

export function fireflies(pic, n, box, o = {}) {
  const R = rng(pic.seed, 'fireflies', n);
  for (let i = 0; i < n; i++) pic.sparkle({ x: R.range(box[0], box[2]), y: R.range(box[1], box[3]), size: R.range(10, 15), kind: 'firefly', color: o.color ?? P.firefly, intensity: o.intensity ?? 0.9 });
}

export function stars(pic, n, box, o = {}) {
  const R = rng(pic.seed, 'stars', n);
  const ids = [];   // their sparkle indices (K.waktu brings them out)
  for (let i = 0; i < n; i++) ids.push(pic.sparkle({ x: R.range(box[0], box[2]), y: R.range(box[1], box[3]), size: R.range(16, 30), kind: 'star', color: o.color ?? P.star, intensity: o.intensity ?? 1.3 }));
  return ids;
}
