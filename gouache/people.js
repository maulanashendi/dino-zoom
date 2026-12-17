// The persona sheet: the standard human (kit/human.js) as five people, each twice: standing and
// crouched in fear, each with its own expression (EXPR) and hands (curl, spread, thumb) (the same pose keys for all; IK keeps the feet planted, the skirt
// is fitted over the knees). ?t= animates a slow breath and crouch so the joints can be checked.
import { Picture } from './engine/index.js';
import * as K from './kit/index.js';
import { DREAD } from './horror.js';

export function people(o = {}) {
  const W = 2200, H = 900, P = DREAD;
  const pic = new Picture({ seed: 21, bg: '#16201f', haze: '#2b3b39', hazeAmt: 0.5, key: [0.4, -1], bloom: 0.8, lightWarm: 0.2, scatter: 0.2, airGlow: 0.03,
    vignette: 0.3, fill: { color: '#6a8a88', amount: 0.3 } });
  pic.shape({ points: [[-20, 420], [W + 20, 420], [W + 20, H + 20], [-20, H + 20]], color: '#1d2a27', ground: true, shade: null, texture: { amount: 0.8 }, strokes: false, edge: { rough: 0 } });
  pic.shape({ points: [[-20, 420], [W + 20, 420], [W + 20, -20], [-20, -20]], color: '#121a1a', shade: null, texture: { amount: 0.5 }, strokes: false, edge: { rough: 0 } });
  const names = ['villager', 'kakek', 'ibu', 'pemuda', 'anak'], figs = [];
  // standing: calm, smile, sad, angry (fists), wary; crouched: terror (a splayed hand), fear, breath
  // held, eyes shut (a flinch), fear. The far hand of a crouched figure covers the mouth.
  const STAND = [{ face: 'calm', hand: { curl: 0.25 } }, { face: 'smile', hand: { curl: 0.4 } }, { face: 'sad', hand: { curl: 0.15, thumb: 0.1 } },
    { face: 'angry', hand: { curl: 1, thumb: 0.9 } }, { face: 'wary', hand: { curl: 0.55 } }];
  const CROUCH = [{ face: 'terror', hand: { curl: 0.1, spread: 1, thumb: 0 } }, { face: 'fear', hand: { curl: 0.85, thumb: 0.8 } }, { face: 'held', hand: { curl: 0.7 } },
    { face: 'shut', hand: { curl: 1, thumb: 0.9 } }, { face: 'fear', hand: { curl: 0.3, spread: 0.6 } }];
  names.forEach((n, i) => {
    const ps = K.PERSONAS[n], x0 = 120 + i * 420;
    pic.light({ x: x0 + 150, y: 520, z: 220, color: '#ffc58a', intensity: 1.2, range: 700, floor: 860 });
    figs.push({ m: K.human(pic, x0, 860, 700 * (ps.tall ?? 1), { P, persona: n, pose: K.POSES.stand, notan: o.notan }), crouch: false, ...STAND[i] });
    figs.push({ m: K.human(pic, x0 + 200, 860, 700 * (ps.tall ?? 1), { P, persona: n, pose: K.POSES.wary, notan: o.notan }), crouch: true, ...CROUCH[i] });
  });
  const fearPose = { spine: [-0.3, -0.1, 0.3], neck: 0.6, head: 0.4, armN: [-0.6, -0.3], armF: [1.1, 3.3], legN: [0.16, -0.02], legF: [-0.2, -0.28] };
  for (const F of figs) if (F.crouch) F.armF = K.reachMouth(F.m, fearPose, { hip: [-0.1, 0.42], gap: 0.03 });
  const br = K.breath({ rate: () => 0.3, depth: () => 1, t1: 12 });
  const update = (t) => {
    const k = 0.5 - 0.5 * Math.cos(Math.min(1, t / 2) * Math.PI);   // 0 -> 1 over 2 s
    for (const F of figs) {
      if (!F.crouch) K.poseHuman(F.m, K.POSES.stand, { breath: br(t), face: F.face, handN: F.hand, handF: F.hand });
      else K.poseHuman(F.m, { ...fearPose, armF: F.armF }, { hip: [-0.1 * k, 0.42 * k], breath: br(t), shrug: 0.15 * k, face: F.face, handN: F.hand, handF: { curl: 0.15, spread: 0.3, thumb: 0.2 } });
    }
  };
  update(o.t ?? 2);
  return { pic, W, H, update, dur: 4, figs };
}
