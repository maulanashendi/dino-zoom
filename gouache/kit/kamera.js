// The camera's moves, on top of the stage's camera (kit/stage.js): what a hand, a kick, a whip and a
// lens do to a shot. Pure functions of time, so any frame renders alone. Motion blur is the
// renderer's shutter (engine/renderer.js shutter()), not this file: a page asks for it per frame.
//   K.shot(st, c, o)             -> the view's camera { x, y, zoom, roll, focus } for this frame
//       c: the stage camera { x, y, z, pan, zoom } plus
//          roll (radians, > 0 turns the picture clockwise; the lens zooms in just enough to hide the corners),
//          focus (a distance, or { at, amount: px per stop, max: px }; px as in a 1600 px frame),
//          look: { p, on, d }: aim at point p of a thing at distance d, at `on` of the frame (st.aim):
//                a crane (y moves) or an arc (x moves) that keeps its subject
//       o: { t, hand: handheld options | false, kicks: [[t0, shake options], ...], cover: false }
//       st may be null: then c.x, c.y, c.zoom are the view's camera as they are (a flat picture)
//   K.handheld(t, o)             -> { x, y, roll }: a held camera's drift (frame px, radians)
//   K.shake(t, t0, o)            -> { x, y, roll }: a kick at t0 that dies away (a slam, a jump scare)
//   K.dollyZoom(z0, z1, u, d)    -> { z, zoom }: the camera walks from z0 to z1 while the lens keeps a
//                                   thing at distance d the same size (the vertigo: the world behind it moves)
//   K.whip(t, t0, dur)           -> 0..1: a whip pan's spacing (still, a blur of speed, still)
//   K.land(t, t0, dur, over)     -> 0..1+: a move that arrives a little past its mark and settles back
//   K.rack(t, t0, dur, a, b)     -> the focus distance pulled from a to b (even in stops)
//   K.cover(roll, w, h)          -> the zoom that hides a rolled frame's corners
import { noise1, ease, anticipate } from './motion.js';

const clamp01 = (u) => Math.max(0, Math.min(1, u));

// a camera on the shoulder: the aim wanders slowly (two octaves of noise, never a sine), the
// horizon tips a little with it. amp in frame px, hz how fast it wanders, roll in radians.
export function handheld(t, o = {}) {
  const a = o.amp ?? 6, hz = o.hz ?? 0.5, r = o.roll ?? 0.006, s = o.seed ?? 0;
  const n = (k, f) => 0.75 * noise1(t * hz * f, s + k) + 0.25 * noise1(t * hz * f * 2.7, s + k + 3);
  return { x: a * n(1, 1), y: a * 0.8 * n(7, 0.9), roll: r * n(13, 0.8) };
}

// a kick: the frame jolts at t0 and rings down over dur (amp in frame px, hz how fast it rattles)
export function shake(t, t0, o = {}) {
  const u = (t - t0) / (o.dur ?? 0.6);
  if (u < 0 || u > 1) return { x: 0, y: 0, roll: 0 };
  const a = (o.amp ?? 24) * (1 - u) ** 2 * Math.min(1, u * 30), hz = o.hz ?? 13, s = o.seed ?? 0;
  return { x: a * noise1(t * hz, s + 21), y: a * noise1(t * hz, s + 33), roll: (o.roll ?? 0.012) * (a / (o.amp ?? 24)) * noise1(t * hz, s + 45) };
}

// the vertigo: a thing at distance d keeps its size on screen while the camera walks (its plane's
// scale is d / (d - z), the lens cancels it), so only what is nearer or farther changes
export function dollyZoom(z0, z1, u, d) {
  const z = z0 + (z1 - z0) * u;
  return { z, zoom: (d - z) / (d - z0) };
}

// a whip pan: almost all the travel in the middle third (blurred by the shutter), still at both ends
export function whip(t, t0, dur) {
  const u = clamp01((t - t0) / dur), k = 5;
  return (Math.tanh(k * (u - 0.5)) / Math.tanh(k / 2) + 1) / 2;
}

// a move that lands: fast out, a little past the mark, back onto it
export const land = (t, t0, dur, over = 0.05) => anticipate(t, t0, dur, { ant: 0, back: 0, over, hit: 0.55 });

// a focus pull, even in stops (a pull from 1 m to 8 m spends as long on 1-2 as on 4-8)
export function rack(t, t0, dur, a, b) {
  const u = ease.io(clamp01((t - t0) / dur));
  return a * (b / a) ** u;
}

// the zoom that keeps a frame of w x h covered when it is turned by roll
export function cover(roll, w = 1600, h = 900) {
  const c = Math.abs(Math.cos(roll)), s = Math.abs(Math.sin(roll));
  return c + Math.max(w / h, h / w) * s;
}

export function shot(st, c = {}, o = {}) {
  const t = o.t ?? 0;
  const base = st ? st.camera({ ...c, pan: c.look ? st.aim(c.look.p, c, c.look.on ?? [0.5, 0.5], c.look.d) : c.pan })
    : { x: c.x ?? 800, y: c.y ?? 450, zoom: c.zoom ?? 1 };
  const off = { x: 0, y: 0, roll: 0 }, add = (d) => { off.x += d.x; off.y += d.y; off.roll += d.roll; };
  if (o.hand) add(handheld(t, o.hand === true ? {} : o.hand));
  for (const [t0, k] of o.kicks ?? []) add(shake(t, t0, k));
  const roll = (c.roll ?? 0) + off.roll, [w, h] = o.frame ?? [1600, 900];
  const zoom = base.zoom * (o.cover === false ? 1 : cover(roll, w, h));
  const focus = c.focus == null ? null : typeof c.focus === 'number' ? { at: c.focus } : c.focus;
  return { x: base.x + off.x / zoom, y: base.y + off.y / zoom, zoom, roll, focus };
}
