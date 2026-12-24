/**
 * ch01 — The shop. Pécs, Saturday 22 April 2006, before dawn.
 *
 * The draft's three examinations (shelves, body and ladder, counter and
 * ledger) and, around them: the cleaner, the medical examiner, the lamp, the
 * two doors, Weisz's desk, the afternoon's slips and the torn telegram. The
 * chapter ends when the patrolman's draft report has been put right.
 *
 * Planted for later: the yard key missing from its nail, a lamp that was set
 * down and switched off, a flex too short for the top shelf, Weisz's habit of
 * climbing the ladder himself, a match broken before it lit, no yen in the
 * till. The notebook and the bank's envelope leave for headquarters unread
 * (ch02 opens them).
 */
import type { Chapter, Cond } from "../core/types";
import { paintShelf, SHELF_PIC_H, SHELF_TARGETS, SHELF_W } from "../sets/shop-search";

export const canonChanges = [
  {
    was: "A kis Jókai téren még vizes a macskakő az éjszakai esőtől.",
    now: "A kis Jókai téren még nedves a sárgás kőburkolat az éjszakai esőtől.",
    why: "A Jókai teret sárgás mészkőlapok burkolják, nem macskakő.",
  },
  {
    was: "A hátsó, udvari ajtó kulcsra zárva — belülről.",
    now: "A hátsó, udvari ajtó kulcsra zárva — a kulcs nincs a zárban.",
    why: "Az ajtót a támadó kívülről zárta be; hiányzó kulccsal a „belülről” nem állapítható meg.",
  },
];

const flag = (f: string): Cond => ({ flag: f });
const ev = (e: string): Cond => ({ ev: e });
const no = (f: string): Cond => ({ not: { flag: f } });

/** Everything the draft report can be checked against. */
const ready: Cond = {
  all: [
    ev("gap"),
    ev("death"),
    ev("ledger"),
    ev("backdoor"),
    ev("ch01_lamp"),
    ev("ch01_afternoon"),
    ev("ch01_card"),
    ev("ch01_front"),
    // the two people who have something the report must not do without
    ev("ch01_habit"),
    flag("ch01_coroner"),
  ],
};
const reported = flag("ch01_reported");

/**
 * The painting marks tight spots; a first-time player clicks the thing the intro
 * names, wherever on it: anywhere in the gap, a book on either side, dust on
 * either side.
 */
function shelfTargets() {
  const [gap, card, books, dust] = SHELF_TARGETS;
  return [
    { ...gap, y: 16, h: 85 },
    card,
    { ...books, x: 0, w: 95, also: [{ x: 131, y: 16, w: SHELF_W - 131, h: 66 }] },
    { ...dust, x: 132, w: SHELF_W - 132, also: [{ x: 0, y: dust.y, w: 95, h: dust.h }] },
  ];
}

export const ch01: Chapter = {
  id: "ch01",
  title: "A Jókai Antikvárium",
  dateline: "Pécs, 2006. április 22., hajnal",
  set: "shop",
  variant: "2006",
  player: "detective",

  intro: [
    "Pécs, 2006. április 22., hajnal",
    { sfx: "phone" },
    "A telefon hajnali negyed ötkor szólal meg.",
    "A nyomozó a harmadik csengetésre veszi föl. Fekve, a sötétben, ceruzát keresve.",
    "Az ügyeletes hangja fáradt:",
    { say: "A Jókai Antikvárium, Ferencesek utcája egy.", who: "policeman" },
    { say: "A kis Jókai tér felől nyílik. A takarítónő találta meg. Jöjjön, főnök.", who: "policeman" },
    "Húsz perc múlva a Ferencesek utcáján hagyja a kocsit, és az utolsó métereket gyalog teszi meg.",
    "A kis Jókai téren még nedves a sárgás kőburkolat az éjszakai esőtől.",
    "Szemközt az Elefántos ház spalettái csukva. A szökőkút vájatában megállt a víz.",
    "A bolt cégére fölött kialudt a lámpa: JÓKAI ANTIKVÁRIUM — RÉGI ÉS RITKA KÖNYVEK, FERENCESEK UTCÁJA 1.",
    "A kirakatban két kötet fatámaszon. Az ajtó nyitva, a küszöbön egy egyenruhás őrmester félreáll.",
    "Weisz Gábor, hatvannégy éves, a város legjobb antikváriusa, a létra tövében fekszik a saját boltjában.",
    "A mentőorvos csak a halál beálltát tudja megállapítani.",
    "Összecsukja a táskáját, biccent az orvosszakértőnek, és kimegy a térre rágyújtani.",
    { card: { title: "A bolt — helyszíni szemle", sub: "Jókai tér, 2006. április 22." } },
    "Könyvszag, porszag, és az a másik, amit az ember sosem szokik meg.",
    "A bolt hátsó traktusában áll a magas létra. A pult mögött nyitva a főkönyv.",
    {
      say: "Jó reggelt, főnök. A technikus a padlóval végzett, lehet járni. A számozott táblákat tessék kikerülni.",
      who: "sergeant",
    },
    "A nyomozó fölhúzza a gumikesztyűt, és elővesz egy kockás noteszt. Először mindig végigjárja a helyet.",
    "Járás: kattintson oda, ahová menni akar, vagy használja a WASD-t és a nyilakat. Megvizsgálni: kattintás, vagy E. Ami számít, a noteszbe kerül: J.",
  ],

  hotspots: [
    // ------------------------------------------------------------------ people
    {
      id: "ch01.cleaner",
      set: "shop",
      at: "cleaner",
      label: "A takarítónő",
      steps: [{ if: flag("ch01_cleaner"), then: [{ goto: "cleaner_menu" }], else: [{ goto: "cleaner_first" }] }],
    },
    {
      id: "ch01.coroner",
      set: "shop",
      at: "coroner",
      label: "Az orvosszakértő",
      steps: [{ if: flag("ch01_coroner"), then: [{ goto: "coroner_menu" }], else: [{ goto: "coroner_first" }] }],
    },
    {
      id: "ch01.policeman",
      set: "shop",
      at: "policeman",
      label: "Az őrmester",
      steps: [
        {
          if: reported,
          then: [
            { say: "Átírtam, főnök. Most rövidebb, de minden szavát vállalom.", who: "sergeant" },
            "Az utcai ajtón át lehet indulni a kapitányságra.",
          ],
          else: [{ if: ready, then: [{ goto: "report" }], else: [{ goto: "police_menu" }] }],
        },
      ],
    },

    // ------------------------------------------------------- the draft's three
    {
      id: "ch01.shelves",
      set: "shop",
      at: "ladder",
      label: "A polcok átvizsgálása",
      steps: [
        {
          if: ev("gap"),
          then: [
            "Még egyszer fölnéz. A hézag ott van a legfelső sorban, pontosan a létra fölött.",
            {
              choice: [
                {
                  label: "Újra fölmegy",
                  steps: [
                    { view: "ladder_top" },
                    "A legfelső polc karnyújtásnyira. Lent a bolt: a kréta, a pult, az utcai front.",
                    { view: null },
                  ],
                },
                {
                  label: "A létra fokait nézi meg",
                  steps: [
                    "Kopott bükkfa, a fokok közepe világosra taposva. A technikus grafitpora szürkíti mindet.",
                    "Használható nyom nem lesz rajtuk. Aki naponta tízszer föllép, az mindent összeken a sajátjával.",
                  ],
                },
                { label: "Lent marad", steps: [] },
              ],
            },
          ],
          else: [{ goto: "shelves" }],
        },
      ],
    },
    {
      id: "ch01.body",
      set: "shop",
      at: "body",
      label: "A test és a létra",
      steps: [
        {
          if: ev("death"),
          then: [
            "Weiszt elvitték. A krétavonal maradt, meg az egyes számú tábla az alacsony polc sarkánál.",
            "A nyomozó nem lép bele a rajzba. Babona, de nem árt.",
          ],
          else: [{ goto: "body" }],
        },
      ],
    },
    {
      id: "ch01.ledger",
      set: "shop",
      at: "ledger",
      label: "A pult és a főkönyv",
      steps: [
        {
          if: ev("ledger"),
          then: [
            "Az utolsó lap: „M. — Isztambul? — péntek este.” Alatta a jen. A kérdőjel nem tűnt el.",
            "Aki a saját főkönyvében kérdez, az még nem döntött. Vagy nem akarja, hogy más tudja, mit döntött.",
          ],
          else: [{ goto: "ledger" }],
        },
      ],
    },

    // ----------------------------------------------------------------- the rest
    {
      id: "ch01.till",
      set: "shop",
      at: "counter",
      label: "A kassza és a cetlik",
      steps: [
        {
          if: ev("ch01_afternoon"),
          then: ["A cetlik most sorban állnak egy bűnjeltasakban. Tibor fél öt körül jött. Weisz hatkor zárt."],
          else: [{ goto: "till" }],
        },
      ],
    },
    {
      id: "ch01.lamp",
      set: "shop",
      at: "lamp",
      label: "Az olvasólámpa",
      steps: [
        {
          if: ev("ch01_lamp"),
          then: ["A lámpa a helyén marad, amíg le nem fényképezik még egyszer, mérőszalaggal."],
          else: [{ goto: "lamp" }],
        },
      ],
    },
    {
      id: "ch01.frontdoor",
      set: "shop",
      at: "door_street",
      label: "Az utcai ajtó",
      when: { not: reported },
      steps: [
        {
          if: ev("ch01_front"),
          then: ["A zár ép, a redőny föl van húzva. Kint a téren már dereng."],
          else: [
            "A zárnyelv és a tok ép, feszítés nyoma sehol. Fönt görbe rugón rézcsengő lóg.",
            "A nyomozó egy ujjal megérinti az ajtólapot. A csengő azonnal megszólal, élesen.",
            "Mindenki odakapja a fejét. Az őrmester a redőnyre mutat: az meg, ha csattan, az egész teret fölveri.",
            { say: "A redőny le volt engedve, mikor a néni jött. Belülről a villany lekapcsolva.", who: "sergeant" },
            "A bolt ajtaja zárva volt, a redőny lehúzva: zárás utáni időpont.",
            "Vagy valaki azt akarta, hogy zárásnak lássék. A nyomozó ezt is beírja, zárójelben.",
            { ev: "ch01_front" },
          ],
        },
      ],
    },
    {
      id: "ch01.backdoor",
      set: "shop",
      at: "door_courtyard",
      label: "A hátsó, udvari ajtó",
      steps: [{ if: ev("backdoor"), then: [{ goto: "backdoor_again" }], else: [{ goto: "backdoor" }] }],
    },
    {
      id: "ch01.keyhook",
      set: "shop",
      at: "keyhook",
      label: "A kulcstábla",
      steps: [
        "Kulcstábla a falon, három horog, három papírcédula Weisz betűivel: PINCE, PADLÁS, UDVAR.",
        "Az első kettőn kulcs lóg. A harmadik horog üres.",
        {
          if: flag("ch01_oneKey"),
          then: ["Egyetlen kulcs, mondta a takarítónő. Nincs a zárban, és nincs itt."],
          else: ["Hány kulcsa van az udvari ajtónak? Ezt meg kell kérdezni attól, aki takarít."],
        },
      ],
    },
    {
      id: "ch01.desk",
      set: "shop",
      at: "desk",
      label: "Weisz íróasztala",
      steps: [{ if: ev("ch01_card"), then: [{ goto: "desk_again" }], else: [{ goto: "desk" }] }],
    },
    {
      id: "ch01.basket",
      set: "shop",
      at: "basket",
      label: "A papírkosár",
      steps: [
        {
          if: ev("ch01_telegram"),
          then: ["A kosár alján ceruzaforgács és egy almacsutka. A távirat már a tasakban van."],
          else: [
            "Fonott kosár az asztal mellett. A tetején három papírgombóc.",
            "Kettő régi árjegyzék. A harmadik csíkokra tépett távirat, a szalagos angol szöveg fölött ceruzaírás.",
            "Weisz lefordította magának. A nyomozó a csíkokat egymás mellé rakja az asztal szélén.",
            { puzzle: "ch01_telegram" },
            { sfx: "paper" },
            "Tokió. Egy bizonyos Ito előleget adott át egy közvetítőnek, és a közvetítő majd jelentkezik.",
            "A közvetítőnek se neve, se címe, se időpontja. És a kasszában forint van, jen egy sem.",
            { ev: "ch01_telegram" },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------ extras
    {
      id: "ch01.shelfLow",
      set: "shop",
      at: "shelf_low",
      label: "Az alacsony polc sarka",
      steps: [
        "Derékig érő könyvespolc a hátsó falnál. A tetején földgömb, a sarka éles, rézveret nélkül.",
        "A sarkon sötét folt és néhány ősz hajszál. A technikus már körberajzolta, mintát vett.",
        "A létra lábától idáig körülbelül egy ember hossza. Aki onnan hátraesik, ide érkezik a feje.",
      ],
    },
    {
      id: "ch01.window",
      set: "shop",
      at: "window",
      label: "A kirakat",
      steps: [
        "A kirakat üvegén belülről tükörírással a bolt neve. Mögötte a tér, vizes, sárgás kőlapokkal.",
        "Szemközt a sárga Elefántos ház, meredek piros tetővel. A sarkán, vaskonzolon, a kis bádogelefánt.",
        "Balra fehér ház nagy, íves kapuval. Középen a millenniumi szökőkút töredezett mészkősziklái.",
        "Az étterem székei összeláncolva. A térre néző ablakok közül egyetlenben sem ég villany.",
        "Éjjel ez a tér üres. Aki itt átvág, azt legföljebb egy álmatlan ember látja.",
      ],
    },
    {
      id: "ch01.cellar",
      set: "shop",
      at: "cellar",
      label: "A pinceajtó",
      steps: [
        "Csapóajtó a raktár padlójában, vaskarikával. Fölülről lakat zárja.",
        "A deszkán és a lakaton vastag, egyenletes por. Ide hetek óta senki nem nyúlt.",
        "A nyomozó ennyit ír fel: pince felől senki. Egy úttal kevesebb.",
      ],
    },
    {
      id: "ch01.coat",
      set: "shop",
      at: "coat",
      label: "Weisz kabátja",
      steps: [
        "Barna ballonkabát a fogason, az egyik vállán még nedves folt. Pénteken járt kint az esőben. Hogy mikor, azt a kabát nem mondja meg.",
        "A technikus a zsebeket már kiforgatta, a leltár a fogasra tűzve: buszbérlet, ceruzacsonk, két mentolcukor.",
        "Kulcs nincs benne. Az utcai ajtó kulcsa a nadrágzsebben volt, a karikán. Udvari kulcs azon sem.",
      ],
    },
    {
      id: "ch01.shelvesLeft",
      set: "shop",
      at: "shelves",
      label: "A bal oldali polcsor",
      steps: [
        "Padlótól a falécig könyv: helytörténet, lexikonok, kották, egy egész sor Jókai.",
        "Itt rend van. Se kihúzott kötet, se feldőlt sor.",
        "Aki valamit elvitt innen, az pontosan tudta, mit akar, és hol keresse. Ha vitt egyáltalán.",
      ],
    },
    {
      id: "ch01.cabinet",
      set: "shop",
      at: "cabinet",
      label: "Az üveges szekrény",
      steps: [
        "Zárható üveges szekrény a ritkaságoknak. Az üveg ép, a zár ép, bent négy bőrkötés.",
        "Az árcédulák öt- és hatjegyű számok. Egy közönséges betörő ezt törte volna be először.",
        "Nem közönséges rablás. Vagy nem is rablás.",
      ],
    },

    // ------------------------------------------------- the way out, at the end
    {
      id: "ch01.leave",
      set: "shop",
      at: "exit",
      label: "Jelentés a kapitányságon",
      when: reported,
      steps: [
        {
          choice: [
            {
              label: "Jelentés a kapitányságon",
              steps: [
                { flag: "ch01_left" },
                { sfx: "door" },
                "Megszólal a csengő. A téren már világos, a kőlapokról fölszáll a pára.",
                "A szemközti ablakban idős férfi áll atlétában, kávéscsészével. Nézi, ki jön ki a boltból.",
                { end: true },
              ],
            },
            { label: "Még körülnéz", steps: [] },
          ],
        },
      ],
    },
  ],

  actors: [
    { who: "weisz", set: "shop", at: "body", pose: "lie", when: no("ch01_removed") },
    { who: "cleaner", set: "shop", at: "cleaner", pose: "sit" },
    { who: "coroner", set: "shop", at: "coroner", pose: "stand" },
    { who: "sergeant", set: "shop", at: "policeman", pose: "stand" },
  ],

  scripts: {
    // ----------------------------------------------------------------- cleaner
    cleaner_first: [
      "Idős asszony ül egy széken, kabátban. A vödör és a felmosó mellette, érintetlenül.",
      "A kulcsa zsinóron lóg a nyakában, és a kezével fogja, mintha elvehetnék.",
      { say: "Az orvos úr mondta, hogy üljek le. Azóta ülök.", who: "cleaner" },
      {
        say: "Szombatonként hajnalban jövök, hétkor már a piacon kell lennem. Felhúztam a redőnyt, kinyitottam a saját kulcsommal.",
        who: "cleaner",
      },
      { say: "Sötét volt. Szóltam, hogy jó reggelt. Azt hittem, elaludt.", who: "cleaner" },
      { say: "Aztán meggyújtottam a kislámpát a pulton, és megláttam.", who: "cleaner" },
      { say: "Nem nyúltam hozzá semmihez. Kiszaladtam a térre, és onnan telefonáltam.", who: "cleaner" },
      { flag: "ch01_cleaner" },
      { goto: "cleaner_menu" },
    ],
    cleaner_menu: [
      {
        choice: [
          {
            label: "Ki szokott fölmenni a létrára?",
            once: true,
            steps: [
              { say: "Csak ő. Más nem is mehetett föl.", who: "cleaner" },
              {
                say: "Gábor úr mindig maga ment föl. Vevőt soha nem engedett a létrára. Még engem sem.",
                who: "cleaner",
              },
              {
                say: "Ha valaki kért valamit föntről, ő hozta le. Akkor is, ha fájt a térde. Főleg akkor.",
                who: "cleaner",
              },
              "A nyomozó felírja, és aláhúzza egyszer. Aki a létrán volt, az valószínűleg mutatni akart valamit.",
              { ev: "ch01_habit" },
              { goto: "cleaner_menu" },
            ],
          },
          {
            label: "Az udvari ajtóról",
            once: true,
            steps: [
              { say: "Annak egy kulcsa van, egyetlenegy. Ott lóg a horgon, az ajtó mellett.", who: "cleaner" },
              {
                say: "Gábor úr onnan vette le, oda akasztotta vissza. Még a szemetet sem vitte ki nélküle.",
                who: "cleaner",
              },
              { say: "Nincs ott? Az nem lehet.", who: "cleaner" },
              "Fölállna, hogy megnézze. A nyomozó megkéri, hogy maradjon ülve.",
              { flag: "ch01_oneKey" },
              { goto: "cleaner_menu" },
            ],
          },
          {
            label: "Kik jártak ide rendszeresen?",
            once: true,
            steps: [
              { say: "Tibor úr, a társa. Baráth Tibor. Harminc éve ismerik egymást.", who: "cleaner" },
              {
                say: "Olyanok, mint két testvér. Úgy veszekszenek, hogy Tibor úr kiabál, Gábor úr hallgat, aztán egy tányérból esznek.",
                who: "cleaner",
              },
              { say: "Meg tanárok, gyűjtők. A levéltárból egy úr, aki mindig csak nézeget.", who: "cleaner" },
              { goto: "cleaner_menu" },
            ],
          },
          {
            label: "Milyen volt mostanában?",
            once: true,
            steps: [
              { say: "Keveset aludt. Egyszer hajnalban itt találtam, kabátban, a hátsó ajtónál.", who: "cleaner" },
              { say: "Azt mondta, huzat van. Nem volt huzat.", who: "cleaner" },
              { say: "És a nagy könyvét emlegette. Hogy az nem lesz mindig ott fönt.", who: "cleaner" },
              "Az asszony a felső polc felé int, oda se nézve. Ennyi év után tudja, mi hol van.",
              { goto: "cleaner_menu" },
            ],
          },
          {
            label: "Dohányzott Weisz úr?",
            if: ev("ch01_match"),
            once: true,
            steps: [
              { say: "Soha. A könyvek közt? Aki itt rágyújtott, azt kiküldte a térre.", who: "cleaner" },
              { say: "Gyufát se tartott. A teát villanyrezsón főzte.", who: "cleaner" },
              { goto: "cleaner_menu" },
            ],
          },
          { label: "Pihenjen most", steps: [] },
        ],
      },
    ],

    // ----------------------------------------------------------------- coroner
    coroner_first: [
      "Ősz, sovány ember, a szemüvege a homlokára tolva. A kesztyűjét már lehúzta.",
      { say: "Orvosszakértő. Maga az ügy gazdája? Akkor előre szólok.", who: "coroner" },
      {
        say: "Amit most mondok, előzetes. A boncolás megerősítheti, vagy az ellenkezőjét mondhatja.",
        who: "coroner",
      },
      {
        say: "A jobb halántékán zúzódás, alatta valószínűleg törés. Éles perem, nem ököl és nem szerszám.",
        who: "coroner",
      },
      { say: "A hullamerevség már teljes. Este halt meg, nem hajnalban.", who: "coroner" },
      { flag: "ch01_coroner" },
      { goto: "coroner_menu" },
    ],
    coroner_menu: [
      {
        choice: [
          {
            label: "Hány órakor?",
            once: true,
            steps: [
              { say: "Este hat és éjfél között. Ennél szűkebbet most nem írok alá.", who: "coroner" },
              { say: "És a boncolás után se várjon percet. Aki percet mond, az regényt ír.", who: "coroner" },
              { goto: "coroner_menu" },
            ],
          },
          {
            label: "Ütés vagy esés?",
            once: true,
            steps: [
              { say: "A seb alakja a polc sarkára illik. Hogy miért esett, az nem orvosi kérdés.", who: "coroner" },
              {
                say: "Annyit látok: a jobb keze körme alatt faszálka, az ujjbegyein horzsolás. Kapaszkodott.",
                who: "coroner",
              },
              { say: "Aki elájul, az nem kapaszkodik.", who: "coroner" },
              { goto: "coroner_menu" },
            ],
          },
          {
            label: "Azonnal meghalt?",
            once: true,
            steps: [
              { say: "Azt majd a boncolásnál látom. Itt a helyszínen nem találgatok.", who: "coroner" },
              {
                say: "Ha a családja kérdezi: mondja azt, hogy nem volt rá ideje félni. Azt hiszem, igaz.",
                who: "coroner",
              },
              { say: "Családja nincs.", who: "sergeant" },
              { say: "Akkor magának mondtam.", who: "coroner" },
              { goto: "coroner_menu" },
            ],
          },
          { label: "Várom a jegyzőkönyvet", steps: [] },
        ],
      },
    ],

    // --------------------------------------------------------------- policeman
    police_menu: [
      {
        choice: [
          {
            label: "Mikor jött a bejelentés?",
            once: true,
            steps: [
              {
                say: "Négy óra előtt pár perccel, a takarítónő mobiljáról. Négy órakor már itt voltunk.",
                who: "sergeant",
              },
              { goto: "police_menu" },
            ],
          },
          {
            label: "Látott valakit a téren?",
            once: true,
            steps: [
              { say: "Egy locsolóautót meg egy macskát. A cukrászda hétkor nyit, a többi alszik.", who: "sergeant" },
              {
                say: "A szemközti postás mondta az ablakból, hogy majd bemegy vallomást tenni, ha megfőtt a kávéja.",
                who: "sergeant",
              },
              { goto: "police_menu" },
            ],
          },
          {
            label: "Hová nyílik a hátsó ajtó?",
            once: true,
            steps: [
              {
                say: "A ház udvarára. Körfolyosó, lakások, valami kiadó szobák. A kapu az utca felől van.",
                who: "sergeant",
              },
              { say: "A lakókat hétkor kezdjük végigkérdezni, ahogy világos lesz.", who: "sergeant" },
              { goto: "police_menu" },
            ],
          },
          {
            label: "Mi hiányzik még?",
            steps: [{ goto: "missing" }],
          },
          { label: "Csak folytassa", steps: [] },
        ],
      },
    ],
    missing: [
      {
        if: { all: [ev("gap"), ev("death"), ev("ledger")] },
        then: [
          {
            say: "A három fő dolog megvan, főnök. A lámpa, a két ajtó, a fiók meg a pénteki cetlik se maradjanak ki.",
            who: "sergeant",
          },
          {
            say: "A nénit meg az orvos urat se hagyja ki. Ha mind megvan, megírom a jelentést, és átnézheti.",
            who: "sergeant",
          },
        ],
        else: [{ say: "A szokásos sorrend: a polcok, a test a létrával, aztán a pult a főkönyvvel.", who: "sergeant" }],
      },
    ],

    // ----------------------------------------------------------------- shelves
    shelves: [
      { say: "A létrát lefényképeztük és beporoztuk. Föl lehet menni, csak óvatosan.", who: "sergeant" },
      "A nyomozó a kesztyűs kezét a korlátra teszi, és fokról fokra fölmegy. Fönt a por szaga erősebb.",
      { view: "ladder_top" },
      "Innen az egész utcai oldal egyetlen pillantással befogható: a kirakat, az ajtó, fölötte a rézcsengő.",
      "Aki itt állt, úgy nézhetett le a boltjára, mint hajóskapitány a fedélzetre.",
      { view: null },
      "Aztán a polcra néz. A legfelső sorban, karnyújtásnyira, megszakad a gerincek sora.",
      { puzzle: "ch01_dust" },
      { sfx: "camera" },
      "Bizonyíték: A legfelső polcon, magasan, egy kötetnyi üres hely.",
      "A por rajza szerint napokig állt ott valami — egy vaskos, régi könyv.",
      "A cédula a polc élén:",
      "VERNE GYULA: UTAZÁS A FÖLD KÖRÜL NYOLCZVAN NAP ALATT — ELSŐ MAGYAR KIADÁS, 1875.",
      "A bolt legértékesebb darabja.",
      "Nincs sehol.",
      { ev: "gap" },
      "Hogy mikor vették le, a por nem mondja meg. Csak annyit, hogy nem régen.",
    ],

    // -------------------------------------------------------------------- body
    body: [
      "A nyomozó a kréta mellé guggol. Előbb csak néz, a kezét a térdén tartja.",
      "Kötött mellény, ingujj föltűrve, az egyik papucs lecsúszva. Munkaruha. Nem készült sehova, vendégséghez sem öltözött.",
      "Az óra a csuklóján még jár. A szemüvege félrecsúszott.",
      "A létra két lába alatt friss, ívelt karc a parkettán. Így akkor karcol, ha súly van rajta: valaki állt rajta, amikor elmozdult.",
      "A jobb kéz ujjai begörbülve. A köröm alatt világos faszálka, olyan, mint a létra bükkfája.",
      { say: "Látja a kezét? Nem ájultan jött le onnan. Előzetesen: kapaszkodott.", who: "coroner" },
      { sfx: "camera" },
      "Bizonyíték: Weisz a létra tövében fekszik, a halántékán zúzódás — az esés iránya a polc felől.",
      "A noteszbe ennyi kerül: A halál zárás után állt be; dulakodás a létránál. Mellé kérdőjel, kicsi.",
      "A kérdőjel a boncolásnak szól. A nyomozó nem szereti, ha a saját mondata előbb kész, mint az orvosé.",
      { ev: "death" },
      { sfx: "door" },
      "Két ember hordágyat hoz az utcai ajtón. Megszólal a csengő. Senki nem néz föl.",
      "Letakarják, és kiviszik a térre. A padlón marad a krétarajz, a számtáblák és a létra.",
      { flag: "ch01_removed" },
    ],

    // ------------------------------------------------------------------ ledger
    ledger: [
      "A pult mögött, a zöld búrás pultlámpa alatt, vászonkötésű főkönyv. A ceruza még benne, keresztben.",
      "Weisz mindent beírt: vétel, eladás, ár, néha a vevő szokásait is. „Alkuszik.” „Nem alkuszik, gyanús.”",
      "A nyomozó kesztyűs ujjal, a lap sarkánál fogva lapoz. Hetek óta semmi szokatlan.",
      "Aztán az utolsó oldal.",
      { sfx: "page" },
      "Bizonyíték: A főkönyv utolsó bejegyzése, Weisz kézírásával, péntekről: M. — Isztambul? — péntek este.",
      "Alatta egy összeg, jen-jellel: ¥ — előleg, Ito, Tokió.",
      "Valaki nagyon messziről fizetett előleget valamire.",
      "A tételhez nincs könyvcím, nincs sorszám, nincs átvételi jel. Weisz mindig tett átvételi jelet.",
      { ev: "ledger" },
    ],

    // -------------------------------------------------------------------- till
    till: [
      "Régi pénztárgép, mellette a tűre szúrt cetlik. A fiók nincs kulcsra zárva.",
      "Benne a váltópénz, és gumival átkötve a napi bevétel: negyvenezer forint. Senki nem nyúlt hozzá.",
      "A kézzel írt cetliken se óra, se sorszám. Weisz úgy szúrta föl őket, ahogy jöttek, a technikus meg leemelte és összekeverte.",
      "A nyomozó egyenként a pultra teríti őket. Aki sorba rakja, látja Weisz péntek délutánját.",
      { puzzle: "ch01_afternoon" },
      { sfx: "paper" },
      "Térkép, cukrász, két kávé, egy kiabálás, hat kötet Jókai, zárás.",
      "Fél öt körül járt itt valaki, akit Weisz Tibornak hívott. Veszekedtek. Aztán a férfi elment.",
      "És Weisz még utána is eladott, összeszámolt, lezárta a gépet. Hatkor élt, és dolgozott.",
      { ev: "ch01_afternoon" },
    ],

    // -------------------------------------------------------------------- lamp
    lamp: [
      "Az olvasólámpa a földön, kikapcsolva.",
      "Zöld búra, sárgaréz talp. Az oldalán fekszik, két lépésre a létrától, de a búra ép, az izzó is ép.",
      "Az asztal porában ott a helye, egy tiszta kör. Onnan hozták ide.",
      "A nyomozó megemeli a zsinórt. A létra lábáig talán még elér, a legfelső polcig soha.",
      "Ha magasról esik le, a búra elpattan. Ha valaki világítani akar vele odafönt, nem tudja fölvinni.",
      "Ez nem leesett. Valaki letette ide, és lekapcsolta. Hogy ki és mikor, azt a lámpa nem mondja meg.",
      { ev: "ch01_lamp" },
    ],

    // ---------------------------------------------------------------- backdoor
    backdoor: [
      "A könyvfal mögött keskeny raktár, a végében zöldre festett deszkaajtó, két vaspánttal.",
      "A retesz el van húzva. A nyomozó két ujjal, a kilincs tövénél próbálja: nem nyílik.",
      "A kulcslyukon át szürke fény. Ha volna benne kulcs, nem látna át.",
      "A hátsó, udvari ajtó kulcsra zárva — a kulcs nincs a zárban.",
      "Az ajtó melletti kulcstáblán az egyik horog üres. Fölötte cédula: UDVAR.",
      { ev: "backdoor" },
      "Leguggol, a zseblámpát laposan a padlóhoz tartja. A küszöb mellett, a repedésben, fehér pálcika.",
      "Egy gyufaszál, kettétörve. A feje ép: el sem égett.",
      "Lehet egyhetes is. A nyomozó azért odahívja a technikust: előbb fénykép, aztán boríték.",
      { ev: "ch01_match" },
    ],
    backdoor_again: ["Az ajtó zárva. A küszöb mellől a technikus már borítékba tette a törött gyufát."],

    // -------------------------------------------------------------------- desk
    desk: [
      "Régi íróasztal, rajta írógép, tárcsás telefon, egy nagyító. A lámpa helyén tiszta kör a porban.",
      "Legfölül egy foltos francia példány, nyitva a címlapnál: Hetzel, Paris, 1873.",
      "A középső fiókon négyjegyű számzár. Fölötte rajzszöggel kitűzött cédula, Weisz betűivel:",
      "„Elfelejtetted a számot, Gábor? Arra az évre nyílik, amikor Fogg úr magyarul is útnak indult.”",
      {
        if: ev("gap"),
        then: [{ goto: "desk_open" }],
        else: [
          "Fogg úr az, aki nyolcvan nap alatt kerülte meg a Földet. Az év le van írva a boltban: a polcokon kell keresni.",
        ],
      },
    ],
    desk_open: [
      { puzzle: "ch01_desk" },
      { sfx: "lock" },
      "A fiók halkan kicsúszik. Felül katalóguscédula, gondosan gépelve, a sarka megpuhult a fogdosástól.",
      "„Verne: Utazás a Föld körül. Pest, 1875. Saját példány.” Alatta piros ceruzával, kétszer aláhúzva: NEM ELADÓ.",
      "A nyomozó a főkönyvre gondol. Aki ezt a cédulára írja, miért könyvel el valakitől előleget?",
      "Alatta fénykép: két fiatalember egy árverési teremben. A hátán: „Tibor és én, az első közös vételünk.”",
      "Felbontott banki boríték, nem Weisznek címezve. Alul vászonkötésű notesz.",
      "A technikus mind a kettőt tasakba csúsztatja. Ezeket a kapitányságon, jegyzőkönyv mellett fogják átlapozni.",
      { ev: "ch01_card" },
    ],
    desk_again: [
      "A fiók nyitva, üresen. A leltár a tetején: cédula, fénykép, boríték, notesz.",
      "Az írógépben fehér lap, egyetlen sorral: „Tisztelt Uram!” Weisz nem jutott tovább.",
    ],

    // ------------------------------------------------------------------ report
    report: [
      { say: "Megírtam a jelentés fogalmazványát, főnök. Mielőtt beadom, nézze át.", who: "sergeant" },
      "Az őrmester gömbölyű betűkkel ír, és szeret kerek történetet. A nyomozó ceruzát vesz elő.",
      { puzzle: "ch01_report" },
      { sfx: "stamp" },
      "Áthúzza a négy sort, és visszaadja. „Amit nem látott, azt ne írja le. Amit nem tud, az kérdés.”",
      { say: "Értettem. Csak úgy kerekebb volt.", who: "sergeant" },
      "Ami megmarad: egy halott a létránál, egy üres hely a polcon, egy eltűnt kulcs és egy betű a főkönyvben.",
      "És egy név, amely egy cukrászblokk hátára van írva.",
      { flag: "ch01_reported" },
    ],
  },

  evidence: {
    gap: {
      name: "Üres hely a legfelső polcon",
      text: "A Verne-első kiadás (1875) hiányzik a polcról",
    },
    death: {
      name: "A halál körülményei",
      text: "A halál zárás után állt be; dulakodás a létránál. Zúzódás a halántékon. Előzetes: percre pontos idő nincs.",
    },
    ledger: {
      name: "Az utolsó bejegyzés",
      text: "Főkönyv: „M. — Isztambul” + japán előleg (Ito)",
    },
    backdoor: {
      name: "Az udvari ajtó",
      text: "A hátsó ajtó kulcsra zárva, a kulcs nincs a zárban, és a helyén, a horgon sincs.",
    },
    ch01_front: {
      name: "Az utcai ajtó",
      text: "Zárva volt, a redőny lehúzva; a takarítónő a saját kulcsával nyitotta. A zár ép, feszítésnyom nincs.",
    },
    ch01_lamp: {
      name: "Az olvasólámpa",
      text: "A földön fekszik, épen, kikapcsolva. A zsinórja rövid, a legfelső polcig nem ér. Nem leesett: letették.",
    },
    ch01_afternoon: {
      name: "Péntek délután",
      text: "„Tibor” fél öt körül jött, veszekedés után elment. Weisz még eladott, 18:03-kor zárt. A bevétel megvan.",
    },
    ch01_card: {
      name: "Katalóguscédula",
      text: "Weisz saját cédulája a Verne 1875-ös kiadásáról: „Saját példány. NEM ELADÓ.”",
    },
    ch01_habit: {
      name: "A létra szokása",
      text: "A takarítónő: Weisz mindig maga ment fel a létrára, vevőt soha nem engedett rá.",
    },
    ch01_telegram: {
      name: "Tokiói távirat",
      text: "Április 18.: Ito az előleget egy közvetítőnek adta át, az majd jelentkezik, és a kötetet neki kell adni.",
    },
    ch01_match: {
      name: "Törött gyufaszál",
      text: "Az udvari ajtó küszöbénél, el nem égett, kettétört gyufa. Weisz nem dohányzott.",
    },
  },

  puzzles: {
    ch01_dust: {
      kind: "search",
      title: "A legfelső polc",
      intro: "Nézze meg, mit mond a por, a cédula és a szomszéd kötetek. Négy dolog számít.",
      width: SHELF_W,
      height: SHELF_PIC_H,
      paint: paintShelf,
      targets: shelfTargets(),
      hints: [
        "Fiam, ahol valami hiányzik, előbb a hűlt helyét vallassa ki, aztán sajnálja a kötetet.",
        "A deszkát a hézagban, a cédulát alatta, a kötetet balra, és a port jobbra, a polc elején.",
        "Négy kattintás: a tiszta folt, a cédula, a bal oldali gerincek, a sima por a hézagtól jobbra.",
      ],
      solution:
        "A tiszta folt: itt állt a kötet, és nemrég vették le. A cédula: melyik. Az egyenes szomszédok: senki nem kapkodott. A sima por: aki levette, nem kapaszkodott. Ismerte a polcot.",
    },
    ch01_afternoon: {
      kind: "order",
      title: "Péntek délután",
      intro: "Hat cetli, sorszám nélkül. Rakja sorba őket, ahogyan Weisz délutánja telt.",
      items: [
        "Előjegyzés: „Baranya-térkép. A vevő még gondolkodik, visszajön.”",
        "Nyugta: „Baranya-térkép, 12 000 Ft. Mégis visszajött érte.”",
        "Cetli a cukrásznak: „Elkelt a térkép! Két kávét kérek, fél ötre jön Tibor.”",
        "Cukrászblokk, a hátán: „Tibor kiabált, a kávéját sem itta meg. Elviharzott.”",
        "Nyugta: „Jókai, 6 kötet, 28 000 Ft. Ez a vevő legalább nem kiabált.”",
        "Zárószalag: „Napi forgalom: 40 000 Ft, két tétel. 18:03.”",
      ],
      fail: "Így nem történhetett. Nézze, melyik cetli tud a másikról.",
      hints: [
        "Fiam, mindegyik cetli tud valamit az előzőről. Azt keresse, amelyik még semmiről sem tud.",
        "A térkép előbb csak érdekli a vevőt, aztán elkel. A kávét előbb rendelik, aztán hagyják kihűlni.",
        "Előjegyzés, térképnyugta, cetli a cukrásznak, a kávéblokk, Jókai-nyugta, végül a zárószalag.",
      ],
      solution:
        "Előbb az előjegyzés, aztán a térkép eladása, a kávérendelés, a kihűlt kávé, a Jókai-nyugta, végül 18:03-kor a zárószalag. A veszekedés fél öt körül volt, és Weisz utána még eladott. Élt, és rendben volt.",
    },
    ch01_desk: {
      kind: "lock",
      title: "Weisz fiókja",
      intro: "Négyjegyű számzár. A cédula szerint arra az évre nyílik, amikor Fogg úr magyarul is útnak indult.",
      code: "1875",
      clue: "Magyarul. Nem franciául.",
      fail: "A zár nem enged. Melyik évben jelent meg a könyv magyarul?",
      hints: [
        "Fiam, Fogg úr papíron franciának született, de itt a magyar útlevele a kérdés.",
        "Az asztalon fekvő francia kiadás éve becsapós. A felső polc cédulája a magyarét írja.",
        "Az első magyar kiadás éve: ezernyolcszázhetvenöt. Üsse be: 1875.",
      ],
      solution:
        "1875. A cédula a polcon az első magyar kiadás évét írja; a francia eredeti az asztalon korábbi, az nem számít. A fiók arra az évre nyílik, amikor Fogg úr magyarul is elindult.",
    },
    ch01_telegram: {
      kind: "assemble",
      title: "A széttépett távirat",
      intro: "Weisz ceruzás fordítása a táviraton. Illessze össze a csíkokat.",
      style: "telegram",
      rows: [
        "TÁVIRAT. TOKIÓ, ÁPRILIS 18.",
        "WEISZ ÚR STOP ELŐLEGÜNKET A",
        "KÖZVETÍTŐNEK ÁTADTUK STOP Ő",
        "HAMAROSAN JELENTKEZIK STOP",
        "A KÖTETET NEKI ADJA ÁT STOP",
        "A TÖBBI PÉNZ UTÁNA STOP ITO",
      ],
      fail: "A mondatok így nem érnek össze. Figyelje, melyik sor hagy félbe egy szót.",
      hints: [
        "Fiam, a távirat spórol a pénzzel, nem az értelemmel. A fejléc elöl, az aláírás hátul.",
        "Az előleg után az jön, kinek adták. Az „Ő” után az, hogy mit fog csinálni.",
        "Fejléc, előleg, közvetítő, jelentkezik, a kötetet neki, a többi pénz és Ito.",
      ],
      solution:
        "Fejléc, előleg, közvetítő, „jelentkezik”, „a kötetet neki adja át”, a többi pénz és az aláírás. Vagyis: a japán vevő valakit küld a könyvért, és annál az embernél lesz az előleg.",
    },
    ch01_report: {
      kind: "compare",
      title: "Az őrmester jelentése",
      intro:
        "Jelölje meg azokat a sorokat, amelyek nem egyeznek a látottakkal, vagy olyat állítanak, amit még nem lehet tudni.",
      docs: [
        {
          title: "Jelentés – fogalmazvány",
          style: "paper",
          lines: [
            { id: "r1", text: "Az utcai ajtó zárva, a redőny lehúzva." },
            { id: "r2", text: "A hátsó ajtó nyitva, kulcs a zárban." },
            { id: "r3", text: "Az olvasólámpa eltörve, még égett." },
            { id: "r4", text: "Zúzódás a halántékon, a polc felől." },
            { id: "r5", text: "Rablás: a napi bevételt elvitték." },
            { id: "r6", text: "A felső polcról egy kötet hiányzik." },
            { id: "r7", text: "A halál ideje: 22 óra 10 perc." },
            { id: "r8", text: "Utolsó bejegyzés: M. — Isztambul?" },
          ],
        },
      ],
      wrong: ["r2", "r3", "r5", "r7"],
      fail: "Valami még nem stimmel. Minden sort mérjen össze azzal, ami a noteszében áll.",
      hints: [
        "Fiam, a jelentés nem novella. Ami nincs a noteszében, az ne legyen a papíron sem.",
        "Nézze meg az ajtót, a lámpát, a kasszát, és gondolja meg, mondott-e percet az orvos.",
        "Négy sor hamis: a hátsó ajtó, a lámpa, a rablás és a percre megadott időpont.",
      ],
      solution:
        "A hátsó ajtó zárva volt, nem nyitva. A lámpa ép és kikapcsolva. A bevétel megvan, tehát rablásról nincs szó. A halál percét az orvos nem mondta meg. Ami nincs a noteszében, az ne legyen a jelentésben.",
    },
  },

  objectives: [
    { text: "Hallgassa meg a takarítónőt: ki szokott fölmenni a létrára?", done: ev("ch01_habit") },
    { text: "Kérdezze meg az orvosszakértőt, mit lát előzetesen.", done: flag("ch01_coroner") },
    { text: "Vizsgálja át a polcokat: a létrán föl lehet menni.", done: ev("gap") },
    { text: "Vizsgálja meg a testet és a létrát.", done: ev("death") },
    { text: "Nézze meg a pulton a főkönyvet.", done: ev("ledger") },
    { text: "Miért van az olvasólámpa a földön?", done: ev("ch01_lamp") },
    { text: "Nézze meg az utcai ajtót.", done: ev("ch01_front") },
    { text: "Nézze meg a hátsó, udvari ajtót a könyvfal mögött.", done: ev("backdoor") },
    { text: "Mi történt péntek délután? A kassza mellett tűre szúrt cetlik vannak.", done: ev("ch01_afternoon") },
    { text: "Weisz íróasztalán van egy zárt fiók.", done: ev("ch01_card") },
    { text: "Az őrmester jelentést írt. Nézze át vele.", when: ready, done: reported },
    { text: "Induljon a kapitányságra az utcai ajtón át.", when: reported, done: flag("ch01_left") },
  ],
};
