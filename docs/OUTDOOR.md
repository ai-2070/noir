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

The author's verdict on the first version: the rooms are right, the places out of
doors feel very small. They were: whole storeys were 2 units high beside people
of 3.1, a square was 13 units across, and black void showed on every side.

- **One metre is 1.77 units** (`METRE` in `src/sets/outdoors.ts`). A door is 3.7
  high, a car 7 to 7.5 long and 2.6 high, a bus 21 long and 5.3 high, a lane 5.5
  wide, a street lamp 9 to 12 high, a mature tree 18 or more.
- **Houses near the walkable ground are at true scale or at least 85 % of it**:
  ground floors 6 to 8 units, storeys 5 to 6 (never under 4.8), windows a person
  could stand in. A five-storey block is about 28 high. The player should look
  small beside a doorway.
- **Landmarks may be reduced, but never below 60 %**, and the reduction is spent on
  the far ones. What is far off gets small by perspective or on the painted
  backdrop, not as a miniature standing nearby.
- **Ground.** Walkable area at least 75 wide and 30 deep (90 × 40 where the real
  place is a great square), inside |x| <= 60, -60 <= z <= 9. Leave open paving:
  the space between things is what makes a square a square. Do not refill it with
  props at the old density; group them, and let people and traffic cross it.
- **Depth.** At least two streets or vistas run on 40 units or more beyond where one
  can walk, with houses, traffic and people growing smaller. Layers: near things
  passing in front, the place, the houses, the roofs behind, the skyline, the sky.
- **No void.** Seen from anywhere the player can stand, no black shows left, right
  or behind, and the ground goes on in front of the player to the bottom of the
  frame (about 10 units nearer than the player; only low things there). The
  diorama's cut edge is for rooms. `cameraBounds` keeps the ends out of sight.
- **The camera** (`camera: OUTDOORS`) looks down at 17 degrees with a 46 degree
  lens, about 40 units wide at the player, so the horizon and the sky are in the
  frame. A set may tune it (`{ ...OUTDOORS, pitch }`): pitch 14 to 20, fov 42 to 50. What stands between him and it hides
  him, so keep tall things off the near side of where he walks; he shows through as
  a ghost, but that is a last resort. Signs that must be read from 20 units away
  need strokes of two texels or more.
- **Walking.** He walks 5 units a second, jogs 9. What the story needs lies within
  about 45 units of the spawn along a natural line; the rest rewards wandering.
  Nothing needed is more than 12 seconds from the thing before it. Give the eye
  something to walk towards.
- **Arrival views** should show the whole new extent, from a believable height.
- **Cost.** 60 fps at 1080p. Merge; use one textured panel for a far facade; share
  textures; no modelled detail beyond 40 units. A sun over a large place sets
  `shadowMap: 2048` and `shadowFar`, and covers the walkable area.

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
