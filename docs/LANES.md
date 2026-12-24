# Lanes — who writes what, and how

Several agents work in this one directory at the same time.

## Rules

1. **Write only the files your lane owns.** Everything else is read-only. If a
   shared file needs a change, describe it in your final report.
2. No git commands that change anything (no commit, stash, checkout, reset).
3. No new npm dependencies.
4. `bun check` and the tests look at the whole project, so another lane's
   half-written file can fail them for a moment. Fix your own errors; ignore
   errors in files you don't own (retry later).
5. Temporary files go in your scratchpad directory, not the repo.

## Real places

The places are real and the recipient knows Pécs intimately. Research yours
before building (web search and pages; never put anything about the user or the
recipient in a query), write what you used to `docs/reference/<your-place>.md`
with source URLs and what you could NOT verify, and build recognisably to it:
the bones (layout, materials, colours, landmarks), not a copy of anyone's photo
or branding. State only verified facts in the game text; keep the rest vague.
`docs/reference/pecs.md` is the shared Pécs reference.

## Puzzles must be self-contained

A puzzle cannot be put aside once opened. Everything needed to solve it has to be
on the puzzle screen (intro, clue, documents) or in the case file (evidence
text), and the third hint must nearly give the answer.

## Ownership

| lane    | owns                                                                                                         |
| ------- | ------------------------------------------------------------------------------------------------------------ |
| C1      | `src/content/ch01.ts`, `src/sets/shop.ts`, `src/sets/shop-*.ts`                                              |
| C2      | `src/content/ch02.ts`, `ch07.ts`, `src/sets/station.ts`, `court.ts`, `station-*.ts`, `court-*.ts`            |
| C3      | `src/content/ch03.ts`, `ch04.ts`, `src/sets/bazaar.ts`, `hotel.ts`, `bazaar-*.ts`, `hotel-*.ts`              |
| C4      | `src/content/ch05.ts`, `ch06.ts`, `src/sets/villa.ts`, `tokyo.ts`, `villa-*.ts`, `tokyo-*.ts`                |
| C5      | `src/content/ch09.ts`, `src/sets/square.ts`, `beerhall.ts`, `square-*.ts`, `beerhall-*.ts`                   |
| C6      | `src/content/ch08.ts`, `ch11.ts`, `ch12.ts`, `src/sets/office.ts`, `prison.ts`, `office-*.ts`, `prison-*.ts` |
| R       | `src/content/ch10.ts`                                                                                        |
| UI      | `src/ui/*.tsx`, `src/ui/*.ts` (not `ui/puzzles/`), `src/styles/base.css`                                     |
| Puzzles | `src/ui/puzzles/**`, `src/styles/puzzles.css`                                                                |
| Models  | `tools/blender/**`, `src/assets/models/*.glb`                                                                |
| Audio   | `src/engine/audio.ts`, `src/engine/audio-*.ts`                                                               |
| lead    | everything else                                                                                              |

## Writing a set

Read `src/core/types.ts` (`SetDef`), `src/engine/kit.ts`, `src/sets/shell.ts`,
`src/sets/office.ts` (a full, dressed example), `src/sets/props.ts` (shared
primitive props — use them, don't edit them) and `PROP_SIZES` in
`src/engine/models.ts` (Blender props, placed with `k.prop(id, x, y, z, rotY)`;
until the models lane delivers they render as grey boxes of the right size).

```ts
export const buildThing: SetBuilder = (variant) => {
  const k = new Kit();
  const { backWall, sideWall, floor, frontRail } = shell(k);
  // ... floor, walls, props ...
  k.prop("officeDesk", 0, 0, -4, 0, { collide: true });
  k.spot("desk", 0, 1.8, -3.6); // prompt position; reach 2.9
  k.spot("clerk", 0, 0, -5.2, { face: 0 }); // actor spot: feet on floor, facing the camera
  k.light({ kind: "point", pos: [0, 3, -4], color: "#ffd59a", intensity: 14, distance: 11, decay: 1.6, shadow: true });
  return {
    group: k.build(),
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    spawns: { default: { x: 0, z: 1, yaw: Math.PI } },
    cameraBounds: { minX: -2, maxX: 2, minZ: -6, maxZ: -3 },
    ambience: "office",
  };
};
```

- Room depth: the front cut is at z = 3; back walls usually sit between z −10 and
  −12; width 16–24 units. The camera shows roughly 26 × 15 units of floor at
  1080p. `cameraBounds` clamps the focus (which sits 4.5 units behind the
  player) so that the frame never shows much void.
- An actor spot's `pos.y` is ignored except for `pose: "lie"`. Seated actors
  (`sit`, `desk`) expect a seat about 1.0 high at the spot.
- Lighting is low-key: pools of warm practical light in cool shadow, one accent
  colour per city. At most two shadow-casting lights.
- Dress densely. A set should hold up beside `brief`'s reference frame — the
  prototype office (`bun tools/shot.ts --ch ch08`). Nothing that reads as a gray
  box or an empty floor.
- Animate small things (fan, lantern, sign) with `SetDef.animate`, on separate
  meshes added to `group`.

## Writing a chapter

Read `src/core/types.ts` (`Chapter`, `Step`, `PuzzleDef`), `docs/STORY-BIBLE.md`,
`src/content/canon.ts`, and run `bun tools/canon.ts ch03` to see the sentences
your chapter must contain.

```ts
intro: ["Első sor.", { say: "Jöjjön, főnök.", who: "policeman" }, { flag: "ch01_in" }],
hotspots: [{
  id: "ch01.ledger", set: "shop", at: "ledger", label: "A pult és a főkönyv", once: false,
  steps: [{ if: { solved: "ch01_desk" },
            then: ["A főkönyv."], else: [{ puzzle: "ch01_desk" }] },
          { ev: "ledger" }, { flag: "ch01_ledger" }],
}],
scripts: { talk: [{ choice: [{ label: "A nőről", once: true, steps: ["…"] },
                             { label: "Elég ennyi.", steps: [] }] }] },
```

- A `choice` offers one pick. To keep a conversation open, end each branch with
  `{ goto: "talk" }` and give one branch that doesn't.
- A choice must never be able to empty out: keep one option without `once`/`if`.
- `{ end: true }` finishes the chapter. Gate it behind the draft's requirements
  with `when` or `if`.
- Puzzle ids and flags: prefix with the chapter id. `puzzle` blocks until
  solved and is skipped if already solved, so reward steps follow it directly.
- Labels on hotspots and choices are short (≤ 32 characters).
- Never require the player to have taken an optional branch.

## Checking your work

```
ONLY=ch03 bun test                # integrity, finishable, spots reachable, canonical text
bun check
bun lint --no-script <your files>
bun fmt <your files>
bun tools/shot.ts --ch ch03 --out <scratch>/a.png [--at x,z] [--set bazaar] [--view name] [--keys "w:900,e"]
bun tools/canon.ts ch03
```

`ONLY=ch03 bun test` in PowerShell is `$env:ONLY="ch03"; bun test`. Look at your
screenshots with the Read tool and iterate on what you see.

## Delivered — build on these

- **Chapters 3–6** are written and tested; read one (e.g. `content/ch03.ts`,
  `sets/bazaar.ts`) as the worked example of depth and structure.
- **Models** (28 characters, 66 props). The ladder is a freestanding stepladder
  with its steps toward +Z; the car is side-on, nose toward +x; the judge's
  bench is about 2.0 high with 2.6 posts, open at the back; `ceilingFan` and
  `hangingLantern` have their origin at the bottom, so set `y` when hanging
  them. Seated actors fit a seat 1.0 high.
- **Puzzle size limits** (longer text scrolls): title 50, intro 170, hint and
  fail 180 characters. quiz: 4 options × 100. present: 4 statements × 100.
  order: 8 × 80. assemble: 9 × 80 (receipt 50). compare: 2 documents, 8 lines × 44. connect: 6 per side including distractors, × 70. lock: 3–8 digits or
  unaccented capitals. search: canvas ≤ 284 × 136, targets ≥ 6 × 6, found text 120. cipher: letters, digits, spaces, hyphens only. route: ≤ 25 × 17, 6
  landmarks; the goal is hidden, so directions must identify it. clock: `HH:MM`.
- **Pécs research:** `docs/reference/pecs.md` (may still be arriving). Read it
  before committing to anything about a real place or legal procedure, and
  check it again before you finish.
