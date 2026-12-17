// Bakes the one tileable noise texture every mark samples (made by code, not an image).
// Each channel is histogram-equalised, so a threshold of 0.8 means "top 20%" everywhere.
//   R: fbm, 32-texel base cell, 4 octaves  -> streaks, shade jitter
//   G: fine grain, 2-texel cells + white    -> speckle, paper tooth
//   B: fbm, 64-texel base cell, 5 octaves   -> broad mottling, paper
//   A: fbm, 12-texel base cell, 3 octaves   -> edge raggedness

import { hash32 } from './hash.js';

export const NOISE_SIZE = 512;

function valueNoiseTile(size, cell, seed) {
  const cells = size / cell, out = new Float32Array(size * size);
  const lat = new Float32Array(cells * cells);
  for (let i = 0; i < lat.length; i++) lat[i] = hash32(i, seed) / 4294967296;
  for (let y = 0; y < size; y++) {
    const fy = y / cell, iy = Math.floor(fy), ty = fy - iy;
    const uy = ty * ty * ty * (ty * (ty * 6 - 15) + 10);
    const y0 = (iy % cells) * cells, y1 = ((iy + 1) % cells) * cells;
    for (let x = 0; x < size; x++) {
      const fx = x / cell, ix = Math.floor(fx), tx = fx - ix;
      const ux = tx * tx * tx * (tx * (tx * 6 - 15) + 10);
      const x0 = ix % cells, x1 = (ix + 1) % cells;
      const a = lat[y0 + x0], b = lat[y0 + x1], c = lat[y1 + x0], d = lat[y1 + x1];
      out[y * size + x] = (a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy;
    }
  }
  return out;
}

function fbm(size, baseCell, oct, seed) {
  const out = new Float32Array(size * size);
  let amp = 1, cell = baseCell;
  for (let o = 0; o < oct && cell >= 1; o++) {
    const v = valueNoiseTile(size, cell, seed * 131 + o);
    for (let i = 0; i < out.length; i++) out[i] += v[i] * amp;
    amp *= 0.5; cell /= 2;
  }
  return out;
}

function equalize(v) {
  const idx = new Uint32Array(v.length);
  for (let i = 0; i < idx.length; i++) idx[i] = i;
  idx.sort((a, b) => v[a] - v[b]);
  const out = new Uint8Array(v.length);
  for (let r = 0; r < idx.length; r++) out[idx[r]] = Math.min(255, Math.floor((r / idx.length) * 256));
  return out;
}

export function bakeNoise(seed = 1) {
  const S = NOISE_SIZE;
  const R = equalize(fbm(S, 32, 4, seed + 1));
  const g1 = valueNoiseTile(S, 2, seed + 2);
  const g = new Float32Array(S * S);
  for (let i = 0; i < g.length; i++) g[i] = g1[i] * 0.55 + (hash32(i, seed + 3) / 4294967296) * 0.45;
  const G = equalize(g);
  const B = equalize(fbm(S, 64, 5, seed + 4));
  const A = equalize(fbm(S, 16, 3, seed + 5));
  const px = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) { px[i * 4] = R[i]; px[i * 4 + 1] = G[i]; px[i * 4 + 2] = B[i]; px[i * 4 + 3] = A[i]; }
  return px;
}
