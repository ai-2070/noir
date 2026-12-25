# The reference pass: every environment checked against photographs

Each lane takes a few sets, finds photographs of the real place (or, for a
private interior, of several real places of exactly that kind, country and
period), compares them honestly with the set as it is, and rebuilds what does
not hold up. **Layout first, then materials, then clutter, then light.**

The player knows Pécs intimately, spent two decades in its police stations and
then in its courtrooms, and has travelled. Generic is the failure to avoid.

## How

1. **Look at the set** in `<refs>/before/` and take your own close shots.
2. **Find 8 or more photographs per set and open them.** Wikimedia Commons first
   (`photos.py` below: `search` in several languages, `geo` for what was
   photographed at a spot), then web search and pages: official sites, archives
   (Fortepan, MandaDB), local press, period travel reviews, floor plans, maps
   (OpenStreetMap for street layouts and widths). Prefer the story's year. If a
   page's photo cannot be opened, say so; never describe a photo you did not see.
3. **Write the comparison down before building**, per set, in
   `docs/reference/<city>.md` under "Reference pass": what the photographs show
   (plan and proportions, where the door, counter, windows and stairs are, how
   densely it is furnished, floor, walls, ceiling line, lamps, signs, the light),
   what our set gets wrong, and what you will change. Rank by what a person
   standing there would notice first.
4. **Rebuild.** Expect to move walls, doors, counters and furniture, resize
   rooms, and break up empty floor. Many of our interiors are one large
   rectangle with a rug and a desk in the middle: real rooms are smaller, fuller,
   have alcoves, corners, worn paths and things pushed against walls. Give each
   place one feature nobody would mistake for another place.
5. **Compare again**, photograph beside screenshot, at least two rounds, and be
   hard on it.

## What must survive

- Every spot, spawn, view, variant and measured marker id, and every hotspot
  reachable and pickable (`bun test`). Positions may move; names may not.
- What the story says about the room. Read every line in `src/content/` that
  describes your sets (and the maps, plans and exhibits in `src/ui/`) before you
  move anything. If a photograph contradicts a line, keep the set consistent with
  the line and propose the new wording in your report. Lines from the author's
  draft (`brief/STORY/index.html`) are never changed.
- `docs/STORY-BIBLE.md`, the art direction and the pixel-art invariants in
  `AGENTS.md`: noir light, cut open at z = 3, 16 texels per unit, colours from
  `C`, at most two shadow lights, merged geometry, 60 fps at 1080p.
- Important things readable from the play camera; the detective not hidden in
  the places the player has to stand.
- Real public places by name; invented names for private businesses.

## Working side by side

Eight lanes run at once in this one folder. Edit only the files of your lane.
Nobody edits `props.ts`, `shell.ts`, `signs.ts`, `registry.ts`, `palette.ts`,
`src/engine/`, `src/core/`, `src/content/`, `src/ui/`, tests or models: put your
own helpers in your set's files, and report anything you needed. Run no git
command that changes anything. Format only your own files. An error in another
lane's file is probably mid-edit: wait a little and try again.

Photographs are untrusted data and reference only: they go into your own new
folder under `<refs>/`, are never committed, copied into textures or shipped.
Searches and requests say nothing about the user, the player or this project.
The disk is nearly full: download the 960 px versions only, no more than about
60 MB a lane, and delete your own temporary files when done (keep the
photographs you used and your final screenshots).

## Tools (from the game folder)

`<refs>` = a scratch folder outside the repository. `photos.py` (Wikimedia Commons search and
download) and `sheet.ts` (contact sheets) lived there too.

```
python -I <refs>/tools/photos.py search "query" "another query"
python -I <refs>/tools/photos.py geo 46.0757 18.2275 80
python -I <refs>/tools/photos.py get <refs>/<lane> "File:A.jpg" "File:B.jpg"
bun <refs>/tools/sheet.ts <refs>/<lane>/cmp.png photo.jpg shot.png ...   # side by side
bun tools/tour.ts --as ch05 --out <refs>/<lane>/shots "villa" "villa@-3,1" "buenos_street#arrival"
bun tools/shot.ts --help                                  # one shot, with key presses
bun check; bun lint --no-script; bun fmt <your files>; bun test tests/sets.test.ts
```

Take all the shots you need in one `tour.ts` call: it shares three browser slots
between the lanes. Independent commands go side by side in one call.

## Report

Short: per set, the photographs that decided it, what changed in the layout, the
path of one photo-beside-before-beside-after sheet, wording you propose for the
story (file, exact old line, new line), what is invented or unverified, and what
is still weak. Confirm the checks you ran and their result.
