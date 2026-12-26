# Story bible — the 4–6 hour game

`brief/STORY/index.html` is the spine: a rough but complete draft. Every sentence
in it appears in the game verbatim (`bun test tests/canon.test.ts`), unless it is
factually or logically broken, in which case the chapter lists the change in
`canonChanges`. Everything here expands around that spine. Do not contradict it.

## Voice

- Hungarian only. Third person, present tense, hard-boiled and dry, like the
  draft: „A nyomozó…”, later „A védő…”. People address each other formally (maga).
- Narration and speech come one short beat at a time: a line is at most about
  180 characters. Split the draft's paragraphs between sentences.
- Correct Hungarian with all accents, „alsó-felső” quotes, en dashes. Write as a
  careful native would; prefer plain sentences over clever idiom you are unsure of.
- The recipient is a retired Pécs detective and defence lawyer, a criminalist by
  training. Procedure and logic must survive their reading. **Hungary has no
  jury**: lay assessors are „ülnökök”, never „esküdtek”.
- Invented people and businesses only (the draft's real shop address stays).
  No claims about real living people.

## Fixed facts

- Murder: Friday 21 April 2006, after closing. Found before dawn Saturday 22nd by
  the cleaner. The phone rings at 04:15.
- Victim: Weisz Gábor, 64, antiquarian, Jókai Antikvárium, Ferencesek utcája 1,
  opening from the small Jókai tér. Courtyard behind, with a back door.
- The book: Verne, _Utazás a Föld körül nyolczvan nap alatt_, first Hungarian
  edition, 1875. It left the shop **Friday morning**, in Márta's hands.
- Weisz's fax to Hotel Windsor, Cairo: Friday 19:42, „Vidd el. Nálad biztonságban
  lesz. Ne írj, ne hívj. Majd én jelentkezem. — G.” (held for her arrival).
- Márta: fortyish, a book restorer who learned the trade from Weisz. Quiet, sad
  eyes. Entered Turkey 21 April (stamp „GIRIŞ — 2006.04.21.”). Went on to Cairo,
  Buenos Aires, Tokyo. She guarded the book; it lies in a Tokyo bank vault.
  (The draft says she left „a day before” the murder; the dates say the same day.
  Write „a gyilkosság előtt”, and log it in `canonChanges`.)
- Ito: Tokyo buyer who paid an advance in yen for the book through a go-between.
- Keller: tall European, calls himself an agent. He is Ito's go-between, kept the
  advance, meant to take the book too. Slept in Pécs 21–22 April at a pension in
  the courtyard block. Stood at the back of Weisz's funeral. Never caught.
- Baráth Tibor, 51: Weisz's partner of thirty years. Quarrelled with him Friday
  afternoon about selling his share. Drank afterwards at a beer hall in Uránváros
  (receipt 21:38), was ashamed, and lied that he was home from eight. A neighbour
  saw him downtown after nine. Gains the whole shop by Weisz's death (see the
  partnership clause below). Convicted autumn 2006.
- The courtyard gate is locked by the block's manager at 22:00, every night.
  The walk from the beer hall to the gate takes 26 minutes: earliest 22:04.
- What happened: Keller crossed the courtyard; Weisz let him in by the back door,
  climbed the ladder to show the empty place; Keller yanked the ladder; Weisz fell
  and struck his temple on the shelf edge. Keller locked the back door with
  Weisz's key and fled at dawn.

## Threads that pay off later (plant them)

- **Green ink.** Keller signs with a fountain pen in green ink, with a crossed
  capital K. Osman's notebook (ch03), the Cairo guest book (ch04), a note to
  Aldana (ch05), Ito's receipt (ch06), and finally the pension register in Pécs
  (ch09). The match is what ties the man in four cities to the courtyard.
- **Matchbook.** Keller lights cigarettes from matches of the „Három Galamb
  Panzió”, the Pécs courtyard pension. Seen in Istanbul (ch03, unexplained),
  understood in Tokyo (ch06), confirmed in Pécs (ch09).
- **Weisz's key.** Missing from the shop's hook on 22 April and never listed
  (ch01 optional detail). It explains the locked back door (ch10).
- **The ladder habit.** Weisz always climbed the ladder to hand a book down, and
  never let a client climb (cleaner, ch01). It explains why he went up with an
  empty shelf (ch10).
- **The lamp.** His reading lamp's flex is too short to reach the top shelf
  (ch01), so someone set it down and switched it off (ch10).

## Evidence ids

Each chapter defines its own in `evidence`. These ids are shared — use exactly
them; add more freely with your chapter id as prefix (`ch03_receipt`).

| id              | chapter | what                                                                                      |
| --------------- | ------- | ----------------------------------------------------------------------------------------- |
| `gap`           | ch01    | the Verne is missing from the top shelf („A Verne-első kiadás (1875) hiányzik a polcról”) |
| `death`         | ch01    | „A halál zárás után állt be; dulakodás a létránál”                                        |
| `ledger`        | ch01    | „Főkönyv: „M. — Isztambul” + japán előleg (Ito)”                                          |
| `backdoor`      | ch01    | courtyard door locked, key missing from its hook                                          |
| `barath_lie`    | ch02    | „Baráth hazudott az estéjéről; motívum: üzletrész”                                        |
| `neighbor`      | ch02    | the neighbour saw Baráth after nine                                                       |
| `sold_other`    | ch03    | „Isztambul: Márta eladott egy MÁSIK Vernét útiköltségre”                                  |
| `entry_stamp`   | ch03    | her entry stamp, 21 April                                                                 |
| `matches`       | ch03    | a tall man's matchbook with three pigeons                                                 |
| `fax`           | ch04    | „Kairó: Weisz faxa — „Vidd el, nálad biztonságban lesz.””                                 |
| `keller_agent`  | ch05    | „Buenos Aires: egy Keller nevű ügynök is a kötetet hajszolja”                             |
| `funeral_photo` | ch05    | the tall man in the bar photo stood at the funeral                                        |
| `green_ink`     | ch05    | Keller's signature specimen                                                               |
| `marta_kept`    | ch06    | Márta's account                                                                           |
| `ito_advance`   | ch06    | Ito's receipt, signed in green                                                            |
| `pension_bill`  | ch06    | Keller, pension, 21–22 April                                                              |
| `receipt`       | ch09    | beer hall slip, 21:38                                                                     |
| `gate`          | ch09    | gate locked at 22:00                                                                      |
| `register`      | ch09    | pension register, green K                                                                 |
| `walk`          | ch10    | 26 minutes on the stopwatch                                                               |
| `sightline`     | ch10    | from the ladder the street door is in plain view                                          |
| `empty_shelf`   | ch10    | the shelf was already empty that night                                                    |

Anomalies (`{ an: … }`, text is in `content/canon.ts`): `a1` in ch03, `a2` in
ch04, `a3` in ch05, `a4` in ch06. Stamps: ISZTAMBUL ch03, KAIRÓ ch04, B. AIRES
ch05, TOKIÓ ch06.

## Shape of a chapter

A chapter is an investigation, not a slideshow. Give the player a place to walk,
two or three threads that can be followed in any order, people with something to
hide and a few things that only reward the curious, then a deduction that needs
what they found, then the draft's closing beat. `objectives` must always tell a
stuck player where to look next. Puzzles are solvable from in-game information
alone; each has three hints in the old chief's voice. After the last hint the
player may have the puzzle done for him: the screen shows the answer and the
puzzle's `solution` text says why.

Time targets assume an attentive first-time player. Reach them with substance
(people, places, contradictions, deductions), never with filler, repetition or
padded walking.

| ch  | where                        | minutes | Hungarian words | puzzles                         |
| --- | ---------------------------- | ------- | --------------- | ------------------------------- |
| 01  | shop, 2006                   | 35      | 3000            | 5                               |
| 02  | police station               | 30      | 2800            | 5                               |
| 03  | Istanbul                     | 33      | 3100            | 6                               |
| 04  | Cairo                        | 36      | 3300            | 7                               |
| 05  | Buenos Aires                 | 33      | 3200            | 6                               |
| 06  | Tokyo                        | 38      | 3900            | 6                               |
| 07  | court 2006                   | 20      | 1800            | 2                               |
| 08  | law office 2014, prison      | 25      | 1900            | 3                               |
| 09  | Pécs 2014: square, beer hall | 40      | 3200            | 8                               |
| 10  | shop at night                | 28      | 2800            | 7 (three are the draft's tests) |
| 11  | court 2014                   | 17      | 1600            | 2                               |
| 12  | office                       | 8       | 700             | 0                               |

## Chapters

### ch01 — The shop (set `shop`, variant `2006`)

Draft scenes `start` (title screen, done by UI), `intro`, `helyszin`. Dawn, wet
cobbles, police lamp. The cleaner, a policeman, the medical examiner; Weisz lies
at the foot of the ladder. The three draft examinations (shelves, body and
ladder, counter and ledger) must all be done before the report. Around them:
Weisz's desk (a lock: his code is the Verne year, found by reading, not guessing),
the day's receipts (order them into the shop's last afternoon), the torn
telegram in the basket, the dust on the shelf, the key hook, the lamp flex.

### ch02 — The partner (sets `pecs_centre`, `station`)

Opens on Széchenyi tér (optional: the coat). Draft scene `tars`. Interrogation of Baráth using `present` (catch the lie with
the neighbour's statement), statements from the neighbour and the cleaner, the
partnership contract, the old chief in the doorway with „cherchez la femme”, and
tracing „M.” to Márta and a flight to Istanbul. Baráth is sympathetic and
infuriating; he lies from shame, not guilt. The player must honestly believe the
case against him is good.

### ch03 — Istanbul (sets `bazaar`, `istanbul_street`)

Draft scene `isztambul`. Kapalı Çarşı, May. Osman (tea ritual, bargaining,
memory), a bookbinder who tells editions apart, a border officer with the entry
record. Puzzles: find Osman's stall (`route`), tell the 1875 first edition from
later printings (`compare`), the confrontation (`present`), the stamp (`clock`).
The receipt, notebook and matches come off Osman's counter in narration. Ends
with `a1`, stamp ISZTAMBUL, on to Cairo.

### ch04 — Cairo (sets `hotel`, `cairo_street`)

Draft scene `kairo`. Heat, a ceiling fan, a fax machine. The receptionist, an old
porter who remembers everything in the wrong order (the detective puts it right
in narration). Puzzles: the guest book, the torn fax cover (`assemble`), the fax
log, the room she had. Ends with `a2`, KAIRÓ, on to Buenos Aires.

### ch05 — Buenos Aires (sets `villa`, `buenos_street`)

Draft scene `buenosaires`. Aldana's library, then his bar corner. Aldana trades
information for proof that the visitor knows Verne (learned from books in the
room, never from outside knowledge). Keller's visit, his green-ink note, the
photograph with the back turned in the mirror (`search`). Ends with `a3`,
B. AIRES, on to Tokyo.

### ch06 — Tokyo (sets `tokyo`, `tokyo_street`)

Draft scene `tokio`. Ito's Marunouchi office with the empty leather case, then a
teahouse behind Shibuya where Márta waits. Earn her trust with what you know.
The Interpol liaison's copies. Ends with `a4`, TOKIÓ, the flight home.

### ch07 — Trial, 2006 (set `court`, variant `2006`)

Draft scene `targyalas1`. The detective testifies and, cruelly, builds the
prosecution's chain himself: the player picks the evidence for quarrel, lie and
motive (`connect`/`present`). Defence is weak. Verdict, champagne, then the night
kitchen (dim corner of the courtroom set or a `move` to `office`): the four
details. „Nyolc évig.”

### ch08 — Another office (set `office`, then `prison`)

Draft scenes `interludium`, `akta`. 2014, the detective is now the defender. Old
colleagues' coldness, a visit to Baráth in prison (eight years older), rereading
the file and finding what was never asked. The draft lines about the four details
must appear (`akta` lists them; the game has them from `content/canon.ts`).
Gets the shop key.

### ch09 — Eight years of dust (sets `square`, `uranvaros`, `beerhall`)

New. Pécs 2014, by day. The square has a new café; the caretaker still locks the
gate at ten and can show the house rules; the Három Galamb pension keeps old
registers in a box; the Uránváros barkeep remembers Baráth and has the slip stub.
Puzzles: green-ink signature match (`compare`), the matchbook, the gate rule, the
2006 crime scene photos that will be needed at night, a route from the beer hall.

### ch10 — The room (set `shop`, variant `2014`; `square`)

Draft scenes `rekon0`–`rekon3`, `igazsag`. **The climax; never cut.** Night,
moonlight, a flashlight. First put the room back as the 2006 photos show it
(ladder to the shelf, lamp beside the chalk, ledger on the counter). Each test
asks before it explains: the draft's conclusion follows the answer. T1: climb
the ladder; the camera takes Weisz's eye-line (`{ view: "ladder_top" }`); the
street door is plainly visible, the courtyard door hidden behind shelves; then the
draft's three-answer quiz. T2: the empty shelf (draft quiz with the fax). T3:
walk out into the courtyard, the gate, the stopwatch from the beer hall (21:38 +
26 minutes against 22:00), then the draft quiz. Wrong answers show the draft's
failure lines and retry. Then three objections from the detective's younger self
(the key, the taxi, an earlier killing), and `igazsag`.

### ch11 — Trial, again (set `court`, variant `2014`)

Draft scene `targyalas2`. The shop rebuilt in the courtroom. The witness says
what he saw and measured, the judge climbs the ladder (`{ view: "ladder_top" }`),
the exhibits follow briefly. The prosecutor asks three questions and the witness
answers each by pointing to a document or a witness (`present`); he does not
argue the case. One assessor's question (`quiz`). Márta brings the book.
FELMENTÉS. Baráth in the corridor.

### ch12 — Koda (sets `office`, `pecs_centre`)

Draft scene `koda`. The parcel from Tokyo, the inscription, the closing lines. The
UI's end card does the strike-through and the dedication. The walk home
crosses Széchenyi tér at Advent.

## Cross-lane spot names

Sets used by more than one lane must provide these. The outdoor sets and their
spot names are in `docs/OUTDOOR.md`.

- `shop` (both variants): `door_street`, `counter`, `ledger`, `ladder`,
  `ladder_foot`, `body`, `lamp`, `shelf_top`, `shelf_low`, `desk`, `keyhook`,
  `basket`, `door_courtyard`, `window`, `cleaner`, `policeman`, `coroner`, `exit`.
  Views: `ladder_top` (the eye-line from the top of the ladder, looking down the
  room). Markers: `streetDoor`, `courtyardDoor` (their own meshes).
  Spawns: `default` (inside the street door), `courtyard` (inside the back door).
- `square`: `shop_door`, `cafe`, `caretaker`, `gate`, `courtyard_door`,
  `pension_door`, `pensioner`, `bench`, `car`, `exit`. Spawns: `default`,
  `courtyard`, `gate`.
- `court` (variants `2006`, `2014`): `judge`, `prosecutor`, `defense`, `witness`,
  `accused`, `assessor`, `gallery`, `evidence_table`, `clerk`, `door`, `exit`;
  2014 adds `ladder`, `shelf`, `marta`. View in 2014: `ladder_top`.
  Spawns: `default`.
- `office`: the prototype's spots exist already; add `desk`, `guest_chair`,
  `parcel`, `file`, `phone_2014`, `exit` as needed (same lane).

## Established by chapters 3–6 (read those files for wording; do not contradict)

- Márta: Istanbul 21–23 April, Cairo 23–25 April, then Buenos Aires, then Tokyo.
  She phoned Argentina on the 24th; Weisz had told her to go to Aldana if stuck.
  She learned of his death from Aldana.
- Keller (tall, a white streak at the left temple): at Weisz's funeral, back row;
  Istanbul 24 April; Cairo 26–27 April; in Buenos Aires on a June evening. Lights
  cigarettes with matches, never a lighter; holds his glass in the left hand.
- Baráth was arrested before June. The prosecutor wanted to indict over the
  summer; the trial is in autumn.
- The Hungarian Verne: 1875, translated by Szász Károly.
- `ch06_letter` (Weisz distrusted Baráth) and `ch06_number` (Márta's phone) are
  evidence later chapters may use. A distrustful letter cuts against the
  defence: the 2014 chapters may have to answer it.
- The old chief says „fiam” and addresses the detective formally (maga).

## Legal and factual rulings (lead; these override anything above and the draft)

From `docs/reference/pecs.md`. Where a draft line changes, the chapter that holds
it exports `canonChanges`.

| where      | ruling                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ch01       | Jókai tér has cream limestone slabs, not cobbles: „A kis Jókai téren még nedves a sárgás kőburkolat az éjszakai esőtől.”                                                                                                                                                                                                                                                                                                                  |
| ch01, ch10 | Keller locked the courtyard door from outside: „…kulcsra zárva — a kulcs nincs a zárban.”; in ch10 drop „belülről”.                                                                                                                                                                                                                                                                                                                       |
| ch02       | Police cannot arrest: „Őrizetbe véve: Baráth Tibor.”, then a judge orders előzetes letartóztatás. The neighbour saw him „pár perccel kilenc után”.                                                                                                                                                                                                                                                                                        |
| ch03       | Turkish spelling „GİRİŞ”.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ch07       | „ülnökök”, one judge and two of them; Baranya Megyei Bíróság; „A Magyar Köztársaság nevében”; no gavel; sentence **12 years** („nyolc év” later is time served). The foreign papers (fax, call log, pension bill) were filed in 2006 and set aside as unauthenticated — the detective did not sit on them.                                                                                                                                |
| ch08       | „Perújítási indítvány.” „Keller azóta sincs meg”. Baráth serves in a börtön elsewhere, not the Pécs remand house. **The védő problem:** someone who investigated a case or testified in it cannot formally be its defence counsel (Be. 45. §). Keep the draft's lines, and add one short beat: a young colleague signs the motion as védő of record; the work, and the reconstruction, are his, and the court will hear him as a witness. |
| ch09       | Beer hall on Uránváros's eastern edge; 26 minutes is the fastest walk. The barkeep saw him leave his last forint and set off on foot (no taxi, no bus). Smoky in 2006, smoke-free in 2014.                                                                                                                                                                                                                                                |
| ch09, ch10 | „Kapukulcsot csak a lakók kaptak. Baráthnak sosem volt.”                                                                                                                                                                                                                                                                                                                                                                                  |
| ch10       | Time of death has a floor: Keller's call (`ch06_call`, 22:12) shows the meeting had not yet happened — after the gate closed. Use it to answer „Baráth came earlier”. The legal name of the reconstruction is bizonyítási kísérlet; a lawyer's night visit is only grounds for a motion.                                                                                                                                                  |
| ch11       | The motion goes through the prosecutor, the Pécsi Ítélőtábla orders the retrial, the Pécsi Törvényszék hears it. The prosecutor does not drop the charge (that ends in termination): „…a második tárgyalási napon maga indítványozza a felmentést.” The court annuls the old judgment and acquits. „Magyarország nevében”; no gavel. The demonstration in the courtroom is a bizonyítási kísérlet ordered on the defence's motion.        |
| everywhere | The shop is a real business with a living owner: Weisz stays wholly invented; never echo the real owner. No Jókai statue on the square.                                                                                                                                                                                                                                                                                                   |

## Facts added by the story fix pass (they bind like the rulings above)

- **The street door.** Sipos Ferenc's flat faces the shop. Weisz pulled the
  shutter down at six; Sipos sat at his open window until after midnight and
  heard neither shutter nor bell. Nobody used the street door. Given in ch09 at
  the café (`ch09_quiet`, required), used in ch10 and ch11.
- **The courtyard key.** An untagged, worn brass key was left in the drawer of
  the courtyard room. The pensioner kept it with lost property (`ch09_key`) and
  sealed it in 2014. Nobody knows what it opens until the court locksmith tries it
  in the removed lock in ch11: before that it is not evidence of anything, and no
  line or puzzle may treat it as Weisz's key. The reconstruction carries the proof.
- **Beer-hall timing.** 21:03 past the shop, then the bus out; off the bus
  shortly after 21:15; three shots and two beers; paid 21:38. He had spent his
  last forint by then, so the way back was on foot (26 minutes). The barkeep had
  never seen him before and took the name from his identity card for the tab;
  „Gábor kifizeti” is what Baráth said.
- **Why Keller was not questioned.** Police were at the shop front from about
  04:00, the gate opened at 06:00 and he left then; residents were questioned from
  07:00.
- **Márta, April to June.** She telephoned Aldana from Cairo, was told he was in
  Europe until June, and waited in a pension without Hungarian papers, as Weisz
  asked. She added an outer layer of paper to the parcel in Cairo and never
  opened it.
- **Weisz on Friday.** He walked Márta to the corner in the rain (the wet coat).
  „péntek este” in the ledger is the go-between's appointment; he noted the yen
  and Ito's name so there would be a record of who was sending for the book.
- **Funeral** 5 May 2006. **Forensics** (read in ch08): the temple wound matches
  the low shelf's edge; no minute of death; one smeared, unidentifiable mark on
  the lamp switch, and none of Baráth's prints on the lamp.
- **The box in Cairo** opens with KISLANY, Weisz's name for Márta.
- **Climax.** The third test is followed by a puzzle in which the player weighs
  what is proven about the guest (`ch10_p3`).

## Facts added by the puzzle pass (they bind like the rulings above)

- **Buses, Friday 21 April 2006.** Out: 21:08 from the church, 21:19 in
  Uránváros. Back from the stop opposite the beer hall: 21:31, then not before
  22:01; 11 minutes' ride and 3 on foot to the gate. So after paying at 21:38 the
  walk (22:04) was the fastest way there is (`ch10_timetable`). The defence
  lawyer brings the 2006 timetable from the transport company's archive.
- **Márta on Friday.** Entry stamp 16:50 Pécs time; with the flight, check-in and
  the journey to Ferihegy she left Pécs by 11:05 (ch03).
- **What a signature can carry.** The five green K's say where their writer was
  and what he did there, never that he was inside the shop (ch09). Until the
  expert and the locksmith report, neither the hand nor the key is proven (ch10).
- **A witness testifies to facts.** In 2006 the detective is asked what happened,
  where Baráth was and what he stood to gain; the inferences are the court's.
  His original letter from Márta is the one paper from abroad the court uses.
- **The judge on the ladder** (ch11) leaves the bench, stands at the ladder's
  foot, climbs it and comes down (flags `ch11_judge_down`, `_up`, `_off`).
- **The guesthouse in 2006.** Before the trial the sergeant asked; the pensioner
  said no foreigner had slept there, and he copied the register page anyway. In
  August the only paper is the bill in Keller's accounts.
- **The judgment's reasons.** Profit motive is dropped because nothing shows he
  killed for gain; the court infers that he went back to continue the quarrel.
- **The letter.** Márta hands over the pieces in Tokyo against a written receipt.
- **The shutter** is vouched for until after midnight only, when Sipos left the
  window. **After ten** the caretaker asked the whole house: nobody let anyone in.
- **Foreign papers in ch11.** A certified copy of the hotel's fax and its machine
  log, the Turkish border record, the face expert, and the handwriting expert,
  whose samples include the Cairo register.
- **Procedure in February 2014.** No court is seised yet: the motion goes to the
  prosecutor, who does the seizing.
- **The book afterwards.** The court releases it to Márta for safekeeping;
  Weisz's heir, a niece, then gives it to her in writing.
- **The detective in ch11** is a witness, not counsel; his name plate is „Ügyvéd”.

## Facts added by the tightening pass (they bind like the rulings above)

- **The partnership clause.** In April 2006 the 1997. évi CXLIV. törvény applied:
  a share in a Kft passes to the heir unless the agreement excludes it, and then
  the agreement must provide for redemption (§139). So the 1991 agreement keeps
  the heir out and the survivor buys the share from him. Baráth's gain is the
  whole shop with nobody to refuse a sale, not a free half. The draft's „ő
  örökli az üzletrészt” stays as police shorthand, corrected in the next line.
  No line states a price.
- **Cut puzzles** (ids in `core/save.ts`, so that old saves carry on): the counter
  search and the two-day ordering in Istanbul, the porter's ordering in Cairo,
  the eight cards in Buenos Aires, the quiz on the Tokyo call, the first
  objection in the shop at night, the ordering before the court.
- **Quizzes.** The right answer must not be the one that stands out by length
  (`tests/story.test.ts`).

## Facts added with the outdoor places (they bind like the rulings above)

- **Pécs, 22 April (ch02).** Friday's rain began after nine and stopped before
  eleven; then dry until a drizzle at about two at night. The flower seller saw
  Weisz at the Ferencesek corner with a woman in a brown coat, holding the
  umbrella on her side. She saw no face and **no parcel**: the book leaving the
  shop is not known before ch04, so no line may hint at it earlier. The cab rank
  (19:00–06:00) had no fare from the Ferencesek side and no middle-aged man to
  Uránváros. Baráth buys her one carnation each Saturday for his late wife.
- **Istanbul (ch03).** The Eminönü simit seller's testimony (required) is about
  Monday the 24th: a tall man, not young, winter coat, a match that broke. The
  ferry board shows Márta could not have reached the bazaar before Saturday.
- **Cairo (ch04, optional).** The tall man knew only the city: at a kiosk
  telephone by the Windsor he rang hotels in alphabetical order, and the seventh
  was the Windsor. He knew she had gone before he walked in. He did not learn of
  the Spanish lesson.
- **Buenos Aires (ch05).** Márta sat for weeks on the bench opposite Aldana's
  house, went in one afternoon, came out wiping her eyes and left a white
  carnation by the cemetery columns. The newsagent saw the tall man watch the
  gate two evenings in June. „Husband”, „gun”, „money” and „lover” are the
  witnesses' guesses; the player picks the explanation that fits what was seen.
- **Tokyo (ch06, optional).** In Shibuya the tall man asked for a woman
  bookbinder (leaving a number with the green K), waited in the booth facing the
  paper shop (matches in the police lost-property book) and learnt that she was
  due on Friday for one sheet. He had not found where she slept.
- **Uránváros.** Baráth lived there (stairwell 12). In 2006 the detective lived
  a few blocks away and went to Baráth's only once, with a search warrant. The
  old man on the bench repeats rumour and is not summoned; the 2006 timetable is
  asked of the transport company's archive.

## Facts added by the line edit (they bind like the rulings above)

- **February 2014 on Jókai tér.** The rock fountain is drained for the winter. The
  beer hall scene is at half past four (its clock says 16:40), so the sun can set
  on the square afterwards.
- **Weisz's heir.** The niece is mentioned in ch02 (Baráth: „egy unokahúga van, azt
  se látta húsz éve”) and inherits in ch12.
- **Keller after the murder** rang Ito two days later, from Istanbul.
- **The handwriting expert** says the samples come from one hand, and that in Pécs
  the same hand wrote out the name Keller.
- **What Baráth told the police in 2006:** first that he was at home, then that he
  went for a walk, and only at the trial the beer hall.

## Facts added by the reference pass (they bind like the rulings above)

- **The court.** Both trials are in the large courtroom of the county court at
  Rákóczi út 34 (the 2004–05 extension), not on Széchenyi tér. The public and the
  accused sit on chairs; the accused sits right behind the oak rail and holds it
  at the verdict. Witnesses stand where the rail steps forward.
- **Uránváros.** The tower has seventeen storeys. The coloured glass flat
  "37 m²" has stood on the square since 2011.
- **The prison's visiting room** is one U-shaped counter without a glass wall.
- **Cairo.** The hotel is on the open, eastern part of Alfi Bey street; the taxi
  stops at the corner because no cars are let further in that day.
- **Istanbul.** The bookbinder works next door to Osman.
- **Buenos Aires.** The wrought-iron door is the inner door of Aldana's hall.
  Aldana's velvet jacket is dark red.
- **Tokyo.** Keller's invoices lie on the low table of the reception set; Sato has
  no desk in the president's room.
