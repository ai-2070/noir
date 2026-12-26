# Air, weather and small life

The scenes stand; this pass makes them breathe. The aim is a mood one feels before one
notices the means. Two or three quiet things in every room, a whole weather out of doors,
and in each place one small event that a player will remember.

## Tools

A set lists effects in its `SetDef`; the engine (`src/engine/effects.ts`, types with notes at
`FxDef` in `src/core/types.ts`) runs them on the graphics card, so hundreds cost next to
nothing.

- `fx: [...]` with the kinds `rain`, `spatter`, `ripples`, `drift` (snow, petals, leaves,
  ash, pollen), `litter`, `glints`, `plume` (smoke, steam, exhaust), `swarm` (moths, flies,
  sparks), `shaft` (a beam with dust), `halo` (bloom round a lamp), `flock`, `pigeons`
  (they fly up when he walks among them).
- `wind: { x, z, gusty }`: one wind for everything. In `animate` read `wind.gust` and
  `wind.now` from `src/engine/weather.ts` so that awnings, flags, washing, branches and
  hanging signs swell with the same gust as the leaves.
- `haze: { color, near, far, amount }`: visible air between the eye and far things. The
  strongest tool out of doors: it gives depth and colours the whole picture.
- `cold: true`: everyone's breath shows. `tread`: dust, wet or snow under his steps.
- Every effect can have a `level: (t) => 0..1` (its strength over time) and a `follow: object`
  (it goes along with a ferry, a cart, a bus; smoke trails behind; `at` is then measured
  from the thing). A light can have a `level` too: a cloud before the sun, a train going by.
- `haze.until`: what is further than this keeps its painted colours (a backdrop).
- `pigeons`: fright spreads from bird to bird; `cue: "name"` sends them all up.
- The story can call to the scene: a step `{ cue: "seed" }` in a chapter, and in the set's
  `animate` or a `level`, `sinceCue("seed")` from `weather.ts` gives the seconds since then.
- `puff()` for things that happen: a match struck, a bus pulling off, a book clapped shut.

Replace a set's own older particles (dust, smoke, snow, rain, litter made by hand) with
these where these look better; do not run both.

## Rules

- True to the place, month, hour and weather of the story, and to every line that
  mentions them (rain before eleven, wet stones, February sun, Obon heat and rain).
- Restraint. Noir: most of the frame stays dark and still. Nothing covers faces, signs,
  hotspots or the text box; nothing blinks at the edge of the eye without pause. If one
  notices the particles, there are too many.
- Pixel art: small whole texels, inks from the palette (`C`), no soft gradients.
- Light may move too: a passing car's lamps over a wall, a cloud, a flicker, a train; at
  most two shadow lights as before.
- The ladder view, the courtroom's shaft and puzzle readability must not change.
- 60 fps at 1080p. No void. Names and texts untouched.

## Checking motion

One picture does not show movement. Take a burst (eight frames, 150 ms apart,
of the same view:
`bun tools/tour.ts --as ch02 --burst 8 --out <dir> "pecs_centre"`), look at them side by side, and look for popping, straight rows, things
floating over roofs or falling indoors, and particles that all move alike. Watch one full
gust.
