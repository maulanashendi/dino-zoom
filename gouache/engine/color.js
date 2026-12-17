// Color helpers in display (sRGB-ish) space. Gouache is mixed by eye, so the
// engine works in the same space the painter sees.

export function hex(h) {
  if (Array.isArray(h)) return h.slice(0, 3);
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function rgb2hsl([r, g, b]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}

export function hsl2rgb([h, s, l]) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [r + m, g + m, b + m];
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));

function towardHue(h, target, amt) {
  let d = ((target - h + 540) % 360) - 180;
  return h + d * amt;
}

// A paint family: base plus a darker, cooler shade, a warmer lighter light side,
// and a line color in the shade family (never black).
export function family(base, o = {}) {
  // Shade and light are MIXED, not hue-rotated: rotating a warm hue toward blue
  // passes through magenta (round-1 mistake). Mixing with a cool / warm pigment
  // keeps the family.
  const rgb = hex(base);
  const cool = [0.16, 0.22, 0.36], warm = [1.0, 0.93, 0.72];
  // pow() darkens while keeping (raising) saturation; a plain multiply + cool mix goes muddy grey.
  const dk = o.shadeDark ?? 0.8, cl = o.shadeCool ?? 0.12;
  const shade = rgb.map((v, i) => clamp01(Math.pow(v, 1.45) * dk * (1 - cl) + cool[i] * cl));
  const lu = o.lightUp ?? 0.3;
  const light = rgb.map((v, i) => clamp01(v + (warm[i] - v) * lu + (warm[i] - 0.85) * 0.06));
  const line = rgb.map((v, i) => clamp01(v * 0.45 * 0.8 + cool[i] * 0.2 * 0.45));
  return { base: rgb, shade, light, line };
}

export function mix(a, b, t) { a = hex(a); b = hex(b); return a.map((v, i) => v + (b[i] - v) * t); }
