#!/usr/bin/env node
// Geometry check, no browser: every shape of the night scene and of each kit object must
// (1) cover its silhouette (no holes) and (2) keep its inside triangles (d <= 0) inside the
// silhouette (no spill: folded inner rings made "flags" on grass tips, kit round K6).
//   node tools/meshcheck.mjs        -> prints failures, exit 1 if any
globalThis.location = { search: '' };
const { pointInPoly, distToPoly } = await import('../engine/geom.js');
const { Picture } = await import('../engine/index.js');
const K = await import('../kit/index.js');
const { night } = await import('../night.js');

const inTri = (p, a, b, c) => {
  const s = (p1, p2, p3) => (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1]);
  const d1 = s(p, a, b), d2 = s(p, b, c), d3 = s(p, c, a);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
};

function check(name, pic) {
  let fails = 0;
  for (const s of pic.shapes) {
    const m = s.mesh, P = m.pos, V = (i) => [P[i * 2], P[i * 2 + 1]];
    let spill = 0;
    for (let i = 0; i < m.tris.length; i += 3) {
      const [a, b, c] = [m.tris[i], m.tris[i + 1], m.tris[i + 2]];
      if (m.d[a] + m.d[b] + m.d[c] > 0.01) continue;                 // the outer ribbon may leave
      const A = V(a), B = V(b), C = V(c), ar = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2;
      const g = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
      // slivers at concave corners poke out by a fraction of a unit: harmless. Count real spill.
      if (ar > 0.05 && !pointInPoly(g, m.poly) && distToPoly(g, m.poly) > 0.75) spill++;
    }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of m.poly) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const st = Math.max(0.5, Math.min(x1 - x0, y1 - y0) / 10);
    let tot = 0, miss = 0;
    for (let y = y0 + st / 2; y <= y1; y += st) for (let x = x0 + st / 2; x <= x1; x += st) {
      if (!pointInPoly([x, y], m.poly)) continue; tot++;
      let hit = false;
      for (let i = 0; i < m.tris.length && !hit; i += 3) hit = inTri([x, y], V(m.tris[i]), V(m.tris[i + 1]), V(m.tris[i + 2]));
      if (!hit) miss++;
    }
    if (spill > 0 || miss / Math.max(1, tot) > 0.02) {
      fails++;
      if (fails <= 5) console.log(`${name}: shape ${s.id} at ${m.frame.cx.toFixed(0)},${m.frame.cy.toFixed(0)}  spill ${spill} tris  holes ${miss}/${tot}`);
    }
  }
  console.log(`${name}: ${pic.shapes.length} shapes, ${fails} bad`);
  return fails;
}

let bad = check('night', night().pic);
for (const s of [0.4, 1, 2.5]) {
  const pic = new Picture({ seed: 31 });
  K.grassTuft(pic, 0, 0, 60 * s); K.bush(pic, 300, 0, 80 * s); K.leafSpray(pic, 600, 0, 260 * s, 0.6);
  K.flower(pic, 900, 0, 100 * s); K.tree(pic, 1200, 0, 300 * s, 90 * s); K.rock(pic, 1500, 0, 70 * s); K.lantern(pic, 1800, 0, s);
  bad += check(`kit x${s}`, pic);
  const tp = new Picture({ seed: 32 });
  Object.keys(K.SPECIES).forEach((id, i) => K.plant(tp, id, i * 400, 0, 300 * s));
  bad += check(`trees x${s}`, tp);
}
process.exit(bad ? 1 : 0);
