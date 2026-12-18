// The plate: one painting in planes of depth that the camera travels over (owner, 2026-12-18, after
// Kurzgesagt After Dark's "The Fall of the Last Zulu King", 0:10-0:59: one cut in 50 s, the rest is a
// camera crossing big layered paintings). What it proves against the still's flat stage:
//   - a ground that recedes (high horizon, dykes to a vanishing point), figures placed on it by distance;
//   - three sizes of figure in one frame: her, near and cut by the frame; the boy; his mother, far off;
//   - planes that slide against each other when the camera moves (pic.plane / pic.camera);
//   - several framings of one build: `SHOTS` is the camera path, keyed like any pose.
import { shapes as SH } from '../engine/index.js';
import { mix } from '../engine/color.js';
import * as K from '../kit/index.js';
import { TIME, picture, hills, randuBack, randuFront, house } from './sets.js';
import { IBU, POSE, person, act, wewe, weweHair } from './cast.js';
import { sky, distance, near, childHand, paintedTripod, RANDU, BOY, HER, REACH } from './still.js';

const W = 1600, H = 900, T = TIME.maghrib;
const hx = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
const mx = (a, b, t) => hx(mix(a, b, t));
// The stage: a flat ground seen from her eye height. d = distance (1.5 = the randu, where things have
// the still's size); a thing standing at d has its feet at at(d).y and the size at(d).s.
const HZ = 340, VP = [700, HZ], at = (d) => ({ y: HZ + 570 / d, s: 1.5 / d });
const HOME = { x: 800, y: 450, zoom: 1 };
// The camera, keyed in seconds here (in a film: by narrator lines). Wide over her shoulder, then down to the boy.
export const SHOTS = K.M.keys([[0, HOME], [8, { x: 690, y: 600, zoom: 1.7 }, 'io']]);

const band = (x0, y0, x1, y1, n = 10) => { const p = []; for (let i = 0; i <= n; i++) p.push([x0 + (x1 - x0) * i / n, y0]); for (let i = n; i >= 0; i--) p.push([x0 + (x1 - x0) * i / n, y1]); return p; };

// The fields: three bands whose brush strokes grow toward us, flooded paddies that hold the sky, and
// dykes that run to the vanishing point and close up with distance.
function fields(pic) {
  const flat = (y0, y1, ramp, size, depth) => pic.shape({ points: band(-500, y0, W + 500, y1, 14), ramp, rampVariety: 1.2, shade: null, round: 0, depth, ground: true,
    texture: { amount: 1, angle: 0 }, strokes: { flow: 'facet', straight: true, size, len: 3.6, jitter: 0.08, dry: 0.3 }, edge: { rough: 4, pool: 0 }, receive: 0.15 });
  flat(HZ - 8, 470, ['#b4c0bc', '#a2b0b0', '#94a2a8'], 9, 0.3);
  flat(450, 640, ['#94a89c', '#80968c', '#6e8684'], 17, 0.12);
  flat(700, 1100, ['#7c9484', '#6a8274', '#5a7066', '#4a5e5c'], 32, 0);
  const dyke = mx(T.ground, '#33464c', 0.75);
  for (const d of [7.5, 4.8, 3.3, 2.4]) {                         // cross dykes, each with its flooded paddy behind it
    const { y, s } = at(d), yb = at(d * 1.32).y;
    pic.shape({ points: band(-500, yb, W + 500, y, 12), color: mx('#c8d2d6', '#9fb0bc', 1.5 / d), shade: null, round: 0, depth: 0.1, wash: 0.35, texture: { amount: 0.7, angle: 0 }, strokes: false,
      edge: { rough: 3, pool: 0.2 }, receive: 0 });
    pic.shape({ points: SH.ribbon([[-500, y + 4 * s], [300, y - 3 * s], [1100, y + 3 * s], [W + 500, y - 2 * s]], 13 * s + 1.5, { cap: { start: 'flat', end: 'flat' } }), color: dyke, shade: null, round: 0,
      depth: Math.min(0.4, 0.06 * d), texture: { amount: 0.8, angle: 0 }, strokes: false, edge: { rough: 1.6 }, receive: 0.3 });
  }
  for (const x of [-520, 60, 1260, 2050]) {                        // dykes going away from us, to the vanishing point
    const a = [VP[0] + (x - VP[0]) * 0.13, at(7.5).y], b = [VP[0] + (x - VP[0]) * 0.42, at(2.4).y];
    pic.shape({ points: SH.ribbon([a, b], (t) => 3 + 9 * t * t, { cap: { start: 'flat', end: 'flat' } }), color: dyke, shade: null, round: 0, depth: 0.2, texture: { amount: 0.8 }, strokes: false,
      edge: { rough: 1.4 }, receive: 0.3 });
  }
  // the rise the randu stands on: a low mound, so the near ground is a form and not one more stripe
  pic.shape({ points: SH.blob(760, 790, 1050, 175, { seed: 9, n: 18, irregular: 0.06 }), ramp: ['#8aa08c', '#748c7c', '#62786c', '#506660'], rampVariety: 1.2, shade: null, round: 0, ground: true,
    texture: { amount: 1, angle: 0 }, strokes: { flow: 'facet', straight: true, size: 26, len: 3.4, jitter: 0.1, dry: 0.3 }, edge: { rough: 4, pool: 0 }, receive: 0.15 });
  for (const [x, y, rx, ry] of [[420, HZ + 14, 560, 13], [1280, HZ + 20, 500, 15]])    // mist where the fields end
    pic.shape({ points: SH.blob(x, y, rx, ry, { seed: x, n: 14, irregular: 0.2 }), color: '#c8d2d6', shade: null, round: 0, depth: 0.3, wash: 0.5, texture: { amount: 0.6, angle: 0 }, strokes: false,
      edge: { soft: 20, rough: 3, pool: 0 }, receive: 0 });
}

export function plate() {
  const pic = picture('maghrib', { scatter: 0.2, airGlow: 0.03, shadows: true }), flat = { stroke: 11, facet: true };
  pic.plane(0.05, [-250, -488], 1.5); sky(pic);                    // the sky, lifted to the high horizon: a bigger sun, half behind the trunk
  pic.plane(0.12, [0, HZ - 606]); hills(pic, 'maghrib', 610);
  pic.plane(0.2, [330, HZ + 22 - 0.42 * 660], 0.42); distance(pic);  // the still's palms, far off now
  pic.plane(1); fields(pic);
  pic.plane(0.4);                                                  // the kampung side of the fields: home, and his mother out looking
  house(pic, 455, at(7.5).y - 4, 76, 40, 'maghrib', { depth: 0.4, door: 0, glow: 0, receive: 0.15, wallRamp: ['#98a0a8', '#78829a', '#5c6484', '#444a6c'], roofRamp: ['#8890a0', '#687090', '#4e5678', '#3a4064'],
    strokes: { flow: 'facet', straight: true, size: 7, len: 2.2, jitter: 0.15 } });
  const mum = at(4.8), ibu = person(pic, IBU, 548, mum.y - 6, 330 * mum.s, { face: 1, pose: POSE.wary, flat: { stroke: 9 },
    P: { skin: '#b88868', skinShade: '#6a4650', shirt: '#4e5a84', shirtShade: '#323c64', sarong: '#3c4668', sarongShade: '#262e50', veil: '#dfe2dc', veilShade: '#8e98ac' } });
  pic.shape({ points: SH.blob(548 + 22, mum.y - 52, 4.5, 5.5, { seed: 5, n: 8 }), color: '#ffe2a0', emissive: 0.7, shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0.4, inner: 1.5 }, receive: 0 });
  pic.plane(1);                                                    // the subject: the randu on its rise, the boy in the hollow
  const gy = at(1.5).y;
  pic.shape({ points: [[640, gy + 14], [880, gy + 6], [1250, gy + 40], [1750, gy + 110], [1750, gy + 200], [1300, gy + 170], [940, gy + 90]], ramp: ['#46606a', '#384e62', '#2e405a'], rampVariety: 1.3, shade: null, round: 0, ground: true,
    texture: { amount: 1, angle: 0.1 }, strokes: { flow: 'facet', straight: true, size: 26, len: 3, jitter: 0.1, dry: 0.4 }, edge: { rough: 4 }, receive: 0.05 });
  const B = randuBack(pic, 'maghrib', 720, gy, RANDU);
  childHand(pic, B, B.roots.slice(0, 2), true);
  const man = person(pic, BOY, B.hollow[0] - 6, gy - 4, 330, { phone: false, face: -1, pose: POSE.wary, flat, line: 3 });
  randuFront(pic, B); childHand(pic, B, B.roots.slice(2), false);
  paintedTripod(pic, 215, at(1.12).y, 1.4);
  pic.plane(1.4);                                                  // her: near, in shade, cut by the frame; we look over her shoulder
  const her = at(0.72), ww = wewe(pic, 1330, her.y + 60, 400 * her.s, { face: -1, pose: POSE.bend, line: 5, ...HER, flat: { stroke: 24, facet: true, lift: 0.1, variety: 0.7 },
    hairStrokes: { flow: 'facet', straight: true, size: 24, len: 2.6, jitter: 0.15 } });
  pic.plane(2, [-60, -40]); const sway = near(pic);                          // leaves and grass against the lens
  pic.light({ x: 560, y: 190, z: 260, color: '#e4ecf4', intensity: 0.9, range: 2400, rim: 1.6, bloom: 60, floor: gy });
  const cam = { ...HOME };
  const update = (t) => {
    Object.assign(cam, SHOTS(t)); pic.camera(cam, HOME);
    act(pic, man, { pose: POSE.squat, hip: [-0.35, 2.7], face: 'fear', headTurn: 0, handN: { curl: 0.6, thumb: 0.5 } });
    act(pic, ibu, { pose: POSE.wary, face: 'wary', handN: { curl: 0.5 } });
    K.poseHuman(ww, REACH, { face: { smile: 1, jaw: 0.1, lid: -1, brow: -0.5, tilt: -0.3, gaze: [0.5, 1] }, handN: { curl: 0.12, spread: 1, thumb: 0 }, handF: { curl: 0.2, spread: 1, thumb: 0 } }); weweHair(ww);
    sway(t); K.animate(pic, t);
  };
  return { pic, W, H, update, cam };
}
