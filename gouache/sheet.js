// Shared harness of the test sheets (lab.html, kit.html): cells, layout, the frame loop,
// and the hooks tools/shot.mjs calls (__ready, __stats, __bench, __redraw).
import { Renderer } from './engine/index.js';

export const q = new URLSearchParams(location.search);
export const FIXED_T = q.has('t') ? parseFloat(q.get('t')) : null;
// motion blur: the shutter is open this share of a 24 fps frame (0.5 = 180 degrees); ?blur=0 turns it off
const SHUTTER = q.has('blur') ? +q.get('blur') : 0.5;

export function cells(rowId, list) {
  const row = document.getElementById(rowId);
  return list.map(([w, h, label]) => {
    const d = document.createElement('div'); d.className = 'cell';
    d.style.width = w + 'px'; d.style.height = h + 'px';
    if (label) { const s = document.createElement('span'); s.textContent = label; d.appendChild(s); }
    row.appendChild(d); return d;
  });
}

// solo: one picture filling the window ({ pic, W, H, update })
export function run(makeRows, o = {}) {
  const canvas = document.getElementById('gl');
  const renderer = new Renderer(canvas, { pageBg: [0.106, 0.11, 0.118], seed: 7 });
  let rows;
  const SOLO = !!o.solo;
  if (SOLO) {
    document.body.classList.add('solo');
    const { pic, W, H, update, cam: own, inner } = o.solo();   // inner(t) -> { pic, cam } | null: a picture behind an aperture (kit/aperture.js)   // own = { x, y, zoom }: the picture's own framing (zoom 1 = fit)
    const el = document.createElement('div');
    el.style.cssText = 'position:absolute;left:0;top:0;width:100vw;height:100vh';
    document.body.appendChild(el);
    const view = { picture: pic, el, cam: { x: W / 2, y: H / 2, zoom: 1 } };
    const cam = q.get('cam')?.split(',').map(Number);   // ?cam=x,y,zoom: look closely at one spot
    rows = [{ views: [view], update(t) {
      update?.(t);                                        // first: a picture may move its own camera (own) in update
      if (cam) Object.assign(view.cam, { x: cam[0], y: cam[1], zoom: cam[2] }); else Object.assign(view.cam, { x: own?.x ?? W / 2, y: own?.y ?? H / 2, zoom: Math.max(innerWidth / W, innerHeight / H) * (own?.zoom ?? 1), roll: own?.roll, focus: own?.focus });
      const iv = inner?.(t), fit = Math.max(innerWidth / W, innerHeight / H);
      view.inner = iv ? { picture: iv.pic, cam: { x: iv.cam.x, y: iv.cam.y, zoom: fit * (iv.cam.zoom ?? 1) } } : null;
    } }];
  } else rows = makeRows();
  const views = rows.flatMap((r) => r.views);
  function layout() {
    const w = SOLO ? innerWidth : document.documentElement.scrollWidth;
    const h = SOLO ? innerHeight : document.documentElement.scrollHeight;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    renderer.dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.resize(w * renderer.dpr, h * renderer.dpr);
    for (const v of views) { const b = v.el.getBoundingClientRect(); v.rect = { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; }
  }
  function frame(t) {
    if (!SHUTTER) { for (const r of rows) r.update(t); renderer.render(views, t); return; }
    renderer.shutter((k) => { for (const r of rows) r.update(t + (k - 0.5) * SHUTTER / 24); return views; }, t);
  }
  layout();
  addEventListener('resize', layout);
  const hud = document.getElementById('hud');
  window.__stats = () => ({ ...renderer.stats, width: renderer.size[0], height: renderer.size[1], float16: renderer.floatOK });
  window.__bench = (n = 30, t0 = 1) => {
    const gl = renderer.gl, px = new Uint8Array(4);
    frame(t0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const s = performance.now();
    for (let i = 0; i < n; i++) { frame(t0 + i / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    return (performance.now() - s) / n;
  };
  window.__seek = (t) => { frame(t); return renderer.stats; };   // tools/film.mjs: render any frame
  window.__redraw = () => { layout(); if (FIXED_T !== null) frame(FIXED_T); };
  if (FIXED_T !== null) {
    layout(); frame(FIXED_T);
    requestAnimationFrame(() => { window.__ready = true; });
  } else {
    let last = performance.now(), acc = 0, cnt = 0;
    const loop = (now) => {
      acc += now - last; last = now; cnt++;
      if (acc > 500) { hud.textContent = `${(acc / cnt).toFixed(1)} ms · ${renderer.stats.triangles} tris · ${renderer.stats.drawCalls} draws`; acc = 0; cnt = 0; }
      frame(now / 1000);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    window.__ready = true;
  }
}
