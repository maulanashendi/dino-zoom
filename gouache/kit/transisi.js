// Transitions that are not a hole (owner, 2026-12-18: "transisinya tidak mesti lingkaran continuous ke atas").
// The vocabulary, matched to the story (the hole is kit/aperture.js, into a screen kit/screen.js):
//   disapu benda dekat  a near thing passes across the lens (a post, a door, a body) and the next scene is
//                       behind it: K.sapu + K.wipe. The camera keeps moving through the swap, so it reads as
//                       the camera passing the thing, not as a stencil.
//   tirai rambut        the wewe's hair falls down over the lens: K.sapu({ kind: 'rambut' })
//   cahaya              a pelita's flame opens as the hole (K.aperture with kind K.FLAME, on the flame), or the
//                       flame goes out to dark (pelita.tick({ k }) + K.waktu); kit/cahaya.js
//   bentuk bersambung   a shape in A becomes a shape in B in the same place and size (a round tampah, the
//                       moon): K.match / K.matchCut, a cut on the shape with the push carried over
//   mundur keluar       the reverse of the dive: the scene is a screen's feed and the camera pulls out of the
//                       glass until the laptop shows: K.pullOut
//
//   const w = K.sapu(pic, { kind: 'tiang' | 'pintu' | 'tubuh' | 'rambut', dir: 1 | -1, paint, seed })
//            build it LAST in the outer picture: its portal is a hole in everything painted before it
//   K.wipe(w, t, [t0, t1], outer, inner, { pan }) -> this frame's views ({ ...outer, inner } while it passes)
//            outer / inner: views with a `cam`; outer also `w`, `h` (the frame in px; zoom = those px per picture px)
//            pan: how far the cameras travel against the thing, as a share of the frame's width (0.12)
//   K.match(a, b, u) -> b's camera: { cam, at: [x, y], r } each; u 0 = b's shape exactly where and as big as a's
//            is on screen, 1 = b's own camera (log zoom, screen offset eased between)
//   K.matchCut(t, tc, a, b, { settle }) -> [view]: a before tc, b after it, settling from the match over `settle` s
//            (a, b: views with `at` and `r` added: the shape's centre and radius in their own picture)
//   K.pullOut(scr, t, [t0, t1], cam, o) -> the camera pulled out of a screen's glass (K.dive backwards)
import { shapes as SH } from '../engine/index.js';
import { rng } from '../engine/hash.js';
import { dive } from './screen.js';

const U = 1000;                                       // the frame's height in build units
const clamp = (u) => Math.max(0, Math.min(1, u));
const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const rect = (x0, y0, x1, y1, n = 8) => {
  const p = [];
  for (let i = 0; i < n; i++) p.push([x0 + (x1 - x0) * i / n, y0]);
  for (let i = 0; i < n; i++) p.push([x1, y0 + (y1 - y0) * i / n]);
  for (let i = 0; i < n; i++) p.push([x1 - (x1 - x0) * i / n, y1]);
  for (let i = 0; i < n; i++) p.push([x0, y1 - (y1 - y0) * i / n]);
  return p;
};
// near things are in shade: dark, cool, and big strokes (../CLAUDE.md "Layers")
const PAINT = {
  tiang: ['#5a4a44', '#3e3236', '#2a2228', '#1a161c'],
  pintu: ['#6a5644', '#4e3e34', '#352a26', '#221b1a'],
  tubuh: ['#3c3a48', '#2a2a36', '#1c1c26', '#121218'],
  rambut: ['#2e3430', '#1e2422', '#141816', '#0c0f0e'],
};

export function sapu(pic, o = {}) {
  const kind = o.kind ?? 'tiang', dir = o.dir ?? 1, R = rng(pic.seed, 'sapu', o.seed ?? 1), ramp = o.paint ?? PAINT[kind];
  const down = kind === 'rambut';
  const bone = pic.bone({ s: 0 }), body = pic.bone({ parent: bone });
  const BIG = 6000;                                    // the portal reaches this far behind the thing (any aspect)
  const paint = (x) => ({ ramp, rampVariety: 0.6, shade: { mode: 'cut', at: 0.2 }, round: 0.4, receive: 0.15, texture: { amount: 0.9, angle: down ? -1.57 : -1.57 },
    strokes: { flow: 'facet', size: 30, len: 3.2, straight: true }, edge: { rough: 3, pool: 0.4 }, ...x });
  let half;                                            // half the thing's width (along its travel): what must pass
  // the hole for the next scene: everything behind the thing's middle (up to BIG); painted first, the thing over it
  const portal = (pts) => pic.shape({ bone: body, points: pts, color: '#14121c', shade: null, round: 0, texture: null, strokes: false, edge: { rough: 0, inner: 2 }, receive: 0, portal: { rim: 0 } });
  if (kind === 'tiang') {
    half = 150;
    portal(rect(-BIG, -BIG / 2, 0, BIG / 2));
    // a post that leans a little, wider at the foot, with two lashings
    const lean = 0.06 * (R() - 0.5);
    pic.shape({ bone: body, points: [[-125 + lean * -800, -800], [125 + lean * -800, -800], [150, 800], [-150, 800]].flatMap((p, i, a) => { const q = a[(i + 1) % 4]; return [0, 1, 2, 3, 4, 5].map((j) => [p[0] + (q[0] - p[0]) * j / 6, p[1] + (q[1] - p[1]) * j / 6]); }), ...paint() });
    for (const y of [-260, 190]) pic.shape({ bone: body, points: rect(-150 + y * lean, y, 150 + y * lean, y + 46, 6), ramp: ['#7a6a52', '#4e4232', '#2e2620'], rampVariety: 0.4, shade: { mode: 'cut', at: 0.2 }, round: 0.3, receive: 0.15,
      texture: { amount: 0.8, angle: 0 }, strokes: { flow: 'facet', size: 18, len: 2.4, straight: true }, edge: { rough: 2.5 } });
  } else if (kind === 'pintu') {
    half = 520;
    portal(rect(-BIG, -BIG / 2, 0, BIG / 2));
    pic.shape({ bone: body, points: rect(-520, -760, 520, 760, 10), ...paint() });
    for (let i = 1; i < 5; i++) pic.shape({ bone: body, points: SH.ribbon([[-520 + i * 208 + R.range(-8, 8), -760], [-520 + i * 208 + R.range(-8, 8), 760]], 10), color: ramp[3], shade: null, round: 0, texture: { amount: 0.6 }, strokes: false, edge: { rough: 1.5, inner: 3 }, receive: 0.1 });
    for (const y of [-430, 380]) pic.shape({ bone: body, points: rect(-500, y, 500, y + 70, 10), ramp: ramp.slice(1), rampVariety: 0.4, shade: { mode: 'cut', at: 0.2 }, round: 0.2, receive: 0.15, texture: { amount: 0.8, angle: 0 }, strokes: { flow: 'facet', size: 22, len: 3, straight: true }, edge: { rough: 2.5 } });
    pic.shape({ bone: body, points: SH.blob(dir * 380, 0, 26, 26, { seed: 4, n: 10 }), ramp: ['#9a8a6a', '#5a5040', '#2a2620'], shade: { mode: 'cut', at: 0.1 }, round: 0.8, receive: 0.3, strokes: false, texture: { amount: 0.5 }, edge: { rough: 1 } });
  } else if (kind === 'tubuh') {
    half = 560;
    portal(rect(-BIG, -BIG / 2, 0, BIG / 2));
    // a shoulder and the back of a head passing close: one dark mass, the head a bump above it
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const u = -1 + 2 * i / 24, x = u * 560, top = -260 - 160 * Math.exp(-(((u + 0.05) / 0.32) ** 2)) + 120 * u * u - 520 * Math.exp(-(((u - 0.02) / 0.2) ** 2));
      pts.push([x, top]);
    }
    pts.push([560, 900], [0, 900], [-560, 900]);
    pic.shape({ bone: body, points: pts, ...paint({ shade: { mode: 'soft', at: 0.3 }, round: 0.7 }) });
  } else {                                             // rambut: a curtain of strands that falls
    half = 640;
    portal(rect(-BIG / 2, -BIG, BIG / 2, -180));
    // the mass behind the strands, its ends ragged
    const mass = [];
    for (let i = 0; i <= 40; i++) mass.push([-2600 + 5200 * i / 40, -480 + R.range(-90, 60)]);
    for (let i = 40; i >= 0; i--) mass.push([-2600 + 5200 * i / 40, 470 + R.range(-60, 120)]);
    pic.shape({ bone: body, points: mass, ...paint({ shade: null, round: 0, strokes: { flow: 'facet', size: 26, len: 5, straight: true } }) });
    // strands over it, each a slow wave, pointed at both ends; longer ones lead the fall
    for (let i = 0; i < 120; i++) {
      const x = -2600 + R() * 5200, y0 = -640 + R.range(0, 200), y1 = 420 + R.range(0, 260), amp = R.range(6, 26), ph = R() * 6, w = R.range(8, 26), path = [];
      for (let j = 0; j <= 10; j++) { const y = y0 + (y1 - y0) * j / 10; path.push([x + amp * Math.sin(ph + y / 140), y]); }
      pic.shape({ bone: body, points: SH.ribbon(path, (t) => w * Math.pow(Math.sin(Math.PI * t), 0.5) + 1, { cap: { start: 'point', end: 'point' } }), color: ramp[Math.floor(R() * 3)], shade: null, round: 0,
        texture: { amount: 0.6, angle: -1.57 }, strokes: false, edge: { rough: 1, inner: 3 }, receive: 0.2 });
    }
  }
  let shown = false;
  // sparkles are drawn after every shape, so the outer picture's stars would shine on the thing and on the next
  // picture: only those still ahead of its leading edge (lead: frame units from the frame's middle) keep their light
  const spark = (lead, cam) => pic.sparkles.forEach((q, i) => {
    const ahead = !Number.isFinite(lead) || (down ? q[1] - cam.y > lead : dir * (q[0] - cam.x) > lead);
    pic.moveSparkle(i, q[0], q[1], ahead ? 1 : 0);
  });
  return { bone, kind, half, down, dir,
    hide() { bone.set({ sx: 0, sy: 0 }); if (shown) spark(Infinity); shown = false; },
    // place it for this frame: k 0 = just outside the frame on the side it comes from, 1 = gone off the other
    at(k, v) {
      const z = v.cam.zoom ?? 1, hgt = v.h / z, wid = v.w / z, s = hgt / U, span = down ? U : U * wid / hgt;
      const p = -(span / 2 + half) + (span + 2 * half) * k;          // its middle, in frame units
      bone.set({ x: v.cam.x + (down ? 0 : dir * p * s), y: v.cam.y + (down ? p * s : 0), sx: s, sy: s });
      body.set({ sx: down ? 1 : dir });                               // a thing that comes from the right is mirrored
      spark((p + half) * s, v.cam);
      shown = true;
    } };
}

// One frame of a wipe: the outer view while the thing has not come, both while it passes (the inner shows
// through its portal), the inner alone once it is gone. Both cameras keep travelling against the thing.
export function wipe(w, t, span, outer, inner, o = {}) {
  const [t0, t1] = span, k = clamp((t - t0) / (t1 - t0)), pan = o.pan ?? 0.12;
  const shift = (v, a) => {                            // a: share of the pan still ahead (+) or behind (-); the frame is the outer's
    const z = v.cam.zoom ?? 1, d = pan * a * (w.down ? outer.h : outer.w) / z;
    return { ...v.cam, x: v.cam.x - (w.down ? 0 : w.dir * d), y: v.cam.y - (w.down ? d : 0) };
  };
  const oc = { ...outer, cam: shift(outer, k) }, ic = { ...inner, cam: shift(inner, k - 1) };
  if (t <= t0) { w.hide(); return [oc]; }
  if (t >= t1) { w.hide(); return [ic]; }
  w.at(k, oc);
  return [{ ...oc, inner: ic }];
}

// A match: the camera for picture b that puts b's shape where a's shape is on a's screen, as big (u = 0),
// easing to b's own camera (u = 1). a, b: { cam: { x, y, zoom }, at: [x, y], r }
export function match(a, b, u) {
  const za = a.cam.zoom ?? 1, zb = b.cam.zoom ?? 1, z0 = za * a.r / b.r, e = ease(u);
  const sa = [(a.at[0] - a.cam.x) * za, (a.at[1] - a.cam.y) * za], sb = [(b.at[0] - b.cam.x) * zb, (b.at[1] - b.cam.y) * zb];
  const z = Math.exp(Math.log(z0) * (1 - e) + Math.log(zb) * e), s = [sa[0] + (sb[0] - sa[0]) * e, sa[1] + (sb[1] - sa[1]) * e];
  return { ...b.cam, zoom: z, x: b.at[0] - s[0] / z, y: b.at[1] - s[1] / z };
}
export function matchCut(t, tc, a, b, o = {}) {
  return t < tc ? [a] : [{ ...b, cam: match(a, b, (t - tc) / (o.settle ?? 2)) }];
}

// Out of a screen: the scene starts as the glass's whole frame and the camera pulls back until the
// screen sits in its own picture at `cam` (the dive, backwards in time). Show the feed alone while
// scr.covers(view) is true, as for the dive.
export const pullOut = (scr, t, span, cam, o) => dive(scr, span[0] + span[1] - t, span, cam, o);
