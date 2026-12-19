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
scenes.js     the 19 scenes: frame(t) -> { views (picture + cam [+ inner + nest: a glass's picture]), ui (a fade only) };
              every scene is a plate below with a camera keyed on its lines; the live feed is the tripod's painted glass
              (`onPhone(P, cam, k)`: K.dive held at k, the inner view what that plate's tripod sees)
sets.js       the still's old builders (randu trunk and roots, pisang, house, hills) and TIME paints; scenes no longer use it directly
cast.js       Bayu, Ibu, the wewe (personas + her hair, the hair curtain), person()/act(). The kit now has its own
              wewe (`K.figure(pic, 'wewe')`, kit/cast.js: hair that hangs and drags, a gait); this one stays as the still shows it
ui.js         only `fade()`: every screen is paint (kit/screen.js)
still.html/js the look frame (owner, 2026-12-18): Bayu in the hollow at maghrib, the wewe's hand over his head; `TIME.maghrib`.
              Cold, alone, quiet (owner, 2026-12-18): blue-greys, mist on the fields, a pale sun, a wide frame, the
              boy's red shirt the only warm paint, hair down the trunk; not dark (mean luma 122)
plate.html/js the randu at maghrib as a plate (../CLAUDE.md "Staging and camera"): `randuPlate()` builds it on `K.stage`
              (sky, hills, palms, kampung with a mother and child, fields on the floor, the crown, the randu with the boy
              in the hollow and the wewe on a limb above him, her hair down the trunk, a thicket of seven planes) and
              `walk(L, dur, P)` is scene 1's camera: through the thicket to the boy (line 0), up the hair to her (line 1),
              back down to the live phone on the tripod (its screen faces us: the back camera looks at the tree) and into
              its screen (kit/screen.js): the feed shows this plate, breaks up, and the bus is behind it. `randuPlate(o)` is
              reused by scenes 4-19: `boy` (hollow, stand, limb, front, null), `her` (on the limb, gone, 'behind': a dark
              K.figure wewe among the bananas), `ibu` ('pelita': alone on the fields, K.mover + K.pelita + the tampah),
              `hour` (K.waktu: maghrib to night on the same paint, stars, a moon), `wrap` (her hair round him), `hands`
bus.js        scene 2 as two plates: `busPlate()` (Bayu at the window seat, front face, the land sliding past: each
              outside plane slides at V * d0 / d) and `phonePlate()` (his hands, the phone, its screen painted with
              K.letters: Ibu 23, Rp15.000.000, 10.000, 300); opens out of scene 1's phone screen, ends in his pupil
kitchen.js    scene 3, lines 0-1: Ibu facing us in her kerudung, winnowing; the tampah's round meets Bayu's pupil
porch.js      scene 3, lines 2-3: Bayu laughing behind the tripod at sore, Ibu small in the lit door
dekat.js      Bayu close in the hollow at night (scenes 8, 12, 13, 15, 17): K.upper, the phone's cold light or Ibu's
              pelita, her hair (K.hair) reaching, wrapping, slackening, drawn up
kampung.js    the lane as a plate (scenes 5, 11): kit houses, doors that shut one after another, Ibu taking her child in,
              the kakek who looks and walks home; at night the jemaah (K.warga in their gaits) and the bapak through Bayu
kamar.js      the tail's rooms: his room with the laptop playing the recording (18), the sponsor's office with the
              phone ringing "Ibu" and hair going back up the street tree (19)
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
# the whole film (~10 min on the RTX 5060 Ti: 4 workers, JPEG, read from the canvas; PNG screenshots took 73 min)
antri --kelas gpu -- node tools/film.mjs wewe/film.html --gpu --w 1280 --h 720 --from 0 --to <dur> --fps 24 --jobs 4 --fmt jpeg --canvas --out wewe/out/film --mp4 wewe/out/wewe.mp4 --audio wewe/vo/take/joined.wav
# to watch at once without rendering: node tools/shot.mjs --serve, open http://localhost:8123/wewe/film.html and click
# the plate: its frames and the camera move (out/plate/)
node tools/film.mjs wewe/plate.html --gpu --w 1280 --h 720 --from 0 --to 8 --fps 24 --out wewe/out/plate/f --mp4 wewe/out/plate/plate-move.mp4
```

Open the sheet and look: does each frame read with the sound off (who, what threat, the screen)?

Every scene is in the still's look (2026-12-19: the 46-frame sheet's mean luma 111, the night frames 85-92). A new
scene is matched side by side with `out/still-480.png` first:
`antri -- node tools/shot.mjs wewe/still.html --w 854 --h 480 --t 2 --out wewe/out/still-480.png`.

## Lessons

- A persona's own `paint` wins over `o.P` in `K.human`: to repaint Bayu or the wewe pass a persona
  with a new `paint` (`{ ...BAYU, paint }`, `wewe(..., { paint })`), not `P`. Why: the still's
  first round kept the film's dark shirt and skin (2026-12-18).
- A rectangle (or any quad) of four points is splined into an oval: give it points along its edges
  (`rect()` / `quad()` in bus.js, kitchen.js, porch.js). Why: the still's first sky was a stack of arcs,
  and again the kitchen's sun beam became a grey blob over the window (2026-12-18).

- A persona other than Bayu (ibu, kakek, anak, villager) has only some paints; `K.human` mixes the
  rest from the scene's `P`, and an undefined paint throws inside `mix()`. Always pass `P` (cast.js
  `BASE` does). Why: four scenes failed and film.mjs silently kept the previous frame (it now fails
  on a page error) (2026-12-17).
- A scene that opens out of an aperture must render a sensible frame at negative time (its first camera
  key, alive): wewe/film.js asks it for the frames while the previous scene's hole opens (2026-12-18).
- A passage's tail (the inner picture growing to its own camera) must end inside the outer scene's
  time (`span[1] + tail <= dur`): once the next scene is current it draws its own camera, and a tail
  still running would jump. Scene 1's lid is on the crown plane (`randuPlate().crown`), scene 2's pupil
  on Bayu's face; scene 2 centres the hole and pushes with `K.glide` from ~1 s before the span (2026-12-18).
  Scene 1 now ends in the tripod's screen (`K.dive`), whose push ends at rest on scene 2's first camera.
