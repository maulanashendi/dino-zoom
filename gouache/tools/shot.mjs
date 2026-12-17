#!/usr/bin/env node
// Render a page of this repo in headless Chrome to PNG, print frame time, triangles, draw calls.
// No dependencies: a tiny static server + the Chrome DevTools Protocol over Node's built-in WebSocket.
//
//   node tools/shot.mjs                         -> shots/lab.png (lab.html?t=2)
//   node tools/shot.mjs lab.html --t 3.5 --out shots/r.png
//   node tools/shot.mjs "lab.html?solo=4" --w 1920 --h 1080 --bench 20
//   node tools/shot.mjs lab.html --crop 0,1100,1920,760 --out shots/night.png
//   node tools/shot.mjs --serve                 -> just serve the repo on http://localhost:8123
//
// Env CHROME=/path/to/chrome overrides the browser.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const page = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--'))) || 'lab.html';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
function serve(port = 0) {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
      fs.createReadStream(p).pipe(rsp);
    }).listen(port, '127.0.0.1', () => res(srv));
  });
}

if (args.includes('--serve')) {
  const srv = await serve(+opt('port', 8123));
  console.log(`serving ${ROOT} on http://localhost:${srv.address().port}/lab.html`);
} else {
  await shoot();
}

async function shoot() {
  const W = +opt('w', 1920), Hreq = +opt('h', 0), T = opt('t', '2'), out = path.resolve(ROOT, opt('out', 'shots/lab.png'));
  const bench = +opt('bench', 0), crop = opt('crop', null), timeout = +opt('timeout', 120000);
  const srv = await serve();
  const port = srv.address().port;
  const sep = page.includes('?') ? '&' : '?';
  const url = `http://127.0.0.1:${port}/${page}${sep}t=${T}`;
  const chrome = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => fs.existsSync(p));
  if (!chrome) throw new Error('Chrome not found; set CHROME=');
  const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'shot-'));
  const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${udd}`, '--no-first-run',
    '--no-proxy-server', '--hide-scrollbars', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
    '--no-sandbox', `--window-size=${W},${Hreq || 1080}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((res, rej) => {
    let buf = '';
    proc.stderr.on('data', (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) res(m[1]); });
    proc.on('exit', () => rej(new Error('chrome exited\n' + buf)));
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0; const pend = new Map(); const logs = [];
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
  const evalJS = async (expr, awaitPromise = false) => (await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise })).result.value;
  await call('Runtime.enable'); await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: W, height: Hreq || 1080, deviceScaleFactor: 1, mobile: false });
  const t0 = Date.now();
  await call('Page.navigate', { url });
  while (!(await evalJS('window.__ready === true').catch(() => false))) {
    if (Date.now() - t0 > timeout) { console.error(logs.join('\n')); throw new Error('timeout waiting for __ready'); }
    await new Promise((r) => setTimeout(r, 100));
  }
  const loadMs = Date.now() - t0;
  let H = Hreq;
  if (!H) {
    H = await evalJS('document.documentElement.scrollHeight');
    await call('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await evalJS(`new Promise(r => { dispatchEvent(new Event('resize')); requestAnimationFrame(() => { window.__redraw && window.__redraw(); requestAnimationFrame(r); }); })`, true);
  }
  let benchMs = null;
  if (bench) benchMs = await evalJS(`window.__bench(${bench}, ${+T})`);
  await evalJS(`new Promise(r => { window.__redraw && window.__redraw(); requestAnimationFrame(() => requestAnimationFrame(r)); })`, true);
  const stats = await evalJS('window.__stats && window.__stats()');
  const clip = crop ? (() => { const [x, y, w, h] = crop.split(',').map(Number); return { x, y, width: w, height: h, scale: +opt('scale', 1) }; })()
    : { x: 0, y: 0, width: W, height: H, scale: 1 };
  const shot = await call('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: true });
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
  if (logs.length) console.log('console:\n  ' + logs.join('\n  '));
  console.log(`wrote ${path.relative(ROOT, out)}  ${clip.width}x${clip.height}`);
  console.log(`page ${W}x${H}  load ${loadMs} ms  render target ${stats?.width}x${stats?.height}  float16 ${stats?.float16}`);
  console.log(`strokes ${stats?.strokes}  triangles ${stats?.triangles}  draw calls ${stats?.drawCalls}` + (benchMs != null ? `  frame ${benchMs.toFixed(2)} ms (${(1000 / benchMs).toFixed(1)} fps, software GL in headless)` : ''));
  ws.close(); proc.kill('SIGKILL'); srv.close();
  await new Promise((r) => setTimeout(r, 300));
  try { fs.rmSync(udd, { recursive: true, force: true, maxRetries: 5 }); } catch {}
}
