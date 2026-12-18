#!/usr/bin/env node
// Gait check, no browser: every figure of kit/cast.js walks a real path (the world, not the
// treadmill) and its motion is measured at 240 Hz.
//   slide   how far a foot moves on the ground while it is down (step gaits: must be ~0)
//   gap     ankle of the shin vs ankle of the foot, hip/knee joints (parts must meet)
//   knee    how far a knee bends backward (must be 0)
//   pop     the biggest change of the head's velocity between two 24 fps frames (px/frame^2, per head unit)
//   float   a floating figure's lowest foot against the ground (must stay above it)
//   hop     a hopping figure: every landing on the ground, a hop's length
// exit 1 when a figure slides, comes apart, bends a knee backward or touches the ground it floats over.
//   node tools/gait.mjs [--json out.json]
globalThis.location = { search: '' };
import fs from 'node:fs';
const { Picture } = await import('../engine/index.js');
const K = await import('../kit/index.js');
const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : null; };
const map = (b) => { const m = b.matrix(); return (p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]]; };
const SPEED = { bapak: 5.6, kakek: 2.2, ibu: 4.6, pemuda: 6.2, anak: 6.6, wewe: 2.3, genderuwo: 2.6, tuyul: 9, kunti: 1.6, pocong: 1.1 };
const rep = {}, bad = [];
for (const name in K.CAST) for (const dir of [1, -1]) {
  const pic = new Picture({ seed: 1 }), fig = K.figure(pic, name, 1000, 800, 420, { face: 1, flat: true }), G = K.gaitOf(fig.gait), L = K.legUnit(fig), dur = 6;
  const go = K.mover(fig, { x: (t) => dir * SPEED[name] * L * t, t1: dur + 1 }), key = name + (dir > 0 ? '' : ' (backing away)'), r = rep[key] = { gait: G.kind };
  const n = dur * 240, head = [];
  if (fig.rig === 'pocong') {
    let low = 0, land = [];
    for (let i = 0; i <= n; i++) { const o = go(i / 240); low = Math.max(low, o.y); if (i % 10 === 0) head.push(map(fig.hb)([fig.neck[0], fig.neck[1] - 0.7 * fig.u])); if (i === n) land = o.hops; }
    r.hops = land.length; r.hopPx = +(G.hop * fig.u).toFixed(1); r.belowGroundPx = +low.toFixed(2);
    if (low > 0.5 || !land.length) bad.push(`${key}: hop`);
  } else {
    const J = fig.J, u = J.u, st = 2 * G.step * L;
    let slide = 0, gap = 0, knee = 0, lowFoot = -1e9; const down = { N: null, F: null };
    for (let i = 0; i <= n; i++) {
      const t = i / 240, o = go(t); fig.tick(o.trail ?? 0);
      if (i % 10 === 0) head.push(o.head([J.headBase[0], J.headBase[1] - 0.5 * u]));
      for (const [k, off] of [['N', 0], ['F', 0.5]]) {
        const leg = J['leg' + k], a = map(fig.B['sh' + k])(leg[2]), fa = map(fig.B['ft' + k])(leg[2]);
        gap = Math.max(gap, Math.hypot(a[0] - fa[0], a[1] - fa[1]), ...[['pelvis', 'th', 0], ['th', 'sh', 1]].map(([p, q, j]) => { const A = map(fig.B[p === 'pelvis' ? p : p + k])(leg[j]), Bq = map(fig.B[q + k])(leg[j]); return Math.hypot(A[0] - Bq[0], A[1] - Bq[1]); }));
        const Hh = map(fig.B['th' + k])(leg[0]), Kk = map(fig.B['sh' + k])(leg[1]), c = ((Kk[0] - Hh[0]) * (a[1] - Hh[1]) - (Kk[1] - Hh[1]) * (a[0] - Hh[0])) * J.face / Math.hypot(a[0] - Hh[0], a[1] - Hh[1]);
        knee = Math.min(knee, c);
        if (G.kind === 'step') {
          const tq = G.fps ? Math.floor(t * G.fps + 1e-6) / G.fps : t, c2 = (dir * SPEED[name] * L * tq) / st, ph = c2 + off - Math.floor(c2 + off), id = Math.floor(c2 + off);
          if (ph < G.duty) { if (down[k]?.id === id) slide = Math.max(slide, Math.hypot(a[0] - down[k].p[0], a[1] - down[k].p[1])); else down[k] = { id, p: a }; }
        } else lowFoot = Math.max(lowFoot, a[1] - leg[2][1]);
      }
    }
    Object.assign(r, { jointGapPx: +gap.toFixed(2), kneeBackPx: +knee.toFixed(2) });
    if (G.kind === 'step') { r.footSlidePx = +slide.toFixed(2); r.stepPx = +(G.step * L).toFixed(1); if (slide > 1) bad.push(`${key}: foot slides ${slide.toFixed(1)} px`); }
    else { r.lowestFootAboveGroundPx = +(-lowFoot).toFixed(1); if (lowFoot > -0.15 * u) bad.push(`${key}: a floating foot comes within ${(-lowFoot).toFixed(1)} px of the ground`); }
    if (gap > 1.5) bad.push(`${key}: joint gap ${gap.toFixed(1)} px`);
    if (knee < -1.5) bad.push(`${key}: knee bends backward ${(-knee).toFixed(1)} px`);
  }
  const v = head.slice(1).map((p, i) => [p[0] - head[i][0], p[1] - head[i][1]]), dv = v.slice(1).map((q, i) => Math.hypot(q[0] - v[i][0], q[1] - v[i][1]));
  r.headPopPerU = +(Math.max(...dv) / (fig.J?.u ?? fig.u)).toFixed(3);
}
console.table(rep);
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify(rep, null, 1));
if (bad.length) { console.error('FAIL\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('gaits ok');
