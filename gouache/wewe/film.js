// The animatic's runner: the timeline (timeline.json, from the voice take) says which scene plays
// at time t; each scene (scenes.js) is built the first time it is reached and returns, per frame,
// the painted views (picture + camera, optionally a rect for a phone screen) and the HTML of its
// screens. Hooks for tools/film.mjs: window.__seek(t), window.__ready.
//   film.html            plays with the voice (click to start)
//   film.html?t=123.4    one frame;  ?scene=gang&lt=3  a time inside one scene
import { Renderer } from '../engine/index.js';
import * as K from '../kit/index.js';
import { W, H } from './sets.js';
import { SCENES } from './scenes.js';

const q = new URLSearchParams(location.search);
const SHUTTER = q.has('blur') ? +q.get('blur') : 0.5;   // motion blur: share of a 24 fps frame the shutter is open; ?blur=0 off
const tl = await (await fetch('./timeline.json', { cache: 'no-store' })).json();
const canvas = document.getElementById('gl'), ui = document.getElementById('ui'), hud = document.getElementById('hud');
const renderer = new Renderer(canvas, { pageBg: [0, 0, 0], seed: 7 });
let sc = 1, ox = 0, oy = 0;

function layout() {
  const w = innerWidth, h = innerHeight;
  sc = Math.min(w / W, h / H); ox = (w - W * sc) / 2; oy = (h - H * sc) / 2;
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  renderer.dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.resize(w * renderer.dpr, h * renderer.dpr);
  ui.style.transform = `translate(${ox}px, ${oy}px) scale(${sc})`;
}

// built scenes, most recent last; the oldest are freed (their GPU buffers) beyond KEEP
const built = new Map(), KEEP = 3;
function sceneAt(t) {
  let i = tl.scenes.findIndex((s) => t < s.end);
  if (i < 0) i = tl.scenes.length - 1;
  return tl.scenes[i];
}
function instance(s) {
  if (built.has(s.id)) { const v = built.get(s.id); built.delete(s.id); built.set(s.id, v); return v; }
  const lines = s.lines.map((l) => ({ start: l.start - s.start, end: l.end - s.start, text: l.text }));
  const ctx = { dur: s.end - s.start, lines, L: (i, f = 0) => { const l = lines[Math.max(0, Math.min(lines.length - 1, i))]; return l.start + f * (l.end - l.start); } };
  const make = SCENES[s.id];
  if (!make) throw new Error(`no scene "${s.id}" in scenes.js`);
  const inst = make(ctx);
  built.set(s.id, inst);
  while (built.size > KEEP) { const [k, v] = built.entries().next().value; built.delete(k); free(v); }
  return inst;
}
function free(inst) {
  const gl = renderer.gl;
  for (const pic of inst.pics ?? []) {
    const g = pic._gpu; if (!g) continue;
    for (const v of Object.values(g)) {
      if (v instanceof WebGLBuffer) gl.deleteBuffer(v); else if (v instanceof WebGLVertexArrayObject) gl.deleteVertexArray(v); else if (v instanceof WebGLTexture) gl.deleteTexture(v);
    }
    pic._gpu = null; pic.dirty = true;
  }
}

function frame(t) {
  const s = sceneAt(t);
  // the shutter stays inside the scene: a sub-frame of the scene before would smear the cut
  const at = (k) => views(Math.min(s.end - 1e-4, Math.max(s.start, t + (k - 0.5) * SHUTTER / 24)), s);
  let f;
  if (SHUTTER) renderer.shutter((k) => { const r = at(k); f = r.f; return r.views; }, t); else { const r = at(0.5); f = r.f; renderer.render(r.views, t); }
  ui.innerHTML = f.ui ?? '';
  return { scene: s.id, lt: t - s.start };
}
function views(t, s) {
  const inst = instance(s), lt = t - s.start;
  const f = inst.frame(lt, s.end - s.start);
  // an aperture into the next scene (kit/aperture.js passage): 'next' is that scene's own first view,
  // at its own time (negative until it begins)
  const next = () => { const i = tl.scenes.indexOf(s), n = tl.scenes[(i + 1) % tl.scenes.length]; return instance(n).frame(t - n.start, n.end - n.start).views[0]; };
  // a passage's nest (kit/aperture.js) scales the inner view's own camera about the hole
  const nested = (iv, n) => ({ ...iv, cam: K.nest(iv.cam, n) });
  const views = f.views.map((v) => (v === 'next' ? next() : v.next ? nested(next(), v.nest) : v.inner ? { ...v, inner: nested(v.inner === 'next' ? next() : v.inner, v.nest) } : v.nest ? nested(v, v.nest) : v)).map((v) => {
    // cam.zoom 1 = the whole picture's width fills the view (in a phone's screen too)
    const r = v.rect ?? [0, 0, W, H];
    const z = sc * (r[2] / W), inner = v.inner ? { picture: v.inner.pic, cam: { x: v.inner.cam.x, y: v.inner.cam.y, zoom: (v.inner.cam.zoom ?? 1) * z, roll: v.inner.cam.roll, focus: v.inner.cam.focus } } : null;   // an aperture's next picture (kit/aperture.js)
    return { picture: v.pic, cam: { x: v.cam.x, y: v.cam.y, zoom: (v.cam.zoom ?? 1) * z, roll: v.cam.roll, focus: v.cam.focus }, rect: { x: ox + r[0] * sc, y: oy + r[1] * sc, w: r[2] * sc, h: r[3] * sc }, inner };
  });
  return { views, f };
}

layout();
addEventListener('resize', layout);
window.__timeline = tl;
window.__seek = (t) => frame(t);
const fixed = q.has('t') ? +q.get('t') : q.has('scene') ? tl.scenes.find((s) => s.id === q.get('scene')).start + +(q.get('lt') ?? 0) : null;
if (fixed !== null) { frame(fixed); requestAnimationFrame(() => { window.__ready = true; }); }
else {
  const audio = tl.audio ? new Audio('../' + tl.audio.replace(/^wewe\//, 'wewe/')) : null;
  let t0 = performance.now(), started = !audio;
  if (audio) { hud.textContent = 'klik untuk memutar'; addEventListener('click', () => { audio.currentTime = 0; audio.play(); started = true; }, { once: true }); }
  const loop = (now) => {
    const t = audio && started ? audio.currentTime : started ? (now - t0) / 1000 : 0;
    const r = frame(t % tl.dur);
    if (started) hud.textContent = `${t.toFixed(1)} s · ${r.scene}`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  window.__ready = true;
}
