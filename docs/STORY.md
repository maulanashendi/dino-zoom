# The story

Twenty-one scenes, one loop. Each is a moment in the long life of the dinosaurs, and each holds one round thing that opens
onto the next. The robin's egg opens onto a child looking in, and the child's eye opens onto the first scene's dawn.

## What runs through all of it

- **The dragonfly.** One small tangerine dragonfly is somewhere in every scene (`dragonfly` in `src/kit/bugs.js`). It
  was here before the dinosaurs and it is here now. Hide it in plain sight: flying, resting on a reed, on a horn.
- **The freckles.** The little ones of the story carry three small pen dots under the eye: the hatchling, the young
  Plateosaurus, the chicks, the calf, the robin. One family.
- **The sneeze.** Small animals sneeze: a squash, a snap forward, something flies off. Funny in the bright scenes,
  lonely in the dark one.
- **Scarlet is saved.** `C.scarlet` belongs to the comet (scenes 15 to 17) and then to the robin's breast (scene 20):
  what ended them is the color of what survived. Every other scene does without it: fire and lava are tangerine,
  marigold and clay.
- **The color of the whole.** Fresh and pastel in the Triassic and Jurassic, warm gold in the Cretaceous, then the
  red star, then black, grey and bare paper, then green comes back, and red comes back last.
- **Gentle.** There is danger and speed, and nothing dies on screen. Jaws close on air. Horns lock and part. The
  extinction is told by what the pen stops drawing.
- **Action is in the animals, never the camera.** The picture itself holds still and balanced. No strobing: anything
  bright that appears (lightning, a splash) is drawn on and taken back over at least half a second, and not more
  often than every six seconds.

## The scenes

| # | id | file | years ago | ratio | the round thing | mood |
|---|----|------|-----------|-------|-----------------|------|
| 1 | hatch | s01-hatch.js | 231 M | 5 | the rising sun | tender |
| 2 | chase | chase.js | 228 M | 7 | a splash ring in a stream | **action** |
| 3 | monsoon | monsoon.js | 215 M | 5 | a break in the storm clouds | **action**, tender |
| 4 | fire | fire.js | 201 M | 8 | a bubble of lava | **action**, awe |
| 5 | sea | sea.js | 180 M | 7 | an ammonite's spiral shell | grace |
| 6 | giants | s02-giants.js | 150 M | 7 | a dewdrop on a fern | wonder |
| 7 | hunt | hunt.js | 149 M | 5 | the full moon | **action** |
| 8 | feather | feather.js | 147 M | 10 | the eye of the first bird | wonder, funny |
| 9 | flowers | flowers.js | 125 M | 7 | the heart of the first flower | joy |
| 10 | snow | snow.js | 120 M | 7 | a hole in pond ice | stillness |
| 11 | river | river.js | 97 M | 6 | an arch of mangrove roots | **action**, funny |
| 12 | wings | wings.js | 86 M | 6 | the barrel of a breaking wave | **action** |
| 13 | nests | nests.js | 76 M | 6 | the bowl of a nest | tender, funny |
| 14 | duel | duel.js | 68 M | 6 | the dust cloud of a clash | **action**, the peak |
| 15 | kings | s03-kings.js | 66 M | 11 | a calf's eye | calm, dread |
| 16 | star | star.js | 66 M | 6 | the head of the comet | awe, dread |
| 17 | impact | impact.js | 66 M | 5 | the bloom of light | silence |
| 18 | night | night.js | 66 M | 7 | the mouth of a burrow | grief, one warm thing |
| 19 | green | green.js | 62 M | 8 | a drop of amber | hope |
| 20 | still-here | s04-still-here.js | today | 8 | an egg in a robin's nest | joy, the twist |
| 21 | gaze | gaze.js | today | 22 | the pupil of a child's eye | wonder |

Every scene is first seen through the round thing of the scene before it: a circle about 700 units in radius around
your `center` (scene 1 is seen through an egg, taller than wide). Paint everything within 760 units of `center`.

---

### 1. hatch · Dawn, 231 million years ago (done)
A sun rises over a lake ringed with ferns and monkey puzzle trees. In a nest on the bank one hatchling peeks out of
its shell and another watches a dragonfly. Window: the sun.

### 2. chase · Run
*228 million years ago, a bright morning in a horsetail marsh.* The hatchlings are a few weeks old, and the world is
not theirs yet. It belongs to the big crocodile-cousins.

- **What happens (a loop of about 12 seconds):** three young dinosaurs (use `hatchling` from `src/kit/hatchling.js`
  at different sizes and colors; no shell caps now) sprint left to right across a shallow stream after a pair of
  dragonflies, and splash through the puddle in the middle. Behind them, far bigger, thunders a **Postosuchus**: a
  long-legged land crocodile, deep heavy skull, armor plates down its back, walking on four legs, about five
  hatchlings long. The little ones dive through a thicket of horsetails too dense for it. It skids, snaps at air,
  snorts, turns one eye to the viewer, and lumbers back the way it came. Dust settles, the dragonflies return, and it
  begins again. Legs run by `rig.ik`; bodies bob and stretch; tails stream behind.
- **Window:** the splash in the middle of the stream: a crown of water and widening ripple rings, a circle of radius
  about 100 at the center. Veil: concentric ripple rings in mist, lagoon and ivory with the sky reflected in a few long
  strokes; they un-draw ring by ring. Rim: the outer ripple in pen and a thin crayon ring, droplets around it.
- **Also alive:** dust puffs and thrown droplets (live), horsetails whipping as runners pass, small lizards on a log,
  a pair of distant long-necked animals drinking. A tap on the Postosuchus makes it snap.
- **Light and color:** clear morning. Pale blue sky, moss, leaf and deep greens, lagoon and mist water, clay and sand
  mud. Postosuchus in umber and bark with a sand belly.
- Seen through the sun of scene 1. Opens onto the rain of scene 3.

### 3. monsoon · The long rain
*215 million years ago, a storm afternoon.* The climate turns, and it rains for a very long time.

- **What happens:** a herd of **Plateosaurus** (the first big long-necked dinosaurs: small head, long neck, barrel
  body, heavy tail, walking mostly on two strong hind legs, a big thumb claw) fords a swollen brown river in sheets
  of rain. A youngster with three freckles loses its footing and is carried a little way; a parent turns back, wades
  in, and nudges it up the bank with its snout; they hurry after the herd (a loop of about 14 seconds). Far off,
  lightning: a forked line that is drawn and then taken back, with a soft pale patch in the cloud. No flash of the
  whole picture.
- **Window:** high in the middle, a round break in the storm clouds where light pours through: radius about 139, on
  the farthest plane (`rho: 1`; everything else is nearer). Veil: the cloud itself, a slow spiral of slate and dusk
  strokes that un-draws: the clouds part. Rim: lit cloud edges in ivory and butter, and a few long rays coming down.
- **Also alive:** rain as slanted strokes (live), the river as fast long strokes with logs and foam going by (live),
  tree ferns bent hard by the wind (`k.sway` with a large `amp`), a small pterosaur fighting the gust, frogs on a
  rock. The dragonfly shelters under a leaf.
- **Light and color:** slate, dusk and navy cloud, a clay and sand river, wet deep and pine greens, Plateosaurus in
  sage and moss with peach bellies, butter light from the break.
- Seen through the splash of scene 2. Opens onto the fire of scene 4.

### 4. fire · The fire mountains
*201 million years ago, night.* The world splits open. Most of the old rulers do not last. The small quick dinosaurs do.

- **What happens:** a row of cones along the horizon throws up fountains of lava (strokes that rise, arc and fall:
  live), glowing rivers cross a black plain, and columns of ash-smoke lean in the wind. Along a ridge in the
  foreground a family of small slender dinosaurs (**Coelophysis**: long neck, long tail, narrow head) runs in single
  file, silhouetted against the glow, and leaps a glowing crack one after another; the last and smallest balks,
  backs up, runs, and makes it (a loop of about 12 seconds). One adult stops at the far side and looks back.
- **Window:** in the lava stream in the foreground, one big slow bubble swelling in the melt: a circle of radius about
  88. Veil: the bubble's skin, a spiral of tangerine, marigold and butter with dark crust plates floating on it; it
  trembles; it un-draws from the middle as if thinning. Rim: a bright butter ring and a dark cooled lip.
- **Also alive:** embers rising (live), the glow pulsing slowly on the undersides of the smoke, heat shimmer in the
  lines near the lava (`boil`), the dragonfly crossing high and fast.
- **Light and color:** you may use dark paper (`paper: '#211D1C'`) and draw with light and hot crayons. Black, navy and
  slate; tangerine, marigold, butter and clay for fire. **No scarlet.** Animals are dark shapes with a hot rim of light.
- Seen through the break in the clouds of scene 3. Opens onto the sea of scene 5.

### 5. sea · The quiet sea
*180 million years ago, noon, under the surface of a warm shallow sea.* After fire, water.

- **What happens:** shafts of light slant down through the water. A pod of **ichthyosaurs** (dolphin-shaped reptiles:
  long narrow snout, very big eye, crescent tail, four flippers) arcs through a great shoal of small fish, which
  parts around them and closes again (the shoal is live). A long-necked **plesiosaur** rows past in the distance on
  four flippers. Ammonites drift with their tentacles trailing; jellyfish pulse; sea lilies and corals stand on the
  bottom and lean with the swell.
- **Window:** one big ammonite in the foreground, near the middle: its coiled shell, a circle of radius about 100.
  Veil: the shell itself, one long crayon spiral with ribs across it in sand, peach, clay and a little marigold; it
  un-draws from the center outward along the coil. Rim: the outer whorl, the opening with its tentacles and eye.
- **Also alive:** bubbles rising (live), light shafts slowly shifting, the surface as a wavering line near the top
  (above it, in the phone's taller view, a strip of sky where the dragonfly skims and a pterosaur passes).
- **Light and color:** teal, lagoon, mist, navy in the depths, ivory light. Corals in rose, peach and tangerine.
- Seen through the lava bubble of scene 4. Opens onto the misty morning of scene 6.

### 6. giants · Giants, 150 million years ago (done)
A misty valley seen from the forest floor: a Brachiosaurus wades past, a Diplodocus crosses far off, a Stegosaurus
drinks. Window: a dewdrop hanging from a fern. Sauropods are in `src/kit/sauropod.js`, the Stegosaurus in
`src/kit/giants-stego.js` (teal and moss with peach plates).

### 7. hunt · Moon hunt
*149 million years ago, night.* Under a huge full moon the hunters try their luck.

- **What happens (a loop of about 14 seconds):** two **Allosaurus** (big-headed hunters with a small horn over each
  eye, three-fingered hands, striped) circle a **Stegosaurus** (two rows of tall plates, four tail spikes, small low
  head), which keeps its tail toward them. One lunges; the spiked tail whips across and meets only air as the hunter
  springs back; dust; the other feints from the far side; the plates flush with color. In the end the hunters stand off, panting, and slink a little way off before
  they try again. Nothing lands.
- **Window:** the full moon, low and very large in the middle of the sky: radius about 139, on the farthest plane.
  Veil: the moon's face, a spiral of ivory and butter with grey-blue seas; it un-draws from the center. Rim: a thin
  bright ring and a wide faint halo.
- **Also alive:** moths, sleeping sauropods as dark hills far off that breathe, a stream catching the moon in broken
  strokes, cycads and tree ferns, the dragonfly asleep on a horsetail with its wings folded.
- **Light and color:** you may use dark paper (`paper: '#1F2A44'`). Navy, dusk and slate; moonlight as ivory and mist
  rims on backs and plates (`white` ink for the brightest edges); Allosaurus in clay and umber, Stegosaurus in moss
  with rose in its plates.
- Seen through the dewdrop of scene 6. Opens onto the dawn lagoon of scene 8.

### 8. feather · First flight
*147 million years ago, dawn over a lagoon.* Some of the small hunters have grown feathers, and one of them lets go
of the branch.

- **What happens:** in the foreground, large, an **Archaeopteryx** sits on a ginkgo branch and looks at the viewer:
  the size of a crow, feathered wings with three clawed fingers, a toothed snout rather than a beak, a long bony tail
  feathered down both sides, three freckles under the eye. Behind it a chain of coral islets in turquoise shallows.
  Three more of them practice: run along a branch, leap, glide to the next tree. One misses, tumbles in a flurry,
  catches a lower branch and hauls itself up, ruffled (a loop of about 12 seconds).
- **Window:** the foreground bird's eye: a circle of radius about 70. Veil: an iris of radial marigold and butter
  strokes, a round dark pupil, a white highlight. Rim: lids and tiny feathers around the eye, drawn finely because
  the viewer goes right into it. It may blink only while `env.f < 0.08`.
- **Also alive:** small long-tailed pterosaurs wheeling, horseshoe crabs leaving tracks on a mudflat, a drifting
  feather (live), ginkgo leaves fluttering, the dragonfly, which the foreground bird's pupil follows.
- **Light and color:** dawn pastels: peach, butter, mist, lagoon, teal. Plumage navy and black with ivory bars and a
  clay crown; ginkgo leaves in butter and leaf.
- Seen through the moon of scene 7. Opens onto the flower meadow of scene 9.

### 9. flowers · The first flowers
*125 million years ago, a bright spring noon.* Something new: color that is not leaf. The first flowers open, and the
world fills with them.

- **What happens:** a meadow at a forest's edge, thick with early blossom (cup-shaped magnolia-like flowers, water
  lilies on a pond, small white, pink and yellow flowers; no purple). An **Iguanodon** family (bulky plant-eaters with
  a beak and a spike for a thumb) grazes. A young one sniffs a flower, sneezes, and petals fly (live); it looks
  astonished and does it again later. Tiny four-winged **Microraptors** glide from tree to tree. Beetles and the
  first bees work the flowers.
- **Window:** a big cup-shaped bloom in the foreground, facing the viewer: its heart, the ring of stamens, a circle
  of radius about 100. Veil: a spiral of butter and marigold dabs and short strokes; it un-draws from the middle.
  Rim: the bases of the innermost petals, ivory and rose, overlapping the edge.
- **Also alive:** petals drifting (live), flower heads nodding (`k.sway`), a striped-tailed feathered hunter the size
  of a cat stalking a lizard through the stems, cloud shadows. The dragonfly sits on the foreground bloom's petal.
- **Light and color:** the most joyful picture in the story. Leaf and deep greens, ivory, rose, peach, butter,
  marigold, sky. Light from high up; short hatched shadows.
- Seen through the eye of scene 8. Opens onto the snow of scene 10.

### 10. snow · Winter
*120 million years ago, polar night.* Some dinosaurs live where the sun does not rise for months. They have coats.

- **What happens:** a conifer forest deep in snow under an aurora: long ribbons of lagoon, leaf and butter crayon that
  wave very slowly across the sky (live). A family of big shaggy tyrannosaurs (**Yutyrannus**: nine meters, coated in
  long feathers, a low crest along the snout) sleeps in a heap, breath rising in puffs (live); one adult is awake and
  slowly turns its head to watch the sky. Small big-eyed dinosaurs with very long tails peek from a snow burrow and
  duck back. Snow falls (live).
- **Window:** in the foreground a frozen pond, and in it a round hole in the ice where a small dinosaur leans down to
  drink: the dark water, a circle of radius about 100 (a slight oval is fine). Veil: black and navy water in a slow
  spiral with the aurora reflected in a few bright strokes; it un-draws. Rim: the broken edge of the ice in ivory and
  mist plates with pen cracks.
- **Also alive:** the drinker's tongue and its ripple rings, a branch letting go of its snow, tracks across the pond.
  The dragonfly is frozen into the ice near the hole, under a pane of pale strokes (it is in every scene).
- **Light and color:** you may use dark paper (`paper: '#1F2A44'`). Navy and dusk night; snow as ivory, mist and sky
  with blue shadow; the aurora in lagoon, leaf and butter (no purple); warm clay and umber only in feathers and breath.
- Seen through the flower of scene 9. Opens onto the hot river of scene 11.

### 11. river · The river king
*97 million years ago, a hot late afternoon in a mangrove river.*

- **What happens (a loop of about 14 seconds):** a **Spinosaurus** stands belly-deep and perfectly still: a huge sail
  along its back, a long narrow crocodile snout with cone teeth, big hooked hand claws, short hind legs, a tall paddle
  tail. A giant **sawfish** drifts near. The strike: neck and jaws shoot down, a great splash crown, and the sawfish
  bursts out the other side in an arc over a floating log and is gone. The Spinosaurus comes up with a mouthful of
  weed, shakes it off, snorts, and goes still again. Along a log a row of turtles plop into the water one by one each
  time. Crocodiles slide off the bank. Pterosaurs flush from the mangroves and settle.
- **Window:** in the middle distance, a round arch made by mangrove roots and leaning trunks, with the bright open
  sea shining through it: a circle of radius about 116. Veil: the glare, a spiral of butter and ivory glitter strokes
  with hanging vines across it; it un-draws. Rim: roots, leaves and vines crossing the edge.
- **Also alive:** splash droplets and rings (live), dappled light on the water, fish jumping, mudskippers on the
  roots, the dragonfly on the tip of the Spinosaurus's sail.
- **Light and color:** heat. Teal and lagoon water, deep mangrove greens, clay and umber roots, a peach and butter
  haze. The sail in tangerine and marigold with navy bars.
- Seen through the ice hole of scene 10. Opens onto the sea cliffs of scene 12.

### 12. wings · The cliffs
*86 million years ago, sunset over the open sea.*

- **What happens (a loop of about 12 seconds):** a colony of **Pteranodon** (long toothless beak, long crest sweeping
  back from the skull, wings six meters across, no tail to speak of) on sea stacks. They fold and plunge for fish in
  a big rolling swell. As one skims low, a **mosasaur** (a giant sea lizard: long jaws, four flippers, a shark-like
  tail) breaches under it, jaws wide; the Pteranodon banks hard and the jaws close on spray; the mosasaur falls back
  with an enormous splash and its tail fluke waves once. Chicks on the ledges gape and flap.
- **Window:** the barrel of a big breaking wave in the foreground, seen end on: the round hollow of the curl, a circle
  of radius about 116. Veil: the foam and glassy inner wall as a spiral of ivory, mist and lagoon strokes; it
  un-draws. Rim: the lip of the wave throwing spray, and the dark water in front.
- **Also alive:** swell lines marching (live or `wave`), spray (live), a long skein of pterosaurs far out, sea birds
  with teeth bobbing on the water, the dragonfly blown along the cliff edge.
- **Light and color:** peach, rose and butter sky; a teal, lagoon and navy sea with a marigold path of light;
  Pteranodon in ivory with tangerine crests; the mosasaur navy and slate with an ivory belly. No scarlet.
- Seen through the mangrove arch of scene 11. Opens onto the nesting ground of scene 13.

### 13. nests · The nursery
*76 million years ago, a warm morning.* A colony of **Maiasaura**, the good mother lizard, as far as the eye can see.

- **What happens (a loop of about 14 seconds):** crater-shaped mud nests, each a body length from the next, all the
  way to the hills. Duck-billed parents (broad flat beak, a small crest in front of the eyes) arrive with mouthfuls
  of fern and berries; chicks with three freckles gape, squeak and squabble. A small feathered thief (a **Troodon**:
  big eyes, long legs, a sickle claw) tiptoes between the nests, lifts an egg, is seen, is honked at, and is chased
  off by a stamping parent; it drops the egg, which rolls back down into its nest. Everyone settles.
- **Window:** the nearest nest, seen from a steep angle: the floor of its bowl, a circle of radius about 116. Veil: its
  bedding, a swirl of fern fronds and down in leaf, moss and sand strokes; it un-draws. Rim: the mud wall with eggs
  and three or four chick heads popping over the edge, looking in.
- **Also alive:** a far volcano trailing smoke (live), a tall pterosaur stalking the colony's edge like a stork, dust
  where feet land, the dragonfly, which a chick snaps at and misses.
- **Light and color:** warm clay, sand and peach earth; sage and moss plants; butter light. Maiasaura in moss and
  umber with peach bellies.
- Seen through the wave of scene 12. Opens onto the duel of scene 14.

### 14. duel · The kings
*68 million years ago, high noon.* The peak of the story, and its loudest picture.

- **What happens (a loop of about 16 seconds):** a **T. rex** and a bull **Triceratops** fight for the plain. They
  circle. The Triceratops lowers its three horns and charges; the T. rex meets it and they lock, shoving, feet
  ploughing the ground; a great cloud of dust goes up between and around them; they break apart; the T. rex roars
  (jaw wide, a few pen sound arcs); the Triceratops tosses its head and paws the ground; they back off, sides
  heaving, and begin again. Nobody is hurt. If `src/kit/trex.js` and `src/kit/triceratops.js` exist when you start,
  read them and build on them; otherwise make your own (`duel-` prefix).
- **Window:** the dust cloud where they meet, in the middle: a round billow of radius about 116. Veil: the dust, many
  curling puffs in ivory, sand and peach with pen curls; it un-draws: the dust settles. Rim: the outer puffs, a horn
  tip and a tail tip poking through.
- **Also alive:** ostrich-like dinosaurs sprinting across the foreground to get out of the way, a turtle pulling into
  its shell, birds going up from a magnolia, a herd watching from a ridge, a calf with three freckles peeking around
  its mother's leg (it is the hero of the next scene), ground strokes that jump when feet land. The dragonfly lands
  on the Triceratops's nose horn between rounds. A tap on either animal makes it bellow.
- **Light and color:** hard noon light, short shadows. Sand, clay, butter and marigold; teal and pine in the T. rex,
  marigold and tangerine in the Triceratops; pale hot sky.
- Seen through the nest of scene 13. Opens onto the golden evening of scene 15.

### 15. kings · The last evening, 66 million years ago (done)
Golden hour. The kings stand apart on the plain, a herd grazes, and only a calf has noticed a small red star. Window:
the calf's eye, with the star reflected in it.

These are the story's characters from here to the end; later scenes should draw them the same way:
- **T. rex** (`src/kit/trex.js`): teal and pine back, marigold belly. Exports `trex`, `roarAt`, `roarCurve`.
- **Triceratops** (`src/kit/triceratops.js`): clay body, tangerine and marigold frill. Exports `triceratops`,
  `pawAt`, `pawCurve`.
- **The calf** (`src/kit/kings-calf.js`): a young Triceratops in warm sand, clay and umber with a marigold spot on its
  small frill, three freckles. It is built large around its eye in scene 15; to draw it smaller elsewhere, read it and
  make your own smaller version with the same colors and features.
- **The hadrosaur herd** (`src/kit/kings-herd.js`), **magnolia, palm, tussock** (`src/kit/kings-flora.js`),
  **pterosaur** (`src/kit/kings-pterosaur.js`).

### 16. star · The red star
*66 million years ago, blue dusk by the sea.* Now everyone has noticed.

- **What happens:** the comet fills the upper sky: a scarlet head with a tangerine and marigold glow, and a tail of
  long sweeping strokes across the whole sky. On the beach and the dunes every animal has stopped and is looking up,
  seen from behind or in dark profile: duck-bills at the water's edge, the calf and its mother on a dune, a T. rex on
  the headland beside the animals it hunts, turtles halfway up the sand. A long skein of pterosaurs is flying away
  over the water. Nothing runs. It is very beautiful and it is the end.
- **Window:** the head of the comet: radius about 116, on the farthest plane. Veil: a scarlet spiral with tangerine
  through it and a hot butter core; it un-draws from the middle. Rim: the loose pen ring that was drawn around it in
  scene 15, and a corona of short strokes.
- **Also alive:** the tail shimmering (live), its red path on slow waves, heads turning slowly to follow it, stars
  going out near it, the dragonfly on a reed with its wings folded. As `env.f` rises the glow grows and the shadows
  on the sand lengthen toward the viewer.
- **Light and color:** you may use dark paper (`paper: '#1F2A44'`). Navy, dusk and teal; scarlet, tangerine and
  marigold for the comet and everything it lights; ivory stars; animals as dark shapes with a warm rim.
- Seen through the calf's eye of scene 15. Opens onto the light of scene 17.

### 17. impact · The light
*66 million years ago.* No fire, no noise. The pen takes its lines back.

- **What happens:** the wide golden plain of the kings, everything small: the herd, the T. rex, the Triceratops and
  calf, the trees, the river. At the horizon in the middle, a white-gold bloom. One big wobbly ring crosses the page
  outward from it (live: a pen line, a paler second pass, a broken marigold echo). **As the viewer goes in, the world
  is un-drawn**: put each group of things on its own layer with `veil: true` and staggered `undraw` windows, the
  farthest from the viewer first, so that hills, then trees, then the herd, then the kings lose their lines, last
  stroke first, until only bare paper, the ground line and the calf are left, and then the calf goes, eye last.
  (Any layer may be a veil, not only the one over the window.)
- **Window:** the bloom: radius about 139, on the farthest plane. Veil: a pale spiral of ivory and butter with thin
  uneven pen rays; it un-draws last. Rim: a faint ring. One thin scarlet line, the comet's path, enters it from above.
- **Also alive:** trees leaning away from the bloom (`k.sway`), leaves and the first flecks of ash carried outward
  (live), animals lifting their heads. The dragonfly flies straight toward the viewer and off the page.
- **Light and color:** the golden palette of scene 15, paling. By the end almost nothing but paper.
- Seen through the comet of scene 16. Opens onto the dark of scene 18.

### 18. night · The long night
*66 million years ago, and for years after.* Dark paper (`paper: '#211D1C'`), drawn in ash, bone and chalk.

- **What happens:** ash falls like snow (live), one fleck after another. A pale disc of sun barely shows. The great
  arch of a T. rex's ribs and its skull stand half buried. The calf walks in slowly from one side, small and alone,
  stops, looks for the others, and sneezes ash: the same sneeze as the hatchling's, tiny now. As `env.f` rises it
  lies down in the lee of the ribs, curls into the shape of an egg, and the ash covers it until it is one more mound.
- **Window:** under the roots of a fallen tree in the foreground, the mouth of a burrow, and in it the only warmth in
  the picture: a circle of radius about 100. Veil: a glow, a spiral of butter, peach and a little marigold; it
  un-draws. Rim: roots and earth, and at one side a tiny shrew-like mammal with huge eyes, whiskers twitching, a seed
  in its hands, which ducks back when the pointer comes near.
- **Also alive:** embers that rise and go out, the ribs gathering ash, beside the burrow one fiddlehead: a single
  bright green line that slowly uncurls. The dragonfly is a pressed shape in the ash, wings spread, near the roots.
- **Light and color:** black, slate, ash, stone and ivory only (use `white` ink and pale crayons; blue ballpoint does
  not show on dark paper), then the one warm burrow and the one green line.
- Seen through the bloom of scene 17. Opens onto the morning of scene 19.

### 19. green · Green again
*62 million years ago, the first clear morning.* The sky is blue for the first time in four scenes.

- **What happens:** ferns everywhere, uncurling (make several fiddleheads puppets that unroll and re-roll slowly, or
  drive them with `env.a`). Young trees. Small furry mammals out in daylight: one washing its face, one running a
  log. And **birds**, the dinosaurs that made it through: a ground bird leads a line of chicks with three freckles
  across the foreground, the last one always catching up; a flock lifts from the ferns and wheels (a loop of about
  12 seconds). The old T. rex skull is a mossy garden now, with a nest in its eye socket.
- **Window:** on a big resin-bleeding trunk in the foreground, one fat drop of amber glowing in the sun: a circle of
  radius about 88. Veil: a spiral of marigold, tangerine and butter with a white highlight and the small dark shape
  of a midge caught inside; it un-draws. Rim: the drop's outline, runs of resin, bark drawn finely.
- **Also alive:** shafts of light, seeds drifting (live), a snail, flowers starting. The dragonfly is back, and
  bigger than you remember, low over the ferns.
- **Light and color:** leaf, deep and moss greens, sky and mist, ivory, butter; umber bark; marigold amber. No
  scarlet yet: red comes back last.
- Seen through the burrow of scene 18. Opens onto the garden of scene 20.

### 20. still-here · Today (done)
A spring garden. A robin, red-breasted, sits on a blossoming bough above its nest; its shadow on the shed wall is a
small T. rex. Window: the big egg in the nest, which opens onto scene 1.

### 21. gaze · Today, the one who looks (done)
Seen from inside the cracked egg: a child bends over the nest and looks straight in, wide brown eyes, three freckles
under each (the family again), blossom in the hair, the dragonfly over the head, petals drifting. In the dark of the
left pupil a tiny sun is rising. Window: that pupil. It dilates (`portal.open`) and the child's brows lift and the
mouth opens as it does; inside is the dawn of scene 1. Tap the face and the child laughs.
