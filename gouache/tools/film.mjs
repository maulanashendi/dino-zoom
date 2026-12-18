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
await call('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/${page}${sep}t=${times[0]}` });
const t0 = Date.now();
while (!(await evalJS('window.__ready === true').catch(() => false))) {
  if (Date.now() - t0 > 120000) { console.error(logs.join('\n')); throw new Error('timeout'); }
  await new Promise((r) => setTimeout(r, 100));
}
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (/^f\d+\.png$/.test(f)) fs.rmSync(path.join(out, f));
const s0 = Date.now();
for (let i = 0; i < times.length; i++) {
  await evalJS(`new Promise(r => { window.__seek(${times[i]}); requestAnimationFrame(() => r(1)); })`);
  const [cx, cy, cw, ch] = (opt('crop', null) ?? `0,0,${W},${H}`).split(',').map(Number);
  const shot = await call('Page.captureScreenshot', { format: 'png', clip: { x: cx, y: cy, width: cw, height: ch, scale: 1 } });
  fs.writeFileSync(path.join(out, `f${String(i).padStart(5, '0')}.png`), Buffer.from(shot.data, 'base64'));
}
if (logs.length) console.log('console:\n  ' + logs.slice(0, 20).join('\n  '));
console.log(`${times.length} frames ${W}x${H} in ${((Date.now() - s0) / 1000).toFixed(1)} s -> ${path.relative(ROOT, out)}`);
ws.close(); proc.kill('SIGKILL'); srv.close();
try { fs.rmSync(udd, { recursive: true, force: true, maxRetries: 5 }); } catch {}

const ff = (a) => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' }); if (r.status) throw new Error('ffmpeg failed'); };
const sheet = opt('sheet', null);
if (sheet) {
  const cols = +opt('cols', Math.min(times.length, 6)), rows = Math.ceil(times.length / cols), sw = +opt('sw', Math.round(1920 / cols));
  ff(['-framerate', '1', '-i', path.join(out, 'f%05d.png'), '-vf', `scale=${sw}:-1,tile=${cols}x${rows}:padding=4:color=0x202020`, '-frames:v', '1', path.resolve(ROOT, sheet)]);
  console.log('sheet', sheet, `${cols}x${rows}`, 'times', times.join(' '));
}
const mp4 = opt('mp4', null);
if (mp4) {
  const au = opt('audio', null);
  ff(['-framerate', opt('fps', '24'), '-i', path.join(out, 'f%05d.png'), ...(au ? ['-i', path.resolve(ROOT, au), '-c:a', 'aac', '-b:a', '192k', '-shortest'] : []),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', path.resolve(ROOT, mp4)]);
  console.log('mp4', mp4);
}
