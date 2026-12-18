import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { serve, root } from './serve.mjs'

const MAC = process.platform === 'darwin'
const CHROME = process.env.CHROME || (MAC ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome')

function parse(argv) {
  const o = { page: 'index.html', size: '1280x800', dpr: 1, out: 'out/shot.png', shots: [], query: '' }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--page') o.page = argv[++i]
    else if (a === '--size') o.size = argv[++i]
    else if (a === '--dpr') o.dpr = Number(argv[++i])
    else if (a === '--out') o.out = argv[++i]
    else if (a === '--query') o.query = argv[++i]
    else if (a === '--shot') o.shots.push(argv[++i])
    else if (a === '--eval') o.eval = argv[++i]
    else if (a === '--live') o.live = true
  }
  if (!o.shots.length) o.shots.push('')
  return o
}

function launch(profile, w, h) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      CHROME,
      [
        '--headless=new',
        ...(MAC ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
        '--enable-gpu',
        '--ignore-gpu-blocklist',
        '--remote-debugging-port=0',
        `--user-data-dir=${profile}`,
        `--window-size=${w},${h}`,
        '--hide-scrollbars',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-extensions',
        '--mute-audio',
        ...(process.env.SHOT_FLAGS ? process.env.SHOT_FLAGS.split(' ') : []),
        'about:blank'
      ],
      { stdio: ['ignore', 'ignore', 'pipe'] }
    )
    let buf = ''
    const timer = setTimeout(() => reject(new Error('Chrome did not start')), 20000)
    child.stderr.on('data', (d) => {
      buf += d
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/)
      if (m) {
        clearTimeout(timer)
        resolve({ child, ws: m[1] })
      }
    })
    child.on('exit', () => reject(new Error('Chrome exited early')))
  })
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url)
    let id = 0
    const waiting = new Map()
    const listeners = []
    ws.addEventListener('open', () =>
      resolve({
        send(method, params = {}, sessionId) {
          const n = ++id
          ws.send(JSON.stringify({ id: n, method, params, sessionId }))
          return new Promise((res, rej) => waiting.set(n, { res, rej, method }))
        },
        on(fn) {
          listeners.push(fn)
        },
        close() {
          ws.close()
        }
      })
    )
    ws.addEventListener('error', reject)
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && waiting.has(msg.id)) {
        const w = waiting.get(msg.id)
        waiting.delete(msg.id)
        if (msg.error) w.rej(new Error(`${w.method}: ${msg.error.message}`))
        else w.res(msg.result)
      } else for (const fn of listeners) fn(msg)
    })
  })
}

const o = parse(process.argv.slice(2))
const [W, H] = o.size.split('x').map(Number)
const { server, port } = await serve(0)
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'deep-time-shot-'))
const { child, ws } = await launch(profile, W, H)
let failed = false
try {
  const cdp = await connect(ws)
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true })
  const S = (m, p) => cdp.send(m, p, sessionId)
  cdp.on((msg) => {
    if (msg.method === 'Runtime.consoleAPICalled') {
      const text = msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')
      console.log(`[page ${msg.params.type}] ${text}`)
    } else if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails
      console.log(`[page exception] ${d.exception?.description || d.text} @ ${d.url || ''}:${d.lineNumber}`)
      failed = true
    } else if (msg.method === 'Log.entryAdded') {
      console.log(`[page log] ${msg.params.entry.text} ${msg.params.entry.url || ''}`)
    }
  })
  await S('Page.enable')
  await S('Runtime.enable')
  await S('Log.enable')
  await S('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: o.dpr, mobile: false })
  const url = o.live ? `http://127.0.0.1:${port}/${o.page}${o.query ? '?' + o.query : ''}` : `http://127.0.0.1:${port}/${o.page}?shot=1${o.query ? '&' + o.query : ''}`
  await S('Page.navigate', { url })
  const evaluate = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
    return r.result.value
  }
  const t0 = Date.now()
  for (;;) {
    const ready = await evaluate('window.__ready === true').catch(() => false)
    if (ready) break
    if (Date.now() - t0 > 60000) throw new Error('page never became ready')
    await new Promise((r) => setTimeout(r, 100))
  }
  const base = path.resolve(root, o.out)
  fs.mkdirSync(path.dirname(base), { recursive: true })
  for (let i = 0; i < o.shots.length; i++) {
    const spec = o.shots[i]
    const state = {}
    for (const part of spec.split(',').filter(Boolean)) {
      const [k, v] = part.split('=')
      state[k] = isNaN(Number(v)) ? v : Number(v)
    }
    let info = null
    if (o.live) {
      for (const ev of String(state.events ?? '').split('+').filter(Boolean)) {
        const [name, count] = ev.split(':')
        for (let k = 0; k < Number(count ?? 1); k++) {
          await evaluate(`window.dispatchEvent(new Event(${JSON.stringify(name)}))`)
          await new Promise((r) => setTimeout(r, 60))
        }
      }
      await new Promise((r) => setTimeout(r, (state.wait ?? 2) * 1000))
      info = await evaluate('window.__deep ? { pos: +window.__deep.state.pos.toFixed(3), paused: window.__deep.state.paused, res: window.__deep.state.res, probe: (document.getElementById("probe") || { innerText: "" }).innerText.replace(/\\n/g, " | ") } : { sorry: (document.getElementById("sorry") || { innerText: "" }).innerText }')
    } else info = await evaluate(`window.__set(${JSON.stringify(state)})`)
    const shot = await S('Page.captureScreenshot', { format: 'png' })
    const file = o.shots.length > 1 ? base.replace(/\.png$/, `-${state.tag ?? i}.png`) : base
    fs.writeFileSync(file, Buffer.from(shot.data, 'base64'))
    console.log(`${path.relative(root, file)}${info ? '  ' + JSON.stringify(info) : ''}`)
  }
  if (o.eval) console.log(JSON.stringify(await evaluate(o.eval)))
  cdp.close()
} catch (err) {
  console.error(String(err.stack || err))
  failed = true
} finally {
  child.removeAllListeners('exit')
  child.kill('SIGKILL')
  server.close()
  setTimeout(() => {
    fs.rmSync(profile, { recursive: true, force: true })
    process.exit(failed ? 1 : 0)
  }, 300)
}
