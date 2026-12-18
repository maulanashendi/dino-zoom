#!/usr/bin/env node
// The film's clock: when each scene and each narrator line starts and ends, in seconds.
// From the voice take when it exists (vo/take/quality.json, the line lengths of the Gemini take,
// laid out exactly as toon-short's geminiTake joins them: 0.3 s lead, 0.25 s between lines, 0.5 s
// between scenes), else estimated from the words (2.18 words/s, measured on scene 1's take).
//   node wewe/timeline.mjs            -> wewe/timeline.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const LEAD = 0.3, LINE_GAP = 0.25, BEAT_GAP = 0.5, WPS = 2.18, TAIL = 2.5;
const md = fs.readFileSync(path.join(DIR, 'naskah.md'), 'utf8');
const scenes = md.split(/^### /m).slice(1).map((s) => {
  const id = /^\d+\.\s*(\S+)/.exec(s)?.[1];
  const lines = s.split('\n').filter((l) => /^\s*>\s*\[/.test(l)).map((l) => l.replace(/^\s*>\s*\[[^\]]*\]\s*/, '').trim());
  return { id, lines };
}).filter((s) => s.id && s.lines.length);

const qf = path.join(DIR, 'vo/take/quality.json');
const q = fs.existsSync(qf) ? JSON.parse(fs.readFileSync(qf, 'utf8')) : [];
const nLines = scenes.reduce((n, s) => n + s.lines.length, 0);
const voiced = q.length === nLines;
let at = LEAD, k = 0;
const out = scenes.map((s, si) => {
  if (si) at += BEAT_GAP;
  const lines = s.lines.map((text, li) => {
    if (li) at += LINE_GAP;
    const d = voiced ? q[k].seconds : text.split(/\s+/).length / WPS + 0.3;
    k++;
    const l = { start: +at.toFixed(3), end: +(at + d).toFixed(3), text };
    at += d;
    return l;
  });
  return { id: s.id, lines };
});
// a scene runs from just before its first line to the next scene's start
out.forEach((s, i) => {
  s.start = i ? +(s.lines[0].start - BEAT_GAP / 2).toFixed(3) : 0;
  if (i) out[i - 1].end = s.start;
});
out.at(-1).end = +(at + TAIL).toFixed(3);
const tl = { voiced, audio: voiced ? 'wewe/vo/take/joined.wav' : null, dur: out.at(-1).end, scenes: out };
fs.writeFileSync(path.join(DIR, 'timeline.json'), JSON.stringify(tl, null, 1) + '\n');
console.log(`${out.length} scenes, ${nLines} lines, ${tl.dur.toFixed(1)} s, ${voiced ? 'from the voice take' : 'ESTIMATED (no full take yet)'}`);
