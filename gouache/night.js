// The night test picture (lab row 4, kit row 4), composed only from kit objects plus the
// head-like blob that tests skin shade and a blush. update(t) moves the wind.
import { Picture, shapes as SH } from './engine/index.js';
import * as K from './kit/index.js';

export function night(o = {}) {
  const pic = new Picture({ seed: 404, bg: '#163a4d', haze: '#3b6f80', hazeAmt: 0.75, key: [-0.2, -1], bloom: 1.25, bloomTint: '#ffcf8a',
    lightWarm: 0.22, scatter: 0.4, airGlow: 0.05, vignette: 0.32, fill: { color: '#7fb0d0', amount: 0.22 }, boil: o.boil ?? 1 });
  const W = 1888, H = 700, P = K.NIGHT;
  K.sky(pic, W, H);
  K.forest(pic, W, { n: 9, depth: 0.9, width: 50, color: '#285a6e', y: 520, seed: 1 });
  K.forest(pic, W, { n: 6, depth: 0.6, width: 80, color: '#22536a', y: 560, seed: 2 });
  K.bank(pic, W, 520);
  K.forest(pic, W, { n: 4, depth: 0.3, width: 120, color: '#1f4e66', y: 600, seed: 3, cast: true });
  K.meadow(pic, W, H, 548, { tufts: 70 });
  K.rock(pic, 1700, 612, 70, { cast: true });
  K.bush(pic, 1530, 615, 90);
  K.bush(pic, 270, 610, 75);
  K.tree(pic, 800, 612, 760, 170, { color: '#2a6380', shade: '#1d4a63', cast: true, shadeAt: 0.25, stubs: 2 });
  K.leafSpray(pic, 1888, 40, 380, Math.PI * 0.8, { curl: -0.4 });
  K.leafSpray(pic, 0, 10, 320, 0.45, { curl: 0.5 });
  for (const [x, y, h, c] of [[120, 660, 60, P.flower], [180, 690, 46, P.flower], [1720, 670, 54, P.flower], [1290, 690, 40, P.pink]]) K.flower(pic, x, y, h, { color: c });
  // the head-like blob (skin shade + cheek blush test), not part of the kit
  pic.shape({ points: SH.blob(1185, 455, 72, 78, { seed: 6, n: 9, irregular: 0.05 }), color: P.skin, cast: true, receive: 0.45,
    family: { shadeCool: 0.1 }, shade: { mode: 'soft', at: 0.1, soft: 0.6 }, round: 1.0,
    spot: { x: 1160, y: 482, r: 32, amount: 0.55, color: P.cheek }, texture: { amount: 0.35 },
    strokes: { flow: 'contour', contrast: 0.2, accent: 0.05, density: 1.3 }, edge: { rough: 0.45, pool: 0.5 } });
  K.lantern(pic, 990, 600);
  K.fireflies(pic, 30, [40, 120, W - 40, 660]);
  K.stars(pic, 11, [60, 40, W - 60, 640]);
  return { pic, W, H, update: (t) => K.animate(pic, t) };
}
