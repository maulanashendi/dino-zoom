// The paper's tooth, made once by code (ported from dino-zoom's crayon paper, src/engine/paper.js).
// Short fibres are laid over each other along the machine direction, their height map is
// high-passed and RANKED, so a threshold t means "the top (1-t) of the grain" everywhere.
//   R: tooth  (fibre peaks: where a dry brush touches first)
//   G: valleys (blurred, inverted tooth: where wet paint pools)
//   B: form   (broad cockle of the sheet, 128 = flat)
// Gouache uses it twice: in shape-local coords for dry-brush skipping (so it sticks to the
// shape), and in picture coords for the one grain over everything (composite).
import { rng } from './hash.js';

export const PAPER_SIZE = 512;

function boxBlur(src, dst, N, rb) {
  const tmp = new Float32Array(N * N), k = 2 * rb + 1, w = (i) => ((i % N) + N) % N;
  for (let y = 0; y < N; y++) {
    const o = y * N; let acc = 0;
    for (let x = -rb; x <= rb; x++) acc += src[o + w(x)];
    for (let x = 0; x < N; x++) { tmp[o + x] = acc / k; acc += src[o + w(x + rb + 1)] - src[o + w(x - rb)]; }
  }
  for (let x = 0; x < N; x++) {
    let acc = 0;
    for (let y = -rb; y <= rb; y++) acc += tmp[w(y) * N + x];
    for (let y = 0; y < N; y++) { dst[y * N + x] = acc / k; acc += tmp[w(y + rb + 1) * N + x] - tmp[w(y - rb) * N + x]; }
  }
}

function rank(a) {
  const n = a.length; let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < n; i++) { if (a[i] < lo) lo = a[i]; if (a[i] > hi) hi = a[i]; }
  const B = 8192, scale = (B - 1) / (hi - lo || 1), hist = new Uint32Array(B);
  for (let i = 0; i < n; i++) hist[((a[i] - lo) * scale) | 0]++;
  const cdf = new Float32Array(B + 1); let acc = 0;
  for (let b = 0; b < B; b++) { cdf[b] = acc / n; acc += hist[b]; }
  cdf[B] = 1;
  for (let i = 0; i < n; i++) { const t = (a[i] - lo) * scale, b = t | 0; a[i] = cdf[b] + (cdf[b + 1] - cdf[b]) * (t - b); }
}

export function makePaper(seed = 1, N = PAPER_SIZE) {
  const R = rng('paper', seed);
  const gauss = () => { let s = 0; for (let i = 0; i < 4; i++) s += R(); return (s - 2) * 1.732; };
  const area = N * N, h = new Float32Array(area), machine = -0.1;
  const put = (xi, yi, v) => { const i = (((yi % N) + N) % N) * N + (((xi % N) + N) % N); if (v > h[i]) h[i] = v; };
  const lay = (x, y, len, ang, amp, bend) => {
    const steps = Math.max(2, Math.ceil(len * 1.3)), step = len / steps;
    let a = ang, px = x, py = y;
    for (let k = 0; k <= steps; k++) {
      const e = amp * (0.55 + 0.45 * Math.sin((Math.PI * k) / steps));
      const xi = Math.floor(px), yi = Math.floor(py), fx = px - xi, fy = py - yi;
      put(xi, yi, e * (1 - fx) * (1 - fy)); put(xi + 1, yi, e * fx * (1 - fy));
      put(xi, yi + 1, e * (1 - fx) * fy); put(xi + 1, yi + 1, e * fx * fy);
      a += bend; px += Math.cos(a) * step; py += Math.sin(a) * step;
    }
  };
  for (let n = 0, m = Math.round(area / 5); n < m; n++) lay(R() * N, R() * N, 1 + R() * R() * 3.5, machine + (R() < 0.15 ? (R() - 0.5) * 3.2 : gauss() * 0.75), 0.45 + R() * 0.55, gauss() * 0.04);
  for (let n = 0, m = Math.round(area / 55); n < m; n++) lay(R() * N, R() * N, 5 + R() * R() * 14, machine + gauss() * 0.4, 0.55 + R() * 0.45, gauss() * 0.025);
  for (let n = 0, m = Math.round(area / 2600); n < m; n++) lay(R() * N, R() * N, 22 + R() * R() * 46, machine + gauss() * 0.22, 0.4 + R() * 0.3, gauss() * 0.012);
  const w = (i) => ((i % N) + N) % N, g = new Float32Array(area);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    g[i] = h[i] * 0.52 + (h[y * N + w(x - 1)] + h[y * N + w(x + 1)]) * 0.17 + (h[w(y - 1) * N + x] + h[w(y + 1) * N + x]) * 0.07;
  }
  const mean = new Float32Array(area); boxBlur(g, mean, N, 3);
  const tooth = new Float32Array(area);
  for (let i = 0; i < area; i++) tooth[i] = g[i] - mean[i] * 0.85;
  rank(tooth);
  for (let i = 0; i < area; i++) tooth[i] = tooth[i] * 0.95 + R() * 0.05;
  rank(tooth);
  const low = new Float32Array(area); boxBlur(tooth, low, N, 2);
  for (let i = 0; i < area; i++) low[i] = -low[i];
  rank(low);
  const form = new Float32Array(area);
  const cells = (G, amp) => {
    const grid = new Float32Array(G * G);
    for (let i = 0; i < G * G; i++) grid[i] = R() * 2 - 1;
    const cs = N / G;
    for (let y = 0; y < N; y++) {
      const gy = y / cs, y0 = Math.floor(gy), fy = gy - y0, uy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < N; x++) {
        const gx = x / cs, x0 = Math.floor(gx), fx = gx - x0, ux = fx * fx * (3 - 2 * fx);
        const a = grid[(y0 % G) * G + (x0 % G)], b = grid[(y0 % G) * G + ((x0 + 1) % G)];
        const c = grid[((y0 + 1) % G) * G + (x0 % G)], d = grid[((y0 + 1) % G) * G + ((x0 + 1) % G)];
        form[y * N + x] += amp * ((a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy);
      }
    }
  };
  cells(Math.round(N / 22), 0.65); cells(Math.round(N / 7), 0.35);
  const px = new Uint8Array(area * 4);
  for (let i = 0; i < area; i++) {
    px[i * 4] = Math.min(255, tooth[i] * 256) | 0;
    px[i * 4 + 1] = Math.min(255, low[i] * 256) | 0;
    px[i * 4 + 2] = Math.max(0, Math.min(255, 128 + form[i] * 127)) | 0;
    px[i * 4 + 3] = 255;
  }
  return px;
}
