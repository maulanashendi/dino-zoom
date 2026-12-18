// The warga sheet (kit/warga.js): twelve people drawn from seeds, two of each peran, as close-ups turned
// a little; ?side=1: the same twelve as side-view figures (kit/human.js). ?seed=N shifts the seeds.
import { Picture } from './engine/index.js';
import * as K from './kit/index.js';

const W = 1600, H = 1000, q = new URLSearchParams(location.search), SIDE = q.has('side'), S0 = +(q.get('seed') ?? 0);
const ROLES = ['bapak', 'ibu', 'pemuda', 'pemudi', 'kakek', 'nenek', 'anak', 'bapak', 'ibu', 'pemuda', 'pemudi', 'anak'];
export function sheet() {
  const pic = new Picture({ seed: 11, bg: '#d8d4c8', haze: '#c8ccc8', hazeAmt: 0.3, key: [-0.6, -1], fill: { color: '#c8d4e0', amount: 0.3 }, paper: 1, shadows: false, vignette: 0.1 });
  pic.shape({ points: [[-50, -50], [800, -60], [1650, -50], [1650, 1050], [800, 1060], [-50, 1050]], color: '#cfc8b4', shade: null, round: 0, wash: 0.5, texture: { amount: 0.8 }, strokes: false, edge: { rough: 2 }, receive: 0 });
  const people = ROLES.map((peran, i) => {
    const w = K.warga(S0 + i * 7 + 1, { peran }), x = 133 + (i % 6) * 267, y = Math.floor(i / 6);
    if (SIDE) return { side: K.human(pic, x, 440 + y * 480, 380, { persona: w.persona, P: K.BASE, flat: true, face: i % 2 ? 1 : -1 }), i };
    return { up: K.upper(pic, x, 110 + y * 490 + 100 * (1 - w.scale) * 1.5, 100 * (0.6 + 0.4 * w.scale), w.close), i };
  });
  const update = (t) => { for (const p of people) {
    if (p.up) p.up.pose({ yaw: [-0.35, 0.2, 0.45, -0.15][p.i % 4], smile: (p.i % 3) * 0.4, blink: ((t + p.i * 0.7) % 3.4) < 0.12 ? 1 : 0, gaze: [0.2, 0] }, t);
    if (p.side) K.poseHuman(p.side, K.POSES.stand, {});
  } };
  return { pic, W, H, update };
}
