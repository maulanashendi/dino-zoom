# Gouache medium renderer

WebGL2, plain ES modules, no build step, no dependencies, no image files. Every mark is
made by code so every mark can move. This repo is only the **medium** (paint, texture,
light). Characters and scenes come later.

```
engine/
  index.js      exports
  renderer.js   Renderer: paint pass -> light pass (bloom) -> composite
  picture.js    Picture (shapes, bones, lights, sparkles), Bone
  shaders.js    all GLSL
  geom.js       spline silhouette -> interior + edge ribbon mesh
  noise.js      the one baked, tileable noise texture (by code, seeded)
  paper.js      the paper's tooth: laid fibres, ranked (ported from ../src/engine/paper.js)
  shapes.js     point generators: blob, leaf, blade, trunk, slab, arcBand, wedge
  color.js      hex, family() (base/shade/light/line), mix
  hash.js       hash32, hash01, rng(seed...), noise1
kit/            reusable objects built on the engine (like ../src/kit/): palette (sampled from the
                reference), wind (one travelling wind field + per-kind response), rig (bones that
                the wind moves), plants, trees (species grown from numbers), props, land,
                figure (tube, the pocong), human (the standard human: one rig, personas as data),
                motion (principles of animation as pure functions of t),
                thicket (boughs, a thicket to push through, a canopy, falling leaves),
                breath (the breathing kit), stage (a ground in perspective, things placed by distance,
                the camera that walks through them), cast (who can be in a picture: manusia and setan, one
                entry point), gait (how each one gets from here to there), aperture (a hole that opens
                into the next picture), face (a rigged front face + bust), letters (pen glyphs for painted
                screens), screen (a painted phone / laptop whose glass is a window onto another picture,
                the live overlay, a broken feed, the dive into it), build (walls: gedek, papan, plester; frames,
                windows with shutters, doors on hinges, genteng / seng roofs, a kampung house), rope (hair that acts:
                strands skinned over a chain of bones, laid along paths: hang, reach, wrap, drawn up), head (a head that
                turns from profile to front in one shot, with the face rig; torso: neck and shoulders under it), upper (the
                waist up for close-ups: the turning head, a chest, arms solved in 3D, front hands), warga (an ordinary
                villager from a seed, as a close-up and as a side-view persona), cahaya (a pelita, the moon, clouds, the hour from
                maghrib to night on one plate), transisi (transitions that are not a hole: a near thing passes, a
                curtain of hair falls, a match on a shape, a pull out of a screen), kamera (the camera's moves on the stage camera: a
                held camera, kicks, the vertigo, a whip, a landing, a dutch roll, a focus pull), hidup (secondary motion: breath, blinks,
                glances, a look the eyes lead, weight, fingers, a fright; each setan its own way). Scenes import kit/index.js
night.js        the night test picture, composed only from the kit (+ the skin test blob)
horror.js/.html a 12 s horror film: a graveyard at night, a man with a lantern and a pocong that hops
                (kit/figure.js), dark DREAD paints; acting() is the timeline (solo page; ?t=7.3 one frame,
                ?cam=x,y,zoom looks closely, ?notan=1 the silhouette check, ?persona=kakek who acts)
wewe/           "Petak Umpet Maghrib", a ~9-10 min horror animatic (wewe gombel) on the kit, voiced with
                Gemini TTS; its own CLAUDE.md
build.html, build-sheet.js  the buildings sheet: the three walls, a window and a door at three openings, a street of
                three houses shutting at maghrib as t runs 0..3 (?time=day|maghrib|night)
hair.html, hair-sheet.js  the hair sheet: the wewe's hair hangs, reaches Bayu's shoulder, wraps his chest, lets go and is
                drawn up into the leaves (t 0..9.5)
turn.html, turn-sheet.js  the turning-head sheet: rows of characters, columns of yaw -1..1 (?set=b the child and the
                setan, ?turn=1 all turning, ?one=bayu one big head turning with expressions over t 0..8)
upper.html, upper-sheet.js  close-up gestures: a phone held up, a hand over the mouth, stop, pointing, a kuntilanak
                reaching at the camera (?one=N one big, ?turn=1)
cahaya.html, cahaya-sheet.js  one kampung plate from maghrib into night over t 0..8: dusk glaze, stars, the moon rising
                through clouds, a pelita flickering (?k=0..1 holds the hour, ?out=1 the pelita goes out, ?awan=0)
transisi.html, transisi-sheet.js  six transitions over t 1..3 (render 0..4): a post and a passing body sweep the lens, hair
                falls over it, a pelita's flame opens as the hole, a tampah cuts to the moon, a pull out of a laptop
kamera.html, kamera-sheet.js  six camera moves on wewe's porch plate over t 0..4, motion blurred (?blur=0 off): a dolly that
                lands, the vertigo, a held camera on a dutch angle, two kicks, a whip pan, a focus pull (shots/kamera/kamera.mp4)
hidup.html, hidup-sheet.js  K.hidup over t 0..8: close-ups that only hold a pose (the old fixed blink, calm, afraid with a
                fright at t 3, a look that jumps, a child; every setan's own way)
warga.html, warga-sheet.js  twelve warga from seeds, two per peran, in close-up (?side=1 the same twelve side on, ?seed=N)
closeup.html, closeup-sheet.js  the whole cast in close-up (K.closeup), people above, setan below (?one=wewe, ?turn=1)
face.html, face-sheet.js  the front-face sheet: turns and expressions, blinking (?ap=1: face 0's pupil opens onto a
                little day picture, t 1..4)
cast.html, cast-sheet.js  the cast sheet: every figure of kit/cast.js in the look, people above, setan below,
                each moving in its gait on the spot (?notan=1 silhouettes, ?walk=0 standing, ?names=0);
                ?meet=1 an encounter (ibu and the kuntilanak): paths, looks and a reaching hand
people.html/.js the persona sheet (old dark look): every persona at ease and crouched in fear (?t=0..2 the crouch)
sheet.js        shared harness of the sheets: cells, layout, frame loop, shot hooks
study.html/.js  the paint-handling dry run: a pomegranate still life in ramp facets on a wash (shots/study.png)
lab.html/.js    medium test sheet (rows 1-5), ?t=2 freezes time, ?solo=4 night at full screen,
                ?cam=x,y,zoom (solo) looks closely at one spot
kit.html/kit-lab.js  kit test sheet: every object alone under a small lamp, then the scene at 2x
tools/shot.mjs  headless Chrome -> PNG + triangles, draw calls, frame time
tools/round.sh  one proof round: shots/rNN.png + per-row crops
tools/meshcheck.mjs  geometry check without a browser (holes, spill); exit 1 on failure
tools/crop.py   crop/scale a shot for side-by-side reading (uv run --with pillow; no system PIL)
tools/film.mjs  many frames in Chrome (window.__seek): --times or --from/--to/--fps, --jobs N workers, --fmt jpeg,
                --canvas (grab the WebGL canvas, no screenshot); a whole film: `--jobs 4 --fmt jpeg --canvas` (measured on the
                RTX 5060 Ti, 1280x720 with motion blur, 2026-12-19: 2.6 fps as PNG screenshots, 7.8 as JPEG, 22 with all three;
                the PNG screenshot was 362 of a frame's ~365 ms; 26 fps in one job with ?blur=0),
                --crop, --sheet (contact sheet), --mp4 (ffmpeg), --audio (mux), --gpu (ANGLE-GL on the
                RTX: ~0.3 s a 720p frame vs ~4 s SwiftShader; Vulkan gave blank frames); fails on a page error
tools/motion.mjs  the film's motion measured in node: pops (velocity change per 24 fps frame), dead
                holds, planted-foot slide, lantern swing, pocong squash/stretch; fails (exit 1) on a
                joint gap between separate parts, a knee bent backward or a sliding foot (--persona)
tools/gait.mjs  every figure of the cast walks a real path, forward and backing away: foot slide, joint
                gaps, backward knees, head pops, a floater's feet, a hopper's landings; exit 1 on failure
tools/flow.py   a camera move measured on rendered frames: zoom/s, shift, pops, dark frames (uv run --with numpy --with pillow)
tools/strip.py  a contact sheet of a run of frames (first, last, step)
tools/loop.sh   one judged acting round: motion.json + sheet/hop/take/recoil contact sheets
refs/           reference pictures (+ refs/crops/)
```

Run: `node tools/shot.mjs --serve` then open http://localhost:8123/lab.html
(ES modules do not load from `file://`).

## The medium's rules

**The look** (owner, 2026-12-18; proved by `wewe/still.html`, the frame every new scene is matched
against before it is animated). The first film read as amateur CG next to dino-zoom: modelled
semi-real people, strokes too fine to see at 854 x 480, half the frames near black (mean luma 52
of 255; the still is 122). So:
- One frame that is beautiful as a thumbnail comes first; acting and engine features after.
- Figures are flat designed shapes (`K.human(..., { flat: true })`, `painter()` in kit/figure.js):
  one base and one hard-cut shade per shape, no value planes on the face, no strokes on skin.
- Strokes must read at 854 x 480: `strokes.size` 9 or more on figures, 16 on big forms, 26 on a
  sky. Prove every look change at `--w 854 --h 480`, not only at 1080p.
- One light with decisive values, and never too dark: a night or horror scene keeps its paints
  in the middle values and lets silhouette against a lighter ground carry the threat (a dark
  figure on a pale trunk), instead of lowering everything. Measure it: mean luma (ffmpeg
  `signalstats` YAVG) of a frame stays above ~90.
- Screens (phone, laptop) are painted shapes in the picture, never HTML over it.
- Layers: every picture has a near layer in shade (dark, cool, cut by the frame, overlapping the
  middle), the lit middle with the subject, a paler middle distance, and the sky. Value steps
  between them, not only size.
- Ink (`K.ink`, `K.hatch`, kit/ink.js) for a few details paint cannot carry: cracks, veins, blades,
  hatching under a form. A deep colour of the picture, never black; draw it before any figure it
  would cross.
- A child's hand (owner, 2026-12-18, after dino-zoom): over the paint, crayon colouring-in
  (`K.scribble`: passes that stop short or run over, skip, lean) in a neighbouring hue, single
  crayon marks (`K.crayon`: a sun's rays) and a pen outline that misses the paint (`K.outline`).
  Draw them behind the figures. It is a layer on the gouache, not dino-zoom's wax medium.

**Staging and camera** (owner, 2026-12-18, after Kurzgesagt After Dark, "The Fall of the Last Zulu
King" 0:10-0:59: one cut in 50 s, the rest is a camera crossing big layered paintings; proved by
`wewe/plate.html`). The still was a flat stage: everyone side-on, one size, one ground line. So:
- A sequence is a **plate**: one painting on a stage (`K.stage`, kit/stage.js) and a camera that
  walks through it. Several framings come from one build; a new shot is a camera key, not a new
  picture. Cut only when the place changes; a near dark shape that fills the frame can carry the
  camera from one plate into the next.
- One number places a thing: its distance `d` (the subject stands at `d0`). From it come where its
  feet are and how big it is (`st.at(d, X)`), its air (haze, set by the plane), and how it answers
  the camera. Never type a parallax factor or a per-shape `depth` for it.
- Upright things stand on planes (`st.plane(d)`, the sky at `Infinity`); what lies on the ground is
  `floor: true` (`st.ground / row / lane`) and is projected per vertex, so dykes, shadows and
  brush strokes close up with distance and stay right when the camera walks, steps aside or rises.
- The camera: `z` walks in (near things grow fast and leave the frame, the hills barely move),
  `x, y` step sideways and down, `pan` and `zoom` only turn and tighten the lens. Walking in and
  zooming are different shots. Keys sit on narrator lines (`ctx.L`), never on seconds.
- Told by the narrator (owner, 2026-12-18): figures hold a pose and stay alive (breath, blink, hair,
  leaves); the camera and the voice carry the story. Full acting only where the story peaks.
- At least three sizes of figure in a frame: one near and cut by the frame, the subject, one far.
  The side-view rig is enough for this; a three-quarter or back view is a later, separate cost.
- Things that touch stand at the same distance, or the contact slides apart when the camera moves.
- Near things keep the still's brush size (more strokes, not bigger ones): stroke 42 on a figure
  twice the size gave it a lumpy outline.
- A walk needs things to pass (owner, 2026-12-18: the take with many objects passed read better than
  the bare one): plants, posts, tufts at every distance between the camera's start and its end
  (`st.put(d, X, make)`), pale when far and in shade when near, off the middle of the path.
- The floor exists only in front of the home camera: a camera pulled back (z < 0) must look up
  (`pan`) far enough that the frame's bottom edge stays on painted ground, or a bare corner shows.
- Push through, land, rise (owner, 2026-12-18; scene 1 of wewe/): the camera enters through a
  thicket (`K.thicket`: frames of boughs and trunks round a gap, on five to seven near planes,
  each nearer one darker), lands on the subject, then a second subject is found by moving the
  camera (up the hair to her), not by a cut. `st.aim(point, camera, [fx, fy])` gives the pan that
  holds a point at a place in the frame, so a key says what it looks at.
- A scene ends by moving into a dark painted mass (the crown) and the next opens out of the same
  dark, still moving the same way (`U.drop` / `U.lift`): the reference's continuity between scenes.
- **Apertures** (owner, 2026-12-18, our own version of dino-zoom's portal; proved by scenes 1-3 of wewe/):
  in dino-zoom the window to the next scene is there whole and only a veil is scraped off it. Here the
  window opens: `K.aperture` is a hole cut in the outer picture's paint (a shape with `portal`); the
  renderer paints the inner picture first into the same rect and shows it through the hole, ringed by
  a lip of the hole's own paint (`rim`, a share of its half size) with a ragged, dry inner edge. Two
  ways to open: a lid that parts from a slit (`kind: 'lid'`: scene 1's crown opens onto the bus) and a
  pupil that dilates round (`kind: 'pupil'` on `face.pupil(i)`: Bayu's eye opens onto Ibu's tampah).
  **One zoom, never a wipe** (owner, 2026-12-18, the first version read as a stencil next to
  dino-zoom): the hole is a place in the outer picture (on its plane or bone, not on the screen); the
  outer camera centres it and pushes at a constant log rate (`K.glide` at `K.rate(span)`); the inner
  picture sits behind the hole at scale s and grows at the same rate (`K.passage` -> `nest`, applied by
  `K.nest` in wewe/film.js), then plays alone while its push runs out over a tail (s -> 1) inside the
  outer scene's time, so the next scene starts on its own camera with no jump. Measure it:
  `tools/flow.py` on the frames (zoom/s per frame, the largest change between frames, dark frames).
  **Into a screen** (owner, 2026-12-18: transitions need not all be a hole that opens upward): a screen's
  glass (`K.screen`) is a window whose inner picture is locked to it (`scr.nest(view)`: its frame across
  `fit` of the glass), so the push needs no matched rate: `K.dive` centres the glass and zooms on a log
  scale with one ease until the inner frame is the frame (s = 1, h = 0) at the scene's end; the feed can
  show this same picture from the tripod, then breaks up (`scr.glitch`) over the swap to the next scene.
  The inner scene's first frame is composed round what the hole meets (a round tampah behind a round
  pupil); a pupil aperture sits on top of the face, so no blink and no gaze while it opens.
- Small motion everywhere, all the time: boughs stir on their roots (`K.stir`), hair, leaves that
  fall (`K.leafFall`), clouds that drift (move the sky plane's `at`), fireflies, a hand that curls.
- A pale face needs a dark ground: the trunk under the crown is painted in shade behind her. And
  what the camera will rise through stays open (`thicket({ open: 'top' })`): boughs of the planes
  in front of the subject covered her face.
- Leave the frame's edges to what is near: a near thing in the middle of the frame cannot leave
  when the camera walks past it, it only swells.

A picture is stacked opaque painted shapes, not lines. Per shape:

1. **Silhouette**: closed Catmull-Rom spline through points, hand-wobbled ~0.7 u at
   build time. In the shader the edge is ragged by 1-2 px (`edge.rough`), thins in a
   ~3.5 px band with bristle gaps, and pools darker (`edge.pool`). Never a vector edge.
   Where the paint runs out it holds only on the **paper's tooth peaks** (shape-local
   tooth, so it sticks): the edge crumbles into grain at 4x. A soft edge (`edge.soft`)
   is wet and skips this. Far layers soften their edge with depth (wet-in-wet).
   Geometry invariants (`tools/meshcheck.mjs` proves them): the inside triangles stay inside
   the silhouette, and every inner-ring point lies inside it. The local thickness of each vertex
   (minimum over its neighbours) caps the inner band and how far the ragged edge may wander, so
   thin shapes (blades, stems) stay whole. A cusp's normal points along its incoming edge.
2. **Base**: one flat opaque color.
3. **Form shade**: darker, slightly cooler color of the *same family*, on the side
   away from the light. `cut` = hard, brush-broken edge; `soft` = painted gradient that
   wraps the edge. Optional warm light side (`light`). Elongated shapes (aspect > ~2.5)
   are cylinders: shade runs along the long side, never across.
4. **Brush strokes + texture**, all in shape-local coordinates (they move, rotate, scale
   and bend with the bones; never swim). The interior is painted with **instanced brush
   strokes**: each one a loaded brush with a round start, a tapering dry tail, bristle
   gaps and ridges, laid along the shape's flow (`axis` or `contour`), shuffled, plus a
   few smaller accent strokes. Each stroke takes **one colour**, evaluated at its center
   (base/shade/light/lamp light), then nudged in value and warm/cool. Strokes stay inside
   the silhouette; near the edge the shape's own fill shows as the first wash, so the
   ragged edge stays the shape's. Long forms get long narrow strokes, round forms shorter
   broader ones. A **colour drift** field lets the brush pick up a second paint in places
   (blue -> teal -> green) at constant value. A stroke's sides and dry tail end on the
   tooth too (paint load vs ranked tooth, plus bristle lanes), never on a smooth outline;
   its dryness scales with `texture.amount` (skin wet, bark dry). `strokes.flow: 'blades'`
   paints grass: thin upright strokes pressed at the root, flicked to a point, each its
   own value, dark root, light tip. `strokes.contrast` below ~0.6 moves the shading point
   from the stroke's center toward the fragment (smooth skin instead of patchwork). Fill texture (streaks, mottle, rare grains)
   remains underneath, stronger where paint is thin. Far layers (depth >= 0.6) get no
   strokes; per-stroke variation fades as (1 - depth)^2.
   **Value ramp and facets** (owner's references, 2026-12-18; `study.html` is the dry run): a real
   gouache form is a few mixed paints laid side by side, never blended. `ramp: [light .. dark]`
   (2-6 paints) replaces base/shade: every fragment, and every stroke as a whole, takes exactly
   one of them, picked by its place on the form (key shade + a dome term from `round`) and
   stepped off by its own seed (`rampVariety`), so neighbours differ and the planes show.
   `strokes.flow: 'facet'` lays those strokes as flat-brush planes: nearly square, both ends
   blunt, loaded, turning with the form (`straight: true` keeps one direction, e.g. a shadow).
   Highlights are opaque pale shapes put on last; a hue shift inside a ramp comes from `drift`.
   Under a point light the ramp turns to the lamp's side, and a ramp shape near a strong lamp
   needs a low `receive` (~0.3) or the glaze lifts every paint to the lightest. On a figure,
   `flat: { facet: true }` paints cloth and hair this way and skin in bands of the same kind of
   ramp, without strokes (`lift`: how pale the lit paint,
   keep it ~0.1 on a figure that must stay a dark shape).
   A shape the modelled style painted smooth (a head: stroke contrast under 0.3) counts as skin
   there: facets on a face read as grey checkers. In a lit scene keep the lightest ramp paint
   of anything in the middle distance below the subject's light paints, or it jumps forward
   (the banana plants turned lime and beat the trunk).
   A form reads as a form when its parts take different ramps by where they face: the randu's
   roots toward the sun are cream, those away from it violet, each with a pale ridge along its
   top edge; one ramp on all four read as sheets of paper.
   **Wash** (`wash: 0..1`): thin wet paint for grounds and skies: paper through it where the
   brush was light, granulation in the tooth, backruns with a crinkled rim, a dark dried edge
   (with `edge.pool`). Leave the sheet bare round it. A wash takes no strokes.
   `grade: { color, from, to }` runs one shape from its paint into a second one down the sheet
   (local y), the meeting ragged: two washes wet into each other are ONE graded shape, never
   two shapes with a soft edge (that left a ruled line). **Dry brush** (`strokes.dry: 0..1`):
   the stroke skips over the tooth along its whole length (a dragged shadow, a worn ground).
   **Reflected light** (`reflect: { color, amount }`): the ground's colour comes back into the
   shade side near the rim, as its own flat paint (a stepped band, not a glow). A backrun is a
   paler bloom with a broad soft fringe: drawn as a thin dark contour it read as cracks in a
   wall, twice.
   Facets are laid close to the edge but never over it: strokes are not clipped to the
   silhouette, and a margin under ~0.3 of the stroke width gave every form a lumpy outline.
5. **Line** (optional): shade-family color, broken, varying width, never black.
6. **Light**: one key direction per picture + up to 8 point lights. A point light lights
   the facing side (wrapped diffuse on a pseudo-normal: dome, cylinder or ground plane, so
   the light turns round a form gradually) with a soft inverse-square falloff (gentle core,
   long tail), fills the key shade, turns the form shade away from itself (soft ramp), adds
   a thin rim (~3 px) on facing edges. The lit floor under a lamp **bounces** warm light up
   onto the undersides of what stands near it, and a picture-wide **sky fill** (`fill`)
   lifts the sides away from every light, so no form is lit on one side only. Light on paint is a **subtractive glaze**
   (paint x light hue): warm light on blue paint becomes yellow-green; very strong light
   goes to the pale light colour itself (**hot core**). Ground shapes take light on the
   floor plane under the lamp (a wide pool). **2D shadows**: shapes with `cast` are drawn
   into a caster-id mask; every lit fragment marches toward the lamp (ground: toward the
   lamp's floor point) and only casters painted in front of it block it; the lamp has a
   size, so shadows get a smooth penumbra (stratified samples, not random). Ground right
   under a caster gets a **contact shadow** (short reach, so floating things leave none).
   **Lit air**: the haze is lit by the lamps near them (`scatter`), and a thin veil of
   lit air sits in front of everything (`airGlow`), so the glow is in the air, not pasted.
   Bloom is a small screen-blended glow; a `vignette` focuses value on the light.
7. **Atmosphere**: per-shape `depth` 0..1 -> toward the haze color, less texture.
8. **Sparkles**: four-point astroid stars, fireflies (dot + halo, drifting), twinkle
   from a hashed phase.
9. **Paper**: one grain over everything in picture coordinates, from the fibre tooth
   (peaks catch light, valleys hold paint, faint cockle); a finer copy fades in as the
   camera zooms in. TPDF dither on output (and in the paint pass).
10. **Boil** (from dino-zoom: the line trembles on twos): `boil: 1` re-draws every edge
   at 12 fps from 3 variants. Only the edge noise moves; fill and strokes stay stuck.

Determinism: every random value is a hash of a seed (`hash.js`). Never `Math.random`,
never the clock. Time is an input to `render(views, t)` only for animation. A page's views must be a pure
function of t: the shutter asks for several times per frame.

## API

```js
import { Renderer, Picture, shapes as SH } from './engine/index.js';
const r = new Renderer(canvas, { seed: 7, pageBg: [0.1, 0.1, 0.1] });
const pic = new Picture({ bg: '#163a4d', haze: '#3b6f80', hazeAmt: 0.75,
  key: [-0.2, -1] /* toward the key light */, bloom: 1.25, bloomTint: '#ffcf8a',
  lightWarm: 0.22 /* how much light hue a glaze adds */, paper: 1,
  scatter: 0.65 /* lamp light caught by the haze */, airGlow: 0.12 /* lit air veil */,
  vignette: 0.32, fill: { color: '#7fb0d0', amount: 0.22 } /* sky fill */, shadows: true, shadowSamples: 12 /* 8 on phones */,
  boil: 0 /* 1 = edges tremble on twos */, boilFps: 12 });

const b = pic.bone({ x: 300, y: 200, rot: 0, s: 1 });          // bones may have a parent
pic.shape({
  points: SH.blob(0, 0, 70, 60, { seed: 5 }),  // bone-local control points
  bone: b,                     // or bones: [b0, b1], weight: (x, y) => w1 in 0..1
  color: '#4f8fb0',            // family() derives shade / light / line; override with
                               // base, shade.color, light.color, line.color; family: {shadeDark, shadeCool, lightUp}
  shade: { mode: 'cut' | 'soft', at: 0.05, soft: 0.6 },  // null = none
  light: { amount: 0.8 },      // warm light-side patch (omit = none)
  texture: { amount: 1, angle: -0.6, speckle: 1 },        // null = none; angle default = shape axis
  line: { width: 1.6 },        // omit = none
  edge: { rough: 1.2, pool: 0.35, soft: 0, inner: 10 },   // inner = edge band width
  depth: 0,                    // atmosphere
  round: 0.8,                  // 0 flat .. 1 dome, for point-light shading
  ground: false,               // receding floor plane (light pools on it)
  receive: 1,                  // how much point light it takes (lamp parts: 0.3)
  emissive: 0,                 // >0 writes to the emissive mask (bloom source)
  skin: (x, y) => [boneA, boneB, w],  // per vertex: its own bone pair (a limb bending at 2 joints)
  cast: false,                 // casts 2D shadows and contact shadows from point lights
  spot: { x, y, r, amount, color },  // soft painted spot, e.g. cheek blush
  drift: { color: '#3f8a6a', amount: 0.35 },  // second paint picked up in places
  ramp: ['#f7c6cc', '#d2304a', '#4c0f3c'], rampVariety: 0.8,  // 2-6 paints light to dark, unblended (replaces base/shade)
  wash: 0,                     // thin wet paint: paper through it, backruns, a dried edge
  grade: { color, from, to },  // a second paint further down the shape (local y)
  reflect: { color, amount },  // the ground's colour in the shade side near the rim
  strokes: { size, len /* x size */, density: 1, flow: 'axis' | 'contour' | 'blades' | 'facet', jitter, dry: 0,
             accent: 0.18, contrast: 1 },     // false = no strokes; defaults adapt to shape
  step,                        // spline sample step; default adapts to size
});
SH.ribbon(path, width | (t) => width, { cap: { start, end: 'round' | 'point' | 'flat' }, step })
  // a band along an open path (stems, branches, handles, blades); returns a raw outline that
  // is not splined again
pic.light({ x, y, z: 46, color: '#ffbf66', intensity: 2.2, range: 640, rim: 1,
  bloom: 46 /* core size */, floor: 600 /* y of ground under the light */ });
pic.sparkle({ x, y, size: 20, kind: 'star' | 'firefly', color, intensity });

const st = K.stage(pic, { horizon: 340, eye: 570 /* px the ground at d = 1 lies under the horizon */, d0: 1.5, vp: 700, home: { x: 800, y: 450 } });
st.at(d, X)                                       // -> { x, y, s }: feet and size at distance d (X = its x as measured at d0)
st.plane(d, at, s); st.set(d, y0, { s, x })       // what follows stands upright at d; set() moves a ready-made set whose ground line is y0
st.ground(far, near, { ramp, stroke }); st.row(d, w, paint); st.lane(X, far, near, w, paint)   // paint lying on the floor
pic.shape({ floor: true, ... })                   // any shape lying on the ground (a shadow, a mound): authored as seen from home
st.put(d, X, (x, y, s) => ...)                    // one thing on its own plane; st.aim(p, cam, [fx, fy]) -> the pan that holds p there
K.thicket(pic, { gap, n, paint: K.LEAVES.near, trunks, open }); K.bough(pic, path, o); K.canopy(pic, box, o); K.leafFall(pic, n, box)
K.stir(boughs, t)                                 // per frame
view.cam = st.camera({ x, y, z, pan: [dx, dy], zoom })   // per frame; lights stand on the plane they were added in
b.set({ rot: t * 0.5 });                          // animate bones only; mesh is built once
r.resize(w * dpr, h * dpr);
r.render([{ picture: pic, rect: { x, y, w, h } /* CSS px */, cam: { x, y, zoom } }], t);
r.stats  // { drawCalls, triangles }
```

### Kit

```js
import * as K from './kit/index.js';        // every function: (pic, x, y, size, o), (x, y) = root on the ground
K.sky(pic, W, H); K.forest(pic, W, { n, depth, width, color, y, cast }); K.bank(pic, W, y);
K.meadow(pic, W, H, top, { tufts });       // grass-blade floor + tufts, back to front
K.tree(pic, x, y, h, w, { depth, color, shade, cast, stubs, marks });
K.grassTuft(pic, x, y, h); K.bush(pic, x, y, r); K.leafSpray(pic, x, y, len, angle, { curl });
K.flower(pic, x, y, h, { color }); K.rock(pic, x, y, r, { moss }); K.lantern(pic, x, y, scale) // -> light index
K.fireflies(pic, n, [x0, y0, x1, y1]); K.stars(pic, n, box);
K.plant(pic, 'oak', x, y, h, { w, depth, cast, seed, ramp, still }); // a tree grown from a species
K.grove(pic, x0, x1, y, { n, h, depth, mix });  // mixed species (K.MIX: ~70% green, 20% faded, 10% autumn)
K.SPECIES                                   // oak linden spread poplar birch faded autumn lean pine fir
K.setWind(pic, K.makeWind({ seed, width, travel, period, breeze, gusts, strength }));  // optional
K.animate(pic, t, k = 1);                  // per frame: everything moves in the one wind (o.still: no sway)
K.NIGHT                                     // the paints, sampled from refs/night-lantern.png
K.tube(J, { capStart, capEnd })            // J = [[x, y, rLeft, rRight]]: raw outline + pointAt(t, v)
K.skeleton(x, y, h, K.POSES.recoil, face)  // posed joints in head units (8.5 heads), feet on (x, y)
K.human(pic, x, y, h, { persona: 'kakek' | {...}, P, pose, face, notan, flat: true | { stroke, at, facet, lift, variety } }) // -> { J, B (bones), hand (grip), hands, H, mouth, knuckF, sternum, skirt }
K.PERSONAS                                  // villager kakek ibu pemuda anak; K.man = human with 'villager'
K.poseHuman(man, pose, { hip: [dx, dy] /* u */, breath, shrug, wrist, headTurn, face: 'fear' | {jaw, smile, brow, tilt, lid, gaze},
  handN: { curl, spread, thumb }, handF })  // per frame -> { grip, head, chest, handF, knees }
K.EXPR                                      // calm wary fear terror held sad smile angry shut; K.exprOf(name) -> full controls (keyable)
K.pocong(pic, x, y, h, { P, lean, bow, tilt, notan })
K.posePocong(pg, { x, y, sq /* height factor */, rot, lag, bend, head, nod, headLag, swell })
K.reachMouth(man, pose, { hip, to: 'mouth' | 'sternum', gap })        // IK: far-arm angles for a contact
K.figure(pic, 'kunti' | entry, x, y, h, { face, flat, line, notan, paint })   // anyone of K.CAST -> the rig + { cls, gait, alive, breaks, tick(trail) }
K.MANUSIA                                   // bapak kakek ibu pemuda anak (personas in the look's paints); K.SETAN: pocong kunti wewe genderuwo tuyul
K.mover(fig, { x: (t) => px /* from where it was built */, gait, t1, treadmill })   // -> go(t, extra): the figure follows the path in its gait (K.GAITS)
  // extra: poseHuman's options + blend { pose, k }, look [x, y] | { at, k, head }, reach { N | F: [x, y] | { at, k } }
K.stepsToDist(fig, gait, n)                 // px after n steps where both feet are down: where a walk may stop or turn back
K.reach(man, pose, [x, y], { arm: 'N' | 'F', ...poseHuman's }); K.lookAt(man, [x, y], { from, head })   // what mover's reach/look solve
K.poseHuman(man, pose, { root: [dx, dy] /* px: the whole figure */, feet: { N: [dx, dy, rot], F } /* px: where each ankle stands */ })
K.M.keys([[t, value, 'io' | 'cr' | 'in' | 'out' | 'back' | 'linear']]) // value: number, array or object
K.M.follow(x(t), { f, z, r, t1 }); K.M.pendulum(pivot(t), { L, damp, limit, dampAt }); K.M.place(b, rest, now, rot, sx, sy)
K.M.tremor(t, hz, seed); K.M.noise1(x, seed); K.breath({ rate(t), depth(t), fear(t), gasps, holds }) // -> (t) => { fill, chest, lift, head, held }
K.ink(pic, [[x, y], ...], { w, color, bone, depth }); K.hatch(pic, from, to, n, len, angle, { w, color })  // pen lines over the paint
K.dab(pic, x, y, len, w, angle, { color })  // a highlight: one pull of pale opaque paint, put on last
const ap = K.aperture(pic, { kind: 'pupil' | 'lid' | points, w, h, from, rim, color, at, bone }); ap.open(k, { x, y, zoom, w, h })
K.passage(ap, t, [t0, t1], { pic, cam }, inner = 'next', { s0, tail })   // -> this frame's views, inner ones with `nest` (wewe/film.js fills 'next')
cam.zoom *= Math.exp(K.glide(t, a, t0, K.rate([t0, t1], { s0 })));   // the outer push that matches it; K.nest(cam, nest) = the inner view's camera
renderer.render([{ picture, cam, rect, inner: { picture, cam } }])   // what passage asks for: the inner picture behind the portal shapes
const f = K.face(pic, x, y, H, { P, turn, eye, hair: 'veil' | 'long', age, marks, locks, bone });   // (x, y) in o.bone's frame when given
f.pose({ blink, lid, low, gaze: [x, y], brow, tilt, smile, open, pupil, nod, roll, hairLean }, t); f.pupil(i); f.eye(i)
K.bust(pic, x, y, H, { P, turn, veil, hood, len }); K.letters(pic, '23', x, y, size, { color, w, bone, align })
K.face(pic, x, y, H, { ...K.FACES.kunti | K.FACES.wewe, turn })   // setan close-ups: sockets, cover (hair over the face), hair: 'long' (a curtain)
const hd = K.head(pic, x, y, H, { P, hair: 'short' | 'lank' | 'long' | 'veil' | 'bald', cap: 'peci', beard, age, eye, sockets, cover, iris: false, glow, bone })
hd.pose({ yaw /* -1 profile left .. 1 profile right */, ...K.face's controls }, t); hd.at(X, y) -> where a point of the head is now
K.torso(pic, x, y, H, { P, veil, hood, len }).pose(yaw, body)   // neck and shoulders under a turning head; they turn by `body` of its yaw
const up = K.upper(pic, x, y, H, { P, sleeve, arms, armless, hood, hands: { len, thick, claws, nail }, ...K.head's }); up.hand('L' | 'R') -> palm bone
up.pose({ yaw, body, L: { at: [X, Y, Z], elbow: [X, Y, Z], hand: { curl, spread, thumb, point, palm, up, rot } }, R, ...face }, t)   // head units, body frame, Z at the viewer
const w = K.warga(seed, { peran: 'bapak' | 'ibu' | 'pemuda' | 'pemudi' | 'anak' | 'kakek' | 'nenek' }); K.upper(pic, x, y, H, w.close); K.human(pic, x, y, h, { persona: w.persona })
K.upper(..., { top: { kind: K.TOPS[i] /* kaos kemeja koko daster hoodie */, motif: K.MOTIFS[j] /* polos garis kotak batik */ }, wide, nose, mouth, build })
K.closeup(pic, 'wewe', x, y, H, extra)   // anyone of the cast from K.CLOSE: one feature catalog for both classes (eyes, hands, mouth: mouth, torn, teeth: 'sharp', arms)
const scr = K.screen(pic, { bone, at, w, kind: 'phone' | 'laptop', aspect, fit }); const feed = scr.live({ rows, hot }); feed.set({ viewers, scroll, show })
scr.glitch(k, t); scr.note().set(k) /* a notification drops in */; scr.nest(view) -> { s, h }; scr.covers(view); cam = K.dive(scr, t, [t0, t1], cam)   // a view: { pic, cam, inner: { pic, cam } | 'next', nest }
K.wall(pic, [x0, y0, x1, y1], { kind: 'gedek' | 'papan' | 'plester', paint: 'maghrib' | 'day' | 'night' | {...}, cell }); K.frame(pic, box, { w, sill })
K.window(pic, box, { paint, lit, view, shutters, shut }).shut(k); K.door(pic, box, { paint, lit, hinge, open }).open(k)   // k: 1 = shut / open; a lit door's lamp follows it
K.roof(pic, [x0, x1], eave, h, { kind: 'genteng' | 'seng', over, tile }); K.house(pic, x, y, w, h, { wall, roof, lit, windows: [f], doorAt, hinge }) -> { door, windows, box }
const h = K.hair(pic, { root, n, len, spread, w, paint: { color, alt, shade, light }, behind }); h.pose((i, s, st) => [x, y, z])   // st: { dx, L, ph, k }
  // round a body: build the same hair (same seed) before the body, pass it as `behind` to the one after it; pieces with z < 0 vanish
K.HAIR.hang(root, t, { sway })(s, st); K.HAIR.reach(root, target, len, k)(s); K.HAIR.wrap(root, c, rx, ry, len, k, { turns, tight, side })(s); K.HAIR.up(path, k, len)(s)
K.crayon(pic, pts, { w, color }); K.scribble(pic, polygon, { color, w, gap, angle, over, run }); K.outline(pic, controlPoints, { w, color, loose, parts })
pic.moveLight(i, x, y, k)                   // a light (and its bloom core) follows a bone; k = intensity factor
const p = K.pelita(pic, x, y, s, { bone, floor }); p.tick(t, { k /* 0 = out */, wind }); p.flame   // a tin oil lamp: flame on its bone, the light follows it
const m = K.bulan(pic, x, y, r, { sky, glow, light }); m.rise(k, y0); m.tick(t); K.awan(pic, box, { n, color, light }).tick(t)   // clouds after the moon cross it
K.waktu(pic, k, { from: K.MAGHRIB, to: K.MALAM, lamps: [lightIdx], stars: K.stars(...) })   // per frame, k 0 maghrib .. 1 night: pic.dusk, fill, haze, key, vignette
new Picture({ dusk: { color, amount } }); pic.dusk = [r, g, b, amount]    // the night's glaze on every non-emissive paint, before the lights
const w = K.sapu(pic, { kind: 'tiang' | 'pintu' | 'tubuh' | 'rambut', dir });   // built LAST in the outer picture: its portal is a hole in all before it
K.wipe(w, t, [t0, t1], { picture, cam, w, h }, { picture, cam }, { pan }) -> views   // the thing passes, both cameras travel against it
K.matchCut(t, tc, { ...viewA, at, r }, { ...viewB, at, r }, { settle }) -> [view]; K.match(a, b, u) -> b's camera   // a cut on a shape
K.pullOut(scr, t, [t0, t1], cam) -> camera   // out of a screen's glass (the dive backwards); show the feed alone while scr.covers(view)
K.aperture(pic, { kind: K.FLAME(w, h, true), w, h: h / 2, bone: pelita.root, at: [0, flameMid] })   // a flame that opens as the hole (K.passage as usual)
view.cam = K.shot(st, { x, y, z, pan, zoom, roll, focus, look: { p, on, d } }, { t, hand, kicks: [[t0, { amp, dur }]] })   // -> { x, y, zoom, roll, focus }
K.handheld(t, { amp, hz, roll }); K.shake(t, t0, { amp, dur, hz }); K.dollyZoom(z0, z1, u, d) -> { z, zoom }; K.whip(t, t0, dur); K.land(t, t0, dur, over); K.rack(t, t0, dur, a, b); K.cover(roll)
cam: { x, y, zoom, roll /* rad, > 0 clockwise */, focus: { at /* distance from the camera */, amount /* px per stop */, max } }   // what the renderer reads
renderer.shutter((k) => views at time t + (k - 0.5) * shutter, t, { n, max, px })   // motion blur: the mean of n sub-frames, n from the travel
const life = K.hidup(fig | null, { preset /* K.HIDUP: manusia kunti wewe genderuwo tuyul pocong */, seed, fear, look: [x, y] | (t) => .., kaget: [t0], tune })
up.pose(life.wajah(c, t), t); K.poseHuman(man, pose, life.badan({ face, hip, handN, diam /* 0 walking */ }, t)); K.posePocong(pg, life.pocong(o, t)); life.at(t)
```

**Figures** (`kit/figure.js`, after dino-zoom's `src/kit/beast.js`) (owner, 2026-12-17): never a
figure from hand-typed polygons per part. (1) A skeleton posed by angles on a line of action,
lengths in head units (semi-real, elongated: 8.5 heads, thin limbs, because it frightens more
than a storybook figure). (2) Every part a tube through its joints, a radius per side, so back and
belly, calf and shin differ. (3) The tube is the body's map: ties, folds and colour zones are put on
it with `pointAt(t, v)`; folds at constant v converge by themselves at every pinch (a tie).
(4) Faces are constructed (Loomis thirds: hairline, brow, nose base, chin; in profile a nose
wing, lips round the mouth, an eye wedge, an ear under the brow line, the neck entering under the
ear) with value shapes on planes (socket, hollow cheek, cheekbone, jaw underside), designed
for the scene's light (under-lit by a lamp, the lit planes are the undersides). (5) Figures get a
thin broken line in the shade family. (6) Judge `notan: true` (flat dark) at thumbnail before
any colour: if the silhouette does not read, colour will not save it.

**The standard human** (`kit/human.js`) (owner, 2026-12-17: one standard human reused for other
stories; personas swap who acts). The body is one rig: every limb is ONE tube through hip -> knee ->
ankle (shoulder -> elbow -> wrist) skinned per vertex over its bones (`skin`, blends round each
joint), so it bends and never comes apart; hands and feet sit on bones pivoting at the wrist and
ankle. Knees bend forward only (IK). Clothes are layers on the same skin (sleeve and trouser cut
along the limb's profile), or a skirt/sarong on the pelvis that turns with the thighs and is
widened every frame to cover both knees (and bunched so its hem stays off the ground). A persona
is data: heads tall (limbs scale by (heads - 1) / 7.5), tall, build, hunch, stoop (posture added
to every pose, so the same pose keys drive everyone), belly/bust/hips, nose, soft, age, hair,
cap, veil, beard, top, bottom, paints. A new person = a new PERSONAS entry, never a new body.
Hands are a palm, four fingers and a thumb seen from the side, each finger one tube skinned over
two joint bones: `curl` (0 open .. 1 fist), `spread`, `thumb` pose every hand (grip, fist, splayed,
covering the mouth). The face is built calm and rigged (jaw, mouth corners, upper lid, brow, iris
bones; the mouth's dark gap rides the head on top and the jaw below, so it opens): an expression
is a pose of those bones (`EXPR`), keyed on the timeline like any pose, with blinks.

**A head that turns** (`kit/head.js`) (owner, 2026-12-18: face positions for manusia and setan, one
rig for every direction). Seen from above the skull is an ellipse and the face a relief on its front;
yaw a sends (X, y, Z) to x = X cos a + Z sin a, which two bones do exactly (`{ sx: cos a, x: -/+K sin a }`,
a vertex blended by its depth). So parts are of four kinds: depth-skinned (the face mask, shade plane,
beard, veil wrap: their outlines are points of the surface), silhouettes (skull, hair mass, cap: ellipses
scaled to this frame's width), features on anchors (eyes, brows, mouth, ears, locks: narrowed by how much
they face the viewer, folded away when they face away) and the profile (forehead, nose, lips, chin drawn
once from the side on a bone scaled by sin a). The skull is painted in the hair's paint and the face is a
mask of skin over it, so the hairline turns by itself.
Close-ups (`kit/upper.js`, `K.closeup`): the chest turns less than the head; each arm is two-bone IK in 3D,
projected with a little perspective (a hand reaching at the camera grows), drawn as short tubes on bones at
the projected joints, built twice (behind and in front of the chest; one folds away by where the hand is).
Hands are front on: a curl foreshortens the fingers toward the palm. A setan is a person's features with
one broken (`CLOSE` in kit/cast.js): no iris, sockets, lit eyes, fingers too long, claws, a torn grin, sharp
teeth, arms too long, a pocong armless in its shroud. A crowd is `K.warga(seed)`: one seed is one person,
the same as a close-up and as a side-view persona, so a neighbour far behind can later turn to the camera.
Motifs are painted on the chest only (not yet on sleeves, nor on the side-view figure).

**The hour on one plate** (`kit/cahaya.js`) (owner, 2026-12-18: maghrib to night without a second build). Paints
are baked into the mesh, so the evening is a glaze laid over them per frame: `pic.dusk` takes every paint toward
its own grey and the night's hue, before the lamps and the fill are added, so lit windows, flames and the moon
(emissive) stay warm and bright. `K.waktu(pic, k)` moves dusk, fill, haze, key and vignette between two presets
and brings lamps up and stars out. Keep the night above mean luma ~90 (the plate's night frame is 95). Clouds that
cross the moon are opaque painted bands with a lit top: a wide soft edge over the moon read as streaks.

**Transitions that are not a hole** (`kit/transisi.js`) (owner, 2026-12-18: not every change of scene is a circle that
opens upward). A near thing passing the lens (`K.sapu`: a post, a door, a body, a falling curtain of the wewe's hair)
carries a portal behind its middle, so the next picture is behind it; both cameras keep travelling against it through
the swap, so it reads as the camera passing a thing, not as a stencil. Sparkles are drawn after every shape, so the
outer picture's stars are put out once the thing's leading edge has passed them (they shone on a door) (the rule "one zoom, never a wipe" is about a
hole: a wipe here is always a painted thing of the scene, near and in shade). A match cut puts B's shape exactly where
and as big as A's was on screen and lets B's camera settle; a pull out is `K.dive` run backwards. A picture seen
through a hole or a glass must be painted well past its frame (sky and ground): the flame's tall hole and the laptop's
glass showed bare paper above and below the next scene. Proved by `transisi.html`; the camera's smoothness across
these swaps is not yet measured with `tools/flow.py`.

**The camera's moves** (`kit/kamera.js`, the renderer) (owner, 2026-12-19: dolly, motion blur, parallax and the rest
as a kit). Dolly and parallax were already the stage's (`st.camera`); the kit adds what a hand, a kick and a lens do on
top: `K.shot` takes the stage camera plus `roll`, `focus` and `look` (aim at a point while the camera cranes or arcs),
and adds `handheld` drift (noise, never a sine) and `shake` kicks in screen px, as a lens turn (no parallax). A roll
zooms in just enough to hide the corners (`K.cover`). The vertigo keeps a thing at distance d the same size
(`zoom = (d - z) / (d - z0)`); pulled back, its floor must stay painted (the porch plate holds at z -1.4, zoom 1.1).
**Motion blur** is a shutter: `renderer.shutter(at, t)` asks the scene for its views at the shutter's two ends,
measures how far the picture travels on screen (the lens, its roll and zoom, the nearest plane of the stage), and
averages one sub-frame per 2.5 px (at most 12); a still frame is one render. Another picture inside the shutter (a
cut, a match cut) or a jump over 30 % of the frame is not smeared. `sheet.js` and `wewe/film.js` render every frame
through it (0.5 of a 24 fps frame, `?blur=0` off; wewe's shutter stays inside its scene). Figures' own motion is not
measured: a fast hand on a still camera needs `{ n }`. **Focus** is per pixel: the paint pass writes each paint's blur
(from its distance to the camera: the plane's, a floor point's from its y) and distance to a third target, and the
composite gathers a disc where a farther sample may not spread over a nearer sharp one. Proved by `kamera.html`.

**Secondary motion** (`kit/hidup.js`) (owner, 2026-12-19: breathing, blinking, faces, hands for every living thing). A
held pose is kept alive by one layer laid over whatever the scene keys, never by a blink on a fixed period (it was
`t % 3.6 < 0.13` in seven files: a metronome, the lid shut in one frame). Blinks come at irregular gaps (sometimes two,
fewer when afraid, one with a big glance or a fright), shut fast and open slower. The eyes jump between fixations
(saccades) and lead: the head follows a share of each glance on a spring and the chest follows the head, so a look
that jumps reads eyes, head, chest. Under it a weight shift every few seconds, fingers that drift and tremble with
fear, a swallow, a brow that twitches; `kaget` is a blink, a gasp, a jolt up and wide eyes, mostly let go in a
second. A setan breaks it its own way (`PRESET`): the kunti never blinks and stares, the wewe is too slow, the
genderuwo breathes like an animal, the tuyul is dead still and snaps on twos, the pocong's head lolls. One kit, three
adapters (close-up rigs, the side-view body, the pocong); events are drawn once from the seed and springs integrated
once, so it is seekable. An aperture on a pupil turns it off (no blink, no glance while it opens). Proved by
`hidup.html`. Animals have no body in the kit yet: their kit comes later (owner, 2026-12-19).

**Acting** (`kit/motion.js`, `kit/breath.js`, `poseHuman`/`reachMouth` in human.js, `posePocong` in figure.js)
(owner, 2026-12-17: animation is judged by an LLM judge each round, at least 10 rounds). Meshes are
built once in a build pose (`POSES.wary`, the middle of the acting range); every frame only bones
move. The stack, in order: (1) **keys** of poses (absolute angles, as POSES) with an ease per
segment (`io` holds, `cr` flows through a breakdown); (2) **follow()** springs per body part, each
read a little later (hips lead, spine, head, then arms drag): overlapping action and overshoot
come from the springs, not from `back` eases; (3) **breath()** on top (asymmetric cycle, gasp,
held breath that strains, shoulders rise with fear) and a fear `tremor()`; (4) simulated
secondaries: the lantern is a damped `pendulum()` on the moving hand, the pocong's upper body and
head trail its base. Legs are IK to planted ankles (a hip out of reach is lowered: slide stays 0).
Contacts (hand on the mouth) are solved with IK, never eyeballed. Everything is seekable: springs
and the pendulum are integrated once at 1/240-1/480 s and cached.

**The cast: manusia and setan** (`kit/cast.js`, `kit/gait.js`) (owner, 2026-12-18: characters are two
classes, because the class decides how a figure moves and meets others). A scene gives a figure
only a path `x(t)`; its gait (data, `GAITS`) turns that into a body. People have weight: `step`
gaits plant the feet in turn (a stance foot's place is a function of the distance walked, so it
cannot slide), the hip falls onto each step, arms swing against the legs; they breathe, blink,
look and are afraid. A setan is designed twice: as a silhouette no person has (judge `?notan=1`),
and by the one rule of a person's movement it breaks (`breaks` in its entry): the pocong is bound
(`hop`), the kuntilanak has no weight (`float`: carried, gown and hair trail on springs, never a
step), the wewe is too long and too slow (`stalk`), the genderuwo all weight (`lumber`), the
tuyul too quick and posed on twos (`scuttle`, `fps: 12`). None breathes or blinks like a person (`alive`); each
is kept alive its own wrong way by `K.hidup`'s preset.
Gait lengths are in leg units (`K.legUnit`), so one gait fits a child and an ape. A walk stops,
and turns into backing away (negative speed, same gait), only where both feet are down
(`K.stepsToDist`); a gait cannot yet change into another mid-stride. Interaction is solved, never
keyed: `extra.look` and `extra.reach` aim the eyes and a hand at where the other figure is in this
frame. A new character = a new entry in `MANUSIA` / `SETAN` (persona fields added for them:
`arms`, `legs`, `feet: false`, `eye` (size), `eyeGlow`, paints `eyeWhite`, `iris`), shown on
`cast.html` and passed by `tools/gait.mjs` before a scene uses it. The film `wewe/` still builds
its own wewe (`wewe/cast.js`, the approved still); new scenes take `K.figure(pic, 'wewe')`.

**Wind** (after code-frames/codeframes-anime-scenes, MIT): one field per picture
(`kit/wind.js`): a breeze that breathes plus gusts that rise fast, fade slowly and travel
across the picture; heavy bodies feel it late (`lag`). Each kind answers with its own
`RESPONSE` (grass, flower, shrub, spray, whippy, heavy, conifer, hero): a stem leans
downwind from its root (bone pivot, weight `(dist / height)^exp`, so a conifer bends only at
the top), plus a slow sway around the lean. Tree leaf clusters hang on their own rigid bone
(`cluster()`): they follow the trunk's lean at their pivot and swing with their own phase.
Never one warp over a whole tree (jelly); shrubs move as one cloth (never split); motion
stays slow (1-2 rad/s). Ground blades painted as strokes do not move.

**Trees** (`kit/trees.js`): crown envelope (dome or cone, lobed) -> skeleton grown into it by
space colonization (kinked, pipe-model widths) -> branch chains as tapering ribbons -> leaf
clusters on the thin twigs as scalloped clumps, each toned from its place in the crown (key
side and top lit, underside and rim darker, a patchy noise mosaic, accent paint in soft
patches). Back clusters (bigger, darker) are the crown's dark body; then wood; then front
clusters dark to lit. Conifers: drooping tiers up the trunk, lit on top.

Paint the ground first, then what stands on it.

Strokes are quads in the **same vertex buffer** as their shape, right after its
triangles (vertex `kind` 1/2), so painter order holds and it is still one draw call.

With shadows on, each picture first draws its casters once more into a half-res id mask
(1 extra draw call); the paint shader samples it.

Per picture per view: 1 draw for all shapes (one VBO in painter order, shape params in a
float texture, bones in a float texture), 1 instanced draw for sparkles. Then 4
downsamples + 4 blurs for bloom, 1 composite per view.

### Architecture notes (deviations from the brief, and why)

- **Point lights are forward-shaded in the paint pass**, not in a deferred light pass.
  Gouache edges are partial-alpha and stacked; a G-buffer can store only one normal per
  pixel, so ragged edges would take the wrong layer's light. The light pass is bloom only.
- Shape params are fetched in the fragment shader (11 texels) to stay under WebGL2's
  15 varying vectors and to keep one draw call per picture.
- One baked 512² noise texture (histogram-equalised channels, so thresholds = percentiles)
  instead of per-pixel procedural noise: much cheaper, mipmapped (no shimmer at small sizes).

## How to proof

```
node tools/shot.mjs lab.html --t 2 --out shots/lab.png          # full sheet
node tools/shot.mjs lab.html --crop 0,1245,1920,715 --out shots/night.png
node tools/shot.mjs "lab.html?solo=4" --w 1920 --h 1080 --bench 20   # budget check
node tools/shot.mjs kit.html --t 2 --out shots/kit.png              # the kit sheet
node tools/meshcheck.mjs                                            # geometry, run after any geom/kit change
tools/round.sh 22                                               # round + row crops
node tools/motion.mjs                                           # acting: pops, holds, slide, swing (no browser)
node tools/gait.mjs                                             # the cast's gaits: slide, joints, knees (no browser)
node tools/film.mjs cast.html --gpu --w 1560 --h 900 --times 0.4 --out shots/cast/a   # the cast sheet (add ?notan=1, ?meet=1)
antri -- tools/loop.sh <dir>                                    # one judged acting round (frames are CPU-heavy: antri)
antri -- node tools/film.mjs horror.html --w 1600 --h 900 --fps 24 --out shots/film --mp4 shots/horror.mp4
```

Every round: render, open the PNG and the matching crop in `refs/crops/` with Read,
write the three biggest differences **in the medium** (texture, edge, shade, light), fix
the biggest one, render again. Judge hard: as a thumbnail, painted or vector? Does the
lamp light the trunk and ground, or only glow? Does texture stick when shapes move
(compare `--t 0` and `--t 3` of row 5)? Any banding? When a pixel looks wrong, measure
it (sample PIL pixels, or temporarily write a debug value to `oColor`) instead of guessing.

Budget: 60 fps at 1920x1080 on a mid laptop, 30 on a phone. Night at 1080p (kit-built,
~1050 shapes, most of them tuft blades) is ~42k strokes, ~291k triangles, 12 draw calls;
SwiftShader frame time 3068 ms (2855 ms with 40 sparser tufts, 2690 ms for the first night)
(2026-12-17). A kit tree is 50-160 shapes, ~9-24k triangles, built in ~20-40 ms.
Building the night's geometry takes ~0.2 s in node; stroke placement uses a distance grid
(the ground's 37k blades: 325 ms -> 45 ms). Strokes roughly double fragment overdraw and
the shadow march adds `shadowSamples` + 8 texel fetches per lit ground/caster-adjacent
fragment: if a device misses the budget, lower `shadowSamples` (8), then
`strokes.density` on big shapes. Headless here uses SwiftShader (software GL): its frame time
is for comparing rounds, not a GPU number; check real fps with the HUD in a browser.

## Things people get wrong (grows from our own mistakes)

1. **Shade by hue rotation** toward blue: warm colors pass through magenta (rust became
   crimson). Mix toward a cool pigment instead.
2. **Shade by multiply + grey**: goes muddy (ochre and skin turned olive). Darken with
   `pow(v, 1.45)`, which keeps saturation.
3. **Dome shading on long shapes**: a trunk lit from above got its *bottom half* shaded
   with a sawtooth edge. Elongated shapes are cylinders (no light along the axis).
4. **Normalizing a weak light direction**: when the key runs along a cylinder, the cross
   term is ~0 and `normalize()` turns noise into blotches. Clamp the length, scale jitter.
5. **Light added on top of paint keeps the hue**: lamp light on teal read as paler teal.
   Light is a glaze: paint x light hue, mixed in by a compressed amount.
6. **Light multiplied onto shade stays dark**: the lamp must fill the key shade.
7. **Lamp floating above the floor**: no pool on the ground. Ground shapes take light on
   the floor plane under the lamp (`floor`), with depth stretched.
8. **Hard-edged lamp shade that fades with distance** leaves sharp islands. Keep it soft.
9. **Lamp shade on `shade: null` / emissive shapes** turned the glass red.
10. **A lamp lighting itself**: the frame turned gold. Use `receive` on lamp parts.
11. **Strong wide bloom = a pasted halo**: it doubled the dark frame's value. Small,
    screen-blended bloom; the light must come from the lit surfaces, not the glow.
12. **Dense dark speckle** reads as grime at 4x. Grains are rare; light tooth shows only
    where paint is thin.
13. **Streak-driven jitter on a cut** makes needle spikes. Use broad mottle for the cut,
    streaks only a little.
14. **Day colors in a night picture**: a day skin tone under a lamp burns out. Paint the
    base for the scene's ambient, let lights bring it up.
15. **Opening lab.html from file://**: ES modules are blocked. Use `shot.mjs --serve`.
16. **Counting triangles per view**: row 1 draws one picture in 10 views, so the sheet
    reports ~200k while each picture is far smaller. No per-view culling yet.
17. **Noise-modulated flat fill is not paint**: it reads digital. The eye reads gouache
    from individual strokes, each its own mix. (Why we moved to stroke instancing; the
    language/engine was never the problem.)
18. **Per-pixel shading on a stroke** makes it invisible: shade it once at its center.
19. **Same stroke contrast at every depth**: the far forest turned into camouflage.
20. **Short broad strokes on a trunk** read as fish scales; long forms need long, narrow
    strokes along the form.
21. **Regular staggered stroke rows** read as bricks; randomise row phase, spacing, length.
22. **Hard cut on strokes** pops during animation (a stroke flips colour in one frame).
23. **Strokes on hazed far layers** cost overdraw and show nothing.
24. **Light that lives only on surfaces**: the reference glows in the AIR around the lamp.
    Light the haze and add a thin lit veil; don't fake it with a bigger bloom.
25. **A floor pool squashed by too much depth stretch** (x2.0 made it a thin strip).
26. **A point lamp** draws ruled shadow edges; give it a size.
27. **Random per-pixel shadow samples** turn the penumbra into stipple; stratify them.
28. **Hidden casters still in the mask**: a trunk base covered by the ground darkened the
    ground (AO box). Every mask test needs the paint-order test (only casters in front).
29. **Contact shadow with long reach** puts a dark box under floating things.
30. **Scatter too wide** washes the whole picture green and kills the deep blues that
    make the light read. Keep lit air close to the lamp.
31. **Ever-more-saturated paint near a lamp**: strong light is painted as the pale light
    colour itself (hot core).
32. **A stroke with a smooth side edge** reads as a cut-out sausage, however good its
    colour. Let the paint load meet the paper's tooth (and bristle lanes) instead.
33. **Accents pulled 30% toward the light colour** read as pale dabs all over a trunk.
    Long forms get few accents (auto: `0.18 - 0.12 * elongation`), mixed at most ~16%.
34. **Tooth-breaking a soft edge** turns it grainy; a soft edge is wet: skip the tooth.
35. **Strong paper cockle** reads as stucco. The sheet's grain is barely there in gouache.
36. **Per-stroke shading on skin** makes a felt ball. Low `strokes.contrast` shades per
    fragment. Skin also takes less lamp (`receive`) or the glaze burns it to orange.
37. **A blush sampled per stroke, or broken by strong noise**, reads as a rash: per
    fragment, only lightly broken.
38. **The light glaze multiplies paint variation** (x1.5-2.5): a textured shape near a
    lamp mottles. Lower texture/stroke contrast on what sits in the light.
39. **No PIL on this machine**: `tools/crop.py` and `round.sh` run through `uv run --with pillow`.
40. **Edge noise wider than the shape**: a 1-2 px ragged wander ate through 3 px grass blades
    and left floating pieces. The wander is capped by the vertex's local half-thickness.
41. **A folded inner ring at a pointed tip** ear-clips into triangles outside the silhouette
    (a dark flag on every blade tip). Thickness is the minimum over neighbours, inner points
    must be inside, cusp normals follow the incoming edge, and a spilling triangulation falls
    back to the silhouette. `tools/meshcheck.mjs` fails on it.
42. **Checking coverage by summing triangle areas** hides both holes and spill (overlaps make
    up the area). Sample points inside the silhouette, test centroids of inside triangles.
43. **When part of a shape vanishes, paint it flat red with `receive: 0`, no shade, no
    texture first**: that separates geometry from shading. We spent rounds on a lighting
    theory (the hot core) while the triangles were wrong.
44. **Splining an already dense outline** doubles its vertices (2 samples per segment minimum)
    and overshoots at sharp tips. Ribbons are raw; one sample per short segment.
45. **All leaves pointing straight out of a bush** read as a sea urchin; leaves reach up toward
    the light and only partly outward. **Leaves perpendicular along a stem** read as a comb.
46. **Objects drawn before the ground** are covered by it. Ground first, then what stands on it.
47. **Mesh step from area alone** gives a long thin stem the minimum step everywhere (400+
    vertices). Step also from the perimeter.
48. **A lamp with a peaked falloff, a hard terminator and a 9 px rim** lights one point on one
    side: it reads harsh. Soft inverse-square falloff, wrapped diffuse, thin rim, a sky fill on
    every side and a floor bounce under the lamp.
49. **Wind as a sum of sines per plant** reads as a metronome, and a warp over a whole tree as
    jelly. One travelling field with gusts drives everything; each kind answers in tiers
    (wood leans stiffly, clusters swing rigidly on their joints).
50. **A leaf cluster as an ellipse** reads as a lily pad, and three rim leaves on it as ears.
    Scalloped clumps (a bump per leaf mass), flatter underneath.
51. **One dark ellipse as a crown body** behind a sparse crown reads as a ghost egg. Use the
    back clusters themselves, bigger and darker.
52. **A broad almond leaf with a cut shade down its middle** in the darkest paint reads as a
    black pill against a night sky. Narrow leaves, soft shade, never the darkest tone on a
    spray; small at the base, fullest past the middle.
53. **Figures as hand-typed polygons per part** (a slab torso, a 3-point ribbon arm, a blob
    head) read as a paper doll: pipe arms, no joints, every part shaded as its own dome, a
    face like an emoji. Build them from a posed skeleton and tubes (kit/figure.js).
54. **Folds at even spacing, each with a lit ridge** read as pinstripe pyjamas. Two or three
    per section, irregular, broad and soft; ridges only sometimes.
55. **A pendulum driven by a path read from 240 Hz samples, differentiated at 1/480 s,** sees
    every sampling kink as an impulse: the lantern flew over the hand (-152..103 deg). Take the
    pivot's acceleration over 1/60 s, damp it, and give a soft stop (a hard stop is itself a pop).
56. **`squash(s)` with s on the height as `sqrt(s)`** made "0.84" an 8 % squash the judge could not
    see. Key the height factor itself; the width answers (`sq ** -0.75`, volume kept).
57. **A front-facing figure "bowing" by an in-plane rotation** is a sideways tilt; the head lift
    never read. A nod out of the picture plane = the head drops and foreshortens (scale y).
58. **Arm angles keyed in world space while the torso leans 0.4 rad** sent the "lantern at the
    side" behind the hip, and the hand-to-mouth floated a fist-width off the face. Solve contacts
    with IK in the final pose (`reachMouth`, error < 2 px) and check the hand against the lean.
59. **A chest that leans back while the pelvis stays** reads as an S (belly thrust), and **`back`
    / `out` eases on a 0.2 s take** read as a pose swap. Lean the torso as one piece about the
    hips; ease `io`/`cr` through a breakdown and let the springs make the overshoot.
60. **A flinch keyed to a full new pose** swung the torso 0.8 rad in 0.18 s (pops of 28). A flinch
    is a small jolt inside the held pose.
61. **A tight crop shown small** hides squash and stretch from the judge; measure it
    (`motion.mjs` pocongHeight) and crop the evidence so the subject fills the frame.
62. **The man had no thighs and unboned feet; his shins were loose tubes with round caps**, hidden by a
    rigid sarong: in a crouch the knee caps stuck out as floating stumps ("kakinya lepas"). And the
    IK bent each knee "the way the build pose bends it", but the build pose had the far knee
    hyperextended (shin angle forward of the thigh), so that knee folded backward in every crouch.
    Build every limb whole and skinned, knees bend forward only, and `motion.mjs` fails on a gap
    or a backward knee.
63. **An expression drawn into the mesh** (the open mouth, the wide eye, a fist as one blob) cannot
    act: the man screamed for 12 s and his hands never moved. Build the face calm and the hand
    open, rigged with bones; expressions and hand shapes are poses keyed on the timeline.
64. **Fur as tufts square to the limb** (triangles, darkest paint) read as a stegosaurus's plates,
    and a `hunch` above ~0.7 on a heavy build as a shell on the back. Fur is short locks that hang
    (down, a little back) in the body's own two paints; keep the back a back.
65. **Gait lengths in head units** made the genderuwo lunge and the tuyul squat: their legs are not
    4 heads long. Steps, lift, bob and speed are in leg units (`K.legUnit`).
66. **Letting the leg IK pull the hip down when a stance foot is out of reach** puts a kink in the
    hip's path at every step (head pops of 0.2 u/frame^2; 0.02 once the gait keeps the hip low
    enough for the longest reach). The guard in `poseHuman` is for accidents, not for a walk.
67. **`notan` dropped a shape's `skin`**: every skinned part (limbs, head, fingers) stayed in the
    build pose, so a posed figure came apart in the silhouette check while the painted one was
    whole. Check `?notan=1` in a pose far from the build pose (the cast sheet walks).
68. **A closed ribbon along a rectangle's sharp corners** (a window frame) filled its whole inside, so
    the kitchen's sunny window painted as a brown board. Four separate bars; a round closed ribbon (the
    tampah's rim) is fine.
69. **An aperture built at pupil size and scaled x200** magnified its ragged edge and rim into bites a
    hundred px wide. Build the outline at the size that holds the frame and scale it down (`BIG`).
70. **Reading a bone's world scale as |m| / bone.sx** gave NaN once sx was 0 (a shut aperture). Read the
    parent's matrix.
71. **A face parented to a bust at (x, y) and given (x, y) again** stood at twice the place, out of the
    frame. Under `o.bone`, (x, y) are in that bone's frame (`K.face(pic, 0, 0, H, { bone })`).
72. **A shape whose inner ring folded at a sharp tip** fell back to a silhouette fill painted over its edge
    band: no ragged or pooled edge at all (the aperture's lid was a clean vector almond). The ring is
    tried narrower first, and the fill keeps the depth the thickness allows.
73. **`edge.rough: 4` with the default band of 10**: the dry break reaches 2.6 x rough and the wander
    3.1 x rough, so every fragment of a big shape counted as edge and broke on the tooth into holes
    (scene 1's dark crown was snow once the camera flew in). The band follows rough now. When paint
    shows specks, paint the suspect shape's `cov` as a colour before guessing (lesson 43): four other
    theories (texture, grains, planes behind the camera, sparkles) were wrong.
74. **A pupil opened with the lid's parting** (height first, then width) grew as a tall oval. Only a lid
    parts; a pupil grows round.
75. **Facets one paint each in even rows** read as brick walls. They are laid in patches of one mix.
76. **A long ribbon skinned over a chain of bones and bent into a coil** filled as one black sheet: the
    ear-clipper had laid triangles from one end of the thin rest outline to the other, and bent they cut
    across every bend. A strand that bends far is one short piece per segment, overlapping on round caps
    (kit/rope.js); measure the skinned vertices in node before blaming the paths.
77. **A bone has no bind pose**: a vertex is moved by its bone's whole matrix, so a shape on a bone placed at
    (x, y) must be built round 0. kit/face.js built its lip line at the mouth on bones at the mouth, and it was
    drawn twice as low, on the neck, in every front face since; nobody looked at the mouth closely. Build parts
    round their bone, and check a rig at a zoomed crop, not only at sheet size.
78. **Defocus by softening each shape's own edge inward** (a wider `aa` in the paint pass) made small shapes (eyes, tripod
    legs, blades) translucent and broke them on the tooth into grain: Bayu out of focus read as speckled, not soft. Blur
    is a screen-space gather in the composite, weighted by each pixel's blur and distance.
79. **`K.mover`'s `x(t)` is how far the figure has come from where it was built, not where it stands**: wewe's Ibu was built at
   her place and given that place again as her path, so she walked off the frame and her pelita lit an empty field. Pass an
   offset (`(t) => dX * s`), and check a mover's figure with its lamp in node (light x next to `st.at`) before rendering.
