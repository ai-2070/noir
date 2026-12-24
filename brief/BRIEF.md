# AZ UTOLSÓ PÉLDÁNY — Handoff Brief

For the lead agent and its parallel worker seats. The standing instructions are
`GAME-PRODUCTION-WORKFLOWS.md` — give that file to the lead; this brief follows its
structure (§4 brief-as-folder, §15 templates). Put this file, the workflow file,
`STORY/index.html` and the three prototype screenshots into `brief/` before starting.

---

## The game in one sentence

A Hungarian-language noir detective game, built as a gift for one specific player:
a 2006 Pécs murder chased across four world cities, convicted wrong, and overturned
eight years later when the detective — now a defense attorney — physically
reconstructs the crime scene at night and lets the room contradict the file.

## First proof: the cheapest test of the largest risk

The largest risk is the Act II reconstruction. Within the first hours, in gray:
the antikvárium set with a climbable ladder and a camera swap to the victim's
eye-line at the top. From up there the STREET door must be plainly visible and the
COURTYARD door hidden behind shelves. If that single camera moment reads on screen,
the game's climax works and everything else is dressing. Prove it before dressing
anything.

---

## 1. The author's words (keep word for word, `words/`)

- "I have a friend, my university professor and my mentor… He used to be a detective
  in Pécs for 2 decades or so then he became a defense attorney. Travelled to 170+
  countries, wrote 100+ books, I want to make him a detective game."
- "He has a few sayings… Search for the woman (in French)." [Cherchez la femme]
- "I want it to be set maybe in the mid 2000s, but all across the world in 4 or so
  cities. Like 80 days around the world."
- "As a defense attorney he'd go out like Sherlock in the novels and prove by
  reconstructing the scene physically to prove his client is innocent on occasion."
- "The name and everything is just a stand in. The graphics style is the important
  part. This was created in three.js with heavy filters." [about the NOIR prototype]

## 2. Reference build — replaces the concept round

The author's own prototype **NOIR — "The Larkin Job"** (three.js): a lit 3D scene
quantized to pixel art through a post-filter stack — pixelation, outlines, palette,
dither, each toggleable (keys 1–4), integer zoom (7× auto). WASD walk, SHIFT hurry,
E examine with a floating key-cap label, a case-file panel top-left with empty
"unaccounted for" checklist slots, a bottom narration bar in mono type
("October, 1947. Rain on the glass like it owed somebody money.").

**This look is approved by the author. Do not invent a new look.** Reuse the
prototype's renderer and filter stack. Target frames = the three screenshots in
`brief/`. Every dressed set is judged as a play-camera frame beside them.

## 3. Canonical story — source of truth

`STORY/index.html` is a complete playable text draft of the whole game: every scene,
every choice, all evidence and anomaly strings, the three reconstruction tests with
correct answers and the exact failure lines, the verdicts, the coda, the dedication.

- **Hungarian text is canonical.** Lift it verbatim. Any line a seat must alter or
  add gets flagged in the build note; the author (a native speaker) runs a mandatory
  proofread gate before the gift ships.
- The dedication exists as a single editable constant (`DEDIKACIO`). Keep it that way.

**Story structure (summary — the HTML has the full text):**

| # | Scene | Place | Player gets | Anomaly slot |
|---|-------|-------|-------------|--------------|
| 1 | Title + dedication | shop, dark | one key to start | — |
| 2 | Crime scene, 2006 | Jókai Antikvárium, Ferencesek utcája 1, Pécs | 3 examines: shelf gap (missing 1875 Verne), body at ladder, ledger ("M. — Isztambul", ¥ advance) | — |
| 3 | Interrogation | station (cheap set or text-over-frame) | partner Baráth lies, arrested; mentor line "Cherchez la femme" | — |
| 4 | Isztambul | bazaar stall (Osman) | Márta sold a DIFFERENT Verne | A1: her entry stamp predates the murder |
| 5 | Kairó | hotel lobby + fax | Weisz's own fax, Friday 19:42: "Vidd el…" | A2: Weisz sent the book away himself |
| 6 | Buenos Aires | collector's library (Aldana) | an agent "Keller" also hunts the book | A3: bar photo — Keller was at the Pécs funeral |
| 7 | Tokió | office (Ito) + teahouse (Márta) | buyer paid, never received; Márta guarded the book | A4: Keller's pension bill — Pécs, murder night |
| 8 | Trial I, 2006 | courtroom | GUILTY verdict; the 4 anomalies itch | — |
| 9 | Interlude 2014 | law office | retrial request; take the case against your own file | — |
| 10 | Reconstruction | antikvárium at night | T1 sightline (courtyard door, not street), T2 the shelf was ALREADY empty, T3 the 26-min stopwatch walk vs the 22:00 gate → Keller | — |
| 11 | Trial II | courtroom (shop rebuilt inside it) | ACQUITTAL | — |
| 12 | Koda | office | the book returns; "Cherchez la femme" struck through → "Cherchez la vérité"; dedication | — |

Wrong answers in T1–T3 never dead-end: show the failure line from STORY and retry.

## 4. The first minute, beat by beat

1. Title scene over the darkened shop: AZ UTOLSÓ PÉLDÁNY, case file 2006/114,
   dedication line, one key/button to start. A scene, not a menu.
2. Narration bar: "Pécs, 2006. április 22., hajnal." Rain on glass.
3. The detective walks (WASD) into the antikvárium: chalk at the ladder, lamp on
   the floor, three E-examine hotspots. Case-file panel top-left shows four empty
   anomaly slots ("– nem ismert –").
4. Each examine prints its evidence line to the narration bar and the file.
5. Third examine done → exit prompt → interrogation → Istanbul title card + first
   passport stamp.

## 5. Sets (8, all small dioramas — the style makes small rooms rich)

1. Antikvárium 2006 — **the Jókai Antikvárium, Ferencesek utcája 1, Pécs, opening
   from the small Jókai tér** (a real place the player knows intimately: get the
   bones right — a corner shop off a small square, cobbles outside, the courtyard
   access behind). Warm amber lamp, lamplight spill from the square.
2. Interrogation room — may be text-over-frame (cheap; yours to decide)
3. Isztambul bazaar stall — teal + brass, hanging lamps
4. Kairó hotel lobby — dusty gold, ceiling fan, fax machine
5. Buenos Aires library — dark wood, green banker's lamp
6. Tokió office/teahouse — cool neon through blinds
7. Courtroom — two dressings (2006 and 2014; in 2014 the shop's ladder and shelf
   stand rebuilt in the middle of the room)
8. Antikvárium 2014, night — SAME geometry as set 1, cold blue moonlight +
   flashlight cone. The before/after pair of the whole game.

UI garnish: a passport page fills with a stamp per city (ISZTAMBUL, KAIRÓ,
B. AIRES, TOKIÓ).

## 6. Acceptance — tiers, each with its check

**MUST** (judge checks each from the play camera, in the packaged build):
- M1 The NOIR filter look on every set; frame beside prototype screenshot holds up.
- M2 Full story playable start → koda, Hungarian, text lifted from STORY.
- M3 Case-file panel: four anomaly slots that fill at A1–A4.
- M4 E-examine loop + bottom narration bar as in the prototype.
- M5 Reconstruction T1: climbable ladder, eye-line camera at top, street door
  visible, courtyard door hidden. Measured on the screen, not in the scene graph.
- M6 T2 and T3 playable with correct/wrong branches and failure lines from STORY.
- M7 Dedication on title and koda from the single constant.
- M8 Ships as plain files (or one HTML), offline, double-click/open-as-tab. No
  network loads.
- M9 Nothing gray or placeholder visible in the shipped build: unready = switched
  off, and a switched-off city is bridged by a narration line, only with the
  author's word.

**SHOULD:**
- S1 Rain audio in Pécs; one ambience per city; typewriter tick on narration text.
- S2 Stamp animation on city entry.
- S3 Koda: "Cherchez la femme" struck through → "Cherchez la vérité."
- S4 T3 stopwatch overlay (21:38 → 22:04 vs the 22:00 gate).
- S5 Witness figures (Osman, Márta, Aldana, Ito) as simple characters at their posts.

**COULD:**
- C1 Trial II staged visually (judge climbs the ladder).
- C2 Save/resume.
- C3 A printable one-page "case card" with a QR placeholder for the physical gift.

## 7. Not needed — do not spend time on

Combat, inventory beyond the evidence list, open-world movement, English or any
second language, menus beyond the title scene, difficulty settings, mobile
controls, multiplayer, achievements, licensed music.

## 8. Yours to decide (mark "decided for you"; a word undoes each)

Room layouts and prop placement within a set; per-city palette within the noir
range; scene transitions; whether interrogation and Trial I are full sets or
text-over-frame; sparse music (noir piano/jazz or silence); exact walk speeds.

## 9. Team and lanes (workflow §7)

Lead / integrator / packager / judge (builds nothing; plays the package against
the MUST list and the Hungarian STORY). Lanes: **sets+light**, **hero+camera**
(detective figure, ladder climb, eye-line swap), **interface** (case file,
narration bar, passport, title), **story wiring** (state machine from STORY),
**sound desk**. One writer per file; stubs and switches per set so the game always
starts; interfaces between lanes written before lanes start.

**Blender MCP is available to the seats.** Per the workflow's asset routes: props
(ladder, shelves, desk, fax machine, scales, benches) as scripted Blender meshes —
the filter stack forgives simple geometry; no generated hero; lettering and UI in
code, never generated.

## 10. Fixed play cameras (chosen at Build 1, captured every build)

C1 antikvárium wide (match prototype's office wide) · C2 desk/ladder close ·
C3 ladder-top eye-line · C4 one wide per city diorama · C5 courtroom wide ·
C6 antikvárium 2014 night wide (pairs with C1).

## 11. The clock

- H+0: lead files the author's words, reads the brief back, starts lanes.
- H+2: **Build 1** — gray antikvárium, real keys, title, ladder eye-line proof,
  behind one launcher. Judge plays it.
- H+4: antikvárium dressed to target beside the prototype frame.
- Then a numbered build every 2–3 hours, three lines each (look at / weak / next).
- Freeze for the judge well before handover; never ship at the deadline unjudged.
- **Hard gate before the gift: the author's Hungarian proofread pass.**
- Finish by cutting: cities may fold into fewer dioramas with the author's word;
  **the reconstruction is never cut.**

## Done means

An outside person opens the launcher, plays start to koda in Hungarian, every MUST
is marked "seen" by a judge who built nothing, the dressed frames hold up beside
the NOIR prototype screenshots, and the author has proofread every line before it
goes under the tree.
