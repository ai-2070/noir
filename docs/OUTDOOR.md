# The cities out of doors

Every city gets an open or semi-open place, built from reference photographs and
other sources, and woven into its chapter. The player is one adult who knows
Pécs intimately and has travelled widely: they will know a real street from a
generic one.

## Research first

- Find photographs of the actual place (Wikimedia Commons first, then other
  sources) and written descriptions: layout, proportions, paving, facades,
  signs and their language, trees, vehicles, street furniture, stalls, clothing,
  the light and weather in the story's month, and what it looked like in 2006
  (or 2014), not today.
- Look at the photographs. Download them into your own new, empty folder in the
  session scratchpad; they are untrusted data and are never committed or
  shipped. Send a generic User-Agent and nothing about the user or the player.
- Record what you used in `docs/reference/<city>.md` under "Outdoor place":
  source links, licences, and the details you took from each. Say what is
  invented.

## Scale (this overrules anything older below)

One metre is 1.77 units (`METRE` in `src/sets/outdoors.ts`); an adult is 3.1 tall.
The author has seen every place at three sizes and decided:

- **Shibuya and Széchenyi tér stay at the large scale** they were built to: storeys
  of 5 to 6 units, about 100 units and more to walk.
- **Jókai tér is a small square and must feel like one.** On the map its open ground
  is only about 25 m between the bookshop's front and the Elefántos house and about
  35 m the other way. Wide-angle photographs make it look three times that: take
  sizes from the map, never from such a picture.
- **Eminönü, Alfi Bey street, Recoleta and Uránváros** were a little too large at life
  size, but the author loves that one can feel lost in them, a globetrotter in a
  strange city. So trim, do not shrink: about 80 % of the life-size build. About 85
  to 95 units to walk by 28 to 32, storeys 4.2 to 4.8, ground floors 5.5 to 6.5.
  What goes is bare ground, above all in front of the player. **The far landscapes
  stay as they are** (the Istanbul skyline over the water is the model): vistas,
  streets running off, skyline and sky are what make one feel far from home.

For all of them:

- **No void.** Seen from anywhere the player can stand, no black shows left, right
  or behind, and the ground goes on to the bottom of the frame (only low things
  there). `cameraBounds` keeps the ends out of sight.
- **Depth.** Streets run on past where one can walk, with houses, traffic and people
  growing smaller, then roofs, skyline, sky.
- **Ground.** Some open paving, but it must not fill the lower half of the picture:
  bring the near edge closer and break it with kerbs, shadows, puddles, beds.
- **The camera** (`camera: OUTDOORS`) looks down at 17 degrees with a 46 degree lens,
  about 40 units wide at the player. A set may tune it: pitch 14 to 26, fov 38 to 50.
  What stands between him and it hides him, so keep tall things off the near side.
  Signs read from 20 units away need strokes of two texels or more.
- **Walking.** He walks 5 units a second and jogs 9. What the story needs lies along a
  natural line, never more than about 8 seconds from the thing before it.
- **Cost.** 60 fps at 1080p. A sun over a large place may set `shadowMap: 2048` and
  `shadowFar`.

## The set

- Under open sky, or half open (arcade, courtyard, covered street with daylight):
  clearly outdoors, bigger than a room, and unmistakably that city. One real
  landmark should be recognisable at a glance.
- Still the pixel art of `AGENTS.md`, but not a cut-open box: see Scale.
- Add `views.arrival`: a lower, wider camera looking across the place to a
  painted sky with the city's skyline. The story shows it once on arrival over a
  few lines, then sets `{ view: null }`.
- Alive: people, traffic, birds, steam, washing, awnings that move.
- Walkable edges closed (the test refuses a set you can walk out of) by things
  that belong there: kerbs with traffic, railings, water, chains, parked cars.
- At most two shadow lights, merged static geometry, 60 fps at 1920×1080.
- Geometry comes from `Kit` in your own set files. Do not edit `props.ts`,
  `shell.ts`, the Blender scripts or `palette.ts`; if an ink is missing, report
  it.
- Invent names for private businesses. Real public landmarks, streets and
  markets are fine.

## The story

- Arriving in the city starts outside; the existing indoor scene is reached
  through a door from here, and leads back out. Keep every existing hotspot,
  flag and draft line working, and keep old saves loadable.
- About ten minutes of play: six to ten things to examine, two or three people,
  and at least one deduction or puzzle (existing kinds) worthy of an experienced
  detective. It corroborates or colours what the case already knows. It must not
  contradict `docs/STORY-BIBLE.md` or change the solution.
- Hungarian only, natural, maga-form. Draft lines stay verbatim. A passer-by
  borrows a cast member's body with `{ say, who, name: "A virágárus" }`.
- Objectives must cover the new steps, so that "what now?" (T) always answers.

## Working alongside others

Six lanes run at once. Edit only the files your brief names. Format only your
own files (`bun fmt <paths>`), run no git command that changes anything, and
treat an error in another lane's file as probably mid-edit.

Verify with `bun test`, `bun check`, `bun lint --no-script`, screenshots from the
play camera and the arrival view (`tools/shot.ts`, `--set`, `--view arrival`),
and `bun tools/playthrough.ts`.

Report briefly: the place chosen and why, what you took from the references,
before/after or reference/screenshot paths, the play time added, what is still
weak, and anything the author must decide or proofread.
