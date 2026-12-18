#!/usr/bin/env node
// Every scene builds and plays (10 frames each) in node, no browser: run before any render. Exit 1 on a failure.
import fs from 'node:fs';
const { SCENES } = await import(new URL("./scenes.js", import.meta.url).href);
const tl = JSON.parse(fs.readFileSync(new URL("./timeline.json", import.meta.url)));
for (const s of tl.scenes) {
  const lines = s.lines.map((l) => ({ start: l.start - s.start, end: l.end - s.start }));
  const ctx = { dur: s.end - s.start, lines, L: (i, f = 0) => { const l = lines[Math.max(0, Math.min(lines.length - 1, i))]; return l.start + f * (l.end - l.start); } };
  try { const t0 = Date.now(); const inst = SCENES[s.id](ctx); for (let t = 0; t < ctx.dur; t += ctx.dur / 9) inst.frame(t, ctx.dur);
    const tri = inst.pics.reduce((n, p) => n + p.shapes.length, 0); console.log('ok', s.id, Date.now() - t0, 'ms', tri, 'shapes'); }
  catch (e) { process.exitCode = 1; console.log('FAIL', s.id, e.stack.split('\n').slice(0, 3).join(' | ')); }
}
process.exitCode = process.exitCode || 0;
