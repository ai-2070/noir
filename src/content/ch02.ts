/**
 * ch02 — The partner. Széchenyi tér and county police headquarters, April 2006.
 *
 * It opens in the square, on the way in: a flower seller and a cab driver saw
 * Friday's weather, and together with the damp coat in the shop it says when
 * Weisz was out (compare). Nothing there is required to close the case.
 *
 * Baráth is heard as a witness first. Three threads, in any order, give the
 * detective something to hold him with: the neighbour across the street (a
 * watch that runs fast: clock), the shop's papers (compare) and the cleaner.
 * The confrontation (present) turns the witness into a suspect, with the
 * warnings the old code of criminal procedure asks for. Then the old chief's
 * „cherchez la femme”, and the trail to „M.” (search), which ends in Istanbul.
 *
 * Planted for later chapters: Baráth believes the Verne is still on its shelf;
 * the neighbour saw him walking west, away from the shop, toward Uránváros; he
 * will not say where he went.
 */
import type { Chapter, Cond } from "../core/types";
import { paintTable, TABLE_H, TABLE_TARGETS, TABLE_W } from "../sets/station-table";

export const canonChanges = [
  {
    was: "Letartóztatva: Baráth Tibor.",
    now: "Őrizetbe véve: Baráth Tibor.",
    why: "A rendőrség nem tartóztathat le: őrizetbe vesz, az előzetes letartóztatásról bíró dönt.",
  },
];

const ready: Cond = {
  all: [{ ev: "neighbor" }, { ev: "ch02_quarrel" }, { ev: "ch02_contract" }, { ev: "ch02_bank" }],
};
const arrested: Cond = { flag: "ch02_arrested" };
const traced: Cond = { all: [{ ev: "ch02_notebook" }, { ev: "ch02_passenger" }] };
/** At headquarters. A save from before the square opened the chapter indoors. */
const indoors: Cond = { any: [{ flag: "ch02_in" }, { not: { flag: "ch02_square" } }] };
const interviewing: Cond = { all: [indoors, { not: arrested }] };
/** Both witnesses to Friday's weather have been heard. */
const weather: Cond = { all: [{ flag: "ch02_rain_am" }, { flag: "ch02_rain_night" }] };

export const ch02: Chapter = {
  id: "ch02",
  title: "A társ",
  dateline: "Pécs, 2006. április 22., szombat",
  set: "pecs_centre",
  spawn: "car",
  player: "detective",

  intro: [
    // before the first line: the recap of a game resumed mid-arrival reads it
    { flag: "ch02_square" },
    { view: "arrival" },
    "Pécs, Széchenyi tér. Borús szombat délután, a kövek még sötétek az éjszakai esőtől. Fölöttük a dzsámi zöld kupolája.",
    "A Jókai tér innen néhány perc, a Ferencesek utcája felé. Ami pénteken ott történt, annak egy-egy darabját itt is láthatta valaki.",
    "A kapitányságra menet leteszi a kocsit a téren. A virágos kint van, a taxisok is.",
    { view: null },
  ],

  hotspots: [
    // ================================================================ square ===
    {
      id: "ch02.sq_car",
      set: "pecs_centre",
      at: "car",
      label: "A kocsija",
      steps: [
        {
          choice: [
            { label: "Irány a kapitányság", if: { not: indoors }, steps: [{ goto: "to_station" }] },
            { label: "Vissza a kapitányságra", if: indoors, steps: [{ goto: "to_station" }] },
            { label: "Még marad a téren", steps: [] },
          ],
        },
      ],
    },
    {
      id: "ch02.sq_florist",
      set: "pecs_centre",
      at: "florist",
      label: "A virágárus",
      steps: [{ if: { flag: "ch02_rain_am" }, then: [{ goto: "florist_menu" }], else: [{ goto: "florist_first" }] }],
    },
    {
      id: "ch02.sq_taxi",
      set: "pecs_centre",
      at: "taxi",
      label: "A taxis",
      steps: [{ if: { flag: "ch02_rain_night" }, then: [{ goto: "taxi_menu" }], else: [{ goto: "taxi_first" }] }],
    },
    {
      id: "ch02.sq_bench",
      set: "pecs_centre",
      at: "bench",
      label: "A pad",
      steps: [
        {
          if: { ev: "ch02_coat" },
          then: ["A pad még nyirkos. A kabátról már tudja, amit tudni akart."],
          else: [
            {
              if: weather,
              then: [
                "Leül a pad szélére. A virágos délelőtti esőről beszélt, a taxis hajnaliról.",
                "A bolt fogasán pedig hajnalban még nyirkos volt a ballonkabát egyik válla. A másik száraz.",
                { puzzle: "ch02_coat" },
                { ev: "ch02_coat" },
                "Weisz péntek délelőtt kint járt, nyitvatartás alatt, egy asszonnyal.",
                "Egy antikvárius délelőtt nem zárja be a boltot, legföljebb nagyon fontos vevő kedvéért. Vagy nem vevő kedvéért.",
              ],
              else: [
                "Leül egy percre. A bolt fogasán nyirkos kabát lógott. Hogy mikor ázott el, csak az tudhatja, aki látta az eget.",
                {
                  if: { not: { flag: "ch02_rain_am" } },
                  then: ["Aki egész nap kint áll: a virágárus."],
                },
                { if: { not: { flag: "ch02_rain_night" } }, then: ["Aki éjjel is kint van: a taxis."] },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "ch02.sq_mosque",
      set: "pecs_centre",
      at: "mosque",
      label: "A dzsámi",
      steps: [
        "Gázi Kászim pasa dzsámija a XVI. századból, ma a belvárosi plébániatemplom. A kupola csúcsán a félhold fölött kereszt.",
        "A pécsi ember nem nézi, csak igazodik hozzá: följebb a hegy, lejjebb a pályaudvar.",
      ],
    },
    {
      id: "ch02.sq_column",
      set: "pecs_centre",
      at: "column",
      label: "A Szentháromság-szobor",
      steps: [
        "Fehér kő, lépcsős talapzat, a tetején aranyozott sugárkoszorú. Az eső lemosta róla a galambokat.",
        "A lépcsőjén ülni szoktak, várakozni. Péntek délelőtt aligha ült itt bárki.",
      ],
    },
    {
      id: "ch02.sq_county",
      set: "pecs_centre",
      at: "county",
      label: "A megyeháza",
      steps: [
        "A megyeháza. A sarkán kerek torony, piros kupolával, az alján kávéház, fehér előtetővel.",
        "Odabent ilyenkor senki sincs. A hivatal megvárja a hétfőt. A gyilkosság nem.",
      ],
    },
    {
      id: "ch02.sq_hall",
      set: "pecs_centre",
      at: "townhall",
      label: "A toronyóra",
      steps: [
        { view: "clock" },
        "A városháza órája fél négy múlt öt perccel. A nyomozó ránéz a saját karórájára: egyezik.",
        { view: null },
        "Mielőtt más óráját elhiszi, a sajátját ellenőrzi. Régi szokás, sokszor megtérült.",
      ],
    },
    {
      id: "ch02.sq_fountain",
      set: "pecs_centre",
      at: "fountain",
      label: "A Zsolnay-kút",
      steps: [
        "Ökörfejek, eozinmáz. A zöld aranyba játszik, ahogy elmozdul előtte.",
        "A tanúk is ilyenek: más a színük, ha máshonnan kérdezik őket.",
      ],
    },
    {
      id: "ch02.sq_statue",
      set: "pecs_centre",
      at: "statue",
      label: "Hunyadi lovasszobra",
      steps: [
        "Hunyadi János lóháton, kinyújtott kezében buzogány. A téren ő az egyetlen, aki biztosan itt volt péntek este.",
      ],
    },
    {
      id: "ch02.sq_news",
      set: "pecs_centre",
      at: "news",
      label: "Az újságos",
      steps: [
        "A szombati lap még semmit sem tud a Jókai térről. Mire megtudja, mindenki emlékezni fog valamire.",
        "Ezért kell ma kérdezni, amíg az emberek azt mondják, amit láttak, nem azt, amit olvastak.",
      ],
    },

    // =============================================================== station ===
    // ----------------------------------------------------------------- Baráth
    {
      id: "ch02.barath",
      set: "station",
      at: "table",
      label: "Baráth Tibor",
      when: { not: arrested },
      steps: [
        {
          if: { flag: "ch02_alibi" },
          then: [{ if: ready, then: [{ goto: "confront" }], else: [{ goto: "barath_menu" }] }],
          else: [
            {
              if: { flag: "ch02_sat" },
              then: [{ goto: "barath_menu" }],
              else: [{ goto: "barath_first" }],
            },
          ],
        },
      ],
    },

    // -------------------------------------------------------------- witnesses
    {
      id: "ch02.neighbor",
      set: "station",
      at: "neighbor",
      label: "A postás a padon",
      when: { not: arrested },
      steps: [{ if: { flag: "ch02_neighbor" }, then: [{ goto: "neighbor_menu" }], else: [{ goto: "neighbor_first" }] }],
    },
    {
      id: "ch02.cleaner",
      set: "station",
      at: "cleaner",
      label: "A takarítónő",
      when: { not: arrested },
      steps: [{ if: { flag: "ch02_cleaner" }, then: [{ goto: "cleaner_menu" }], else: [{ goto: "cleaner_first" }] }],
    },
    {
      id: "ch02.papers",
      set: "station",
      at: "papers",
      label: "A bolt iratai",
      steps: [
        {
          if: { ev: "ch02_contract" },
          then: ["A szerződés és a banki levél az aktában. A dossziéban már csak villanyszámlák maradtak."],
          else: [
            "Egy kartondosszié a bolt fiókjából. Benne a társasági szerződés, 1991-es keltezéssel.",
            "A lapok közé egy kétszer összehajtott banki levél csúszott. A címzettje nem Weisz.",
            { puzzle: "ch02_motive" },
            { ev: "ch02_contract" },
            { ev: "ch02_bank" },
            "A banki levelet Baráthnak írták. Mit keres Weisz fiókjában?",
            "Valaki odaadta neki, hogy olvassa el. Ilyen levelet az ember annak mutat meg, akitől segítséget kér.",
          ],
        },
      ],
    },

    // ------------------------------------------------------------------ chief
    {
      id: "ch02.chief",
      set: "station",
      at: "chief",
      label: "Az öreg főnök",
      steps: [{ if: arrested, then: [{ goto: "chief_after" }], else: [{ goto: "chief_menu" }] }],
    },

    // ------------------------------------------------------------- the office
    {
      id: "ch02.policeman",
      set: "station",
      at: "policeman",
      label: "Az ügyeletes",
      steps: [{ goto: "duty" }],
    },
    {
      id: "ch02.board",
      set: "station",
      at: "board",
      label: "A parafatábla",
      steps: [
        {
          if: arrested,
          then: [
            "Weisz, a bolt, Baráth. A társ fényképe alá valaki piros ceruzával odaírta: ŐRIZETBEN.",
            "A sarokban még ott a kérdőjel, alatta egyetlen betű: M.",
          ],
          else: [
            "Három fénykép, piros cérnával összekötve: az áldozat, a bolt, a társ.",
            "Alattuk gépelt cédulák: veszekedés? kulcs? este? A harmadik a legrosszabb. Az a legtágabb.",
            "Weisz Gábor, 64 éves, antikvárius. A létra tövében, a halántékán zúzódás.",
            "A sarokba valaki egy kérdőjelet rajzolt, alá egy betűt: M.",
          ],
        },
      ],
    },
    {
      id: "ch02.map",
      set: "station",
      at: "map",
      label: "A város térképe",
      steps: [
        "A belváros térképe. Piros gombostű a Jókai téren, a Ferencesek utcája sarkán.",
        "Az utca innen nyugatra fut, a ferences templom felé, tovább a Kórház tér irányába.",
        "A térkép bal szélén már Uránváros tömbjei kezdődnek. Gyalog is odaér az ember félóra alatt, ha siet.",
      ],
    },
    {
      id: "ch02.mirror",
      set: "station",
      at: "mirror",
      label: "A tükör",
      steps: [
        {
          if: arrested,
          then: ["A tükörben üres szék, hideg lámpa. Odaát valaki lekapcsolta a magnót."],
          else: [
            "A tükör mögül nézve Baráth kisebbnek látszik. A poharát forgatja, a tányérján érintetlen zsemle.",
            "Aki a börtöntől fél, az ajtót nézi. Baráth az asztalt.",
          ],
        },
      ],
    },
    {
      id: "ch02.recorder",
      set: "station",
      at: "recorder",
      label: "A magnó",
      steps: [
        "Kétorsós magnó, piros lámpával. A felvételt jegyzőkönyvbe gépelik, a tanú aláírja minden oldalát.",
        "A nyomozó megnézi, forog-e a szalag. Forog.",
      ],
    },
    {
      id: "ch02.window",
      set: "station",
      at: "window",
      label: "Az ablak",
      steps: [
        "Szürke tetők, alacsony felhők. A Jókai tér innen nem látszik.",
        "A bolt redőnyén most rendőrségi szalag. A szombati vevők megállnak, olvasnak, továbbmennek.",
      ],
    },
    {
      id: "ch02.kettle",
      set: "station",
      at: "kettle",
      label: "A kávéfőző",
      steps: [
        "A kotyogós kávéfőző a kapitányság egyetlen megbízható berendezése.",
        "A nyomozó tölt magának. Ma ez a harmadik, és még csak délután van.",
      ],
    },
    {
      id: "ch02.calendar",
      set: "station",
      at: "calendar",
      label: "A naptár",
      steps: [
        "Benzinkutas falinaptár, 2006 áprilisa. A huszonegyedikét, a pénteket valaki pirossal bekarikázta.",
        "Alatta golyóstollal: „Jókai-ügy”. Tegnap ilyenkor még nem volt ilyen ügy.",
      ],
    },
    {
      id: "ch02.phone",
      set: "station",
      at: "phone",
      label: "A telefon",
      steps: [
        {
          if: arrested,
          then: [
            {
              if: { ev: "ch02_notebook" },
              then: [{ goto: "travel_call" }],
              else: ["Előbb meg kell tudnia, kit keres. Weisz holmija ott van az asztalon, lefoglalva."],
            },
          ],
          else: ["A készülék hallgat. Most nem telefonálni kell, hanem kérdezni."],
        },
      ],
    },
    {
      id: "ch02.seized",
      set: "station",
      at: "seized",
      label: "A lefoglalt holmik",
      steps: [
        {
          if: arrested,
          then: [
            {
              if: { ev: "ch02_notebook" },
              then: ["Ami a nőhöz vezet, már az aktában van. A többi könyv, és hallgat."],
              else: [
                "A boltból elhozott holmik, sorszámmal, cédulával. Könyvek, főkönyv, fiókok tartalma.",
                "Valahol itt van, ami az M. betűhöz vezet.",
                { puzzle: "ch02_table" },
                { ev: "ch02_ticket" },
                { ev: "ch02_notebook" },
                { goto: "name_m" },
              ],
            },
          ],
          else: [
            "A boltból elhozott ládák még le vannak pecsételve. A technikus lámpát kért hozzájuk, meg türelmet.",
            "A nyomozó tudja, hogy rájuk kerül a sor. Előbb az élő ember.",
          ],
        },
      ],
    },
    {
      id: "ch02.exit",
      set: "station",
      at: "exit",
      label: "A lépcsőház",
      steps: [
        {
          if: { all: [arrested, traced] },
          then: [{ goto: "leave" }],
          else: [
            {
              if: arrested,
              then: ["Az ügyet még nem hagyhatja itt: a könyv nincs meg, és a nőről még semmi biztosat nem tud."],
              else: ["Haza még nem mehet: Baráth ott ül a kettesben, és semmit sem magyarázott meg."],
            },
            {
              prompt: "A kocsi a kapu előtt áll. Egy kitérő a térre belefér.",
              choice: [
                { label: "Kocsival a Széchenyi térre", steps: [{ goto: "to_square" }] },
                { label: "Marad", steps: [] },
              ],
            },
          ],
        },
      ],
    },
  ],

  actors: [
    { who: "florist", set: "pecs_centre", at: "florist", pose: "stand" },
    { who: "cabbie", set: "pecs_centre", at: "taxi", pose: "stand" },
    { who: "barath", set: "station", at: "barath", pose: "desk", when: { not: arrested } },
    { who: "chief", set: "station", at: "chief", pose: "stand" },
    { who: "policeman", set: "station", at: "policeman", pose: "desk" },
    { who: "neighbor", set: "station", at: "neighbor", pose: "sit", when: { not: arrested } },
    { who: "cleaner", set: "station", at: "cleaner", pose: "sit", when: { not: arrested } },
  ],

  scripts: {
    // ---------------------------------------------------------------- the square
    to_station: [
      { move: { set: "station" } },
      {
        if: { not: { any: [{ flag: "ch02_in" }, { flag: "ch02_sat" }, arrested] } },
        then: [{ goto: "arrive_station" }],
      },
    ],
    to_square: [{ move: { set: "pecs_centre", spawn: "car" } }],
    arrive_station: [
      { flag: "ch02_in" },
      "A Baranya Megyei Rendőr-főkapitányságon szombat délután is ég a villany.",
      "Emberölésben a megyei főkapitányság nyomoz. A Jókai téri ügyet a nyomozóra szignálták.",
      "Hajnali negyed öt óta talpon van. A kabátján még ott a bolt porszaga.",
      "A padon a takarítónő ül, kendőben. Mellette a Ferencesek utcájának egyik lakója gyűrögeti a sapkáját.",
      { say: "Megjött, fiam? Baráthot behoztuk. Ott ül a kettesben, és a kezét nézi.", who: "chief" },
      {
        say: "Egyelőre tanúként ül ott. Ezt maga se felejtse el, meg ő se: még semmit sem tudunk róla.",
        who: "chief",
      },
      {
        say: "Hallgassa meg. Aztán a többieket. A bolt iratait a szekrényre tettem. Ahol társ van, ott papír is van.",
        who: "chief",
      },
    ],
    florist_first: [
      { say: "Tulipán, nárcisz, uram? Szombat délután már olcsóbban adom.", who: "florist", name: "A virágárus" },
      { say: "Rendőrségtől vagyok. Tegnap is itt árult?", who: "detective" },
      { say: "Reggel héttől. Ha esik, ha fúj.", who: "florist", name: "A virágárus" },
      { say: "És esett?", who: "detective" },
      {
        say: "Kilenc után rákezdte, tizenegy előtt elállt. Tudom, mert a vödröket hordtam ki-be. Utána estig egy csepp sem.",
        who: "florist",
        name: "A virágárus",
      },
      { say: "Az antikváriust, Weisz urat látta?", who: "detective" },
      {
        say: "Az eső alatt. Vízért mentem a Jókai térre: a Ferencesek sarkán állt, ernyő alatt, egy barna kabátos asszonnyal.",
        who: "florist",
        name: "A virágárus",
      },
      {
        say: "Az ernyőt végig az asszony oldalán tartotta, a saját válla meg ázott.",
        who: "florist",
        name: "A virágárus",
      },
      { say: "Az asszony arcát látta?", who: "detective" },
      { say: "Az ernyő eltakarta. Nem is néztem, siettem vissza a vízzel.", who: "florist", name: "A virágárus" },
      { flag: "ch02_rain_am" },
      { goto: "florist_menu" },
    ],
    florist_menu: [
      {
        choice: [
          {
            label: "Baráth urat ismeri?",
            once: true,
            steps: [
              {
                say: "A társát? Szombatonként vesz egy szál szegfűt. A feleségének viszi, a temetőbe.",
                who: "florist",
                name: "A virágárus",
              },
              { say: "Ma nem jött.", who: "florist", name: "A virágárus" },
              "A nyomozó tudja, miért. Nem mondja meg.",
              { goto: "florist_menu" },
            ],
          },
          { label: "Köszönöm, ennyi", steps: [] },
        ],
      },
    ],
    taxi_first: [
      { say: "Hova lesz, főnök?", who: "cabbie", name: "A taxis" },
      { say: "Sehova. Az éjszaka is itt állt?", who: "detective" },
      { say: "Este héttől reggel hatig. Hosszú műszak, rövid utak.", who: "cabbie", name: "A taxis" },
      { say: "Milyen idő volt?", who: "detective" },
      {
        say: "Száraz, egész este. Kettő körül kezdett szitálni. Lehúzott ablaknál bóbiskoltam, arra ébredtem.",
        who: "cabbie",
        name: "A taxis",
      },
      { flag: "ch02_rain_night" },
      { goto: "taxi_menu" },
    ],
    taxi_menu: [
      {
        choice: [
          {
            label: "Látott valamit a Ferencesek felől?",
            once: true,
            steps: [
              {
                say: "Én az utast nézem, főnök, nem a sarkot. Onnan este nem jött senki taxiért.",
                who: "cabbie",
                name: "A taxis",
              },
              { goto: "taxi_menu" },
            ],
          },
          {
            label: "Vitt valakit Uránvárosba?",
            once: true,
            steps: [
              {
                say: "Pénteken este? Két nénit a kórháztól. Középkorú urat egyet sem.",
                who: "cabbie",
                name: "A taxis",
              },
              {
                say: "Oda busszal mennek. Amennyit én kérek, abból ott egy estét végig lehet inni.",
                who: "cabbie",
                name: "A taxis",
              },
              { goto: "taxi_menu" },
            ],
          },
          { label: "Jó műszakot", steps: [] },
        ],
      },
    ],

    // ------------------------------------------------------------------ Baráth
    barath_first: [
      { card: { title: "A társ — kihallgatás", sub: "2006. április 22., délután" } },
      "Baráth Tibor, ötvenegy éves, Weisz üzlettársa.",
      "Harminc éve ismerték egymást.",
      "Kopaszodó, vastag bajuszú ember, zöld zakóban. Borotválatlan. A szeme alatt két sötét zsák.",
      {
        say: "Baráth úr, tanúként hallgatom meg. Igazat kell mondania, a hamis tanúzás bűncselekmény. Magát vádolnia nem kell. Érti?",
        who: "detective",
      },
      { say: "Értem. Mit akarnak tudni? Gábor meghalt. Ennyit tudok, és ezt is maguktól.", who: "barath" },
      {
        say: "Hetvenhatban egy állami antikváriumban kezdtünk, ő volt a főnököm. Kilencvenegyben a társa lettem.",
        who: "barath",
      },
      { say: "Reggel együtt kávéztunk, este együtt húztuk le a redőnyt.", who: "barath" },
      { flag: "ch02_sat" },
      { goto: "barath_menu" },
    ],
    barath_menu: [
      {
        choice: [
          {
            label: "Mikor látta utoljára Weiszt?",
            once: true,
            steps: [
              {
                say: "Este hat előtt, a boltban. Beszélgettünk egy kicsit az üzletről, aztán elmentem.",
                who: "barath",
              },
              { say: "Veszekedés? Gábor hangos ember volt. Ennyi.", who: "barath" },
              "A „volt” szónál megakad. Harminc évig nem kellett Gábort múlt időbe tennie.",
              { goto: "barath_menu" },
            ],
          },
          {
            label: "Hol volt pénteken este?",
            once: true,
            steps: [
              { say: "Otthon.", who: "barath" },
              "A kihallgatáson Baráth azt vallja: „Este nyolctól otthon voltam. Egyedül.”",
              { say: "Mit csinált otthon?", who: "detective" },
              { say: "Semmit. Rádiót hallgattam. Elaludtam a széken.", who: "barath" },
              "Nem néz fel, amíg mondja. A kezét nézi.",
              { ev: "ch02_statement" },
              { flag: "ch02_alibi" },
              { goto: "barath_menu" },
            ],
          },
          {
            label: "A Verne első kiadásáról",
            once: true,
            steps: [
              {
                say: "Az a felső polcon van. Mindig a felső polcon van. Gábor nem adja el, inkább meghal.",
                who: "barath",
              },
              "Aztán meghallja, mit mondott, és a tenyerébe temeti az arcát.",
              { say: "Nincs a polcon.", who: "detective" },
              { say: "Hogy érti, hogy nincs?", who: "barath" },
              "A csodálkozás igazinak látszik. Egy jó színészé is annak látszana.",
              { goto: "barath_menu" },
            ],
          },
          {
            label: "Pénzgondjai vannak?",
            once: true,
            steps: [
              { say: "Nem vagyok gazdag ember. Megvagyok. Nincs nekem azzal semmi bajom.", who: "barath" },
              "Közben a zakója belső zsebéhez nyúl, mintha keresne valamit, ami nincs ott.",
              { goto: "barath_menu" },
            ],
          },
          {
            label: "Ki akarhatta bántani?",
            once: true,
            steps: [
              { say: "Gábort? Senki. Vitatkozni lehetett vele, haragudni rá nem.", who: "barath" },
              { say: "Aki a könyvet akarta, az pénzzel jött volna. Gábor meg elküldte volna.", who: "barath" },
              { goto: "barath_menu" },
            ],
          },
          {
            label: "A családjáról",
            once: true,
            steps: [
              {
                say: "A feleségem négy éve meghalt. Van egy fiam, Tibi. Felnőtt ember, a saját lábán áll.",
                who: "barath",
              },
              { say: "Próbálkozik. Volt egy üzlete. Most éppen nincs.", who: "barath" },
              {
                say: "Gábor tartotta a keresztvíz alá. Mondta is: ha én nem leszek, majd ő ad neki tanácsot.",
                who: "barath",
              },
              "Elhallgat. Nem ebben a sorrendben tervezték.",
              { goto: "barath_menu" },
            ],
          },
          { label: "Egyelőre ennyi", steps: [{ goto: "barath_wait" }] },
        ],
      },
    ],
    barath_wait: [
      {
        if: ready,
        then: [{ if: { flag: "ch02_alibi" }, then: [{ goto: "confront" }], else: [] }],
        else: [
          {
            say: "Itt maradok, amíg kell. Haza úgysem akarok menni. Otthon csend van.",
            who: "barath",
          },
        ],
      },
    ],

    // --------------------------------------------------------------- confront
    confront: [
      "A nyomozó leül vele szemben, és maga elé teszi a dossziét. Nem nyitja ki.",
      { say: "Baráth úr, most visszamegyünk péntekre. Lassan.", who: "detective" },
      { say: "Elmondtam már. Kétszer is.", who: "barath" },
      { say: "Akkor harmadszorra is menni fog.", who: "detective" },
      { puzzle: "ch02_present" },
      "Baráth hazudik.",
      "A veszekedésről, a pénzről, a szerződésről, az estéjéről. Négyből négyszer.",
      { say: "Baráth úr, emberölés gyanúja miatt mostantól gyanúsítottként hallgatom ki.", who: "detective" },
      {
        say: "Nem köteles vallomást tenni, és bármikor abbahagyhatja. Amit mond, bizonyítékként felhasználható.",
        who: "detective",
      },
      {
        say: "Védőt fogadhat. Ebben az ügyben kötelező a védelem: ha maga nem fogad, mi rendelünk ki.",
        who: "detective",
      },
      { say: "Nem kell védő. Nem én voltam.", who: "barath" },
      { say: "Akkor is kap. Ez nem kedvesség, hanem törvény.", who: "detective" },
      {
        choice: [
          {
            label: "Hová ment kilenc után?",
            steps: [
              { say: "Sétáltam.", who: "barath" },
              { say: "Merre?", who: "detective" },
              { say: "Ahol senki sem kérdez semmit.", who: "barath" },
            ],
          },
          {
            label: "Miért hazudott?",
            steps: [
              { say: "Mert az igazságra mindig jön még egy kérdés.", who: "barath" },
              { say: "Akkor mondja el az igazat, és én abbahagyom.", who: "detective" },
              "Baráth sokáig nézi a nyomozót. A szája kinyílik, aztán becsukódik.",
              { say: "Nem hagyná abba.", who: "barath" },
            ],
          },
        ],
      },
      "Többet nem mond. Összefonja az ujjait az asztalon, és a körmét nézi.",
      "Motívuma van — a társasági szerződés szerint ő örökli az üzletrészt.",
      "Örökli, mondják a folyosón. A papír pontosabb: az örökös nem léphet be, a részt a társ megválthatja tőle.",
      "Alibije nincs.",
      { sfx: "lock" },
      { flag: "ch02_arrested" },
      { ev: "barath_lie" },
      "Őrizetbe véve: Baráth Tibor.",
      "Ő váltig állítja: „Nem én voltam. Higgye el, nyomozó úr. Nem én.”",
      {
        say: "Higgyem el? Ma négyszer mondott mást, mint ami volt.",
        who: "detective",
      },
      "Az őr a vállára teszi a kezét. Baráth feláll, és a székét visszatolja az asztal alá, szépen, egyenesen.",
      "Az őrizet legfeljebb hetvenkét óra. Hétfőn a nyomozási bíró elrendeli az előzetes letartóztatását.",
      "A kirendelt védő, egy fiatal nő, este hétkor érkezik. Tizennyolc percet tölt Baráthtal.",
      { goto: "doorway" },
    ],

    doorway: [
      "A nyomozó a papírokat rendezi. Jó ügy lesz belőle. Kerek.",
      "Az öreg főnök az ajtóból még visszaszól, úgy, ahogy mindig, kajánul és halálosan komolyan:",
      { say: "A könyv nincs meg, fiam. Amíg a könyv nincs meg, az ügy sincs meg.", who: "chief" },
      { say: "És jegyezze meg: cherchez la femme.", who: "chief" },
      { say: "Keresse a nőt.", who: "chief" },
      "A főkönyvben egy betű áll: M.",
      "A szomszédok szerint egy nő járt a boltba az utolsó hetekben — csendes, negyvenes, Weisz régi ismerőse.",
      "Azóta senki sem látta.",
      "A takarítónő a folyosón még hozzáteszi: Weisz úr úgy hívta, hogy „kislány”.",
      { say: "Ha M. ott volt, látott valamit. Ha elment, vitt valamit. Mindkettő a maga dolga.", who: "chief" },
    ],

    // ---------------------------------------------------------------- neighbor
    neighbor_first: [
      "A férfi felemelkedne, aztán mégis ülve marad. Lapos sapkáját a térdén tartja.",
      {
        say: "Sipos Ferenc, nyugdíjas postás. A bolttal szemben lakom, az első emeleten.",
        who: "neighbor",
      },
      { say: "Negyven évig hordtam a levelet. Most csak nézem, ki hordja.", who: "neighbor" },
      { say: "Weisz úrnak sok külföldi bélyege volt. Néha nekem adta a borítékot.", who: "neighbor" },
      { flag: "ch02_neighbor" },
      { goto: "neighbor_menu" },
    ],
    neighbor_menu: [
      {
        choice: [
          {
            label: "A pénteki veszekedésről",
            once: true,
            steps: [
              {
                say: "Fél öt körül nyitva volt a boltajtó, szellőztettek. Baráth úr úgy kiabált, hogy a galambok felszálltak.",
                who: "neighbor",
              },
              {
                say: "Ezt kiabálta: „Add el, Gábor! A sarkot, a könyvet, mindent, amíg adnak érte!”",
                who: "neighbor",
              },
              { say: "Weisz úr meg csendesen: „Amíg én élek, nem.”", who: "neighbor" },
              "Az öreg postás megismétli, hogy a jegyzőkönyvbe pontosan kerüljön: „Amíg én élek, nem.”",
              { ev: "ch02_quarrel" },
              "A tanúk szerint pénteken késő délután hangosan veszekedtek a boltban — pénzről, az üzletrész eladásáról.",
              { goto: "neighbor_menu" },
            ],
          },
          {
            label: "Látta-e Baráthot este?",
            if: { not: { ev: "neighbor" } },
            steps: [
              { say: "Láttam. Levittem a szemetet, és ott ment el a bolt előtt Baráth úr.", who: "neighbor" },
              {
                say: "Lehajtott fejjel, gyorsan, a ferencesek felé. Nem köszönt, pedig mindig köszön.",
                who: "neighbor",
              },
              { say: "Hány órakor?", who: "detective" },
              {
                say: "Az órámon tíz perccel múlt kilenc. De siet ám, direkt, hogy el ne késsek.",
                who: "neighbor",
              },
              {
                say: "Tegnap délben, amikor a rádióban harangoztak, az enyém már hét perccel többet mutatott.",
                who: "neighbor",
              },
              { puzzle: "ch02_clock" },
              { ev: "neighbor" },
              "Pár perccel kilenc után, a bolt előtt. Baráth szerint akkor már egy órája otthon ült.",
              "Csakhogy egy szomszéd látta őt kilenc után a belvárosban.",
              { goto: "neighbor_menu" },
            ],
          },
          {
            label: "Égett-e a boltban a villany?",
            once: true,
            steps: [
              {
                say: "Azt nem néztem. A kuka fedelét néztem, mert rozsdás, és odacsípi az ember ujját.",
                who: "neighbor",
              },
              { say: "Ha tudom, hogy ilyesmi lesz, az ablakot nézem, uram, nem a kukát.", who: "neighbor" },
              { goto: "neighbor_menu" },
            ],
          },
          {
            label: "Járt-e nő a boltba?",
            once: true,
            steps: [
              {
                say: "Egy csendes asszony, negyven körül. Az utóbbi hetekben majd minden nap. Vászontáskával.",
                who: "neighbor",
              },
              {
                say: "Régi ismerős lehetett. Weisz úr az ajtóig kísérte. Vevőt sose szokott.",
                who: "neighbor",
              },
              { goto: "neighbor_menu" },
            ],
          },
          {
            label: "Milyen ember volt Weisz?",
            once: true,
            steps: [
              {
                say: "Udvarias. Pontos. Hatkor húzta le a redőnyt, de a lámpa utána is égett, néha tízig.",
                who: "neighbor",
              },
              {
                say: "Gyereke nem volt. A könyveit úgy tartotta számon, mint más a galambjait: név szerint.",
                who: "neighbor",
              },
              {
                say: "Volt egy a felső polcon, amit vevőnek se vett le. Azt mondta, az nem eladó, az őrzi a boltot.",
                who: "neighbor",
              },
              { goto: "neighbor_menu" },
            ],
          },
          { label: "Köszönöm, ennyi", steps: [] },
        ],
      },
    ],

    // ----------------------------------------------------------------- cleaner
    cleaner_first: [
      "A takarítónő a kendőjébe törli a szemét. A boltkulcsot most sem engedi el.",
      { say: "Hétfőn, szerdán, szombaton jövök, hajnalban, mielőtt kinyitnak.", who: "cleaner" },
      { say: "A redőny lent volt, a zár ép. A saját kulcsommal nyitottam ki.", who: "cleaner" },
      { say: "Azt hittem, elaludt a könyvei között. Volt már rá példa.", who: "cleaner" },
      { flag: "ch02_cleaner" },
      { goto: "cleaner_menu" },
    ],
    cleaner_menu: [
      {
        choice: [
          {
            label: "Kinek van kulcsa?",
            once: true,
            steps: [
              {
                say: "Az utcai ajtóhoz három: Weisz úré, Baráth úré meg az enyém. Az enyém a nyakamban lóg.",
                who: "cleaner",
              },
              { say: "Éjjel is. Aki takarít, annak sokat kell bizonyítania, ha valami eltűnik.", who: "cleaner" },
              { ev: "ch02_keys" },
              { goto: "cleaner_menu" },
            ],
          },
          {
            label: "A nőről, aki odajárt",
            once: true,
            steps: [
              {
                say: "Enyvszaga volt, és japánpapírcsíkokat hagyott a hátsó asztalon. Nekem kellett összeszedni.",
                who: "cleaner",
              },
              { say: "Weisz úr kislánynak hívta, pedig már nem volt kislány.", who: "cleaner" },
              { say: "A nevét nem hallottam. Vagy hallottam, és elfelejtettem. Ne haragudjon.", who: "cleaner" },
              { ev: "ch02_woman" },
              { goto: "cleaner_menu" },
            ],
          },
          {
            label: "Milyen ember Baráth úr?",
            once: true,
            steps: [
              { say: "Rendes ember. Nekem mindig kezet ad, pedig vizes a kezem.", who: "cleaner" },
              {
                say: "Az utóbbi időben sokat telefonált, halkan. Így csak a bankkal beszél az ember.",
                who: "cleaner",
              },
              { goto: "cleaner_menu" },
            ],
          },
          {
            label: "Mi volt még szokatlan?",
            once: true,
            steps: [
              {
                say: "A barna csomagolópapír elfogyott. Szerdán még fél tekercs volt. Én tudom, én hordom ki.",
                who: "cleaner",
              },
              "A nyomozó felírja: barna papír, fél tekercs. Hogy mire kellett, azt még nem tudja.",
              { goto: "cleaner_menu" },
            ],
          },
          { label: "Menjen haza, pihenjen", steps: [{ say: "Haza? Ki alszik ma?", who: "cleaner" }] },
        ],
      },
    ],

    // ------------------------------------------------------------------- chief
    chief_menu: [
      {
        choice: [
          {
            label: "Mit gondol Baráthról?",
            once: true,
            steps: [
              {
                say: "Aki harminc évig együtt kávézik valakivel, az vagy a barátja, vagy az örököse. Néha mindkettő.",
                who: "chief",
              },
              { say: "Ne gondolkozzon helyette. Addig kérdezze, amíg saját magának nem mond ellent.", who: "chief" },
              { goto: "chief_menu" },
            ],
          },
          {
            label: "Mivel fogjam meg?",
            steps: [
              {
                if: ready,
                then: [
                  { say: "Megvan, ami kell. Üljön le vele szemben, és hagyja, hogy ő beszéljen előbb.", who: "chief" },
                ],
                else: [
                  {
                    say: "A hazug embert nem a hangja buktatja le, hanem a többiek. Most a szomszéd meg a papír.",
                    who: "chief",
                  },
                  { say: "A postás a padon. A bolt iratai a szekrényen. Menjen, ne engem nézzen.", who: "chief" },
                ],
              },
              { goto: "chief_menu" },
            ],
          },
          { label: "Később", steps: [] },
        ],
      },
    ],
    chief_after: [
      {
        choice: [
          {
            label: "Miért fontos a könyv?",
            once: true,
            steps: [
              {
                say: "Mert ha rablás, akkor valakinél ott van. Ha nem rablás, akkor miért nincs a polcon?",
                who: "chief",
              },
              { say: "Az ügyész majd azt mondja, a társ rejtette el. Jó. Akkor mutassa meg, hova.", who: "chief" },
              { goto: "chief_after" },
            ],
          },
          {
            label: "Hogyan keressem a nőt?",
            once: true,
            steps: [
              {
                say: "Aki elutazik, az jegyet vesz. Aki jegyet vesz, az papírt hagy. Kezdje a fiókoknál.",
                who: "chief",
              },
              {
                say: "A boltból elhozott holmik ott állnak az asztalon. Ne a könyveket olvassa. A cetliket.",
                who: "chief",
              },
              { goto: "chief_after" },
            ],
          },
          {
            label: "Elég ez a vádemeléshez?",
            once: true,
            steps: [
              {
                say: "Vádat az ügyész emel, nem maga. Maga bizonyítékot visz neki, és megmondja azt is, ami hiányzik.",
                who: "chief",
              },
              {
                say: "Veszekedés, hazugság, indíték: ebből már dolgozott ügyész. De azt még senki nem látta, hogy bement volna.",
                who: "chief",
              },
              {
                say: "Ha lát valamit, ami Baráth mellett szól, az is a jegyzőkönyvbe való. A törvény így mondja, én is.",
                who: "chief",
              },
              { goto: "chief_after" },
            ],
          },
          { label: "Megyek", steps: [] },
        ],
      },
    ],

    duty: [
      {
        choice: [
          {
            label: "Mi van az írógépben?",
            once: true,
            steps: [
              {
                say: "A tanúk jegyzőkönyve. A számítógép délben lefagyott, úgyhogy marad a régi Robotron.",
                who: "policeman",
              },
              { say: "A szalagja halvány, de legalább nem kér jelszót.", who: "policeman" },
              { goto: "duty" },
            ],
          },
          {
            label: "Jelentkezett-e még valaki?",
            once: true,
            steps: [
              {
                say: "Egy bélyeggyűjtő, hogy Weisz úr tartozott neki egy sorozattal. Jövő héten visszajön.",
                who: "policeman",
              },
              {
                say: "Meg egy asszony telefonált, hogy a macskája látta a tettest. A macskát nem idéztük be.",
                who: "policeman",
              },
              { goto: "duty" },
            ],
          },
          {
            label: "Mit mond az orvosszakértő?",
            once: true,
            steps: [
              {
                say: "Zárás után halt meg: leesett a létráról, és beütötte a fejét a polc élébe. Percet a boncolás után se várjon.",
                who: "policeman",
              },
              { goto: "duty" },
            ],
          },
          { label: "Gépeljen tovább", steps: [] },
        ],
      },
    ],

    // ------------------------------------------------------------- the trail
    name_m: [
      "A notesz, a jegy, az enyvesbögre a japánpapír-csíkokkal. Egy könyvekhez értő nő nyoma.",
      {
        if: { ev: "ch02_coat" },
        then: ["És az asszony, akit a virágárus az ernyő alatt látott, péntek délelőtt. Talán ugyanaz."],
      },
      "A főkönyv M. betűje: Márta. Könyvrestaurátor, Weisz noteszében. Talán a tanítványa volt.",
      "És Weisz repülőjegyet fizetett Isztambulba, péntekre. Neki? Ezt még ki kell deríteni.",
      {
        say: "Van egy neve? Akkor nézze meg, neki vették-e a jegyet, és felszállt-e. A foglalás nem utazás.",
        who: "chief",
      },
      "A nyugtán az utazási iroda telefonszáma áll.",
    ],
    travel_call: [
      {
        if: { ev: "ch02_passenger" },
        then: ["A vonal foglalt. Amit megtudhatott, megtudta."],
        else: [
          { sfx: "phone" },
          "Az utazási irodában szombaton is van ügyelet. Egy fáradt női hang lapozni kezd.",
          "„Weisz Gábor… igen. Csütörtökön vette, készpénzben. Budapest–Isztambul, péntekre.”",
          "„Az utas neve Márta. A hölgy is bejött vele. Csak oda szólt a jegy, visszautat nem kértek.”",
          "„A hölgy azt kérdezte, mikor kell a reptéren lenni, és mennyi poggyászt vihet magával.”",
          "Hétfőn a légitársaság faxon megerősíti: Márta felszállt a pénteki gépre.",
          { ev: "ch02_passenger" },
          "Az első szál: Isztambul.",
          { say: "Isztambul. Na látja. Messzire ment az a nő.", who: "chief" },
        ],
      },
    ],

    // -------------------------------------------------------------------- exit
    leave: [
      "Május elején az öreg aláírja a kiküldetést. A török hatóságnak hivatalos megkeresés megy.",
      { say: "Maga meg utánamegy. Nem kihallgatni: beszélgetni. A kettőt ne keverje össze.", who: "chief" },
      "A nyomozó Weisz noteszéből kimásolja az egyetlen isztambuli nevet. Osman. Kapalı Çarşı.",
      "Baráth akkor már a megyei büntetés-végrehajtási intézetben ül. Tisztességes ügy. Kerek.",
      {
        choice: [
          {
            label: "Repülőjegy Isztambulba",
            steps: [{ sfx: "door" }, { end: true }],
          },
          { label: "Előbb a Széchenyi térre", if: { not: { ev: "ch02_coat" } }, steps: [{ goto: "to_square" }] },
          { label: "Még körülnéz", steps: [] },
        ],
      },
    ],
  },

  evidence: {
    barath_lie: {
      name: "Baráth hazugsága",
      text: "Baráth hazudott az estéjéről; motívum: üzletrész. Azt mondta, nyolctól otthon volt; kilenc után a boltnál látták.",
    },
    neighbor: {
      name: "A postás látta este",
      text: "Sipos Ferenc nyugdíjas postás: pár perccel kilenc után Baráth elment a bolt előtt, gyorsan, a ferences templom felé.",
    },
    ch02_statement: {
      name: "Baráth első vallomása",
      text: "„Este nyolctól otthon voltam. Egyedül.” Rádiót hallgatott, elaludt a széken.",
    },
    ch02_quarrel: {
      name: "A pénteki veszekedés",
      text: "Sipos Ferenc fél öt körül hallotta. Baráth: „Add el, Gábor! A sarkot, a könyvet, mindent!” Weisz: „Amíg én élek, nem.”",
    },
    ch02_keys: {
      name: "Három kulcs",
      text: "Az utcai ajtóhoz három kulcs van: Weiszé, Baráthé és a takarítónőé. A takarítónő szombaton ép zárat talált.",
    },
    ch02_woman: {
      name: "A nő a hátsó asztalnál",
      text: "Csendes, negyven körüli nő; enyv, japánpapír-csíkok. Weisz „kislánynak” hívta. A neve nem hangzott el.",
    },
    ch02_contract: {
      name: "Társasági szerződés",
      text: "1991. Idegennek eladni csak a társ engedélyével lehet. Ha egy tag meghal, örököse nem léphet be: a társ megváltja tőle az üzletrészt.",
    },
    ch02_bank: {
      name: "Banki felszólítás",
      text: "Baráth kezességet vállalt a fia vállalkozásáért: 4 200 000 forint, határidő 2006. május 31. Weisz fiókjában találták.",
    },
    ch02_coat: {
      name: "A nedves kabát",
      text: "Weisz kabátjának egy válla ázott el, péntek délelőtt: kilenc és tizenegy közt egy asszony fölé tartotta az ernyőt a Ferencesek sarkán.",
    },
    ch02_ticket: {
      name: "Utazási nyugta",
      text: "Budapest–Isztambul, április 21., péntek. A jegyet Weisz Gábor fizette, készpénzben.",
    },
    ch02_notebook: {
      name: "Weisz notesze",
      text: "„Márta – könyvrestaurátor (a kislány).” Alatta: „Osman – Kapalı Çarşı, könyvek.”",
    },
    ch02_passenger: {
      name: "Utaslista",
      text: "A légitársaság megerősítette: Márta felszállt a pénteki isztambuli gépre. Visszaút nincs foglalva.",
    },
  },

  puzzles: {
    ch02_coat: {
      kind: "compare",
      title: "A nedves kabát",
      intro:
        "A fűtetlen boltban egy átázott váll lassan szárad. Jelölje meg azt a három sort, amely megmondja, hogyan és mikor ázott el.",
      docs: [
        {
          title: "A boltban, hajnalban",
          style: "paper",
          lines: [
            { id: "k_coat", text: "A kabát egyik válla nyirkos, a másik száraz." },
            { id: "k_lamp", text: "Egyszer hajnalban is kabátban volt itt." },
            { id: "k_door", text: "A kabát zsebében nincs se ernyő, se sapka." },
            { id: "k_body", text: "A kabát barna ballon, vállban már kopott." },
          ],
        },
        {
          title: "A téren hallottak, péntekről",
          style: "paper",
          lines: [
            { id: "r_am", text: "Kilenc után esett, tizenegy előtt elállt." },
            { id: "r_night", text: "Hajnali kettő körül szitálni kezdett." },
            { id: "r_umbrella", text: "Az ernyő az asszonyt óvta, az ő válla ázott." },
            { id: "r_face", text: "A virágárus vizes vödröket hordott ki-be." },
          ],
        },
      ],
      wrong: ["k_coat", "r_am", "r_umbrella"],
      fail: "Fiam, csak az egyik válla ázott. A szitálás nem válogat: az mindkettőt egyformán éri. Mi takarta el a másikat?",
      hints: [
        "Fiam, előbb a kabátot nézze meg jól: nem az egész ázott el. Aztán keresse, ki takarta a többit.",
        "Szitálásban mindkét váll nyirkos lesz. Egy váll akkor ázik, ha az ember ernyője más fölött van.",
        "Jelölje meg a nyirkos vállról szóló sort, az asszony fölé tartott ernyőt és a délelőtti esőt.",
      ],
      solution:
        "Csak az egyik válla nyirkos: ernyő alatt járt, félig kint. A virágárus látta, hogy az ernyőt az asszony fölé tartja, a délelőtti esőben. A hajnali szitálás mindkét vállát érte volna.",
    },
    ch02_clock: {
      kind: "clock",
      title: "A postás órája",
      intro: "Sipos úr órája siet. A déli harangszókor 12:07-et mutatott.",
      question: "Amikor Baráthot látta, az órája 21:10-et mutatott. Hány óra volt valójában?",
      answer: "21:03",
      start: "12:00",
      fail: "„Nem annyi az, uram. Az én órám siet: délben is, este is ugyanannyit.” A postás a saját csuklójára koppint.",
      hints: [
        "Fiam, először azt számolja ki, mennyit siet. A rádió délben nem téved.",
        "Délben hét perccel több volt rajta. Akkor este is hét perccel több van rajta.",
        "Huszonegy óra tíz mínusz hét perc: 21:03.",
      ],
      solution:
        "21:03. Az óra hét percet siet: délben 12:07-et mutatott, tehát este is hét perccel több van rajta az igaznál. Baráth három perccel kilenc után ment el a bolt előtt.",
    },

    ch02_motive: {
      kind: "compare",
      title: "Az indíték",
      intro: "Jelölje meg a három sort: mi állt Baráth útjában, mit nyer Weisz halálával, és mikorra kell a pénz.",
      docs: [
        {
          title: "Társasági szerződés, 1991",
          style: "paper",
          lines: [
            { id: "k_members", text: "Tagok: Weisz Gábor és Baráth Tibor." },
            { id: "k_profit", text: "A nyereség fele-fele arányban oszlik." },
            { id: "k_head", text: "Az ügyvezető: Weisz Gábor." },
            { id: "k_consent", text: "Idegennek eladás csak a társ engedélyével." },
            { id: "k_death", text: "Halál esetén a társ váltja meg a részt." },
            { id: "k_sign", text: "Minden oldalt mindkét tag aláírt." },
          ],
        },
        {
          title: "Banki felszólítás, április 10.",
          style: "paper",
          lines: [
            { id: "b_debtor", text: "Adós: ifj. Baráth Tibor vállalkozó." },
            { id: "b_surety", text: "Kezes: id. Baráth Tibor." },
            { id: "b_sum", text: "Tartozás: 4 200 000 forint." },
            { id: "b_due", text: "Fizetési határidő: 2006. május 31." },
          ],
        },
      ],
      wrong: ["k_consent", "k_death", "b_due"],
      fail: "„Ez még nem indíték, fiam. Mi állt az útjában, mi nyílik meg előtte, és mikor szorít a cipő?”",
      hints: [
        "Fiam, három dolog kell: akadály, nyereség, határidő. A szerződésben kettő, a banknál egy.",
        "Weisz engedélye nélkül nem adhatott el semmit. Weisz halálával ki veheti meg a részét? És mikor jön a végrehajtó?",
        "Jelölje meg az eladáshoz kellő engedélyt, a halál esetére szóló megváltást és a május 31-i határidőt.",
      ],
      solution:
        "Akadály: társ nélkül nem adhatott el semmit. Nyereség: Weisz halálával az egész bolt az övé lehet, és nincs, aki nemet mondjon. Határidő: május 31. Indíték, nem bizonyíték.",
    },

    ch02_present: {
      kind: "present",
      title: "Baráth Tibor kihallgatása",
      intro: "Négyszer hazudik. Minden körben mutasson rá a hazugságra, és tegye elé, ami megdönti.",
      speaker: "barath",
      rounds: [
        {
          statements: [
            "Harminc évig dolgoztunk együtt, ebből tizenöt évig társként.",
            "Pénteken csak nyugodtan beszélgettünk az üzletről.",
            "Este hat előtt mentem el a boltból.",
          ],
          lie: 1,
          evidence: ["ch02_quarrel"],
          broken: "„Jó. Kiabáltam. Gábor nem. Ő sosem kiabált, csak nemet mondott.”",
          fail: "„És ez miben mond ellent annak, amit mondtam?”",
        },
        {
          statements: [
            "A bolt forgalma nem nagy, de rendben van.",
            "A könyvek árát mindig Gábor szabta meg.",
            "Nekem nincs szükségem nagyobb összegre.",
          ],
          lie: 2,
          evidence: ["ch02_bank"],
          broken: "„A fiam. A boltja csődbe ment. Én írtam alá, hogy fizetek helyette.”",
          fail: "Baráth vállat von. „Ebből még nem következik, hogy pénz kellene.”",
        },
        {
          statements: [
            "Fogalmam sincs, mi lesz most Gábor részével.",
            "Gábor nélkül a boltot el sem tudom képzelni.",
            "Gábornak gyereke nem volt, ezt mindenki tudta.",
          ],
          lie: 0,
          evidence: ["ch02_contract"],
          broken:
            "„Gábor íratta bele, kilencvenegyben. Azt mondta, neki egy unokahúga van, azt se látta húsz éve: ha meghal, vegyem meg a részét, és vigyem a boltot.”",
          fail: "„És ebből honnan tudhattam volna?” Olyat mutasson, amin ott a saját aláírása.",
        },
        {
          statements: [
            "A boltkulcs a karikámon van, most is.",
            "Este nyolctól otthon voltam, egyedül.",
            "Gábornak este nem telefonáltam.",
          ],
          lie: 1,
          evidence: ["neighbor"],
          broken: "Baráth sokáig a falat nézi. „Látott az öreg. Jó. Akkor látott.”",
          fail: "„Ezzel még nem hozott ki a lakásomból, nyomozó úr.”",
        },
      ],
      hints: [
        "Fiam, minden hazugsághoz külön tanú van: a postás, a bank, a szerződés, megint a postás.",
        "A veszekedést hallották. A kezességet a banki levél mondja ki. A részt a szerződés. Az estét az, aki az utcán látta.",
        "Sorban: „csak beszélgettünk” – veszekedés; „nincs szükségem” – bank; „fogalmam sincs” – szerződés; „otthon” – a postás, aki este látta.",
      ],
      solution:
        "A veszekedést a postás hallotta. A pénzszűkét a banki felszólítás mondja ki. A rész sorsáról a saját aláírásával ellátott szerződés beszél. Az estéről megint a postás, a szemközti szomszéd: kilenc után látta az utcán.",
    },

    ch02_table: {
      kind: "search",
      title: "A lefoglalt holmik",
      intro: "Keresse, ami M.-hez vezet: egy utazást, egy nevet és egy mesterséget.",
      width: TABLE_W,
      height: TABLE_H,
      paint: paintTable,
      targets: TABLE_TARGETS,
      hints: [
        "Fiam, az utazás papíron van, a név egy füzetben, a mesterség egy bögrében.",
        "Balra lent egy irodai nyugta, középen nyitott notesz, jobbra lent valami ragacsos.",
        "A repülős nyugta bal alul, a nyitott füzet középen, és az enyvesbögre a papírcsíkokkal jobb alul.",
      ],
      solution:
        "A repülőjegy: M. Isztambulba ment, Weisz pénzén. A notesz: Márta, és Osman a bazárban. Az enyvesbögre: könyvrestaurátor. Utazás, név, mesterség: ennyiből már el lehet indulni.",
    },
  },

  objectives: [
    { text: "Hallgassa meg Baráth Tibort a kettes szobában.", done: { flag: "ch02_alibi" }, when: interviewing },
    { text: "Kérdezze meg a postást a padon a veszekedésről.", when: interviewing, done: { ev: "ch02_quarrel" } },
    { text: "Kérdezze meg a postást, látta-e Baráthot este.", when: interviewing, done: { ev: "neighbor" } },
    {
      text: "Nézze át a bolt iratait a szekrényen.",
      when: interviewing,
      done: { ev: "ch02_contract" },
    },
    { text: "Üljön vissza Baráthhoz, és szembesítse.", when: ready, done: arrested },
    { text: "Keresse M.-et a lefoglalt holmik között.", when: arrested, done: { ev: "ch02_notebook" } },
    {
      text: "Telefonáljon az utazási irodába a saját asztaláról.",
      when: { ev: "ch02_notebook" },
      done: { ev: "ch02_passenger" },
    },
    {
      text: "Kérdezze meg a virágárust a Széchenyi téren a pénteki napról.",
      when: { flag: "ch02_square" },
      done: { flag: "ch02_rain_am" },
    },
    {
      text: "Kérdezze meg a taxist a téren, milyen volt az éjszaka.",
      when: { flag: "ch02_square" },
      done: { flag: "ch02_rain_night" },
    },
    { text: "Üljön le a téri padra: mikor ázott el Weisz kabátja?", when: weather, done: { ev: "ch02_coat" } },
    {
      text: "Szálljon a kocsijába, és menjen be a kapitányságra.",
      when: { all: [{ flag: "ch02_square" }, { ev: "ch02_coat" }] },
      done: { any: [{ flag: "ch02_in" }, { flag: "ch02_sat" }] },
    },
    {
      text: "Induljon a lépcsőház felé: irány Isztambul.",
      when: { all: [arrested, traced] },
      done: { flag: "ch02_left" },
    },
  ],
};
