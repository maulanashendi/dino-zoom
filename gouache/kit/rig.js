// Wind on things built once: bones only, the meshes never change. Like dino-zoom's ink.sway(),
// moved by one wind field (kit/wind.js) in tiers, as in code-frames' anime trees:
//   1. a stem / trunk leans from its root, top-weighted (weight = (distance / height)^exp)
//   2. each leaf cluster swings about its own joint with its own phase, on top of the lean
//   3. grass tufts, flowers and bushes lean in the same field, each with its own response
// Ground blades painted as strokes on a ground shape do not move (they are not bones).
import { rng } from '../engine/hash.js';
import { makeWind, RESPONSE } from './wind.js';

const rigs = new WeakMap();
const state = (pic) => {
  if (!rigs.has(pic)) rigs.set(pic, { sways: [], clusters: [], wind: null });
  return rigs.get(pic);
};

// the picture's wind: setWind(pic, makeWind({...})) or a default made from the picture's seed
export function setWind(pic, wind) { state(pic).wind = wind; }
export function windOf(pic) { const s = state(pic); return s.wind ?? (s.wind = makeWind({ seed: pic.seed })); }

// A stem that leans from its root. Returns { bones, weight, bone } to spread into pic.shape().
// o.cls: a RESPONSE key (default 'grass'); o.amp scales it.
export function sway(pic, root, height, o = {}) {
  const resp = RESPONSE[o.cls ?? 'grass'];
  const b = pic.bone({});
  const R = rng(pic.seed, 'sway', Math.round(root[0]), Math.round(root[1]));
  const s = { b, root, resp, amp: o.amp ?? 1, phase: R() * Math.PI * 2, fq: resp.fq * (0.85 + 0.3 * R()) };
  state(pic).sways.push(s);
  // by distance from the root, so hanging sprays bend as well as standing stems
  const [rx, ry] = root, h = Math.max(1, height), e = resp.exp;
  const weight = (x, y) => Math.pow(Math.min(1, Math.hypot(x - rx, y - ry) / h), e);
  return { bones: [pic.root, b], weight, bone: s };
}

// A leaf cluster hanging at `pivot` on a stem made by sway(): it follows the stem's lean at the
// pivot's height and swings on its own. Returns { bones } (rigid: the cluster is not warped).
export function cluster(pic, stem, pivot, o = {}) {
  const b = pic.bone({});
  const R = rng(pic.seed, 'cluster', Math.round(pivot[0] * 7), Math.round(pivot[1] * 7));
  const [rx, ry] = stem.root;
  state(pic).clusters.push({ b, stem, pivot, w: stem.resp ? Math.pow(Math.min(1, Math.hypot(pivot[0] - rx, pivot[1] - ry) / (o.height ?? 1)), stem.resp.exp) : 1,
    amp: (o.amp ?? 1) * stem.resp.leaf, phase: R() * Math.PI * 2, fq: 1.1 + R() * 0.8 });
  return { bones: [b] };
}

// rotation a1 about p1 after rotation a2 about p2, as one bone (a rotation plus a translation)
function setRot2(b, a1, p1, a2, p2) {
  const c1 = Math.cos(a1), s1 = Math.sin(a1), c2 = Math.cos(a2), s2 = Math.sin(a2);
  // M(q) = R1 (R2 (q - p2) + p2 - p1) + p1, evaluated at q = 0 for the translation
  const ux = -(c2 * p2[0] - s2 * p2[1]) + p2[0] - p1[0], uy = -(s2 * p2[0] + c2 * p2[1]) + p2[1] - p1[1];
  b.set({ rot: a1 + a2, x: c1 * ux - s1 * uy + p1[0], y: s1 * ux + c1 * uy + p1[1] });
}
export function pivot(b, rx, ry, rot) { setRot2(b, rot, [rx, ry], 0, [rx, ry]); }

// lean of a stem at time t: downwind (+x) with the wind it feels, plus a slow sway around it
function leanOf(s, wind, t) {
  const r = s.resp, v = r.lagA > 0.2 ? wind.lag(s.root[0], t, r.lagA, r.lagD) : wind.at(s.root[0], t);
  return s.amp * r.amp * (v + r.osc * v * Math.sin(t * s.fq + s.phase));
}

// call once per frame. wind scales the whole field (0 = still air)
export function animate(pic, t, k = 1) {
  const st = state(pic), wind = windOf(pic);
  for (const s of st.sways) { s.lean = k * leanOf(s, wind, t); pivot(s.b, s.root[0], s.root[1], s.lean); }
  for (const c of st.clusters) {
    const v = wind.at(c.pivot[0], t);
    const swing = k * c.amp * 0.05 * v * (0.6 + Math.sin(t * c.fq + c.phase) * 0.8 + 0.25 * Math.sin(t * c.fq * 2.3 + c.phase * 1.7));
    setRot2(c.b, (c.stem.lean ?? 0) * c.w, c.stem.root, swing, c.pivot);
  }
}
