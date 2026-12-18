# wewe: "Petak Umpet Maghrib", a ~9-10 min horror animatic in gouache

A story for Indonesian viewers (wewe gombel, a live stream, a mother who keeps calling), built
with the gouache engine and kit. `cerita.md` is the story with its sources; `naskah.md` is the
same story in toon-short's naskah format (19 scenes, one `>` line = one Gemini TTS call).

Decisions (owner, 2026-12-17): voice = Gemini TTS, toon-short's designed voice
`voice_3038d509-11dd-49a9-b40a-55dfbcd364a5`; scene 1 voiced first for the owner to hear, the
rest after. Visual scope = an animatic: one living painting per shot (breath, blinks, hair,
lights, slow camera), synced to the voice; full acting per scene comes later.

```
naskah.md     the script (toon-short format; Narasi = the `>` lines joined, checked by naskah-dengar --dry)
timeline.mjs  -> timeline.json: scene and line times, from vo/take/quality.json, else estimated (2.18 w/s)
film.html/js  the runner: scene at t from the timeline, built lazily, old ones freed; ?t= / ?scene=&lt=
scenes.js     the 19 scenes: frame(t) -> { views (picture + cam [+ rect for a phone screen]), ui (HTML) }
sets.js       places (randu, kampung house, kitchen wall, tripod, tampah, pelita, pisang) and TIME paints
cast.js       Bayu, Ibu, the wewe (personas + her hair, the hair curtain), person()/act(). The kit now has its own
              wewe (`K.figure(pic, 'wewe')`, kit/cast.js: hair that hangs and drags, a gait); this one stays as the still shows it
ui.js         the screens: live stream + chat, calls, mail, notification, incoming call, laptop
still.html/js the look frame (owner, 2026-12-18): Bayu in the hollow at maghrib, the wewe's hand over his head; `TIME.maghrib`.
              Cold, alone, quiet (owner, 2026-12-18): blue-greys, mist on the fields, a pale sun, a wide frame, the
              boy's red shirt the only warm paint, hair down the trunk; not dark (mean luma 122)
plate.html/js the randu at maghrib as a plate (../CLAUDE.md "Staging and camera"): `randuPlate()` builds it on `K.stage`
              (sky, hills, palms, kampung with a mother and child, fields on the floor, the crown, the randu with the boy
              in the hollow and the wewe on a limb above him, her hair down the trunk, a thicket of seven planes) and
              `walk(L, dur, P)` is scene 1's camera: through the thicket to the boy (line 0), up the hair to her (line 1),
              on into the dark of the crown; scene 2 opens out of that dark. The other 18 scenes are not plates yet
vo/, out/     voice take and renders (gitignored)
```

The wewe is shown in scene 1 (owner, 2026-12-18: the camera finds Bayu, then rises to her), although naskah.md
still says she is not seen whole before scene 12; later scenes must not treat her first full view as a reveal.

Shots are timed by narrator lines, never seconds: `ctx.L(i, f)` = fraction f of line i, so a
new voice take re-times the film (`node wewe/timeline.mjs` after voicing).

## Run and prove

```
# voice (paid, Vertex via Phase; the gcloud `senfers` login expires, Phase does not)
cd ~/project/content/toon-short && phase run --app Senfers --env Development -- \
  node scripts/naskah-dengar.mjs <gouache>/wewe/naskah.md <gouache>/wewe/vo --voice voice_3038d509-11dd-49a9-b40a-55dfbcd364a5 --pay
node wewe/timeline.mjs
# every scene builds and plays in node (no browser): run before any render
node wewe/check.mjs
# frames on the GPU (~0.3 s at 1280x720), a contact sheet or the film with its voice
node tools/film.mjs wewe/film.html --gpu --w 1280 --h 720 --times 5,33,72 --out wewe/out/c --sheet wewe/out/c.png --cols 4
node tools/film.mjs wewe/film.html --gpu --w 1280 --h 720 --from 0 --to <dur> --fps 24 --out wewe/out/film --mp4 wewe/out/wewe.mp4 --audio wewe/vo/take/joined.wav
# the plate: its frames and the camera move (out/plate/)
node tools/film.mjs wewe/plate.html --gpu --w 1280 --h 720 --from 0 --to 8 --fps 24 --out wewe/out/plate/f --mp4 wewe/out/plate/plate-move.mp4
```

Open the sheet and look: does each frame read with the sound off (who, what threat, the screen)?

The film's scenes (scenes.js) still use the old dark look. Before re-rendering any of it, bring the
scene to the still's look (../CLAUDE.md "The look") and compare it side by side with `out/still-480.png`:
`antri -- node tools/shot.mjs wewe/still.html --w 854 --h 480 --t 2 --out wewe/out/still-480.png`.

## Lessons

- A persona's own `paint` wins over `o.P` in `K.human`: to repaint Bayu or the wewe pass a persona
  with a new `paint` (`{ ...BAYU, paint }`, `wewe(..., { paint })`), not `P`. Why: the still's
  first round kept the film's dark shirt and skin (2026-12-18).
- A rectangle of four points is splined into an oval: a sky band needs many points along its
  edges. Why: the still's first sky was a stack of arcs (2026-12-18).

- A persona other than Bayu (ibu, kakek, anak, villager) has only some paints; `K.human` mixes the
  rest from the scene's `P`, and an undefined paint throws inside `mix()`. Always pass `P` (cast.js
  `BASE` does). Why: four scenes failed and film.mjs silently kept the previous frame (it now fails
  on a page error) (2026-12-17).
- A phone whose screen carries the live overlay must stay a hole (`phone(..., { hole: true })`),
  and dimming goes round the phone (`dim: true`), never over it. Why: the stream view rendered
  under an opaque screen and a full-frame dim layer, so every live screen was black (2026-12-17).
