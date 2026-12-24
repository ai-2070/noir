/**
 * ch10 — The room. Pécs 2014, the shop at night. The climax; never cut.
 *
 * Restore the room from the 2006 photographs (search), then the draft's three
 * tests, each performed before it is asked: the sightline from the ladder, the
 * empty shelf, and the walk to the courtyard gate (clock + quiz). The defender
 * then answers his own younger self (present), and walks the dead man's last
 * minute.
 *
 * What closes the draft's holes: the courtyard door locks from either side and
 * Weisz's key is gone; the block manager's book has the gate locked at 22:00
 * with Weisz alive in his doorway; only residents had gate keys; Baráth left
 * the beer hall on foot with no money; Keller's 22:12 call puts the meeting
 * after the gate closed.
 */
import type { Chapter, Cond, Step } from "../core/types";
import { C } from "../engine/palette";

export const canonChanges = [
  {
    was: "A leesett lámpát a krétarajz mellé.",
    now: "A lámpát a krétarajz mellé.",
    why: "A lámpa épen, kikapcsolva feküdt a földön: nem leesett, hanem letették.",
  },
  {
    was: "Az udvari ajtót 2006-ban belülről zárva találták — a támadó távozáskor fordította rá a kulcsot, Weisz kulcsát, és az udvar felé menekült.",
    now: "Az udvari ajtót 2006-ban kulcsra zárva találták, a kulcs nem volt a zárban — a támadó távozáskor kívülről fordította rá a kulcsot, Weisz kulcsát, és az udvar felé menekült.",
    why: "Aki távozáskor zárja be, az kívülről zárja: a „belülről zárva” ellentmond a mondat másik felének.",
  },
];

const flag = (f: string): Cond => ({ flag: f });
const no = (f: string): Cond => ({ not: { flag: f } });
/** Between two beats of the story. */
const during = (from: string, until: string): Cond => ({ all: [flag(from), no(until)] });

const NIGHT_SQUARE = { set: "square", variant: "night", spawn: "courtyard" } as const;

/** Each restored object checks whether it was the last one. */
const restoredCheck: Step = {
  if: { all: [flag("ch10_ladder"), flag("ch10_lamp"), flag("ch10_ledger")] },
  then: [{ goto: "restored" }],
};

// ---------------------------------------------------------------------------
// The 2006 scene photograph
// ---------------------------------------------------------------------------

const PHOTO_W = 260;
const PHOTO_H = 132;

function paintPhoto(ctx: CanvasRenderingContext2D) {
  const box = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const spines = [C.red1, C.green2, C.blue1, C.wood5, C.brass1, C.red2, C.green1, C.wood6];
  const books = (x0: number, x1: number, top: number, rows: number, gap?: [number, number]) => {
    box(C.wood1, x0, top, x1 - x0, rows * 20 + 4);
    for (let row = 0; row < rows; row++) {
      const y = top + 3 + row * 20;
      let x = x0 + 2;
      for (let i = 0; x + 5 < x1; i++) {
        const w = 3 + ((i * 7 + row * 3) % 3);
        const h = 11 + ((i * 5 + row) % 5);
        const empty = row === 0 && gap && x + w > gap[0] && x < gap[1];
        if (!empty) box(spines[(i * 3 + row + x0) % spines.length], x, y + 16 - h, w, h);
        x += w + 1;
      }
      box(C.wood5, x0, y + 16, x1 - x0, 3);
    }
  };
  // print border, back wall, floor
  box(C.grey6, 0, 0, PHOTO_W, PHOTO_H);
  box(C.ink4, 4, 4, PHOTO_W - 8, PHOTO_H - 8);
  box(C.wood3, 4, 92, PHOTO_W - 8, 36);
  for (let y = 98; y < 128; y += 7) box(C.wood2, 4, y, PHOTO_W - 8, 1);

  // window, street door with its bell
  box(C.wood2, 8, 24, 32, 34);
  box(C.blue2, 11, 27, 26, 28);
  box(C.wood2, 23, 27, 2, 28);
  box(C.wood1, 46, 22, 26, 70);
  box(C.blue2, 50, 26, 18, 30);
  box(C.wood4, 50, 60, 18, 26);
  box(C.brass3, 66, 17, 4, 5);

  // the shelves on the square, then the tall dividing case with its gap
  books(76, 122, 10, 4);
  books(126, 190, 6, 4, [152, 168]);
  box(C.grey5, 154, 25, 12, 3);

  // the stepladder under the gap
  box(C.wood7, 148, 34, 3, 76);
  box(C.wood7, 170, 34, 3, 76);
  box(C.wood6, 148, 32, 25, 3);
  for (let y = 44; y < 106; y += 11) box(C.wood6, 151, y, 19, 2);

  // chalk outline at its foot: head, arms, trunk, legs
  const chalk = C.grey6;
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++)
      box(chalk, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), 1, 1);
  };
  const body = [
    [106, 106],
    [101, 107],
    [99, 111],
    [102, 115],
    [107, 114],
    [110, 116],
    [106, 124],
    [111, 125],
    [116, 117],
    [126, 116],
    [142, 122],
    [145, 118],
    [132, 112],
    [144, 108],
    [143, 104],
    [126, 107],
    [118, 105],
    [114, 99],
    [110, 101],
    [112, 107],
    [106, 106],
  ];
  for (let i = 1; i < body.length; i++) line(body[i - 1][0], body[i - 1][1], body[i][0], body[i][1]);

  // the reading lamp on its side, and its flex running to the front
  box(C.green4, 80, 106, 9, 10);
  box(C.green3, 82, 108, 5, 6);
  box(C.brass2, 71, 110, 9, 2);
  box(C.brass1, 68, 106, 3, 10);
  box(C.ink0, 60, 111, 8, 1);
  box(C.ink0, 60, 111, 1, 12);
  box(C.ink0, 34, 122, 27, 1);

  // counter with the open ledger
  box(C.wood4, 8, 74, 44, 26);
  box(C.wood6, 7, 71, 46, 4);
  box(C.wood2, 13, 80, 15, 15);
  box(C.wood2, 32, 80, 15, 15);
  box(C.grey6, 17, 64, 12, 7);
  box(C.grey5, 30, 64, 12, 7);
  box(C.ink2, 29, 64, 1, 7);
  for (let y = 66; y < 70; y += 2) {
    box(C.ink4, 19, y, 8, 1);
    box(C.ink4, 32, y, 6, 1);
  }

  // the key board: two keys and one bare hook
  box(C.wood4, 194, 38, 22, 18);
  for (let i = 0; i < 3; i++) {
    const x = 197 + i * 7;
    box(C.grey6, x - 1, 40, 4, 3);
    box(C.brass3, x, 44, 2, 2);
    if (i === 2) continue;
    box(C.grey4, x, 46, 2, 7);
    box(C.grey4, x + 2, 51, 1, 1);
  }

  // the courtyard door
  box(C.green1, 222, 20, 22, 72);
  for (let x = 224; x < 242; x += 5) box(C.green2, x, 22, 3, 70);
  box(C.ink4, 223, 30, 20, 3);
  box(C.ink4, 223, 76, 20, 3);
  box(C.brass2, 224, 54, 6, 2);
  box(C.ink0, 226, 58, 2, 3);

  // the cellar hatch and its padlock
  box(C.wood1, 198, 102, 48, 22);
  box(C.wood2, 200, 104, 44, 18);
  for (let x = 211; x < 244; x += 11) box(C.wood1, x, 104, 1, 18);
  box(C.ink0, 214, 111, 16, 2);
  box(C.brass2, 219, 113, 6, 6);
  box(C.grey4, 220, 110, 4, 3);
  box(C.ink0, 221, 115, 2, 2);
}

export const ch10: Chapter = {
  id: "ch10",
  title: "A bolt — éjjel, nyolc évvel később",
  dateline: "Pécs, 2014",
  set: "shop",
  variant: "2014-bare",
  player: "defender",

  intro: [
    { sfx: "lock" },
    "A kulcs ugyanúgy fordul, mint régen.",
    "Porszag, könyvszag — és a harmadik szag már a múlté.",
    "A védő behúzza maga mögött az ajtót, a csengő még egyet csendül. A Jókai téren egyetlen lámpa ég, a sárgás kőlapok nedvesek.",
    "A védő leteszi a földre az aktát, a helyszíni fotókat, egy mérőszalagot és egy zseblámpát.",
    "A zseblámpa fénye végigfut a könyvgerinceken. Azóta itt senki nem nyúlt semmihez, csak a por dolgozott.",
    "Amit egy ügyvéd egyedül, éjjel lát egy zárt boltban, az a bíróság előtt nem bizonyíték.",
    "Arra jó, hogy megtudja, mit kérjen. Ha a szoba neki ad igazat, reggel indítványozzák a bizonyítási kísérletet a helyszínen.",
    "Az indítványt Kelemen doktornő jegyzi, a hajdani nyomozót pedig tanúként hallgatják majd meg.",
    "Tehát először magát kell meggyőznie. Azt az embert, aki nyolc éve ezt az aktát összerakta.",
    "Az öreg főnök hangja a fülében van, pedig nem telefonál senki.",
    { say: "Ne a válasszal kezdje, fiam. Rakja vissza a szobát, aztán hallgassa meg, mit mond.", who: "chief" },
    "Mindent oda, ahol 2006. április 22-én hajnalban volt: a létrát a polchoz.",
    "A lámpát a krétarajz mellé.",
    "A főkönyvet a pultra.",
    "A fotók szerint, centire pontosan.",
    "Az akta tetejére két lapot tesz: a 2006-os lefoglalási jegyzőkönyvet és a söröző csaposának friss nyilatkozatát.",
    { ev: "ch10_keys" },
    { ev: "ch10_barkeep" },
  ],

  hotspots: [
    // ------------------------------------------------------------- restoring
    {
      id: "ch10.photos",
      set: "shop",
      at: "desk",
      label: "A helyszíni fotók",
      when: no("ch10_photos"),
      steps: [
        "A fotókat felveszi a földről, és sorban Weisz íróasztalára teríti. A sarkukon a helyszínelő számozása.",
        "Az egyik nagy felvétel az egész boltot mutatja, ahogy 2006. április 22-én reggel állt.",
        "Nyolc éve látta utoljára így. Akkor csak a testet nézte.",
        { puzzle: "ch10_photo" },
        { ev: "ch10_photos" },
        "A létra a hiányzó kötet alatt. A lámpa a földön, a krétarajz mellett. A főkönyv a pulton, nyitva.",
        "És a hátsó ajtó melletti horgon, ahol az udvari kulcs lógott, semmi.",
        "Mérőszalag, kréta, türelem.",
        { flag: "ch10_photos" },
      ],
    },
    {
      id: "ch10.ladder",
      set: "shop",
      at: "ladder",
      label: "A létrát a polchoz",
      when: no("ch10_ladder"),
      steps: [
        {
          if: flag("ch10_photos"),
          then: [
            "A létra lába körül a deszkán négy világos folt. A fotón ugyanezt a négyet rajzolja ki a por.",
            "Centiméterre a helyére igazítja, és kétszer is lemér mindent: a polc élétől, a faltól, a pulttól.",
            "Kopott fa, fényesre taposott fokok. Aki itt dolgozott, ezen állt naponta tízszer.",
            "A takarítónő annak idején azt mondta: Weisz úr mindig maga ment fel. Vevőt soha nem engedett a létrára.",
            "A nyomozó ezt akkor felírta. Nem kérdezte meg magától, miért lehet fontos.",
            { flag: "ch10_ladder" },
            restoredCheck,
          ],
          else: ["Nem emlékezetből. Előbb a fotók: az íróasztalon terítheti ki őket."],
        },
      ],
    },
    {
      id: "ch10.lamp",
      set: "shop",
      at: "lamp",
      label: "A lámpát a kréta mellé",
      when: no("ch10_lamp"),
      steps: [
        {
          if: flag("ch10_photos"),
          then: [
            "Zöld búrás olvasólámpa. A fotón a földön fekszik a krétarajz mellett, kikapcsolva.",
            "A védő centiről centire igazítja: a búra egy arasznyira legyen a vonaltól.",
            "Az íróasztalon még látszik a tiszta karika, ahol évekig állt. Onnan húzódik idáig a zsinórja.",
            "Megemeli, és kifeszíti a zsinórt: a létra lábáig alig ér, a legfelső polcig soha.",
            "Aki a polc tetejére ment, nem vihette magával. És egy leeső lámpa nem kapcsolja le önmagát.",
            "Valaki lekapcsolta.",
            { flag: "ch10_lamp" },
            restoredCheck,
          ],
          else: ["A lámpa helyét a fotó mondja meg, nem az emlékezet."],
        },
      ],
    },
    {
      id: "ch10.ledger",
      set: "shop",
      at: "ledger",
      label: "A főkönyvet a pultra",
      when: no("ch10_ledger"),
      steps: [
        {
          if: flag("ch10_photos"),
          then: [
            { sfx: "page" },
            "A főkönyv nehéz, vászonhátú. A pulton a helyére igazítja, és az utolsó lapnál nyitja ki.",
            "„M. — Isztambul? — péntek este.” Alatta: „¥ — előleg, Ito, Tokió.”",
            "Akkor azt olvasta ki belőle, hogy Weisz titkol valamit a társa elől. Titkolt is.",
            "Most már tudja, ki az az M.: a nő, aki tizenkilenc évesen elszakított itt egy előzéklapot, és mégsem küldték el.",
            "A „péntek este” a közvetítő: akkorra ígérte magát. Ezért kellett a könyvnek már reggel elmennie.",
            "A bolt papírjai között pedig nincs elismervény az előlegről. Se Weisz aláírása, se bélyegző. A pénz sosem ért ide.",
            "A számot a név kedvéért írta be: ha baj éri, legyen leírva, ki küldet a könyvért.",
            { flag: "ch10_ledger" },
            restoredCheck,
          ],
          else: [
            "A főkönyv még nincs a helyén. Előbb a fotók: azokon látszik, hol feküdt, és melyik lapnál volt nyitva.",
          ],
        },
      ],
    },

    // ----------------------------------------------------------- looking round
    {
      id: "ch10.window",
      set: "shop",
      at: "window",
      label: "Az ablak a térre",
      when: no("ch10_g0"),
      steps: [
        "Az üvegen túl, a tér túlfelén a sárga Elefántos ház, sarkán a kis bádogelefánt. A kőlapokon lámpafény.",
        "Nyolc éve is kinézett innen, a rendőrautó kék fényében. Akkor a kezét figyelte, hogy ne remegjen.",
        "A téren most senki. A város alszik, és egy ember a börtönben talán nem.",
      ],
    },
    {
      id: "ch10.streetdoor",
      set: "shop",
      at: "door_street",
      label: "Az utcai ajtó",
      when: no("ch10_g0"),
      steps: [
        "A védő belülről résnyire nyitja az ajtót. A rugón lógó csengő élesen megszólal, aztán visszalendülve még egyszer.",
        "Félig lehúzza a redőnyt, aztán visszalöki. A lamellák úgy dörögnek, hogy a tér túlfelén felugat egy kutya.",
        "Ezt az ajtót nem lehet észrevétlenül kinyitni. Annak sem, akinek kulcsa van hozzá.",
        "Sipos úr az ablakában ült, szemben. Aznap este ebből a zajból semmit nem hallott.",
      ],
    },
    {
      id: "ch10.keyhook",
      set: "shop",
      at: "keyhook",
      label: "A kulcstábla",
      when: no("ch10_g0"),
      steps: [
        "A hátsó ajtó mellett kulcstábla. Két kulcs lóg rajta, a harmadik horog üres, fölötte a cédula.",
        "A horog alatt a fán fényes folt: ahol az udvari kulcs évtizedekig a deszkához koccant.",
        "2006-ban a kulcs nem került elő. Nem volt a testen, nem volt a boltban, és Baráthnál sem.",
        "Akkor ez egy sor volt a jegyzőkönyvben. A sort senki nem olvasta el kétszer.",
        "Egy panziós cipősdobozában nyolc évig hevert egy cédula nélküli kulcs. Hogy ez lógott-e itt, nem a szeme dönti el.",
      ],
    },
    {
      id: "ch10.backlook",
      set: "shop",
      at: "door_courtyard",
      label: "A hátsó ajtó",
      when: no("ch10_t1"),
      steps: [
        "Az udvari ajtó a polcsorok mögött van, a bolt legsötétebb zugában. Zseblámpa nélkül nem is látni.",
        "Márta azt mondta, Weisz az utolsó hetekben éjjel kétszer is lement megnézni. Ettől az ajtótól félt.",
      ],
    },
    {
      id: "ch10.lowshelf",
      set: "shop",
      at: "shelf_low",
      label: "Az alsó polc",
      when: no("ch10_g0"),
      steps: [
        "Derékig érő könyvespolc, a sarka kemény tölgy. A halántéksérülés ehhez az élhez illett, a szakértő is leírta.",
        "Díszkötéses Jókai, régi útleírások, egy csonka lexikon. A cédulákon apró, dőlt betűk.",
        "Az egyik cédulán ceruzával: „Mártának félretenni.” A könyv még mindig itt áll.",
      ],
    },
    {
      id: "ch10.basket",
      set: "shop",
      at: "basket",
      label: "A papírkosár",
      when: no("ch10_g0"),
      steps: [
        "Gyűrött, nyolcéves papírgalacsinok. Amit akkor fontosnak találtak benne, bűnjelzacskóban van, jegyzékbe véve.",
        "A lista rendben van. A helyszínelők jól dolgoztak. A hiba nem náluk történt.",
      ],
    },

    {
      id: "ch10.cellar",
      set: "shop",
      at: "cellar",
      label: "A pinceajtó",
      when: no("ch10_g0"),
      steps: [
        "A padlóban csapóajtó, rajta lakat. A zseblámpa fényében ujjnyi por ül a vasaláson.",
        "Nyolc év pora. De a 2006-os fotón is por van rajta: az még régebbi.",
        "Innen 2006-ban sem jött föl senki.",
      ],
    },

    // ------------------------------------------------------------------ test I
    {
      id: "ch10.climb",
      set: "shop",
      at: "ladder_foot",
      label: "Fel a létrára",
      when: during("ch10_restored", "ch10_t1"),
      steps: [
        { card: { title: "Rekonstrukció I. — a látószög" } },
        "A vád szerint Baráth az utcai ajtón jött be a saját kulcsával, Weisz pedig a létrán állt, háttal.",
        "A védő felmászik a létrára, oda, ahol Weisz állt a legfelső polcnál.",
        { sfx: "footstep" },
        "Az ötödik fok megreccsen. Lentről most senki sem fogja a létrát, és a védő erre gondol, amíg feljebb lép.",
        { view: "ladder_top" },
        "Lenéz.",
        "A létráról pontosan rálátni az utcai ajtóra — az ajtó fölött csengő, a redőny hangos.",
        "Aki ott jön be, azt Weisz látja és hallja.",
        "Nincs meglepetés, nincs hátulról érkező dulakodás.",
        "Ha háttal áll is, a csengő megszólal. Egy fordulás a derékból, és az egész bejárat a szeme előtt van.",
        "A krétarajz viszont a létra túloldalán van — Weisz a polc takarásából érkező támadó elől esett rossz irányba.",
        "Az udvari ajtót innen nem látni. A magas polcsor eltakarja, mögötte összefüggő a sötét.",
        "Csak egy tábla lóg a polcok előtt: UDVAR, és egy nyíl. A nyíl oda mutat, ahová innen nem látni.",
        "Honnan jött a támadó?",
        { puzzle: "ch10_t1" },
        { ev: "sightline" },
        "Onnan, ahonnan a létrán álló ember senkit sem vár, csak azt, akit ő maga engedett be.",
        { view: null },
        "A védő lassan lemászik. A térde nem olyan, mint nyolc éve.",
        {
          say: "A létra Weisz szemét mutatja, a teret nem. Most én vagyok az ügyész, fiam: mi van, ha az utcáról jött?",
          who: "chief",
        },
        { puzzle: "ch10_p1" },
        "Az udvari ajtót 2006-ban kulcsra zárva találták, a kulcs nem volt a zárban —",
        "a támadó távozáskor kívülről fordította rá a kulcsot, Weisz kulcsát, és az udvar felé menekült.",
        "A vád ezt sosem vizsgálta: minek is, ott volt a kulcsos társ.",
        "Ezt most kézzel is meg kell nézni. Nem a fotón: a záron.",
        { flag: "ch10_t1" },
      ],
    },
    {
      id: "ch10.lock",
      set: "shop",
      at: "door_courtyard",
      label: "Az udvari ajtó zárja",
      when: during("ch10_t1", "ch10_lock"),
      steps: [
        "A deszkaajtón nyolcéves ragasztónyom: a rendőrségi pecsét helye. A lefoglalást 2006 őszén megszüntették.",
        "Régi bevésett zár, kulcslyuk belül is, kívül is. Nem csapózár: magától nem záródik, kulcs nélkül nyitva marad.",
        "Fölötte rézretesz, hátrahúzva, ahogy a fotón is. Aki kiment, az után belülről senki sem tolta be.",
        { sfx: "lock" },
        "A védő kilép a küszöbre, behúzza maga mögött az ajtót, és zseblámpával kívülről is belenéz a kulcslyukba.",
        "Aki kívülről fordítja rá a kulcsot, ugyanolyan zárat hagy maga után, mint aki belülről. Ránézésre nincs különbség.",
        "A 2006-os jelentés csak annyit írt: kulcsra zárva. Hogy melyik oldalról, azt senki sem kérdezte meg.",
        "A nyomozó sem kérdezte meg. Aztán aláírta.",
        "Marad a kulcs. Ha nincs a zárban, és nincs a kulcstáblán, akkor valaki elvitte magával.",
        "Hogy a panziós dobozában talált kulcs ezt a zárat nyitja-e, a bíróság zárszakértője próbálja ki. Nem ő.",
        { flag: "ch10_lock" },
      ],
    },

    // ----------------------------------------------------------------- test II
    {
      id: "ch10.shelf",
      set: "shop",
      at: "shelf_top",
      label: "Az üres hely a polcon",
      when: during("ch10_lock", "ch10_t2"),
      steps: [
        { card: { title: "Rekonstrukció II. — az üres hely" } },
        "Második kérdés.",
        { sfx: "footstep" },
        "A védő még egyszer felmászik. Most nem lefelé néz, hanem maga elé.",
        "Weisz a létra tetején állt, a legfelső polcnál — az üres helynél.",
        "Felnyúl. Az ujja alatt vastag a por, csak egy könyvtalpnyi téglalapban vékonyabb, mint körülötte.",
        "A cédula még ott van a polc élén: Verne Gyula, Utazás a Föld körül nyolczvan nap alatt, első magyar kiadás, 1875.",
        "A vád szerint a tettes ezért jött: elvinni az 1875-ös Vernét.",
        "Dulakodás, esés, a tettes leemeli a kötetet és elviszi.",
        "Csakhogy.",
        { sfx: "paper" },
        "A védő kezében ott a kairói fax: péntek, 19:42 — „Vidd el. Nálad biztonságban lesz.”",
        "Mi volt a legfelső polcon a gyilkosság éjjelén?",
        { puzzle: "ch10_t2" },
        {
          say: "Megint én vagyok az ügyész, fiam. Este küldte: „Vidd el.” Akkor estig a polcon volt a könyv, nem?",
          who: "chief",
        },
        { puzzle: "ch10_p2" },
        { ev: "empty_shelf" },
        "Ha a polc már üres volt… akkor Weisz miért állt mégis a létrán, éjjel?",
        "Mert hallotta, hogy valaki az üres helyet keresi majd.",
        "Fel akarta mutatni: nincs itt. Elvitték. Hiába jöttél.",
        "Ez volt a szokása: amit kértek tőle, azt maga vette le. Márta is egyetlenegyszer mehetett föl, és akkor is ő fogta alul a létrát.",
        "Aznap éjjel is fölment. Nem egy könyvért: hogy megmutassa a puszta deszkát.",
        { flag: "ch10_t2" },
      ],
    },

    // ---------------------------------------------------------------- test III
    {
      id: "ch10.outside",
      set: "shop",
      at: "door_courtyard",
      label: "Ki az udvarra",
      when: during("ch10_t2", "ch10_t3"),
      steps: [
        {
          if: flag("ch10_yard"),
          then: [{ move: NIGHT_SQUARE }],
          else: [
            { card: { title: "Rekonstrukció III. — az idő" } },
            "A támadó üres polcot talált.",
            "Nem tolvaj volt, aki talált — hanem valaki, aki jogosnak hitt járandóságért jött, és nem kapta meg.",
            "A düh forrása: a csalódás.",
            "Utolsó kérdés: ki fért hozzá az udvarhoz azon az éjjelen?",
            "A védő éjfélkor kiáll az udvarra, és méri az időt.",
            { flag: "ch10_yard" },
            { move: NIGHT_SQUARE },
            "Az udvar sötét, csak a hátsó ajtó fölött ég egy lámpa. A lépcsőn egy macska felkapja a fejét, aztán visszahajtja.",
            "Kulcscsomó csörren. A közös képviselő a kapun kívül várja, télikabátban, papucsban. Az egyik kapuszárnyat kitárta.",
            "A védő este telefonált neki.",
          ],
        },
      ],
    },
    {
      id: "ch10.caretaker",
      set: "square",
      at: "caretaker",
      label: "A közös képviselő",
      steps: [{ if: flag("ch10_gate"), then: [{ goto: "caretaker_talk" }], else: [{ goto: "caretaker_first" }] }],
    },
    {
      id: "ch10.gate",
      set: "square",
      at: "gate",
      label: "A kapu",
      steps: [
        {
          if: flag("ch10_t3"),
          then: ["A vasrács mozdulatlan. A tetején lándzsahegyek, a zárban még a képviselő kulcsa is nehezen fordul."],
          else: [
            {
              if: flag("ch10_gate"),
              then: [{ goto: "stopwatch" }],
              else: [
                "Magas vaskapu, a zárszekrénye belül. Előbb azt kell megtudni, hogy aznap este bezárták-e, és mikor.",
                "A képviselő a füzetével a lámpa alatt vár.",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "ch10.pension",
      set: "square",
      at: "pension_door",
      label: "A panzió ajtaja",
      steps: [
        "Az ajtó fölött kopott tábla, rajta három galamb. A küszöbtől néhány lépés a bolt hátsó ajtaja.",
        "Márta is ezt mondta: ha Gábor este lámpát gyújtott, innen látni lehetett.",
        "Aki itt száll meg, annak a kapu nem akadály. Már belül van.",
      ],
    },
    {
      id: "ch10.back",
      set: "square",
      at: "courtyard_door",
      label: "Vissza a boltba",
      steps: [
        {
          if: flag("ch10_t3"),
          then: [{ move: { set: "shop", variant: "2014", spawn: "courtyard" } }],
          else: ["Még nem megy vissza. Az udvarban maradt egy kérdés, és arra órával kell felelni."],
        },
      ],
    },

    // ------------------------------------------------------------- objections
    {
      id: "ch10.objections",
      set: "shop",
      at: "counter",
      label: "A vád érvei",
      when: during("ch10_t3", "ch10_g0"),
      steps: [
        "A pult mögé ül, Weisz székére. Egy próba még hátravan, és ez a legnehezebb: mit felelne erre a vád?",
        "Nem kell messzire mennie érte. A vád érveit nyolc éve ő maga adta az ügyész kezébe.",
        "A zseblámpa fényén túl ott áll a másik: hosszú, világos ballonkabát, mélyen húzott kalap. Fiatalabb, és biztos a dolgában.",
        {
          say: "Szép éjszakai színház, ügyvéd úr. De a bíróság nem a szobának hisz. Mondok öt okot, amiért Baráth mégis megtehette.",
          who: "detective",
        },
        { puzzle: "ch10_objections" },
        "A fiatalabbik leveszi a kalapját, és sokáig forgatja a kezében.",
        { say: "Ha ezt akkor megkérdezem, mást írok alá.", who: "detective" },
        { say: "Egyet viszont nem bizonyított. Azt, hogy Keller tette.", who: "detective" },
        {
          say: "Nem is nekem kell. Nekem azt kell megmutatnom, hogy Baráth nem tehette. Kellert keressék azok, akiknek ez a dolguk.",
          who: "defender",
        },
        { card: { title: "Ami valójában történt — 2006. április 21., éjjel" } },
        "Amit most lejátszik, az nem ítélet. Az az egyetlen sorrend, amelyben a szoba minden tárgya a helyére kerül.",
        "Keller, a közvetítő, aznap érkezik Pécsre Ito úr előlegével a zsebében.",
        "A kötetet jött átvenni — a saját jutalékáért.",
        "Reggel maga adta Márta kezébe a kötetet, és útnak indította. De ennyivel nem érte be.",
        "Weisz azonban aznap este faxol Mártának: vidd el.",
        "Az antikvárius megérezte, hogy a vevő mögött álló közvetítő nem az, akinek mondja magát —",
        "a jutalék mellé a kötetet is el akarta tüntetni, s az előleggel együtt eltűnni.",
        "A védő most végigjárja a halott utolsó óráját. Az íróasztaltól indul.",
        { flag: "ch10_g0" },
      ],
    },

    // ------------------------------------------------------- the last minute
    {
      id: "ch10.wait",
      set: "shop",
      at: "desk",
      label: "Ahol Weisz várt",
      when: during("ch10_g0", "ch10_g1"),
      steps: [
        "Tíz óra után Weisz itt ül, a zöld lámpa alatt. A fax régen elment, a könyv messze jár.",
        "Előbb még kiállt a hátsó ajtóba, és jó éjt kívánt a közös képviselőnek. Aztán visszaült várni.",
        "Márciusban még azt írta, nyáron megiszik Osmannal egy egész kanna teát Isztambulban. Ma este csak a hátsó ajtót figyeli.",
        "Tizenkét perccel tíz után a panzióból valaki Tokiót hívja: „A régiséges halogat. Ma éjjel meglesz.”",
        { flag: "ch10_g1" },
      ],
    },
    {
      id: "ch10.knock",
      set: "shop",
      at: "door_courtyard",
      label: "A kopogás",
      when: during("ch10_g1", "ch10_g2"),
      steps: [
        { sfx: "knock" },
        "Három halk koppanás a hátsó ajtón. Aki a teret kerüli, az nem akarja, hogy lássák jönni.",
        "Keller éjjel átmegy a panzióból az udvaron.",
        "Weisz beengedi — üzletfél.",
        "Magas, sovány ember, fehér tincs a bal halántékán. A küszöbön gyufát gyújt. A skatulyán három galamb.",
        "Weisz nem kínálja hellyel. Ez az ember már kétszer járt nála, és Weisz mindkétszer hazaküldte Mártát, mielőtt leültette.",
        { flag: "ch10_g2" },
      ],
    },
    {
      id: "ch10.lastclimb",
      set: "shop",
      at: "ladder_foot",
      label: "Fel, utoljára",
      when: during("ch10_g2", "ch10_g3"),
      steps: [
        "A közvetítő a borítékot mutatja. Weisz nem nyúl érte. Nem magyarázkodik: a létrához lép.",
        "A zöld lámpát a létra lábához viszi, a búrát fölfelé billenti. A zsinór éppen addig ér.",
        "Aztán felmászik a létrára, és megmutatja az üres polcot: nincs itt.",
        { view: "ladder_top" },
        "Nem lesz üzlet.",
        "Menjen haza.",
        "A védő a létra tetején áll, és azt látja, amit Weisz látott utoljára: a néma boltot, az utcai ajtót, a redőnyt.",
        "Alatta, a polcsor takarásában, mozdul valami.",
        { view: null },
        { flag: "ch10_g3" },
      ],
    },
    {
      id: "ch10.fall",
      set: "shop",
      at: "body",
      label: "A létra lába",
      when: during("ch10_g3", "ch10_g4"),
      steps: [
        { view: null },
        "A rántás a létrán.",
        { sfx: "knock" },
        "Az esés — a halánték és a polc éle.",
        "Amikor Márta állt odafönt, ő fogta alul a létrát, két kézzel. Most őalatta markolt rá valaki, és megrántotta.",
        "A csengő egyszer sem szólal meg. A téren senki nem hall semmit.",
        { flag: "ch10_g4" },
      ],
    },
    {
      id: "ch10.key",
      set: "shop",
      at: "keyhook",
      label: "Az üres horog",
      when: during("ch10_g4", "ch10_g5"),
      steps: [
        "Keller egy percig áll fölötte. A boríték még a kezében. Aztán eszébe jut, hogy a lámpa fénye az udvarra is kilátszik.",
        "Lekapcsolja a lámpát, és leakasztja a kulcsot a horogról.",
        "Keller nem gyilkolni jött; pánikba esett, Weisz kulcsával bezárta maga mögött az udvari ajtót, és hajnalban elutazott.",
        "Ha a fiókban maradt kulcs ez, akkor itt hagyta a panzióban. Egy kulcs a sok közül, gondolhatta.",
        { sfx: "lock" },
        "Reggel hatkor nyílik a kapu. Addig az marad bent, akinek ott van ágya.",
        { flag: "ch10_g5" },
      ],
    },
    {
      id: "ch10.end",
      set: "shop",
      at: "exit",
      label: "Hajnalodik",
      when: during("ch10_g5", "ch10_done"),
      steps: [
        "Az előleg nála.",
        "A kötet sehol.",
        "Az akta pedig megtalálta a tökéletes gyanúsítottat: a veszekedő, hazudó, öröklő társat.",
        "Nyolc évig ült ártatlan ember azért, mert az akta minden kérdésére volt válasz —",
        "csak épp senki sem kérdezte meg a szobát.",
        "A nyolc év minden napjából egy kicsi az övé is. Ezt a szoba nem mondja ki, de nem is tagadja.",
        "A védő összeszedi a fotókat, a mérőszalagot, a zseblámpát. A létrát a polcnál hagyja: a bíróságnak így kell.",
        "Az ablakon túl pirkad. Van mit megírni, mire kinyit a bíróság.",
        { flag: "ch10_done" },
        { end: true },
      ],
    },
  ],

  actors: [
    { who: "caretaker", set: "square", at: "caretaker", pose: "stand" },
    // the younger self who argues the prosecution's side
    { who: "detective", set: "shop", at: "policeman", pose: "stand", when: during("ch10_t3", "ch10_g0") },
    // the last minute: the player walks Weisz's part; the visitor and the fall are shown
    { who: "keller", set: "shop", at: "door_courtyard", pose: "stand", when: during("ch10_g2", "ch10_g3") },
    { who: "keller", set: "shop", at: "ladder_foot", pose: "stand", when: during("ch10_g3", "ch10_g5") },
    { who: "weisz", set: "shop", at: "body", pose: "lie", when: during("ch10_g4", "ch10_done") },
  ],

  scripts: {
    restored: [
      // the lane-built room is bare until here; this is where it becomes 2006 again
      { move: { set: "shop", variant: "2014" } },
      "A mérőszalagot összecsavarja. A bolt úgy áll, mint nyolc éve hajnalban, csak a test hiányzik.",
      "A szobát nem lehet megvesztegetni, és a szoba nem felejt.",
      "Három kérdés.",
      "Három válasz.",
      "Első kérdés: honnan jött a támadó?",
      { flag: "ch10_restored" },
    ],
    caretaker_first: [
      "A közös képviselő köhög egyet, és a hóna alól vastag, kockás füzetet vesz elő.",
      {
        say: "Tízkor zárom. Akkor is tízkor zártam, most is. Benne van a házirendben, abból nem engedek.",
        who: "caretaker",
      },
      "A belső udvar kapuját a közös képviselő este tízkor zárja, nyolc éve változatlan házirend szerint.",
      "Ezután csak az udvarra nyíló házakból lehet bejutni.",
      { say: "Kapukulcsot csak a lakók kaptak. Baráthnak sosem volt.", who: "caretaker" },
      { say: "A boltnak sem volt. A bolt az utcáról nyílik, minek neki kapukulcs?", who: "caretaker" },
      { say: "Minden zárást beírok. Ha valami szokatlan van, azt is. Itt az a péntek.", who: "caretaker" },
      { sfx: "page" },
      "„Ápr. 21., péntek. 22.00: kapu zárva. W. úr az udvari ajtajában, jó éjt köszön.”",
      "Alatta, ugyanazzal a golyóstollal: „Ápr. 22. 6.00: nyitás. Rendőrök a boltban.”",
      { ev: "ch10_gatebook" },
      "Tízkor Weisz Gábor még élt. Ott állt a saját ajtajában, és köszönt.",
      { flag: "ch10_gate" },
      { goto: "caretaker_talk" },
    ],
    caretaker_talk: [
      {
        choice: [
          {
            label: "Miért csak most kerül elő?",
            once: true,
            steps: [
              {
                say: "Azt kérdezték, láttam-e idegent az udvaron. Nem láttam. A kapuról nem kérdezett senki.",
                who: "caretaker",
              },
              {
                say: "Aztán azt írta az újság: a társa, saját kulccsal, az utcáról. Akkor minek vittem volna?",
                who: "caretaker",
              },
              "A védő nem felel. Az a mondat az ő jelentéséből került az újságba.",
              { goto: "caretaker_talk" },
            ],
          },
          {
            label: "Biztosan tízkor zárt?",
            once: true,
            steps: [
              {
                say: "A rádió mellől indulok. Amikor bemondja a tíz órát, fordítom a kulcsot.",
                who: "caretaker",
              },
              {
                say: "Ha késtem volna, azt is beírtam volna. Februárban egyszer késtem: influenza. Megnézheti.",
                who: "caretaker",
              },
              "A védő fellapozza. Februárban ott áll: „22.20, bocsánat.”",
              { goto: "caretaker_talk" },
            ],
          },
          {
            label: "Át lehet jutni a kapun?",
            once: true,
            steps: [
              {
                say: "Zárva? A tetején lándzsahegyek. Egy diák egyszer megpróbálta, a nadrágja ott maradt rajtuk.",
                who: "caretaker",
              },
              { say: "Józanul, húszévesen. Ötvenévesen, pár sör után? Azt megnéztem volna.", who: "caretaker" },
              { goto: "caretaker_talk" },
            ],
          },
          { label: "Elég ennyi", steps: [] },
        ],
      },
    ],
    stopwatch: [
      "A védő a kapunál előveszi a stoppert. A kijelzőn még ott a ma esti mérés: mielőtt a boltba ment, végigjárta az utat.",
      "A védő végigsétálja az utat az uránvárosi sörözőtől az udvari kapuig.",
      "Stopperrel.",
      "A legrövidebb úton, sietve: a Tüzér utca, a Megyeri tér, a Kórház tér, a ferences templom, és be a kapualjba.",
      "Nem futott, de nem is nézelődött. Egy megbántott, ittas ember ennél csak lassabban megy.",
      { sfx: "stopwatch" },
      "Huszonhat perc.",
      { ev: "walk" },
      "Az aktában két papír: Baráth bírósági tárgyaláson is hivatkozott, de „hiteltelennek” minősített blokkja — uránvárosi söröző, 21:38 —",
      "ezért hazudta az otthonlétet: szégyellte, hogy a veszekedés után leitta magát.",
      "És az Interpol-számla: Keller panziója — az udvarra nyíló épületben.",
      "Kelemen doktornő még délután átküldte a 2006-os menetrendet a közlekedési vállalat irattárából.",
      "Befelé, a sörözővel szemközti megállóból: 21:31, aztán csak 22:01. Kifelé, a templomtól: 21:05, Uránvárosban 21:16.",
      "A 21:05-ös egybevág a csapos negyed tízével. A befelé menőt meg jobb most végiggondolni, mielőtt az ügyész hozza szóba.",
      { ev: "ch10_timetable" },
      { puzzle: "ch10_clock" },
      "Baráth legkorábban 22:04-re ért volna oda.",
      "Négy perccel a kapuzárás után.",
      "Ki jutott be az udvarról a boltba?",
      { puzzle: "ch10_t3" },
      { say: "És a vendég, fiam? Róla 2006-ban is volt papírja, mégis félretették. Ma mivel több?", who: "chief" },
      { puzzle: "ch10_p3" },
      "A panzió ablaka sötét. Aki onnan jött, annak nem kellett átjutnia a kapun: az ajtaja az udvarra nyílik.",
      "És a dolognak van egy másik fele is. Aki tíz után a hátsó ajtót kívülről zárta be, az az udvarban maradt.",
      "Ott alszik, vagy ott reked reggelig. Baráthnak ott nem volt ágya, a kapuhoz kulcsa sem, az utcai ajtóhoz viszont igen.",
      "Csakhogy az utcai redőny egész éjjel nem mozdult.",
      { say: "Ezt a füzetet most le kell adnom valahol?", who: "caretaker" },
      {
        say: "Reggel lefényképezzük, és megkérjük a bíróságot, hogy foglalja le. Addig ne adja ki a kezéből.",
        who: "defender",
      },
      "A képviselő a füzetet a kabátja alá gombolja, és úgy tartja, mint aki csecsemőt visz.",
      { flag: "ch10_t3" },
    ],
  },

  evidence: {
    ch10_photos: {
      name: "Helyszíni fotók, 2006",
      text: "Létra a polchézag alatt. Olvasólámpa a földön, kikapcsolva. Főkönyv a pulton. A kulcstáblán az udvari kulcs horga üres. A pinceajtón lakat, a por érintetlen.",
    },
    ch10_keys: {
      name: "Lefoglalási jegyzőkönyv: kulcsok",
      text: "Baráth kulcscsomóján a bolt utcai kulcsa. Udvari kulcs nem került elő sem nála, sem a lakásán, sem Weisz zsebében, sem a boltban.",
    },
    ch10_timetable: {
      name: "A 2006-os buszmenetrend",
      text: "Kifelé: 21:05 a templomtól, 21:16 Uránvárosban. Befelé: 21:31, majd csak 22:01; a menetidő 11 perc, a megállótól a kapu még 3 perc.",
    },
    ch10_barkeep: {
      name: "A csapos nyilatkozata",
      text: "„Negyed tíz után szállt le a buszról. 21:38-kor fizetett, az utolsó forintját a pulton hagyta. Gyalog indult haza – láttam.”",
    },
    ch10_gatebook: {
      name: "Kapunapló, 2006. április 21.",
      text: "„22.00: kapu zárva. W. úr az udvari ajtajában, jó éjt köszön.” „Ápr. 22. 6.00: nyitás.” A közös képviselő saját kezű, aznapi bejegyzése.",
    },
    sightline: {
      name: "A látószög a létráról",
      text: "A létra tetejéről az utcai ajtó, a csengő és a redőny teljesen látható. Az udvari ajtót a polcsor eltakarja.",
    },
    empty_shelf: {
      name: "A polc már üres volt",
      text: "A gyilkosság éjjelén a legfelső polcon nem volt kötet: Márta még pénteken elvitte. Weisz az üres helyet mutatta fel valakinek.",
    },
    walk: {
      name: "A séta stopperrel",
      text: "Az uránvárosi sörözőtől az udvari kapuig a legrövidebb úton, sietve: 26 perc.",
    },
  },

  puzzles: {
    ch10_photo: {
      kind: "search",
      title: "A felvétel, 2006. április 22.",
      intro:
        "Öt dolgot keressen: hol állt a létra, hol feküdt a lámpa, hol a főkönyv, mi hiányzik a hátsó ajtó mellől, és mi zárta a pincét.",
      width: PHOTO_W,
      height: PHOTO_H,
      paint: paintPhoto,
      targets: [
        { x: 150, y: 8, w: 20, h: 22, found: "Hézag a felső polcon. A létra pontosan alatta áll." },
        { x: 68, y: 104, w: 23, h: 14, found: "A lámpa a krétarajz mellett fekszik, a búrája sötét." },
        { x: 16, y: 62, w: 27, h: 10, found: "A főkönyv a pulton, az utolsó lapnál kinyitva." },
        { x: 208, y: 39, w: 7, h: 17, found: "A harmadik horog üres: az udvari ajtó kulcsa nincs sehol." },
        { x: 213, y: 108, w: 18, h: 13, found: "Lakat a pinceajtón, rajta érintetlen por." },
      ],
      hints: [
        "Fiam, a fotó nem hazudik, csak sokat mutat. Menjen végig rajta balról jobbra, lassan.",
        "A padlón a lakat és a lámpa, a polc tetején a hézag, a pulton a könyv. A kulcsnak csak a helye van meg.",
        "Jobb alul a lakat, fent a polc hézaga, lent a zöld lámpa, balra a pult teteje, az ajtó mellett az üres horog.",
      ],
      solution:
        "A hézag a polcon, fölötte a létra; a lámpa a krétarajz mellett; a főkönyv a pulton; a harmadik horog üres; és a pincén érintetlen a por. Ez utóbbi kettő mondja meg, merre nem, és merre ment.",
    },

    ch10_t1: {
      kind: "quiz",
      title: "Rekonstrukció I. — a látószög",
      intro: "A vád: Baráth az utcai ajtón jött, Weisz háttal állt a létrán. A létra tetejéről most maga nézett szét.",
      question: "Honnan jött a támadó?",
      options: [
        {
          text: "Az utcai ajtón, kulccsal — ahogy a vád állítja",
          fail: "A szoba mást mond. A létráról az utcai ajtó tisztán látszik és hallatszik — onnan nem lehet meglepni. Nézd meg újra.",
        },
        { text: "A hátsó, udvari ajtón — a polcok takarásából", correct: true },
        {
          text: "A pincéből",
          fail: "A pinceajtót kívülről lakat zárta, a por érintetlen volt rajta. A szoba mást mond. Nézd meg újra.",
        },
        {
          text: "Sehonnan: Weisz magától esett le a létráról",
          fail: "Az udvari kulcs horga üres. Aki magától esik le, az nem viszi el a kulcsot. A szoba mást mond. Nézd meg újra.",
        },
      ],
      hints: [
        "Fiam, ne a vádiratot olvassa. Azt mondja meg, mit látott odafönt, és mit nem.",
        "Az utcai ajtó fölött csengő, a redőny dörög. A pincén lakat, a por érintetlen.",
        "Egyetlen ajtót takarnak el a polcok. A hátsó, udvari ajtót.",
      ],
      solution:
        "A hátsó, udvari ajtón. A létra tetejéről az utcai ajtó és a csengő tisztán látszik, a pincén lakat volt. Egyetlen ajtót takar a polc.",
    },

    ch10_t2: {
      kind: "quiz",
      title: "Rekonstrukció II. — az üres hely",
      intro: "Weisz a legfelső polcnál állt, az üres helynél. Az aktában a kairói fax: péntek, 19:42, „Vidd el.”",
      question: "Mi volt a legfelső polcon a gyilkosság éjjelén?",
      options: [
        {
          text: "A Verne-kötet — a tettes azt vitte el",
          fail: "A fax péntek este ment el, Márta pecsétje szombat előtti. A kötet útja dokumentált. A szoba — és a fax — mást mond. Nézd meg újra.",
        },
        {
          text: "Márta saját, későbbi kiadása, amelyet cserébe hagyott ott",
          fail: "A sajátját Márta Isztambulban adta el, útiköltségre. A szoba mást mond. Nézd meg újra.",
        },
        {
          text: "A tokiói előleg borítékja",
          fail: "Az előleget Keller vette fel Tokióban, jenben. A boltba pénz nem érkezett. Nézd meg újra.",
        },
        { text: "Semmi. Üres hely. Weisz már pénteken Mártának adta a kötetet", correct: true },
      ],
      hints: [
        "Fiam, ne azt kérdezze, mit akart a tettes. Azt, hogy a könyv hol volt aznap este.",
        "Márta pénteken már külföldön volt, és a kötet Tokióban, trezorban került elő.",
        "Semmi nem volt ott. A könyvet Márta már pénteken elvitte.",
      ],
      solution:
        "Semmi. Weisz a kötetet péntek reggel Mártának adta, és délután már Törökországban járt vele. A tettes üres polcot talált.",
    },

    ch10_clock: {
      kind: "clock",
      title: "A blokk, a busz és a stopper",
      intro:
        "A blokk 21:38. Gyalog sietve 26 perc a kapu. Busz befelé 21:31-kor és 22:01-kor: 11 perc, a megállótól még 3.",
      question: "Ha Baráth a fizetés percében elindul, akár gyalog, akár busszal: mikor érhet leghamarabb a kapuhoz?",
      answer: "22:04",
      start: "21:38",
      fail: "Számolja ki mind a két utat, és azt vegye, amelyik előbb ér a kapuhoz.",
      hints: [
        "Fiam, két útja volt: gyalog vagy busszal. Számolja ki mind a kettőt, aztán vegye a korábbit.",
        "A 21:31-es már elment. A következővel: 22:01, meg 11, meg 3. Gyalog: 21:38 meg 26.",
        "Gyalog 22:04, busszal 22:15. A leghamarabbi tehát 22:04.",
      ],
      solution:
        "22:04. Gyalog 21:38 meg 26 perc. Busszal csak a 22:01-essel mehetett volna, és 22:15-re ért volna oda. A legjobb esetben is négy perccel a kapuzárás után.",
    },

    ch10_t3: {
      kind: "quiz",
      title: "Rekonstrukció III. — az idő",
      intro: "A kapu, a blokk, a stopper, a panzió: minden az asztalon van.",
      question: "Ki jutott be az udvarról a boltba?",
      options: [
        {
          text: "Baráth — mégis odaérhetett",
          fail: "A kapu 22:00-kor zárt. Baráth blokkja 21:38, az út 26 perc. A matematika nem vallomás — nem lehet megfélemlíteni. A szoba mást mond.",
        },
        {
          text: "Márta — titokban hazajött a kötet miatt",
          fail: "Márta péntek délután már Törökországban volt, pecsét van róla. A matematika nem vallomás. Nézd meg újra.",
        },
        { text: "Keller — a panziója az udvarra nyílik, és aznap éjjel ott aludt", correct: true },
      ],
      hints: [
        "Fiam, a kapu nem kérdez nevet. Ki volt tíz után a kapun belül?",
        "Baráthnak nem volt kapukulcsa, és négy percet késett volna. Valaki más ott aludt, az udvarban.",
        "Keller: a panziója ajtaja az udvarra nyílik.",
      ],
      solution:
        "Keller. A kapu tízkor zárt, Baráth leghamarabb 22:04-re ért volna oda, kulcsa nem volt. Keller a panzióban aludt, az ajtaja az udvarra nyílik.",
    },

    ch10_p1: {
      kind: "present",
      title: "Mivel bizonyítja? – az ajtó",
      intro: "Az öreg az ügyész helyett érvel. Jelölje meg, ami nem áll meg, és mutassa fel, miért.",
      speaker: "chief",
      rounds: [
        {
          statements: [
            "Baráthnak volt kulcsa a bolt utcai ajtajához.",
            "Weisz hatkor lehúzta a redőnyt, és bent maradt.",
            "Este kulccsal úgy is bejöhetett az utcáról, hogy senki sem hallja.",
          ],
          lie: 2,
          evidence: ["ch09_quiet"],
          broken: "„Sipos Ferenc a nyitott ablaknál ült éjfélig. Se redőny, se csengő. Az utcáról senki sem jött.”",
          fail: "„A létráról azt tudja, mit látott volna Weisz. Azt mondja meg, ki hallotta volna az ajtót kívülről.”",
        },
      ],
      hints: [
        "Fiam, a létra csak Weisz szeme. A térnek is volt füle.",
        "Valaki szemben lakik, és aznap nem aludt. A vallomása ott van a táskájában.",
        "A harmadik mondat a hamis. Rá a postás éjszakáját mutassa.",
      ],
      solution:
        "A harmadik mondat hamis: kulccsal sem jöhetett be senki az utcáról észrevétlenül. Sipos Ferenc a nyitott ablaknál ült éjfél utánig, se redőnyt, se csengőt nem hallott.",
    },

    ch10_p2: {
      kind: "present",
      title: "Mivel bizonyítja? – a könyv",
      intro: "Az ügyész a fax órájába kapaszkodna. Jelölje meg a hamis mondatot, és mutassa fel, ami megdönti.",
      speaker: "chief",
      rounds: [
        {
          statements: [
            "A fax 19:42-kor ment el Pécsről Kairóba.",
            "A könyv akkor még a polcon állt: azért írta, hogy „Vidd el.”",
            "A kairói szállóban a fax Márta érkezéséig várt.",
          ],
          lie: 1,
          evidence: ["marta_kept", "entry_stamp"],
          broken: "„Márta péntek délután már Törökországban volt. A kötet reggel vele ment el; este a polc üres volt.”",
          fail: "„A fax az estéről szól. Mutasson valamit arról, mikor hagyta el a könyv a várost.”",
        },
      ],
      hints: [
        "Fiam, a fax nem a polcról beszél. Azt nézze, mikor indult el a könyv.",
        "Márta elmondta, mikor kapta a kezébe. A határon pedig pecsétet kapott.",
        "A második mondat hamis. Márta vallomását vagy a beutazó pecsétjét mutassa.",
      ],
      solution:
        "A második hamis. A könyv már reggel elment Mártával, délután ő Törökországban volt. A „Vidd el” nem azt jelenti, hogy a kötet még a polcon állt.",
    },

    ch10_p3: {
      kind: "compare",
      title: "A vendég: mi áll már biztosan?",
      intro: "Az ügyész minden sort külön feszeget majd. Jelölje meg, amit ma még nem mondhat bizonyítottnak.",
      docs: [
        {
          title: "Jegyzet a panzió vendégéről",
          style: "paper",
          lines: [
            { id: "g_name", text: "A panzió eredeti könyvében: „Keller”." },
            { id: "g_time", text: "Április 21-én, 20.10-kor érkezett." },
            { id: "g_door", text: "A szobája ajtaja az udvarra nyílik." },
            { id: "g_creak", text: "Fél tizenegy körül nyikorgott az ajtó." },
            { id: "g_cross", text: "Az éjjel átment a boltba." },
            { id: "g_key", text: "A fiókban hagyott kulcs a hátsó ajtót nyitja." },
            { id: "g_hand", text: "A könyvbeli zöld K az ő keze írása." },
            { id: "g_left", text: "Hatkor, kapunyitáskor ment el." },
          ],
        },
      ],
      wrong: ["g_cross", "g_key", "g_hand"],
      fail: "„Ami mellett nincs tanú, papír vagy elvégzett vizsgálat, azt ne mondja bizonyítottnak. Ami megvan, azt meg ne adja ki a kezéből.”",
      hints: [
        "Fiam, a tanú arról beszélhet, amit látott és hallott. A szakértő meg arról, amit még meg kell néznie.",
        "Három dolog még nincs kész: amit senki sem látott, amit senki nem próbált ki, és amit senki nem vizsgált meg.",
        "Jelölje: átment a boltba; a fiók kulcsa a hátsó ajtót nyitja; a zöld K az ő keze. Ehhez még próba és szakértő kell.",
      ],
      solution:
        "A könyv, az érkezés, az udvari ajtó, a nyikorgás és a reggeli indulás irattal vagy tanúval áll. Hogy átment, mit nyit a kulcs és ki írta a K-t, azt még senki nem látta vagy vizsgálta. Ne mondja ki előre.",
    },

    ch10_objections: {
      kind: "present",
      title: "A vád öt ellenvetése",
      intro:
        "A nyolc évvel fiatalabb nyomozó érvel. Körönként egy állítás nem áll meg: jelölje meg, és mutassa fel, mi dönti meg.",
      speaker: "detective",
      rounds: [
        {
          statements: [
            "Baráthnak volt kulcsa a bolt utcai ajtajához.",
            "Az utcán ment ki, rázárta az ajtót, és a hátsó ajtóhoz semmi köze.",
            "Reggel a bolt ajtaja zárva volt, a redőny lehúzva.",
          ],
          lie: 1,
          evidence: ["ch10_keys", "backdoor", "ch09_quiet"],
          broken:
            "„A redőny nem mozdult, az udvari kulcs pedig eltűnt a horogról. Aki kiment, hátul ment ki, az udvarba.”",
          fail: "„Ez még belefér az én történetembe. Mondjon valamit, ami nem fér bele: mi történt hátul?”",
        },
        {
          statements: [
            "A kulcsot ő vitte el, hogy az udvar felé terelje a gyanút.",
            "A zár kívülről is ugyanúgy zárható, mint belülről.",
            "A kulcs a testen sem volt.",
          ],
          lie: 0,
          evidence: ["ch10_keys", "backdoor"],
          broken:
            "„Aki az udvar felé terelné a gyanút, nyitva hagyja az ajtót. A bezárt ajtó éppen rá mutatott, a kulcsos társra. Maga ellen nem gyárt az ember.”",
          fail: "„Ebben nincs mit vitatnia. Azt mondja meg, hol volt az a kulcs, és hol nem.”",
        },
        {
          statements: [
            "A házirend szerint a kapu este tízkor zár.",
            "Aznap is elhúzhatta a zárást. Ki figyeli percre az órát?",
            "Aki a kapun kívül reked, az csak lakó segítségével jut be.",
          ],
          lie: 1,
          evidence: ["ch10_gatebook"],
          broken:
            "„Huszonkét óra, kapu zárva. Golyóstollal, aznap, a saját füzetébe. Nem nyolc év múlva emlékszik rá.”",
          fail: "„Az emberek késnek, ügyvéd úr. Mutasson papírt arról az estéről.”",
        },
        {
          statements: [
            "Az út gyalog, sietve is huszonhat perc.",
            "Taxiba ült. Öt perc az egész, tíz előtt már az udvarban volt.",
            "A blokkot a sörözőben ütötték, 21:38-kor.",
          ],
          lie: 1,
          evidence: ["ch10_barkeep"],
          broken:
            "„Az utolsó forintját a pulton hagyta, és gyalog indult haza. A csapos látta. Taxira nem maradt, buszra sem.”",
          fail: "„Taxi mindig akad. Azt mondja meg, miből fizette volna, és ki látta elmenni.”",
        },
        {
          statements: [
            "Akkor még a kapuzárás előtt ölte meg, és csak utána ment inni.",
            "Weisz a faxot 19:42-kor küldte, addig biztosan élt.",
            "Pár perccel kilenc után a szomszéd látta a belvárosban.",
          ],
          lie: 0,
          evidence: ["ch10_gatebook", "ch06_call"],
          broken:
            "„Tízkor Weisz még jó éjt kíván. 22:12-kor Keller még csak ígéri: ma éjjel meglesz. A találkozó akkor még hátravolt.”",
          fail: "„Mutasson valamit, amiből látszik, hogy Weisz akkor még élt, és várt valakire.”",
        },
      ],
      hints: [
        "Fiam, a fiatalabbik nem hazudik szántszándékkal. Ott téved, ahol feltételez, és nem mér.",
        "Ajtó és kulcs: a jegyzőkönyv. Késő zárás: a füzet. Taxi: a csapos. Korábbi gyilkosság: tízkor Weisz még élt.",
        "Rendre: „az utcán ment ki”, „ő vitte el”: kulcsok. „elhúzhatta”: napló. „Taxiba ült”: csapos. „előtt ölte meg”: napló.",
      ],
      solution:
        "Hátul ment ki, nem az utcán. A kulcsot nem a gyanú terelésére vitte el. A kapu nem késett: ott a napló. Taxira nem maradt pénze. És nem ölhetett korábban: tízkor Weisz még élt.",
    },
  },

  objectives: [
    { text: "Terítse ki a helyszíni fotókat Weisz íróasztalán.", done: flag("ch10_photos") },
    { text: "Állítsa a létrát a polchoz.", when: flag("ch10_photos"), done: flag("ch10_ladder") },
    { text: "Tegye a lámpát a krétarajz mellé.", when: flag("ch10_photos"), done: flag("ch10_lamp") },
    { text: "Tegye a főkönyvet a pultra.", when: flag("ch10_photos"), done: flag("ch10_ledger") },
    { text: "Első próba: másszon fel a létrára.", when: flag("ch10_restored"), done: flag("ch10_t1") },
    { text: "Nézze meg az udvari ajtó zárját.", when: flag("ch10_t1"), done: flag("ch10_lock") },
    { text: "Második próba: nyúljon fel az üres helyhez.", when: flag("ch10_lock"), done: flag("ch10_t2") },
    { text: "Harmadik próba: menjen ki a hátsó ajtón.", when: flag("ch10_t2"), done: flag("ch10_yard") },
    { text: "Kérdezze a közös képviselőt a kapuról.", when: flag("ch10_yard"), done: flag("ch10_gate") },
    { text: "Mérje meg az időt a kapunál.", when: flag("ch10_gate"), done: flag("ch10_t3") },
    {
      text: "Menjen vissza a boltba, és a pultnál álljon ki a vád érvei ellen.",
      when: flag("ch10_t3"),
      done: flag("ch10_g0"),
    },
    { text: "Járja végig Weisz utolsó óráját: kezdje az íróasztalnál.", when: flag("ch10_g0"), done: flag("ch10_g1") },
    { text: "Kopogtak a hátsó ajtón.", when: flag("ch10_g1"), done: flag("ch10_g2") },
    { text: "Menjen a létrához.", when: flag("ch10_g2"), done: flag("ch10_g3") },
    { text: "Nézze meg a létra lábát.", when: flag("ch10_g3"), done: flag("ch10_g4") },
    { text: "Menjen a kulcstáblához.", when: flag("ch10_g4"), done: flag("ch10_g5") },
    { text: "Az utcai ajtónál fejezze be az éjszakát.", when: flag("ch10_g5"), done: flag("ch10_done") },
  ],
};
