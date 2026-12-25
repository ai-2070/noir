/**
 * ch11 — Trial, again. Pécsi Törvényszék, autumn 2014. The retrial.
 *
 * The prosecutor forwarded the motion, the Pécsi Ítélőtábla ordered the retrial,
 * a new bench hears it (one judge, two lay assessors). The detective is a
 * witness; a young colleague sits as védő. The shop is rebuilt in the courtroom
 * (bizonyítási kísérlet), the witness says what he saw, the prosecutor's
 * questions are answered by pointing to the file, the judge climbs the ladder and Márta
 * brings the book. The prosecutor himself moves for acquittal on the second day.
 */
import type { Chapter, Cond, Step } from "../core/types";

export const canonChanges = [
  {
    was: "A vád képviselője a második tárgyalási napon ejti a vádat.",
    now: "Az ügyész a második tárgyalási napon a perbeszédében maga indítványozza a felmentést.",
    why: "A vád elejtése az eljárás megszüntetéséhez vezetne, nem felmentő ítélethez. Felmentés akkor lehet, ha az ügyész a perbeszédében ezt indítványozza, és a bíróság ítél.",
  },
];

const flag = (f: string): Cond => ({ flag: f });
const no = (f: string): Cond => ({ not: { flag: f } });
/** Between two beats of the story. */
const during = (from: string, until: string): Cond => ({ all: [flag(from), no(until)] });

/** Each rebuilt piece checks whether it was the last one. */
const builtCheck: Step = {
  if: { all: [flag("ch11_ladder"), flag("ch11_shelf"), flag("ch11_chalk")] },
  then: [{ goto: "built" }],
};

export const ch11: Chapter = {
  id: "ch11",
  title: "A tárgyalás — másodszor",
  dateline: "Pécsi Törvényszék, 2014 ősze",
  set: "court",
  variant: "2014",
  player: "defender",

  intro: [
    "Februárban az indítvány az ügyészségre kerül. Az ügyész a véleményével együtt a Pécsi Ítélőtáblához küldi.",
    "Júniusban a tábla elrendeli a perújítást. Ősszel a Pécsi Törvényszék tárgyalja az ügyet.",
    "Új tanács: egy bíró és két ülnök. Aki 2006-ban ítélt, ebben az ügyben nem ülhet újra.",
    "A vádlottak padján Baráth, ugyanabban a zöld zakóban, mint 2006-ban. Ma két számmal nagy rá.",
    "A védői asztalnál Kelemen doktornő ül. A hajdani nyomozó ma tanú: a folyosón vár, amíg szólítják.",
    "A folyosó padján Márta ül. A térdén barna papírba csomagolt valami. Nem néz rá, de mindkét keze rajta van.",
    { sfx: "door" },
    "A jegyzőkönyvvezető kihajol az ajtón, és a nevét szólítja. Nyolc éve ugyanebben a házban a vád tanúja volt.",
    { say: "Tanú, mondja meg a nevét, a foglalkozását, és hogy milyen kapcsolatban áll az üggyel.", who: "judge" },
    { say: "Ügyvéd vagyok. 2006-ban én vezettem a nyomozást ebben az ügyben.", who: "defender" },
    { say: "Érdeke fűződik az ügy kimeneteléhez?", who: "judge" },
    {
      say: "Igen. Az első ítélet az én nyomozásomra épült. Ha téves, akkor én tévedtem először.",
      who: "defender",
    },
    "A bíró sokáig nézi a szemüvege fölött. Aztán diktál a jegyzőkönyvbe.",
    { say: "Figyelmeztetem, hogy a hamis tanúzást a törvény bünteti. Megértette?", who: "judge" },
    { say: "Megértettem.", who: "defender" },
    "A tanács a védelem indítványára bizonyítási kísérletet rendelt el. A bolt szűk a tanácsnak, ezért a teremben állítják fel, a 2006-os fotók szerint.",
    "A védő nem beszédet tart.",
    "Tanúként nem is tarthatna.",
    "Felépítteti a termben a boltot.",
    { flag: "ch11_start" },
  ],

  hotspots: [
    // --------------------------------------------------------- the shop, rebuilt
    {
      id: "ch11.ladder",
      set: "court",
      at: "ladder",
      label: "A létra",
      when: during("ch11_start", "ch11_ladder"),
      steps: [
        "Ugyanaz a létra. A boltból hozták át, lepecsételve. Az ötödik fok most is reccsen.",
        "A teremőr felállította, de egy tenyérrel odébb, mint a fotón. Egy tenyér, és már más a látószög.",
        "A lábát a boltban lemért négy porfolt szerint igazítják helyre. A teremőr mérőszalaggal méri, a jegyzőkönyvvezető írja.",
        { flag: "ch11_ladder" },
        builtCheck,
      ],
    },
    {
      id: "ch11.shelf",
      set: "court",
      at: "shelf",
      label: "A polcsor",
      when: during("ch11_start", "ch11_shelf"),
      steps: [
        "Két magas polcsor, ahogy a hátsó ajtó előtt álltak. A könyvek helyén most kartondobozok, a magasságuk centire egyezik.",
        "A legfelső polcon egyetlen hely marad üresen. Pontosan akkora, mint az 1875-ös kötet.",
        { flag: "ch11_shelf" },
        builtCheck,
      ],
    },
    {
      id: "ch11.chalk",
      set: "court",
      at: "evidence_table",
      label: "Kréta és fotók",
      when: during("ch11_start", "ch11_chalk"),
      steps: [
        "A tárgyi bizonyítékok asztalán a 2006-os helyszíni fotók, sorban, a helyszínelő számozásával.",
        "A krétavonalakat tegnap este húzták meg.",
        { say: "Elnök úr, két vonal rossz helyen van. Megengedi, hogy kijavítsam?", who: "defender" },
        { say: "Tegye meg. A jegyzőkönyv rögzíti.", who: "judge" },
        "Az ügyvéd letérdel, és kijavítja a két vonalat: az utcai ajtó befelé nyílik, fölötte a csengő.",
        "A hátsó ajtó zsanérja a polc felőli oldalon van. Nyitva maga is takar egy sarkot.",
        { sfx: "tick" },
        "Aztán a lámpa, a test helye. Nyolc éve ezt más rajzolta meg. Ő csak aláírta.",
        { flag: "ch11_chalk" },
        builtCheck,
      ],
    },

    // ------------------------------------------------------ the reconstruction
    {
      id: "ch11.witness",
      set: "court",
      at: "witness",
      label: "A tanúk helye",
      when: during("ch11_built", "ch11_ordered"),
      steps: [
        { say: "Kérem, mondja el, mit látott és mit mért. Sorban.", who: "judge" },
        {
          say: "Először a hely: a létra, a két ajtó, az üres polc. Aztán az idő: a kapu zárása és az út a sörözőtől.",
          who: "defender",
        },
        "Kelemen doktornő egyenként teszi a bírói asztalra a mellékleteket. A számozásuk a tanú mondatait követi.",
        {
          say: "A 2006-os jegyzőkönyvben van egy sor: az udvari ajtó kulcsa nincs meg. Miért nem kereste?",
          who: "judge",
        },
        "Ezt a kérdést várta. Nyolc éve senki nem tette fel neki.",
        {
          say: "Mert nem kellett a történetemhez. A társnak utcai kulcsa volt, hátsó ajtó nem kellett hozzá.",
          who: "defender",
        },
        { say: "Amit ma hozzá tudok tenni: a zár kívülről is zárható, és a kulcs nem volt meg.", who: "defender" },
        "A bíró lassan diktálja a jegyzőkönyvbe. Baráth felemeli a fejét, és először néz egyenesen a tanúra.",
        { flag: "ch11_ordered" },
      ],
    },
    {
      id: "ch11.climb",
      set: "court",
      at: "ladder",
      label: "A bíró és a létra",
      when: during("ch11_ordered", "ch11_climbed"),
      steps: [
        "Kelemen doktornő feláll. „A védelem indítványozza, hogy a tanács elnöke maga győződjön meg a látószögről.”",
        // the bench empties and the judge walks out onto the shop floor
        { flag: "ch11_judge_down" },
        { sfx: "footstep" },
        "Az elnök lejön a pulpitusról, átvág a krétavonalakon, és megáll a létra lábánál.",
        "A bírót meghívja a létra tetejére — a bíró, némi habozás után, felmászik, és lenéz az utcai ajtóra.",
        { sfx: "footstep" },
        "A teremőr mindkét kezével fogja a létrát. A bíró a talárt a térde fölé húzza. Az ötödik fok megreccsen.",
        // he is up the ladder: what the screen shows next is what he sees
        { flag: "ch11_judge_up" },
        { view: "ladder_top" },
        "Hosszan néz.",
        "A teremben csend.",
        { say: "Innen az utcai ajtót látom. A csengőt is.", who: "judge" },
        { say: "Azt a sarkot ott hátul, a polcok mögött, nem.", who: "judge" },
        { view: null },
        { flag: "ch11_judge_off" },
        { sfx: "footstep" },
        "A bíró lemászik. A talárja ujján porcsík, és nem söpri le.",
        { say: "Jegyzőkönyvbe: a tanács elnöke a látószöget maga ellenőrizte.", who: "judge" },
        { flag: "ch11_climbed" },
      ],
    },
    {
      id: "ch11.exhibits",
      set: "court",
      at: "evidence_table",
      label: "Az idő bizonyítékai",
      when: during("ch11_climbed", "ch11_exhibits"),
      steps: [
        "Aztán a stopper.",
        { sfx: "stopwatch" },
        "Huszonhat perc a sörözőtől az udvari kapuig. A teremőr maga is végigment rajta, és huszonhetet mért.",
        "A blokk.",
        { say: "Az utolsó forintját a pulton hagyta. Buszra se maradt neki. Gyalog indult, láttam.", who: "barkeep" },
        "A kapuzárás.",
        {
          say: "„22.00: kapu zárva. W. úr az udvari ajtajában, jó éjt köszön.” Aznap este írtam. Baráth úrnak kapukulcsa sosem volt, a kapun pedig csengő sincs.",
          who: "caretaker",
        },
        "A panzió alaprajza.",
        "A vendégszoba ajtaja az udvarra nyílik. A szoba fiókjában talált kulcsot a zárszakértő a tanács előtt próbálja ki: a hátsó ajtót zárja és nyitja.",
        "A kairói fax.",
        { sfx: "paper" },
        "A megismételt jogsegélykérelmekre végre jött válasz: a szállodai faxnapló, a török határadat és a japán hívásnapló.",
        "Péntek, 19:42: „Vidd el. Nálad biztonságban lesz.” Két és fél órával később Keller Tokióba telefonál: „Ma éjjel meglesz.”",
        "Az írásszakértő szerint a két vendégkönyv, a tokiói elismervény és a Buenos Aires-i levél aláírása egy kéztől való. Zöld tinta, ferde vonás.",
        "Az arcképszakértő szerint a temetési fotó hátsó sorában Keller áll. És előkerül egy 2006-os bűnjeltasak: törött gyufaszál a hátsó küszöbről. Weisz nem dohányzott.",
        { ev: "ch11_expert" },
        { ev: "ch11_experiment" },
        "Az ügyész végig jegyzetel. Aztán leteszi a tollat, és feláll.",
        { flag: "ch11_exhibits" },
      ],
    },

    // ------------------------------------------------------------ the objections
    {
      id: "ch11.objections",
      set: "court",
      at: "prosecutor",
      label: "Az ügyész",
      when: during("ch11_exhibits", "ch11_answered"),
      steps: [
        {
          say: "Mielőtt bármit mondanék: nekem is az a dolgom, hogy ne ítéljenek el ártatlant. Ezért kérdezek.",
          who: "prosecutor",
        },
        { puzzle: "ch11_questions" },
        { say: "Még egy kérdés, ez már nem az iratokról. Mikor kételkedett először?", who: "prosecutor" },
        { say: "Az ítélet napján, éjjel, a konyhaasztalnál. Négy apróság nem fért a képbe.", who: "defender" },
        { say: "És mit kezdett velük?", who: "prosecutor" },
        {
          say: "Semmit. A papírok már bent voltak az aktában, mellőzve. Letettem az aktát. Nyolc évre.",
          who: "defender",
        },
        "A teremben senki nem mozdul. Ezt nem kellett volna mondania, és ezt nem lehetett kihagyni.",
        { say: "Köszönöm. Több kérdésem nincs.", who: "prosecutor" },
        "Az ügyész leül, és sokáig nézi a saját jegyzeteit. Aztán az egészet áthúzza egyetlen vonallal.",
        { flag: "ch11_answered" },
      ],
    },
    {
      id: "ch11.juror",
      set: "court",
      at: "assessor",
      label: "Az ülnök kérdése",
      when: during("ch11_answered", "ch11_juror"),
      steps: [
        "Az egyik ülnök, ősz hajú asszony, harminc évig könyvtáros volt. Eddig egyszer sem szólt. Most jelentkezik.",
        {
          say: "Egy dolgot nem értek. A sértett hátul beengedett valakit. Miért nem lehetett az a társa? Őt ismerte.",
          who: "juror",
        },
        { puzzle: "ch11_backdoor" },
        "Az asszony bólint, felír egy szót, és kétszer aláhúzza.",
        { say: "Köszönöm. Szólítsák a következő tanút: Márta asszonyt.", who: "judge" },
        { sfx: "door" },
        { flag: "ch11_juror" },
        { flag: "ch11_marta_in" },
      ],
    },

    // ---------------------------------------------------------------- the book
    {
      id: "ch11.marta",
      set: "court",
      at: "marta",
      label: "Márta",
      when: during("ch11_marta_in", "ch11_book"),
      steps: [
        "A tokiói trezorból hazatért, érintetlen kötet — Márta hozza be, két kézzel, úgy, ahogy nyolc éve őrzi.",
        "Az asztalra teszi a barna csomagot. A papírt maga bontja ki, lassan, ahogy restaurátor bont.",
        "Vörös vászonkötés, aranyozott cím. Utazás a Föld körül nyolczvan nap alatt. 1875.",
        { say: "Honnan van ez a könyv?", who: "judge" },
        { say: "Gábor adta a kezembe, a boltban, péntek reggel. „Vidd el” – ezt mondta.", who: "marta" },
        { say: "Azt mondta, a tokiói úr embere már kétszer járt nála.", who: "marta" },
        { say: "Aznap már repültem. A faxát Kairóban kaptam meg, a szállodában.", who: "marta" },
        { say: "Miért nem jelentkezett 2006-ban?", who: "prosecutor" },
        "Márta sokáig a könyvet nézi, nem az ügyészt.",
        {
          say: "Mert azt kérte, ne írjak, ne hívjak. Mire megtudtam, hogy meghalt, ez volt az utolsó kérése. Nem mertem megszegni.",
          who: "marta",
        },
        { say: "Nyolc éve megmondtam: ha a bíróság kéri, a kezébe adom. Akkor nem kérte senki. Tessék.", who: "marta" },
        "A bíró a könyvet nem veszi el rögtön. Előbb a talárjába törli a tenyerét.",
        "Ahogy a bíró fellapozza, az előzéklap mögül bolti cédula csúszik elő, apró, dőlt betűkkel: „Márta őrzi. 2006. IV. 21.”",
        "Márta a szájához emeli a kezét. Ezt ő sem látta: a csomagot nyolc éve nem bontotta ki.",
        { ev: "ch11_book" },
        { flag: "ch11_book" },
        { goto: "second_day" },
      ],
    },

    // ------------------------------------------------------------- the corridor
    {
      id: "ch11.corridor",
      set: "court",
      at: "door",
      label: "A folyosóra",
      when: during("ch11_verdict", "ch11_done"),
      steps: [
        { sfx: "door" },
        "A folyosón Baráth megáll a védő előtt.",
        "Sokáig nem szól.",
        "A kezében a börtönből hozott vászonszatyor: benne a szemüvege tokja és egy könyvtári könyv, amit elfelejtett leadni.",
        "Aztán csak ennyit:",
        { say: "Maga tartóztatott le.", who: "barath" },
        { say: "És maga hozott ki.", who: "barath" },
        {
          say: "Nem tudom, melyikért vagyok hálásabb — de azt tudom, hogy mindkettőt ugyanaz az ember csinálta: aki nem tudott aludni az aktától.",
          who: "barath",
        },
        "Az ügyvéd nem felel. Nincs rá jó mondata, és rosszat most nem akar mondani.",
        "Baráth bólint, és elindul a lépcső felé. Az alján egy harminc körüli férfi áll, a karján egy régi télikabát.",
        "Abban a kabátban volt a blokk. Baráth a második fokon megáll, a korlátba kapaszkodik. Aztán lemegy a fiához.",
        { flag: "ch11_done" },
        { end: true },
      ],
    },

    // --------------------------------------------------------- the courtroom
    {
      id: "ch11.kelemen",
      set: "court",
      at: "defense",
      label: "Kelemen doktornő",
      steps: [
        {
          if: flag("ch11_verdict"),
          then: ["„A kártalanításról majd holnap” – súgja. Baráth meg sem hallja."],
          else: [
            {
              if: flag("ch11_exhibits"),
              then: [
                "Tanúval a teremben nem tanácskozik. A folyosón még azt kérte: „Ne magyarázkodjon. Feleljen a kérdésre, egy mondattal. Aztán várjon.”",
              ],
              else: [
                "Nem fordul felé. A tárgyalás előtt, a folyosón még azt mondta: „Csak azt mondja, amit látott és mért. A következtetés a tanácsé.”",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "ch11.accused",
      set: "court",
      at: "accused",
      label: "A vádlott padja",
      when: during("ch11_built", "ch11_verdict"),
      steps: [
        "Baráth nem néz a felépített boltra. Aztán mégis odanéz, a polcra, ahol az üres hely van.",
        { say: "Gábor oda mindig maga ment föl. Engem sem engedett.", who: "barath" },
      ],
    },
    {
      id: "ch11.gallery",
      set: "court",
      at: "gallery",
      label: "A hallgatóság",
      steps: [
        "A hátsó sorban az öreg főnök ül, kalapja a térdén. Kétszer köhög, hogy észrevegyék.",
        { say: "Ne nézzen rám, fiam. Nem maga miatt jöttem. A méhek megvannak nélkülem.", who: "chief" },
      ],
    },
    {
      id: "ch11.clerk",
      set: "court",
      at: "clerk",
      label: "A jegyzőkönyvvezető",
      steps: [
        "A jegyzőkönyvvezető gyorsan gépel. A képernyőn egy idézet az ügyvéd saját 2006-os jelentéséből, dőlt betűvel.",
        "„A vádlott a kérdéses időben a helyszínen tartózkodhatott.” Akkor azt hitte, ez óvatos mondat.",
      ],
    },
  ],

  actors: [
    {
      who: "judge",
      set: "court",
      at: "judge",
      pose: "sit",
      when: { any: [no("ch11_judge_down"), flag("ch11_climbed")] },
    },
    // three rungs up, while the view from the top is on screen
    {
      who: "judge",
      set: "court",
      at: "ladder_rung",
      pose: "climb",
      when: { all: [flag("ch11_judge_up"), no("ch11_judge_off")] },
    },
    // at the foot of the ladder, before he goes up and after he comes down
    {
      who: "judge",
      set: "court",
      at: "shelf",
      pose: "stand",
      when: {
        all: [flag("ch11_judge_down"), no("ch11_climbed"), { any: [no("ch11_judge_up"), flag("ch11_judge_off")] }],
      },
    },
    { who: "juror", set: "court", at: "assessor", pose: "sit" },
    { who: "juror", set: "court", at: "assessor2", pose: "sit" },
    { who: "guard", set: "court", at: "guard", pose: "stand", when: no("ch11_verdict") },
    { who: "prosecutor", set: "court", at: "prosecutor", pose: "sit" },
    { who: "lawyer", set: "court", at: "defense", pose: "sit" },
    { who: "chief", set: "court", at: "gallery", pose: "sit" },
    { who: "barath", set: "court", at: "accused", pose: "sit", when: no("ch11_verdict") },
    { who: "barath", set: "court", at: "door", pose: "stand", when: flag("ch11_verdict") },
    { who: "marta", set: "court", at: "marta", pose: "stand", when: flag("ch11_marta_in") },
  ],

  scripts: {
    built: [
      "A teremőr hátralép. A terem közepén ott a bolt: létra, polcsor, két ajtó helye, a földön fehér vonalak.",
      "Az ajtók szöge, kréta a padlón.",
      "Baráth előrehajol a padon. Nyolc éve látta utoljára.",
      { flag: "ch11_built" },
    ],
    second_day: [
      { card: { title: "A második tárgyalási nap" } },
      "Reggel kilenc. Az ablakon át ferde, őszi fény esik a felépített boltra. A krétát éjjel senki nem törölte le.",
      { say: "A bizonyítást befejezettnek nyilvánítom. A perbeszédek következnek.", who: "judge" },
      "Az ügyész a második tárgyalási napon a perbeszédében maga indítványozza a felmentést.",
      {
        say: "A bizonyítékok szerint a bűncselekményt nem a vádlott követte el. Indítványozom, hogy a Tisztelt Törvényszék mentse fel.",
        who: "prosecutor",
      },
      "Kelemen doktornő védőbeszéde három mondat. A harmadik: „Nincs mit hozzátennem.”",
      { say: "Vádlott, öné az utolsó szó.", who: "judge" },
      "Baráth elsőre nem tud felállni. Másodszorra sikerül.",
      {
        say: "Nyolc évig mondtam, hogy nem én voltam. Most nem mondom. Most a szoba mondta el helyettem.",
        who: "barath",
      },
      { card: { title: "Magyarország nevében" } },
      {
        say: "A törvényszék a Baranya Megyei Bíróságnak az ítélőtábla által helybenhagyott ítéletét hatályon kívül helyezi.",
        who: "judge",
      },
      {
        say: "Baráth Tibort az ellene emberölés bűntette miatt emelt vád alól felmenti, és elrendeli a szabadon bocsátását.",
        who: "judge",
      },
      { sfx: "acquittal" },
      "Az ítélet: FELMENTÉS.",
      "Az ügyész tudomásul veszi. A vádlott és a védő is. Az ítélet jogerős.",
      "Baráth Tibor szabad.",
      "Az ügyészség a panzió egykori vendége ellen új nyomozást rendelt el.",
      "Keller ellen nemzetközi elfogatóparancs van érvényben.",
      "A terem lassan ürül. Baráth a könyvet nézi a bírói asztalon, aztán Mártához hajol.",
      {
        say: "Gábor rád bízta. Döntsd el te, kié legyen. Nekem elég, ha nem teszik pénzzé.",
        who: "barath",
      },
      { flag: "ch11_verdict" },
    ],
  },

  evidence: {
    ch11_experiment: {
      name: "Bizonyítási kísérlet jegyzőkönyve",
      text: "A tanács elnöke a létra tetejéről maga látta: az utcai ajtó és a csengő szemben, a hátsó ajtó a polcok takarásában.",
    },
    ch11_expert: {
      name: "Írásszakértői vélemény",
      text: "A pécsi és a kairói vendégkönyv, a tokiói elismervény és a Buenos Aires-i levél aláírása ugyanattól a kéztől származik: Kellerétől.",
    },
    ch11_book: {
      name: "Az 1875-ös kötet",
      text: "Weisz péntek reggel adta át Mártának; benne cédula: „Márta őrzi. 2006. IV. 21.” A gyilkosság éjjelén nem volt a boltban.",
    },
  },

  puzzles: {
    ch11_questions: {
      kind: "present",
      title: "Az ügyész kérdései",
      intro: "Körönként egy kérdés téves feltevésre épül. Jelölje meg, és mutasson arra az iratra, amely felel rá.",
      speaker: "prosecutor",
      rounds: [
        {
          statements: [
            "A vádlottnak volt kulcsa a bolt utcai ajtajához, ugye?",
            "A sértett hatkor lehúzta a bolt redőnyét, nemde?",
            "Ugye senki sem hallhatta, ha a vádlott este tízkor fölhúzza?",
          ],
          lie: 2,
          evidence: ["ch09_quiet"],
          broken:
            "A tanú: „Sipos Ferenc vallomása. Éjfél utánig a nyitott ablaknál ült, és se redőnyt, se csengőt nem hallott.”",
          fail: "„Ez nem mondja meg, hallotta-e valaki a redőnyt, tanú úr. Ki lakik szemben?”",
        },
        {
          statements: [
            "A sértett április 8-án levelet írt Márta asszonynak, igaz?",
            "A levél szerint a vádlott akkor bármit eladott volna, nemde?",
            "Vagyis a sértett ebben a levélben a vádlottól féltette az életét?",
          ],
          lie: 2,
          evidence: ["ch06_letter"],
          broken:
            "A tanú: „Kérem, olvassák fel. Aki miatt aggódik, a tokiói úr embere. Tiborról annyit ír, hogy bármit eladna.”",
          fail: "„Én a levélről kérdeztem, tanú úr. Mi áll benne?”",
        },
        {
          statements: [
            "A panzióban április 21-én egy Keller nevű vendég aludt, ugye?",
            "A sértett temetésén egy magas férfi állt a hátsó sorban, igaz?",
            "Ennek a vendégnek pedig semmi köze nem volt a kötethez, nemde?",
          ],
          lie: 2,
          evidence: ["ch06_call", "ito_advance", "ch11_expert", "ch06_case"],
          broken:
            "A tanú: „A tokiói iratok. Előleget vett fel a kötetre, ő vitte ki a tok méreteit, és aznap este azt ígérte: meglesz.”",
          fail: "„És ez hogyan köti a vendéget a könyvhöz, tanú úr?”",
        },
      ],
      hints: [
        "Fiam, az ügyész nem hazudik. A kérdésébe tesz bele valamit, amit senki nem bizonyított.",
        "Redőny: a szemközti ablak. Félelem: maga a levél. Vendég: mit intézett Tokiónak.",
        "„Senki sem hallhatta”: a postás. „Az életét”: a levél. „Semmi köze”: a tokiói hívás vagy az előleg.",
      ],
      solution:
        "A redőnyre a postás vallomása felel, a félelemre maga a levél, a vendégre a tokiói iratok. A tanú mindhárom esetben iratra mutat, a következtetést a tanács vonja le.",
    },
    ch11_backdoor: {
      kind: "quiz",
      title: "Az ülnök kérdése",
      intro: "A sértett a hátsó ajtón engedett be valakit. Az ülnök azt kérdezi: miért nem lehetett az a társa?",
      question: "Mire mutat a tanú? Melyik felel az ülnök kérdésére?",
      options: [
        {
          text: "A csapos füzetére: 21:38-kor még Uránvárosban fizetett a pultnál",
          fail: "„21:38 után is telt még az idő. Mi akadályozta meg, hogy visszaérjen?”",
        },
        {
          text: "A kulcsjegyzőkönyvre: udvari kulcs sem nála, sem a lakásán nem került elő",
          fail: "„A sértett maga engedte be a látogatót. Ehhez nem kellett kulcs.”",
        },
        { text: "A kapunaplóra és a stopperre: tízkor zártak, ő 22:04 előtt nem érhetett oda", correct: true },
        {
          text: "A postás vallomására: éjfélig sem redőnyt, sem csengőt nem hallott",
          fail: "„Ez az utcai ajtóról szól. Én a hátsót kérdeztem.”",
        },
      ],
      hints: [
        "Fiam, ne azt nézze, ki mit érzett. Azt, hogy ki hol lehetett.",
        "Két adat kell: mikor zárt a kapu, és mennyi a séta a sörözőtől.",
        "A kapunapló és a stopper: a kapu 22:00-kor zárt, ő leghamarabb 22:04-re ért volna oda.",
      ],
      solution:
        "A kapunapló és a stopper. A kapu 22:00-kor zárt, kulcsa nem volt hozzá, csengő nincs rajta, gyalog pedig leghamarabb 22:04-re ért volna oda. Az udvarba nem jutott volna be.",
    },
  },

  objectives: [
    { text: "Állítsa a létrát a fotók szerinti helyére.", done: flag("ch11_ladder") },
    { text: "Ellenőrizze a polcsort.", done: flag("ch11_shelf") },
    { text: "A bizonyítékok asztalánál: igazítsa helyre a krétát.", done: flag("ch11_chalk") },
    { text: "Álljon a tanúk helyére: a bíró kérdez.", when: flag("ch11_built"), done: flag("ch11_ordered") },
    { text: "Kérje a bírót a létrához.", when: flag("ch11_ordered"), done: flag("ch11_climbed") },
    { text: "Az asztalnál: az idő bizonyítékai.", when: flag("ch11_climbed"), done: flag("ch11_exhibits") },
    { text: "Feleljen az ügyész kérdéseire.", when: flag("ch11_exhibits"), done: flag("ch11_answered") },
    { text: "Az egyik ülnöknek kérdése van.", when: flag("ch11_answered"), done: flag("ch11_juror") },
    { text: "Márta a teremben van.", when: flag("ch11_juror"), done: flag("ch11_book") },
    { text: "Menjen ki a folyosóra.", when: flag("ch11_verdict"), done: flag("ch11_done") },
  ],
};
