// HyperFrames render of the live page (spike). The page already has a deterministic seek, `window.__frame`
// (src/app.js, ?shot mode: no background worker), so HyperFrames only has to deliver `hf-seek` times.
//
//   node film/hf.mjs [--seconds=5] [--start=0] [--size=1080x1920] [--fps=60] [--workers=2] [--out=spike.mp4] [--stage-only]
//
// Render rules are toon-short's (its CLAUDE.md "Render on the GPU"): never pass --start/--end to HyperFrames (a ranged
// render goes distributed = SwiftShader), so --start shifts the clock inside the stage instead; hardware GPU only;
// NVENC through an ffmpeg that has it; the house GPU lock. HyperFrames itself is toon-short's install
// (TOON_SHORT, default ~/project/content/toon-short).
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BAR, LENGTH } from './plan.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.join(here, '..')
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? '1']))
const seconds = Number(args.seconds ?? 5)
const start = Number(args.start ?? 0)
const [W, H] = (args.size ?? '1080x1920').split('x').map(Number)
const fps = Number(args.fps ?? 60)
const workers = Number(args.workers ?? 2)
const outDir = path.join(here, 'out')
const stageDir = path.join(outDir, `.stage-hf-${process.pid}`)
const out = path.resolve(outDir, args.out ?? 'spike.mp4')
const toonShort = process.env.TOON_SHORT || path.join(os.homedir(), 'project/content/toon-short')
const lock = path.join(os.homedir(), '.cache/claude-tmp/gpu.lock')

// 1. the stage: a self-contained HyperFrames project (copies, the page is small)
fs.rmSync(stageDir, { recursive: true, force: true })
fs.mkdirSync(path.join(stageDir, 'film'), { recursive: true })
fs.cpSync(path.join(repo, 'src'), path.join(stageDir, 'src'), { recursive: true })
fs.cpSync(path.join(repo, 'assets/fonts'), path.join(stageDir, 'assets/fonts'), { recursive: true })
fs.copyFileSync(path.join(here, 'plan.mjs'), path.join(stageDir, 'film/plan.mjs'))
let html = fs.readFileSync(path.join(repo, 'index.html'), 'utf8')
const wrap = `<div id="root" data-composition-id="main" data-start="0" data-duration="${seconds}" data-width="${W}" data-height="${H}">`
const head = `<style>*{margin:0;padding:0} html,body{width:${W}px;height:${H}px;overflow:hidden;background:#F5F0E3} #root{width:100%;height:100%}</style>
<script>
history.replaceState(null, '', '?shot=1')   // the page's own seekable mode
window.__start = ${start}
window.__hf = window.__hf || {}
window.__hf.buildReady = window.__hf.buildReady || {}
window.__hf.buildReady.dino = new Promise((res) => { const t = setInterval(() => { if (window.__ready === true && window.__frame) { clearInterval(t); res() } }, 20) })
window.__timelines = { main: { duration: () => ${seconds}, seek() {}, time: () => 0, paused: () => true } }
</script>`
const tail = `<script type="module">
import { at } from './film/plan.mjs'
const LEN = ${LENGTH}, PER = ${BAR}
const seek = (t) => { const s = at(t); window.__frame({ pos: s.pos, intro: s.intro, time: t, loop: LEN, per: PER }) }
window.addEventListener('hf-seek', (e) => seek(e.detail.time + window.__start))
window.__hf.buildReady.dino.then(() => seek(window.__start))
</script>`
html = html
  .replace('</head>', `${head}\n</head>`)
  .replace(/<body>\n/, `<body>\n${wrap}\n`)
  .replace('<script type="module" src="src/app.js"></script>', `<script type="module" src="src/app.js"></script>\n${tail}\n</div>`)
  .replace('<canvas id="zoom"', `<canvas id="zoom" class="clip" data-start="0" data-duration="${seconds}" data-track-index="0" width="${W}" height="${H}"`)
fs.writeFileSync(path.join(stageDir, 'index.html'), html)
fs.writeFileSync(path.join(stageDir, 'hyperframes.json'), JSON.stringify({ name: 'dino-zoom' }, null, 2) + '\n')
console.log(`staged ${stageDir}`)
if (args['stage-only']) process.exit(0)

// 2. the render, hardware GPU only
const ffmpeg = ['/usr/bin/ffmpeg'].find((f) => fs.existsSync(f) && /h264_nvenc/.test(spawnSync(f, ['-hide_banner', '-encoders']).stdout?.toString() ?? ''))
const headless = process.env.HYPERFRAMES_BROWSER_PATH || path.join(os.homedir(), '.cache/chrome-headless-shell/chrome-headless-shell/linux-158.0.8127.36/chrome-headless-shell-linux64/chrome-headless-shell')
fs.mkdirSync(path.dirname(lock), { recursive: true })
const cmd = ['-F', lock, 'npx', 'hyperframes', 'render', stageDir, '--fps', String(fps), '--browser-gpu', '--workers', String(workers), '--quality', 'standard', '-o', out, ...(ffmpeg ? ['--gpu', '--max-bitrate', '120M'] : [])]
console.log(`render ${seconds}s ${W}x${H} @${fps} workers=${workers} encoder=${ffmpeg ? 'h264_nvenc' : 'libx264'}`)
const t0 = Date.now()
const r = spawnSync('flock', cmd, { cwd: toonShort, stdio: 'inherit', env: { ...process.env, HYPERFRAMES_BROWSER_PATH: headless, ...(ffmpeg ? { HYPERFRAMES_FFMPEG_PATH: ffmpeg } : {}) } })
const sec = (Date.now() - t0) / 1000
console.log(JSON.stringify({ exit: r.status, seconds: +sec.toFixed(1), frames: seconds * fps, sPerFrame: +(sec / (seconds * fps)).toFixed(3), out }))
fs.rmSync(stageDir, { recursive: true, force: true })
process.exit(r.status ?? 1)
