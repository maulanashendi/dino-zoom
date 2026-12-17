# dino-zoom

Two code-only WebGL2 drawing engines (plain ES modules, no build step, no dependencies):

- `src/` (+ `index.html`, `r1/`, `film/`): *Deep time*, the endless dinosaur zoom drawn in wax crayon and
  ballpoint. README.md describes it; `node tools/serve.mjs`, then open http://127.0.0.1:5313.
- `gouache/`: the new gouache medium engine (opaque painted shapes, light, paper). Its own CLAUDE.md
  holds its rules, API, proof loop and lessons. `gouache/kit/` is its object kit, built
  like `src/kit/`. It borrows ideas from `src/engine/`, not the code itself:
  the fibre paper (`paper.js`) and the boil on twos. Keep the two engines independent.

Prove a change with the matching `tools/shot.mjs` (headless Chrome to PNG) and open the PNG.
