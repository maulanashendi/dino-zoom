# Deep time

An endless zoom through the history of the dinosaurs, drawn live in wax crayon and blue ballpoint. Nothing in it is an
image: every stroke is made by code as you watch, so every stroke can move.

Twenty-one scenes make one loop. Each holds one round thing: a sun, a splash, a lava bubble, a moon, an eye, a nest, a
comet. Go toward it and its crayon un-draws itself, the next world is drawn inside it stroke by stroke, and then you
are in it. The last scene's egg opens onto the first scene's dawn.

| # | scene | years ago | you go into |
| --- | --- | --- | --- |
| 1 | Dawn: the first dinosaurs hatch by a lake | 231 M | the rising sun |
| 2 | Run: hatchlings chased by a Postosuchus | 228 M | a splash in the stream |
| 3 | The long rain: a Plateosaurus herd fords a flood | 215 M | a break in the storm |
| 4 | The fire mountains: Coelophysis leap a lava crack | 201 M | a lava bubble |
| 5 | The quiet sea: ichthyosaurs through a shoal | 180 M | an ammonite's coil |
| 6 | Giants: sauropods in the morning mist | 150 M | a dewdrop on a fern |
| 7 | Moon hunt: two Allosaurus and a Stegosaurus | 149 M | the full moon |
| 8 | First flight: Archaeopteryx | 147 M | a bird's eye |
| 9 | The first flowers: an Iguanodon family | 125 M | the heart of a bloom |
| 10 | Winter: feathered tyrannosaurs under an aurora | 120 M | a hole in the ice |
| 11 | The river king: Spinosaurus strikes | 97 M | an arch of mangrove roots |
| 12 | The cliffs: a mosasaur breaches under a Pteranodon | 86 M | the barrel of a wave |
| 13 | The nursery: a Maiasaura colony and an egg thief | 76 M | a nest |
| 14 | The kings: T. rex and Triceratops clash | 68 M | the dust of the clash |
| 15 | The last evening: a calf sees a red star | 66 M | the calf's eye |
| 16 | The red star: everyone looks up | 66 M | the comet |
| 17 | The light: the world is un-drawn | 66 M | the light |
| 18 | The long night: the calf alone in the ash | 66 M | a warm burrow |
| 19 | Green again: the birds that made it | 62 M | a drop of amber |
| 20 | Still here: a robin, and its shadow | today | an egg |

A tangerine dragonfly is hidden in every scene. The young ones of the story have three freckles under the eye.
Scarlet belongs to the comet, and then to the robin.

**See it:** <https://kevintngo.github.io/dino-zoom/>

## Run it

```bash
node tools/serve.mjs
```

then open <http://127.0.0.1:5313>. No build step and no dependencies: plain ES modules and WebGL 2.

Scroll, drag, pinch, or press ↓ ↑ to travel; left alone it drifts inward and lingers on each scene. Space or the button
pauses. Move the pointer and the animals watch it; tap one and it reacts. With *reduce motion* set, nothing moves until
you move it.

## How it works

| where | what |
| --- | --- |
| `index.html`, `src/style.css`, `src/app.js` | the page: one canvas, the caption, input, the drift, the resolution that adapts to the device |
| `src/engine/shaders.js` | the two tools. A stroke is a ribbon; the fragment shader works out, from the distance along and across it, how a crayon or a ballpoint would have left it: lanes and grooves of the stick face, ragged edges, a heavy start and a lifting end, pen blobs, skips and thinning ink. Then the paper's tooth decides which grains took the wax |
| `src/engine/paper.js` | the tooth: short fibers laid over each other and ranked, made once as a texture. It is glued to the drawing, and finer grain fades in as you zoom, so strokes stay crisp at any depth |
| `src/engine/hand.js` | the hand: slow drift, small hesitations, loops that overshoot or stop short |
| `src/engine/ink.js` | the drawing tools scenes use: `wax`, `pen`, `scribble`, `hatch`, `stipple`, and so on |
| `src/engine/rig.js` | bones. Animals are drawn once and their strokes follow a skeleton in the vertex shader |
| `src/engine/stage.js` | the zoom: scenes nested through their windows (a stencil), depth layers, veils that un-draw, the reveal that draws the next scene on |
| `src/engine/builder.js` | a worker that makes the strokes of the scenes ahead, so travelling never stalls |
| `src/kit/` | shared drawing (skies, plants, animal parts) and each scene's own animals, named after the scene |
| `src/scenes/` | the twenty-one scenes; their order is in `index.js` |
| `docs/STORY.md` | the story and every scene's brief |
| `docs/SCENES.md`, `docs/BRIEF.md` | everything needed to draw a new scene |
| `tools/shot.mjs` | renders stills with headless Chrome for checking work; `--live` runs the real page instead (and can fire events such as `events=scrollDown:5`), and `SHOT_FLAGS` passes switches to Chrome, such as `--disable-3d-apis` |
| `r1/` | the version for the rabbit r1, and its install codes |
| `lab.html` | a test sheet of the two tools |

The crayon and the pen are a real-time port of the tools made for the film *Still Here* (a history of the dinosaurs on
one sheet of paper), where each frame took a fraction of a second on the CPU. Here they run in a shader, and the line
trembles on twos as it did there.

## On the rabbit r1

`r1/` is the same piece as an r1 "creation": a web page that rabbitOS opens in its 240 × 282 portrait window. It fills
that window exactly, drawn at the device's own pixel density. Turn the scroll wheel to travel through time, click the
side button to pause, hold it to rush forward, and tilt the r1 for a little parallax.

- Install it by scanning `r1/qr-app.png` with the r1 (creations, then add with a QR code). The code holds the JSON
  rabbit's creations use: title, url, description, icon and color, pointing at `https://kevintngo.github.io/dino-zoom/r1/?v=3`.
- `r1/qr-test.png` installs the same page with `?probe`: a readout of the GPU, the window and its real pixels, the
  browser version, frames per second and build times. If the r1's WebView has no WebGL 2, or the shaders fail on its
  GPU, the page shows a report of what it found instead of a blank screen.
- The r1 is far slower than a laptop (building a scene takes about 4 seconds there), so on it the page draws one canvas
  pixel per screen point with a lighter paper-grain shader (one grain sample instead of two blended), skips the
  opening draw-on, rebuilds at most one animated layer per frame, and lets the resolution rise if the frame rate
  allows. `?lite` turns the lighter shader on anywhere.
- The page carries its own start-up log, written in plain early JavaScript so it runs before anything else can fail:
  whether the page and WebGL work, each step of loading with its time, memory, and any error. The test code shows it
  all the time; the app shows it only if something fails or nothing is drawn within 15 seconds.
- The r1 caches a creation by its install URL, so a new version reaches the device through a new code with a bumped
  `?v=` in its URL.
- The creation's JavaScript hooks are in rabbit's [creations SDK](https://github.com/rabbit-hmi-oss/creations-sdk):
  `scrollUp`, `scrollDown`, `sideClick`, `longPressStart`, `longPressEnd` and `window.creationSensors`.

## The film

A 53⅓-second square film of one lap that loops seamlessly, with a soundtrack composed and rendered in JavaScript.

```bash
node film/master.mjs     # composes the score, plays it on recorded instruments, masters it: film/out/score.wav
node film/capture.mjs    # draws every frame of the site in headless Chrome: film/out/silent.mp4
ffmpeg -i film/out/silent.mp4 -i film/out/score.wav -c:v copy -c:a aac -b:a 256k -t 53.3333 -movflags +faststart deep-time.mp4
```

- `film/plan.mjs` is the shared clock: 90 BPM, 20 bars, one scene per bar, each filling the screen on its downbeat.
  That is exactly 3,200 frames and 2,560,000 audio samples, so picture and sound loop on the same frame.
- The loop is seamless because every scene gets its own animation clock, centered on the moment it fills the screen
  and wrapping half a lap away, when it is out of sight. The score is rendered three laps long, reverb and all, and
  the middle lap is kept, so the end rings on into the start.
- `film/score.mjs` is the music: a harp and piano at the dawn, running strings for the chase, timpani for the fire, a harp
  sea, a horn for the giants, pizzicato for the hunt, a tutti at the duel, a sudden hush for the last evening, a soft
  swelling chord at the light (no bang), single notes in the night, a rising harp for green again, and the piano's
  four-note call for the robin, with glockenspiel chirps that lead back into the dawn.
- `film/sound.mjs` is the sampler, reverb and limiter. The instruments are CC0 recordings (Versilian Community Sample
  Library and VSCO 2 Community Edition) from `~/Film-Studio/library/sounds`, chosen with its `sound-packs` helper
  (set `SOUND_PACKS` to that helper's path if the library lives elsewhere). `ffmpeg` is needed for the last steps.

## Looking at a scene

```bash
node tools/shot.mjs --query "only=hatch&solo=1" --size 1440x810 --out out/hatch.png --shot "pos=0,time=3"
node tools/shot.mjs --size 960x540 --out out/z.png --shot "tag=a,pos=0.4,time=4" --shot "tag=b,pos=12.6,time=8"
node tools/shot.mjs --size 1440x810 --dpr 2 --out out/b.png --shot "pos=13" --eval "window.__bench(60, 13, 14)"
```

`pos` is the zoom in scenes (12.6 is 60% of the way from scene 13 into scene 14), `time` the animation clock. The last
line measures frame times through one scene.
