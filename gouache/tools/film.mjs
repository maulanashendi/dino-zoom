#!/usr/bin/env node
// Render frames of an animated page in one headless Chrome session (the page's window.__seek(t)),
// then optionally a contact sheet and an mp4 with ffmpeg.
//
//   node tools/film.mjs horror.html --w 960 --h 540 --from 0 --to 12 --fps 24 --out shots/film --mp4 shots/film.mp4
//   node tools/film.mjs horror.html --times 3.3,3.5,3.7,3.9 --out shots/hop --sheet shots/hop.png --cols 4
//   --crop x,y,w,h: capture only that part of the page (CSS px)
//   --gpu: render on the GPU (ANGLE over desktop GL, ~13x faster than SwiftShader here; Vulkan gave
//     blank frames, 2026-12-17)
//   --audio file: mux this audio into the --mp4
//   --jobs N: N Chrome workers at once, each a contiguous slice (4 fill the RTX 5060 Ti: GPU at 100 %)
//   --fmt jpeg [--q 95]: capture JPEG instead of PNG (PNG encoding in Chrome is most of a frame's time)
//   --canvas: grab the WebGL canvas directly (+ the .fade layer) instead of a screenshot
//   --label: burn the time into each frame of the sheet (drawtext needs a font; off by default)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const page = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--'))) || 'horror.html';
const W = +opt('w', 960), H = +opt('h', 540), out = path.resolve(ROOT, opt('out', 'shots/film'));
const times = opt('times', null)?.split(',').map(Number) ?? (() => {
  const a = +opt('from', 0), b = +opt('to', 12), fps = +opt('fps', 24), r = [];
  for (let i = 0; a + i / fps <= b + 1e-9; i++) r.push(+(a + i / fps).toFixed(5));
  return r;
})();

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png' };
const srv = await new Promise((res) => {
  const s = http.createServer((req, rsp) => {
    const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
    rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(p).pipe(rsp);
  }).listen(0, '127.0.0.1', () => res(s));
});
const chrome = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
const FMT = opt('fmt', 'png'), EXT = FMT === 'jpeg' ? 'jpg' : 'png', Q = +opt('q', 95);
// --canvas: read the WebGL canvas itself right after __seek drew it (no compositor round trip), with the page's .fade
// layer laid over it; for pages whose only HTML over the picture is a fade (wewe/film.html)
const CANVAS = args.includes('--canvas');
const GRAB = `(() => { const c = document.querySelector('canvas'), o = window.__grab ??= document.createElement('canvas'); o.width = ${W}; o.height = ${H};
  const x = o.getContext('2d'); x.drawImage(c, 0, 0, ${W}, ${H}); const f = document.querySelector('.fade'); if (f) { x.globalAlpha = +getComputedStyle(f).opacity; x.fillStyle = '#000'; x.fillRect(0, 0, ${W}, ${H}); x.globalAlpha = 1; }
  return o.toDataURL('image/${FMT}', ${Q / 100}).split(',')[1]; })()`;
const crop = (opt('crop', null) ?? `0,0,${W},${H}`).split(',').map(Number);
// One headless Chrome rendering frames [i0, i1) of `times`: each worker is its own browser (its own GPU context), so N
// workers render N frames at once; contiguous slices, so each builds only the scenes inside its slice.
async function worker(i0, i1, wid, prof) {
  const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'));
  const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${udd}`, '--no-first-run', '--no-proxy-server',
    '--hide-scrollbars', ...(args.includes('--gpu') ? ['--use-angle=gl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--ignore-gpu-blocklist', '--no-sandbox', `--window-size=${W},${H}`, 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((res, rej) => {
    let buf = '';
    proc.stderr.on('data', (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) res(m[1]); });
    proc.on('exit', () => rej(new Error('chrome exited\n' + buf)));
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0; const pend = new Map(), logs = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); }
    else if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
    else if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  });
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId: S } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (m, p) => send(m, p, S);
  const evalJS = async (expr) => {
    const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`page threw: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);   // never a stale frame
    return r.result.value;
  };
  await call('Runtime.enable'); await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  const sep = page.includes('?') ? '&' : '?';
  await call('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/${page}${sep}t=${times[i0]}` });
  const t0 = Date.now();
  while (!(await evalJS('window.__ready === true').catch(() => false))) {
    if (Date.now() - t0 > 120000) { console.error(logs.join('\n')); throw new Error('timeout'); }
    await new Promise((r) => setTimeout(r, 100));
  }
  if (wid === 0) console.log('renderer:', await evalJS(`(() => { const g = document.querySelector('canvas')?.getContext('webgl2'); const e = g?.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; })()`));
  for (let i = i0; i < i1; i++) {
    const a = performance.now();
    let grabbed = null;
    if (CANVAS) grabbed = await evalJS(`(window.__seek(${times[i]}), ${GRAB})`);   // drawn and read in one task: the buffer is not presented (cleared) between
    else await evalJS(`new Promise(r => { window.__seek(${times[i]}); requestAnimationFrame(() => r(1)); })`);
    const b = performance.now();
    const shot = CANVAS ? { data: grabbed } : await call('Page.captureScreenshot', { format: FMT, ...(FMT === 'jpeg' ? { quality: Q } : {}), clip: { x: crop[0], y: crop[1], width: crop[2], height: crop[3], scale: 1 } });
    const c = performance.now();
    fs.writeFileSync(path.join(out, `f${String(i).padStart(5, '0')}.${EXT}`), Buffer.from(shot.data, 'base64'));
    prof.seek += b - a; prof.shot += c - b; prof.write += performance.now() - c; prof.n++;
    if (wid === 0 && (i - i0) % 240 === 239) console.log(`  worker 0: ${i - i0 + 1}/${i1 - i0}`);
  }
  if (logs.length) console.log(`console (worker ${wid}):\n  ` + logs.slice(0, 20).join('\n  '));
  ws.close(); proc.kill('SIGKILL');
  try { fs.rmSync(udd, { recursive: true, force: true, maxRetries: 5 }); } catch {}
}
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (/^f\d+\.(png|jpg)$/.test(f)) fs.rmSync(path.join(out, f));
const s0 = Date.now(), J = Math.max(1, Math.min(+opt('jobs', 1), times.length)), prof = { seek: 0, shot: 0, write: 0, n: 0 };
await Promise.all([...Array(J)].map((_, w) => worker(Math.floor(times.length * w / J), Math.floor(times.length * (w + 1) / J), w, prof)));
srv.close();
const sec = (Date.now() - s0) / 1000;
console.log(`${times.length} frames ${W}x${H} in ${sec.toFixed(1)} s (${(times.length / sec).toFixed(1)} fps, ${J} jobs) -> ${path.relative(ROOT, out)}`);
console.log(`  per frame per worker: seek+render ${(prof.seek / prof.n).toFixed(0)} ms, capture ${(prof.shot / prof.n).toFixed(0)} ms, write ${(prof.write / prof.n).toFixed(0)} ms`);

const ff = (a) => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' }); if (r.status) throw new Error('ffmpeg failed'); };
const sheet = opt('sheet', null);
if (sheet) {
  const cols = +opt('cols', Math.min(times.length, 6)), rows = Math.ceil(times.length / cols), sw = +opt('sw', Math.round(1920 / cols));
  ff(['-framerate', '1', '-i', path.join(out, `f%05d.${EXT}`), '-vf', `scale=${sw}:-1,tile=${cols}x${rows}:padding=4:color=0x202020`, '-frames:v', '1', path.resolve(ROOT, sheet)]);
  console.log('sheet', sheet, `${cols}x${rows}`, 'times', times.join(' '));
}
const mp4 = opt('mp4', null);
if (mp4) {
  const au = opt('audio', null);
  ff(['-framerate', opt('fps', '24'), '-i', path.join(out, `f%05d.${EXT}`), ...(au ? ['-i', path.resolve(ROOT, au), '-c:a', 'aac', '-b:a', '192k', '-shortest'] : []),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', path.resolve(ROOT, mp4)]);
  console.log('mp4', mp4);
}
