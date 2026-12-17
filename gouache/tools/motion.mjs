#!/usr/bin/env node
// Motion check, no browser: build the horror film in node, sample it at 240 Hz and measure the
// motion of tracked points (rest points carried by their bones).
//   pops:   the biggest change of velocity between two 24 fps frames (px/frame^2) -> a jerk the eye sees
//   slide:  how far a planted foot moves (must be ~0)
//   lamp:   the lantern's swing (deg): it must hang, never fling over the hand
//   holds:  the longest time a figure is fully still (a dead hold; a living figure always breathes)
// Writes a JSON report (and --csv: per-frame speeds for a chart).
//   joints: every jointed bone pair meets at its joint, knees bend forward (exit 1 if not)
//   node tools/motion.mjs [--persona kakek] [--json out.json] [--csv out.csv]
globalThis.location = { search: '' };
import fs from 'node:fs';
const { horror } = await import('../horror.js');
const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : null; };
const h = horror({ persona: opt('persona') ?? undefined }), { mn, pg, lb } = h.rig, dur = h.dur;
const map = (b) => { const m = b.matrix(); return (p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]]; };
const J = mn.J, u = J.u;
const headC = [J.headBase[0] + 0.1 * u, J.headBase[1] - 0.5 * u];
const tracks = {
  'man.head': () => map(mn.B.head)(headC),
  'man.chest': () => map(mn.B.chest)(J.chest),
  'man.hip': () => map(mn.B.pelvis)(J.hip),
  'man.hand': () => map(mn.B.hN)(mn.hand),
  'man.farHand': () => map(mn.B.hF)(J.armF[2]),
  'lamp': () => [h.pic.lights[h.pic.lights.length - 1].x, h.pic.lights[h.pic.lights.length - 1].y],
  'pocong.feet': () => map(pg.b)(pg.feet),
  'pocong.chest': () => map(pg.up)(pg.chest),
  'pocong.head': () => map(pg.hb)([pg.neck[0], pg.neck[1] - 0.7 * pg.u]),
  'ankleN': () => map(mn.B.shN)(J.legN[2]),
  'ankleF': () => map(mn.B.shF)(J.legF[2]),
};
const fps = 24, sub = 10, n = Math.round(dur * fps * sub);
const S = {}; for (const k in tracks) S[k] = [];
const swing = [], pgH = [];
// joints between SEPARATE shapes must meet (a gap = a part come apart): hands, feet, neck, head, and
// the IK legs. Joints inside one skinned tube (shoulder, elbow, hip) only stretch: reported apart.
const pairs = [['pelvis', 'thN', J.legN[0]], ['thN', 'shN', J.legN[1]], ['shN', 'ftN', J.legN[2]], ['pelvis', 'thF', J.legF[0]], ['thF', 'shF', J.legF[1]], ['shF', 'ftF', J.legF[2]],
  ['faN', 'hN', J.armN[2]], ['faF', 'hF', J.armF[2]], ['uaN', 'faN', J.armN[1]], ['uaF', 'faF', J.armF[1]], ['chest', 'neck', J.neckBase], ['neck', 'head', J.headBase]];
const skinned = [['chest', 'uaN', J.armN[0]], ['chest', 'uaF', J.armF[0]]];
let stretch = [0, ''];
let jointGap = [0, ''], kneeOut = [0, 0];
for (let i = 0; i <= n; i++) {
  const t = i / (fps * sub); h.update(t);
  for (const k in tracks) S[k].push(tracks[k]());
  swing.push((lb.rot * 180) / Math.PI);
  for (const [a, b, p] of skinned) { const d = Math.hypot(...[0, 1].map((i) => map(mn.B[a])(p)[i] - map(mn.B[b])(p)[i])); if (d > stretch[0]) stretch = [d, `${a}/${b}@${t.toFixed(2)}`]; }
  for (const [a, b, p] of pairs) { const d = Math.hypot(...[0, 1].map((i) => map(mn.B[a])(p)[i] - map(mn.B[b])(p)[i])); if (d > jointGap[0]) jointGap = [d, `${a}/${b}@${t.toFixed(2)}`]; }
  // knees bend forward: the knee stays on the face side of the hip-ankle line
  for (const k of ['N', 'F']) { const L = J['leg' + k], H = map(mn.B['th' + k])(L[0]), K = map(mn.B['sh' + k])(L[1]), A = L[2];
    const c = ((K[0] - H[0]) * (A[1] - H[1]) - (K[1] - H[1]) * (A[0] - H[0])) * J.face / Math.hypot(A[0] - H[0], A[1] - H[1]); if (c < kneeOut[0]) kneeOut = [c, t]; }
  { const f = map(pg.b)(pg.feet), hd = tracks['pocong.head'](); pgH.push([t, f[1] - hd[1]]); }
}
const rep = { dur, tracks: {} }, csv = ['t,' + Object.keys(tracks).join(',')];
const frames = Math.floor(n / sub);
const speedF = {};
for (const k in S) {
  const P = S[k].filter((_, i) => i % sub === 0);           // 24 fps frames
  const v = P.slice(1).map((p, i) => [p[0] - P[i][0], p[1] - P[i][1]]);          // px/frame
  const dv = v.slice(1).map((q, i) => Math.hypot(q[0] - v[i][0], q[1] - v[i][1])); // px/frame^2
  const sp = v.map((q) => Math.hypot(q[0], q[1]));
  speedF[k] = sp;
  const top = dv.map((d, i) => [d, (i + 1) / fps]).sort((a, b) => b[0] - a[0]).slice(0, 3);
  // longest dead hold: frames with speed < 0.05 px/frame in a row
  let run = 0, best = 0; for (const s of sp) { run = s < 0.05 ? run + 1 : 0; best = Math.max(best, run); }
  const P0 = S[k][0], drift = Math.max(...S[k].map((p) => Math.hypot(p[0] - P0[0], p[1] - P0[1])));
  rep.tracks[k] = { maxSpeed: +Math.max(...sp).toFixed(2), pop: top.map(([d, t]) => `${d.toFixed(2)}@${t.toFixed(2)}`), deadHold: +(best / fps).toFixed(2), range: +drift.toFixed(1) };
}
for (let f = 0; f < frames; f++) csv.push([(f / fps).toFixed(3), ...Object.keys(tracks).map((k) => (speedF[k][f] ?? 0).toFixed(3))].join(','));
rep.slide = { ankleN: rep.tracks.ankleN.range, ankleF: rep.tracks.ankleF.range };
{ const h0 = pgH.map((p) => p[1]).sort((a, b) => a - b)[pgH.length >> 1],   // rest: the median height
  lo = pgH.reduce((a, b) => (b[1] < a[1] ? b : a)), hi = pgH.reduce((a, b) => (b[1] > a[1] ? b : a));
  rep.pocongHeight = { rest: +h0.toFixed(0), squash: `${(100 * (lo[1] / h0 - 1)).toFixed(0)}% @${lo[0].toFixed(2)}`, stretch: `+${(100 * (hi[1] / h0 - 1)).toFixed(0)}% @${hi[0].toFixed(2)}` }; }
rep.jointGapPx = [+jointGap[0].toFixed(2), jointGap[1]];
rep.shoulderStretchPx = [+stretch[0].toFixed(1), stretch[1]];   // the shrug, bridged by the skin
rep.kneeBackPx = [+kneeOut[0].toFixed(1), +(+kneeOut[1]).toFixed(2)];   // < 0: a knee bent backward
rep.lampSwingDeg = [+Math.min(...swing).toFixed(1), +Math.max(...swing).toFixed(1)];
delete rep.tracks.ankleN; delete rep.tracks.ankleF;
const out = JSON.stringify(rep, null, 1);
console.log(out);
// the rig's invariants fail the run: a limb come apart, a knee bent backward, a planted foot sliding
const bad = [jointGap[0] > 1 && `joint gap ${jointGap[0].toFixed(2)} px (${jointGap[1]})`, kneeOut[0] < -1 && `knee bent backward ${kneeOut[0].toFixed(1)} px @${(+kneeOut[1]).toFixed(2)}`,
  Math.max(rep.slide.ankleN, rep.slide.ankleF) > 0.5 && `foot slides ${Math.max(rep.slide.ankleN, rep.slide.ankleF)} px`].filter(Boolean);
if (bad.length) { console.error('FAIL: ' + bad.join('; ')); process.exitCode = 1; }
if (opt('json')) fs.writeFileSync(opt('json'), out);
if (opt('csv')) fs.writeFileSync(opt('csv'), csv.join('\n'));
