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

## The set

- Under open sky, or half open (arcade, courtyard, covered street with daylight):
  clearly outdoors, bigger than a room, and unmistakably that city. One real
  landmark should be recognisable at a glance.
- Still the pixel diorama of `AGENTS.md`: cut open at the front edge (z = 3),
  void beyond. `src/sets/square.ts` is the worked example (sun, long shadows,
  facades, passers-by, signs tipped toward the camera).
- Add `views.arrival`: a lower, wider camera looking across the place to a
  painted sky with the city's skyline. The story shows it once on arrival over a
  few lines, then sets `{ view: null }`.
- Alive: people, traffic, birds, steam, washing, awnings that move.
- Walkable edges closed (the test refuses a set you can walk out of; keep within
  |x| ≤ 34, z ≥ -26). Set `cameraBounds` so the whole place can be seen.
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
