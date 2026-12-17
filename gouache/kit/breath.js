// Breathing ("bernapas"): what keeps a still figure alive. A held pose with no breath is a dead
// pose; a breath that is a sine is a machine. Real breath is asymmetric: an active inhale (eased
// in and out), a passive exhale (fast at first, then trailing off) and a short rest at the bottom.
// Fear changes it: the rate climbs, the depth goes shallow and high (shoulders, not the belly),
// a fright is a GASP (a sharp inhale) and then the breath is HELD, and a held breath leaks out
// shaky when it is let go.
//
//   const br = breath({ rate: keys([[0, 0.25], [4, 0.6]]), depth, gasps: [4.1], holds: [[4.1, 6.5]] });
//   const { fill, chest, shoulder, head } = br(t);   // fill 0..1 (lungs), the rest are offsets to use
//
// Deterministic and seekable: the phase is integrated once at 1/240 s and cached.
import { ease, follow, tremor } from './motion.js';

// one cycle, phase 0..1 -> lung fill 0..1
function cycle(p, inh = 0.38, exh = 0.47) {
  if (p < inh) return ease.io(p / inh);
  if (p < inh + exh) return 1 - ease.out((p - inh) / exh);   // passive: lets go fast, trails off
  return 0;                                                   // the rest at the bottom
}

// o.rate(t): breaths per second (calm 0.22-0.3, alert 0.4, panic 0.8-1.0)
// o.depth(t): 0..1 how deep (panic is shallow: ~0.5)
// o.gasps: times of a sharp inhale (0.2 s to full); o.holds: [t0, t1] the breath is held
// o.fear(t): 0..1 shakes the exhale and moves the breath up into the shoulders
export function breath(o = {}) {
  const rate = o.rate ?? (() => 0.25), depth = o.depth ?? (() => 1), fear = o.fear ?? (() => 0);
  const holds = o.holds ?? [], gasps = o.gasps ?? [], t1 = o.t1 ?? 30, dt = 1 / 240;
  const held = (t) => holds.some(([a, b]) => t >= a && t < b);
  // phase: integrated rate, frozen while held
  const n = Math.ceil(t1 / dt) + 1, ph = new Float64Array(n);
  for (let i = 1; i < n; i++) ph[i] = ph[i - 1] + (held(i * dt) ? 0 : rate(i * dt) * dt);
  const phase = (t) => { const f = Math.max(0, Math.min(n - 1, t / dt)), i = Math.min(n - 2, Math.floor(f)); return ph[i] + (ph[i + 1] - ph[i]) * (f - i); };
  // the target fill: the cycle, pulled up to full by a gasp and kept there through a hold
  const target = (t) => {
    let v = cycle(phase(t) % 1) * depth(t) + (1 - depth(t)) * 0.35;   // shallow breath rides high
    for (const g of gasps) {
      const u = (t - g) / 0.2;
      if (u > 0) v = v + (1 - v) * (u < 1 ? ease.out(u) : held(t) ? 1 : Math.max(0, 1 - (t - g - 0.2) / 0.6));
    }
    for (const [a, b] of holds) if (t >= b && t < b + 1.2) v = v * ease.io((t - b) / 1.2) + 0.95 * (1 - ease.io((t - b) / 1.2)); // the held breath leaks out
    return v;
  };
  const smooth = follow(target, { f: 3.2, z: 0.9, t1 });
  return (t) => {
    const fr = fear(t), sh = smooth(t);
    // a shaky breath: a tremble that rides the exhale (and any held breath), stronger with fear
    // a held breath is not still: the chest strains (creeps up) and quivers, and swallows once a second or so
    const strain = held(t) ? 0.06 * fr * (0.5 + 0.5 * Math.sin(t * 1.7)) - 0.05 * fr * Math.max(0, Math.sin(t * 5.3)) ** 12 : 0;
    const shake = fr * (held(t) ? 0.05 : 0.035) * tremor(t, 8, 3) + strain;
    const fill = Math.max(0, Math.min(1.1, sh + shake));
    return {
      fill,
      chest: 1 + fill * (0.035 - 0.012 * fr),          // chest scale across the spine (belly breath: more)
      lift: fill * (0.010 + 0.045 * fr),               // shoulders rise (u), more in fear (a high, shallow breath)
      head: fill * (0.006 + 0.008 * fr),               // the head rides up a little
      held: held(t),
    };
  };
}
