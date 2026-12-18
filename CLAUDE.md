# Deep time (dino-zoom)

An endless zoom through the history of the dinosaurs, drawn live in WebGL2 wax crayon and blue ballpoint. Plain ES
modules, no build step, no dependencies. Twenty-one scenes in one loop; each scene's round thing is the window into
the next.

## Run and prove

- Serve: `node tools/serve.mjs` → http://127.0.0.1:5313 (`lab.html` is the tool test sheet).
- Proof a scene: `node tools/shot.mjs --query "only=<id>&solo=1" --size 1440x810 --out out/<id>.png --shot "pos=0,time=3"`;
  a transition: `--query "only=<a>,<b>"` (order follows `src/scenes/index.js`, not the query) with `pos` 0.2 to 0.95.
  Open every PNG. No page errors and no `check()` warnings may be printed. `out/` is ignored by git.
- The whole loop: drop `only` and use `pos` = scene index + fraction.

## Map

- `src/engine/`: Ink (strokes), shaders, rig (2-bone skinning, IK), stage (layers, depth, portal, opening), builder
  worker. `docs/SCENES.md` is the contract every scene follows.
- `src/kit/`: shared drawing kits (`beast.js` animals, `human.js` front faces, `paint.js`, `plants.js`, `garden.js`)
  and per-scene kits named `<sceneid>-*.js`.
- `src/scenes/`: one file per scene, ordered in `index.js`. `docs/STORY.md` is the creative bible.

## Decisions

- Scene 21 `gaze` sits between still-here and hatch: the robin egg opens onto a child's face, the child's pupil
  dilates onto the first dawn. Its ratio is 22 so the pupil (hole radius ≥ 660 / ratio) can stay smaller than the
  iris (2026-12-18).
- `portal.open` scales the window's stencil about `at` during the zoom; it never changes the hole's final size, so
  the `check()` contract is unchanged (2026-12-18).

## Lessons

- A large shape filled with one `coat`: `scribble` caps rows at 30, so on a face-sized shape gaps open and the layer
  behind shows as dark diagonal lines. Coat big shapes twice at different angles. Why: round 2 of `gaze` chased
  "stray pen lines" that were the hair showing through (2026-12-18).
- `shot.mjs` on Linux: Chrome needs SwiftShader (`--use-angle=swiftshader --enable-unsafe-swiftshader`); the Metal
  flag gives "no webgl2". The tool now picks flags by platform (2026-12-18).
- An eyelid at rest squashed with `sy` alone still draws its lash line as a flat bar; collapse it with `sx: 0` too
  (2026-12-18).
