# Drawing a scene

*Deep time* is an endless zoom through the history of the dinosaurs. Every scene is drawn live, in the browser, in two
dry tools: **wax crayon** and **blue ballpoint**. Each scene has one round thing in it (a sun, a dewdrop, an eye, an
egg). Zoom toward it and its crayon un-draws itself, the next scene is drawn inside it stroke by stroke, and then you are
in the next scene. Nothing is an image file. Every mark is a stroke made by code, and every stroke can move.

The whole story and every scene's brief are in `docs/STORY.md`. Read `src/scenes/s01-hatch.js` first. It is a complete scene and the standard to match.
`src/kit/hatchling.js` is a complete animated animal.

## The look

- It must look drawn by a person with crayons and a pen, never digital and never like SVG. The tools do the texture.
  Your job is the drawing: shapes, color, composition, and restraint.
- **Filled.** The whole sheet is covered in layered crayon, edge to edge, with paper only sparkling through the grain.
  Lay big areas first in broad strokes, then a second and third color over them in a different direction, then form
  strokes, then pen, then accents.
- **Color.** A limited, harmonious palette per scene with one clear light source. Distance is paler and bluer, the
  foreground darker and richer. Keep the strongest color for the round thing you zoom into. No purple, no gradients,
  no glows, no blur. Colors are in `src/kit/palette.js` (`C`). Add at most three of your own per scene.
- **Blue ballpoint** draws the story: animals, eggs, eyes, small detail, hatched shadow. Use it sparingly on scenery
  (broken contours via `contour`, a few grass ticks) so it never reads as wire. Other inks exist (`light`, `deep`,
  `night`, `sepia`, `graphite`, `white`, `red`) for small jobs.
- Animals are loose and recognizable by silhouette, one key feature and movement. Big clear shapes, one expressive eye
  with a highlight. Charming, never babyish: no blush circles on everything, no dot eyes on scenery. Right anatomy in
  the large (a sauropod's front legs are longer, a T. rex has two fingers, Triceratops has three horns and a frill).
- Things obey physics: they stand on the ground, hang from something, cast a hatched shadow.
- No words or letters anywhere in the drawing.

## Space

- Units are design units. The screen's diagonal is always 1240 units, so a 16:9 landscape window shows 1080 x 608, a
  9:16 phone shows 608 x 1080, and a square shows 877 x 877, all centered on the scene's `center` (default `[0, 0]`).
  x is right, y is down.
- **Everything that matters sits inside the middle 560 x 560.** The bands a landscape window adds at the sides and a
  phone adds above and below must be fully painted and worth seeing, but hold no story.
- A scene is first seen small, through the previous scene's window, a shape about 1400 units across. **Paint
  everything within 760 units of `center`** (a full square is simplest). Past the middle 1100 x 1100 use fewer, bigger
  strokes: that part is only ever seen small.
- The window (`portal.hole`) is a closed polygon and `portal.at` is its center. Every point of the hole must be at
  least `660 / ratio` units from `at`, and `at` within 130 units of `center`. Keep it near round (an oval up to 1.3 is
  fine). It must be a real thing in the scene.
- `ratio` is how many times the scene is enlarged before the next one takes over. It is set per scene and fixed.
- `portal.open` (optional) makes the window open like a pupil or an eyelid instead of being there at once:
  `open: { span: [0.14, 0.5], from: 0.1 }` scales the hole about `at` from `from` (a number, or `[sx, sy]` for a lid
  that opens from a slit) up to full size over that part of the zoom. `env.open` (0 to 1) tells the scene how far it is
  open, so a face can react. `gaze.js` uses it for a dilating pupil.

## The file

```js
export default {
  id: 'giants',                 // also used as ?only=giants
  ma: 150,                      // millions of years ago, for the caption
  ratio: 7,
  center: [0, 0],               // the point shown at the middle of the screen
  alt: 'One or two sentences describing the scene for someone who cannot see it.',
  portal: { at: [0, -10], hole },
  build(S, env) {               // env.rim is the outline you are seen through, in your own units
    const sky = S.layer('sky', { rho: 0.2 })     // an Ink: draw on it
    ...                                          // layers behind the window, far to near
    S.portal()                                   // the next scene is drawn here
    const veil = S.layer('drop', { rho: 1, veil: true })   // crayon over the window, un-drawn as you approach
    const rim = S.layer('rim', { rho: 1 })                 // the window's edge: always drawn over the hole's border
    ...                                          // layers in front of the window, nearer and nearer
  }
}
```

Layers are drawn in the order you make them.

### Depth

`rho` is how near a layer is, relative to the window's plane (`rho: 1`). As the viewer moves in, a layer with
`rho > 1` grows faster than the window and slides off past the camera; `rho < 1` is behind the window and grows more
slowly. Use 0.15 to 0.35 for sky, 0.4 to 0.9 for things behind the window, 1.05 to 1.6 for things in front. Anything
with `rho > 1` should keep clear of the window's middle, because it is about to fly past. A scene is flat while it is
still small in the previous window, so design it as one picture.

The window layer and its rim must be `rho: 1`. Layers in front of the window fade out near the end of the zoom.
Layers behind it need paint well beyond their visible part, because nearer layers move away from them.

### Veil, rim, and drawing on

- Any layer may be `veil: true` with its own `undraw: [from, to]`: it is then taken back, last stroke first, over that
  part of the zoom. The one over the window is the usual case.
- A `veil: true` layer is what the round thing looks like from afar. It is un-drawn, last stroke first, over
  `undraw: [0.16, 0.6]` of the zoom. Make it out of a few long strokes (a spiral, an iris of radial strokes) so the
  un-drawing is worth watching. Make it after `S.portal()`.
- Every other layer draws itself on, in stroke order, while the scene is still small. So **draw order is the order the
  viewer watches the picture being made**: lay the ground color first, then form, then pen.
- The rim hides the hard edge of the window: a crayon ring and a pen line that sit on the hole's border and do not reach
  more than 8 units inside it.

## The pens

`import { Ink } from` is not needed: `S.layer()` gives you one. All points are `[x, y]`.

```js
k.wax(points, { color, w, p })        // a crayon stroke through the points (smoothed, hand-wobbled)
k.pen(points, { ink: 'blue', w, p })  // ballpoint. w about 3. ink: blue light deep night sepia graphite white red
k.loop(points, o)                     // closed outline, the hand overshoots or leaves a gap
k.ellipse(cx, cy, rx, ry, o)          // o.tool: 'wax' for a crayon ring
k.dot(x, y, r, o)
k.sweep([x0, y0], [x1, y1], o)        // one big crayon pull
k.scribble(polygon, { color, w, p, angle, gap, register, coverage })   // back-and-forth crayon fill
k.hatch(polygon, { angle, gap, p, w, ink, len, coverage, tone })       // pen hatching; tool: 'wax' for crayon hatching
k.cross(polygon, o)                   // two directions
k.stipple(polygon, { gap, r })
k.at({ x, y, s, rot, flip }, () => { ... })   // draw something moved, scaled, turned
k.sway({ root: [x, y], height, amp }, () => { ... })   // what is drawn inside leans in the wind, more toward its tip
```

- `w` crayon width: 4 to 9 for a crayon point, 12 to 24 the worn tip, 30 to 60 the side of the stick. Pen `w` is 2 to 3.4.
- `p` pressure. Crayon: 0.3 is a sparse grainy whisper, 0.6 broken color, 0.9 to 1.0 solid, 1.15 opaque. Pen: 0.35
  pale, 0.6 normal, 0.9 pressed and dark.
- `hand` scales the wobble (default 1; 0 for a ruled line). `boil` 0 to 1 is how much the stroke trembles frame to frame.
- `register` (scribble) is how far the color sits off its outline. Use 0.2 to 0.6 on small things.
- Crayon fills are not opaque: what is underneath shows through the grain. To draw something over a busy background,
  first lay an opaque coat in its lightest color (`coat` in `src/kit/beast.js`), then color and line over it.
- `paper: '#1F2A44'` on the scene gives dark paper for a night scene. Draw on it with pale and hot crayons and the
  `white` ink; the blue ballpoint barely shows there. A pen can take any color: `k.pen(pts, { color: '#C9774A', body: 0.8 })`.
- Never use `Math.random` or the clock while building. Use `rng('name', ...)` from `src/engine/rng.js`.

## The kit

- `src/kit/paint.js`: `lay` (a region in two or three colors), `glow` (a radial sky that blends its colors), `halo`,
  `bands`, `ridge` (a hill from a top line down to a floor; returns `{ top, poly }`), `heightAt(top, x)`, `streak`
  and `cloud`, `pebbles`, `grassLine`, `sunRays`, `spiral`, `contour` (a broken pen line).
- `src/kit/plants.js`: `frond`, `fern`, `fiddlehead`, `horsetail`, `cycad`, `conifer`, `araucaria`, `bush`, `treeFern`.
- `src/kit/beast.js`: what animals are made of. `tube` (a body, neck, tail or leg from joints `[x, y, radiusAbove,
  radiusBelow]`; gives `poly`, `top`, `bot`, `back`, `belly`, `cut(a, b)`, `pointAt(t, v)`), `coat`, `tint`,
  `stripes`, `eye` (white, iris, pupil that can look, lid that can blink), `blinkAt`, `limb`, `toes`, `spineRig`,
  `legRig`, `wave`.
- `src/kit/human.js`: a face seen from the front. `lids` (an eye's opening as functions), `eyeWhite`, `iris`,
  `pupil`, `catchlight`, `lashLine`, `eyelid` (a lid on a bone that blinks), `brow` (raise and tilt), `nose`, `mouth`
  (bones for smile and open), `freckles`, `headShape`, `headArc`, `crescent` (a shade along one side of the head),
  `ear`, `lock` and `hairLocks` (hair as tapered locks). See `src/scenes/gaze.js`.
- `src/engine/geom.js`: `spline dense resample ellipse arc rect blob bbox centroid inside offset along move scale
  rotate lerp2 dist`.

## Things that move

Motion is gentle, and on twos: the scene's clock steps twelve times a second, like drawn animation.

- **Wind.** Anything drawn inside `k.sway` leans and recovers by itself.
- **Boil.** Every stroke trembles a little by itself. Raise `boil` on what should feel alive, lower it on big fills.
- **Puppets.** `const { ink, rig } = S.puppet('name', { rho })` gives an Ink whose strokes are bound to bones. Draw the
  animal once in a rest pose; move the bones every frame.
  ```js
  rig.bone('body', { at: [x, y] })                       // a pivot in the rest pose
  rig.bone('head', { parent: 'body', at: [x, y] })
  ink.bind(rig.rigid('head'), () => { ...draw the head... })          // everything drawn here follows that bone
  ink.bind(rig.along(joints, boneNames), () => { ...a tube... })      // bends smoothly along a chain of bones
  rig.place({ x, y, flip, rot, s })                      // where the whole animal is
  rig.set('head', { rot, tx, ty, sx, sy })               // pose a bone (radians, units)
  rig.ik('thighN', 'shinN', [x, y], 1)                   // put a foot on a point
  ```
  `spineRig`, `legRig`, `limb`, `eye` do most of this for you: see `hatchling.js`.
  Build an animal at its final size (pass a scale into your own builder): pen widths do not scale with bones.
- **Live strokes.** `S.live('name', { rho }, (k, t, env) => { ... })` is redrawn twelve times a second. For things that
  appear, disappear or change shape: smoke, glints, ripples, rain, sound arcs. Keep it under about 150 strokes, and
  pass `seed` to each stroke so it does not flicker.
- `S.tick((t, env) => { ... })` runs every frame: pose your puppets there. `env.f` is how far the viewer has zoomed
  through this scene (0 to 1), `env.a` how far they have come toward it (0 to 1, then 1), `env.pointer` where they
  are pointing in scene units. Let the zoom drive something: an animal that notices, a star that grows.

`env.pointer` is always a point; `env.pointing` says whether the viewer moved it in the last few seconds. `env.poke`
is `{ x, y, age }` for a few seconds after a tap, else `null`: let an animal answer a tap on it.

Animals in the background can cross the scene slowly and wrap around. Animals near the viewer should act where they
stand (breathe, look, blink, shift weight, flick a tail) so the composition holds.

## Budget

At most about 16 000 strokes and 450 000 vertices in a scene (the shot tool prints both), at most 14 layers and 8
puppets. Building must take under 200 ms.

## Looking at it

```bash
node tools/shot.mjs --query "only=giants&solo=1" --size 1440x810 --out out/giants.png --shot "pos=0,time=3"
node tools/shot.mjs --query "only=giants&solo=1" --size 500x900 --dpr 2 --out out/giants-phone.png --shot "pos=0,time=3"
node tools/shot.mjs --query "only=giants" --size 960x540 --out out/giants-z.png --shot "tag=a,pos=0.3,time=5" --shot "tag=b,pos=0.6,time=8" --shot "tag=c,pos=0.9,time=11"
```

`only=` shows your scene alone (its window then opens onto itself), `solo=1` keeps the window shut. `pos` is the zoom
(0 is the scene filling the screen, 1 is the next one), `time` is the animation clock in seconds. Several `--shot`s make
several files, named by `tag`. Shader or script errors are printed. Open every picture you make and be hard on it:

- Does it read in one second, small? Is there one clear subject and a calm place for the eye?
- Is anything floating, cut off by the frame, muddy, or digital-looking? Any blue wire?
- Phone and landscape both? Is the middle 560 square carrying the story?
- Is the round thing clearly a real object, and does its un-drawing look good at pos 0.3 to 0.6?
- Take two or three shots a second apart: is something alive in every part of the picture?
- Zoom in (pos 0.5 to 0.9): is there fine drawing around the window to reward it?

## House rules

No comments in code. American spelling. Plain ES modules, no dependencies, no build step. Do not edit the engine or
the shared kit: if you need something from them, say so in your report.
