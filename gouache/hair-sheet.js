// The hair sheet (kit/rope.js): the wewe's hair out of a dark bough onto Bayu, as the story needs it:
// it hangs and sways (t 0-2), reaches his shoulder (2-4), wraps him (4-6), tightens (6-7), lets go (7-8)
// and is drawn back up into the leaves (8-9.5). ?t= one moment.
import { Picture, shapes as SH } from './engine/index.js';
import * as K from './kit/index.js';

const W = 1600, H = 900, sm = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const lerp = (a, b, e) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, (a[2] ?? 1) + ((b[2] ?? 1) - (a[2] ?? 1)) * e];
export function sheet() {
  const pic = new Picture({ seed: 51, bg: '#8a96a8', haze: '#a8b4bc', hazeAmt: 0.4, key: [-0.8, -0.6], bloom: 0.5, lightWarm: 0.1, paper: 1, scatter: 0.1, airGlow: 0.03, vignette: 0.3,
    fill: { color: '#a0b4d0', amount: 0.3 }, shadows: false });
  pic.shape({ points: K.rect(-60, -60, W + 60, H + 60, 8), ramp: ['#9aa4b4', '#8894a8'], grade: { color: '#5c6882', from: 300, to: 900 }, shade: null, round: 0, wash: 0.5, texture: { amount: 0.8 }, strokes: false, edge: { rough: 0 }, receive: 0 });
  // the trunk behind him, in shade
  pic.shape({ points: K.rect(980, -60, 1400, H + 60, 8), ramp: ['#6a7090', '#5a6084', '#4a5076'], rampVariety: 1, shade: null, round: 0, texture: { amount: 1.1, angle: Math.PI / 2 }, strokes: { flow: 'facet', straight: true, size: 24, len: 3, jitter: 0.08 }, edge: { rough: 4 }, receive: 0.2 });
  const H0 = 250, cx = 760, cy = 430;
  const root = [870, 20], HO = { root, n: 9, len: 2300, spread: 70, w: 13, seed: 3, paint: { color: '#14121c', alt: '#1c1a2a', shade: '#06050a', light: '#3e4656' } };
  const back = K.hair(pic, HO);                 // the same hair behind him: where it goes round his back
  K.bust(pic, cx, cy, H0, { len: 2.0 });
  const face = K.face(pic, cx, cy, H0, {});
  // her hair: two locks from the bough over his head
  const hr = K.hair(pic, { ...HO, behind: back });
  // the bough over them, the leaves that swallow the hair's roots
  pic.shape({ points: SH.ribbon([[-60, 70], [500, 40], [1000, 30], [1660, 60]], (t) => 70 - 20 * t, { cap: { start: 'flat', end: 'flat' } }), ramp: ['#5a6084', '#4a5076', '#3a3e66'], rampVariety: 1, shade: null, round: 0.6, texture: { amount: 1 }, strokes: { flow: 'facet', size: 18, len: 2.4 }, edge: { rough: 2 }, receive: 0.2 });
  K.canopy(pic, [-200, -260, 1800, 40], { paint: K.LEAVES.near, n: 26, size: 200, stroke: 20, seed: 8 });
  const shoulder = [cx + 0.78 * H0, cy + 0.8 * H0], body = [cx, cy + 1.2 * H0];
  const update = (t) => {
    const fear = sm((t - 2.6) / 1) * (1 - sm((t - 7.4) / 1));
    face.pose({ lid: -0.3 * fear, gaze: [0.6 * fear, -0.5 * fear], brow: 0.8 * fear, open: 0.35 * fear, smile: -0.4 * fear }, t);
    hr.pose((i, s, st) => {
      const r = [root[0] + st.dx, root[1]], hang = K.HAIR.hang(r, t, { sway: 16 })(s, st);
      if (t < 2) return hang;
      if (t < 4) return lerp(hang, K.HAIR.reach(r, [shoulder[0] + st.dx * 0.6, shoulder[1] + st.dx * 0.4], st.L, 1)(s), sm((t - 2) / 2));
      const tight = 1 - 0.16 * sm(t - 6) * (1 - sm(t - 7));
      const wrap = K.HAIR.wrap(r, [body[0], body[1] + st.k * 70], 0.97 * H0, 0.5 * H0, st.L, sm((t - 4) / 2) * (1 - sm(t - 7)), { turns: 1.6, tight, side: 0.75 })(s);
      if (t < 4.6) return lerp(K.HAIR.reach(r, [shoulder[0] + st.dx * 0.6, shoulder[1] + st.dx * 0.4], st.L, 1)(s), wrap, sm((t - 4) / 0.6));
      if (t < 8) return lerp(wrap, hang, sm(t - 7));
      return K.HAIR.up((q) => K.HAIR.hang(r, t, { sway: 16 })(q, st), (t - 8) / 1.5, st.L + 40)(s);
    });
  };
  return { pic, W, H, update };
}
