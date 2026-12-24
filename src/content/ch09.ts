/**
 * ch09 — Eight years of dust. Pécs 2014, by day. New material.
 *
 * The defender gathers what nobody asked for in 2006: the gate rule, the
 * pension's guest book with the crossed green K, the beer hall's tab book that
 * puts a name to the nameless 21:38 slip, and the way from the beer hall to the
 * gate. Three doors, in any order; the bench orders the evening.
 *
 * The beer hall is reached through Uránváros itself: the stop from town, the
 * stop back opposite, and an old man on a bench who is all too willing to
 * testify (present). He gates nothing.
 *
 * Left deliberately for ch10: the caretaker's dated gate log, the barkeep's
 * written statement, the walk against a stopwatch, and the room itself.
 */
import type { Chapter, Cond, Step } from "../core/types";
import { paintRegister, REG_H, REG_TARGETS, REG_W } from "../sets/square-register";

const flag = (f: string): Cond => ({ flag: f });
const no = (f: string): Cond => ({ not: { flag: f } });
const has = (ev: string): Cond => ({ ev });
const not = (c: Cond): Cond => ({ not: c });

const solvedRoute: Cond = { solved: "ch09_route" };
const beerDone: Cond = { all: [has("receipt"), solvedRoute] };
/** Nothing left to fetch from the estate. */
const estateDone: Cond = { all: [beerDone, flag("ch09_sieved"), flag("ch09_stop")] };
const allGathered: Cond = { all: [has("gate"), has("register"), has("ch09_night"), has("ch09_quiet"), beerDone] };

/** After each find: once everything is in, say where to sit down with it. */
const nudge: Step = {
  if: { all: [allGathered, no("ch09_nudged")] },
  then: [
    { flag: "ch09_nudged" },
    "Kapu, vendég, redőny, blokk, útvonal. Együtt van minden, ami ma nappal megszerezhető. A téri padon sorba lehet rakni.",
  ],
};

export const ch09: Chapter = {
  id: "ch09",
  title: "Nyolc év pora",
  dateline: "Pécs, 2014",
  set: "square",
  player: "defender",

  intro: [
    { card: { title: "Nyolc év pora", sub: "Pécs, 2014 — a Jókai tér" } },
    "Februári nap süt. A téren a sárga mészkőlapok azóta megrepedeztek, a sziklakút vize mégis ugyanúgy szalad a medence felé.",
    "A sarkon a Jókai Antikvárium. Az ajtaján megsárgult kártya: ZÁRVA. Mellette ma kávézó van. Akkor még nem volt.",
    "A zsebében Baráth kulcsa. Még nem használja. A szobát este nyitja ki, amikor olyan sötét lesz, mint akkor.",
    "A kocsiban a 2006-os akta másolata, négy kötet. Benne van minden, amit akkor valaki megkérdezett.",
    "Ma azt keresi, amire akkor senki sem kérdezett rá rendesen: ki zárja a kaput, ki aludt az udvarban, ki hallotta a redőnyt, és ki itta meg azt a két korsót.",
    { say: "Kopogjon be mindenhová, fiam. És ne várja, hogy örüljenek magának.", who: "chief" },
    "Az öreg főnök ezt tegnap este mondta a telefonba, mielőtt letette. A nyomozó, aki most védő, leveszi a kabátját.",
    { flag: "ch09_started" },
  ],

  hotspots: [
    // ======================================================== the square ===
    {
      id: "ch09.car",
      set: "square",
      at: "car",
      label: "A kocsi",
      steps: [{ goto: "car" }],
    },
    {
      id: "ch09.caretaker",
      set: "square",
      at: "caretaker",
      label: "A közös képviselő",
      steps: [{ if: has("gate"), then: [{ goto: "caretaker_again" }], else: [{ goto: "caretaker_first" }] }],
    },
    {
      id: "ch09.gate",
      set: "square",
      at: "gate",
      label: "A kapu",
      steps: [
        "Kétszárnyú vaskapu, a tetején lándzsahegyek. A zárszekrény belül van, kulcslyuk kívül is. Nappal tárva-nyitva, bárki besétálhat.",
        {
          if: has("gate"),
          then: ["Tíz után ugyanez a kapu fal. Aki kint van, annak kulcs kell, vagy valaki, aki bentről nyit."],
          else: [
            "Mellette keretben a házirend, a betűi megfakultak. Aki a kaput zárja, éppen itt áll, és a kulcsait válogatja.",
          ],
        },
      ],
    },
    {
      id: "ch09.courtyard_door",
      set: "square",
      at: "courtyard_door",
      label: "Az udvari ajtó",
      steps: [
        "A bolt hátsó ajtaja. Zöld festék, apró rácsos ablak, a zár alatt régi karcolások.",
        "2006-ban azt írta a jelentésébe: a hátsó ajtó kulcsra zárva. A kulcs nem volt a zárban, és a boltban sem került elő.",
        "Ha nincs benne a kulcs, a zár nem mondja meg, melyik oldalról fordították rá. Ő ezt akkor meg sem kérdezte.",
        {
          if: has("gate"),
          then: ["Balra a panzió udvari ajtaja. A küszöbtől addig néhány lépés."],
        },
      ],
    },
    {
      id: "ch09.pension_door",
      set: "square",
      at: "pension_door",
      label: "A panzió ajtaja",
      steps: [
        "Kopott tábla az ajtó fölött: három fehér galamb. Alatta: HÁROM GALAMB PANZIÓ.",
        {
          if: has("register"),
          then: ["Az udvari szoba ajtaja hat lépésre a bolt hátsó küszöbétől. A zsinóron lepedő szárad."],
          else: [
            "Ugyanez a három madár van a panziószámla fejlécén. És a gyufásdobozon, amit a magas úr Isztambulban hagyott.",
            "Az ajtó mellett egy széken ősz asszony almát hámoz. Nem néz föl.",
          ],
        },
      ],
    },
    {
      id: "ch09.pensioner",
      set: "square",
      at: "pensioner",
      label: "A panziós asszony",
      steps: [{ if: has("register"), then: [{ goto: "pensioner_again" }], else: [{ goto: "pensioner_first" }] }],
    },
    {
      id: "ch09.bench",
      set: "square",
      at: "bench",
      label: "A téri pad",
      steps: [
        {
          if: allGathered,
          then: [{ goto: "evening" }],
          else: [
            "Leül egy percre. A jegyzettömbben még üres sorok vannak.",
            { if: not(has("gate")), then: ["„A kapu: ki zárja, mikor, kinek van kulcsa.” A közös képviselő."] },
            { if: not(has("register")), then: ["„Az udvari vendég: a vendégkönyv.” A panzió."] },
            {
              if: not(has("ch09_quiet")),
              then: ["„Az utcai ajtó: ki hallotta volna?” A kávézóban ül, aki szemben lakik."],
            },
            {
              if: not(beerDone),
              then: ["„A blokk: kié volt a két korsó, és merre ment tovább.” A söröző, Uránváros, kocsival."],
            },
            {
              choice: [
                {
                  label: "Az a mondat a levélből",
                  once: true,
                  steps: [
                    "„Tibornak egy szót se: most bármit eladna.” A bíróságon ez ütött a legnagyobbat.",
                    "A levél azt bizonyítja, hogy Gábor nem bízott benne. Azt nem, hogy Tibor aznap este a boltban volt.",
                    "A bizalmatlanság nem nyit kaput, és nem rántja meg a létrát. Ehhez ember kell, aki ott van.",
                  ],
                },
                { label: "Tovább", steps: [] },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "ch09.shop_door",
      set: "square",
      at: "shop_door",
      label: "A boltajtó",
      steps: [
        "A kártya mellett szürke ragasztónyom: a rendőrségi pecsét helye. Annak idején ő ragasztotta fel.",
        "A kulcs a zsebében van. A kezét rajta tartja, de nem veszi elő.",
        "Amit egy ügyvéd egyedül, nappal, tanú nélkül mozdít el odabent, azt a tárgyaláson neki kell megmagyaráznia.",
      ],
    },
    {
      id: "ch09.shop_window",
      set: "square",
      at: "shop_window",
      label: "A kirakat",
      steps: [
        "A por alatt ugyanazok a gerincek. Weisz a drágábbakat soha nem tette a napra.",
        "Az üvegben a tér túloldala: az okkersárga ház, piros tetővel, sarkán egy kis bádogelefánttal.",
        "A takarítónő szerint Weisz minden vevőnek elmagyarázta, honnan az elefánt. Egyszer mindenkinek végig kellett hallgatnia.",
      ],
    },
    {
      id: "ch09.elephant",
      set: "square",
      at: "elephant",
      label: "A bádogelefánt",
      steps: [
        "Az Elefántos ház sarkán, vaskaron a kis elefánt. Egy rég bezárt fűszerbolt cégére.",
        "A hetvenes években fehérre mázolták. Azóta visszakapta a szürkéjét, mintha semmi sem történt volna vele.",
        "Van, amit ennyi év után még helyre lehet hozni.",
      ],
    },
    {
      id: "ch09.fountain",
      set: "square",
      at: "fountain",
      label: "A sziklakút",
      steps: [
        "Repedt mészkő, amelyből úgy buggyan a víz, mintha a tér alól törne fel. A csatorna alján tavalyi falevelek.",
        "Azon a szombat hajnalon a kút el volt zárva. Ő a kocsiból kiszállva azt hitte, az egész tér alszik.",
      ],
    },
    {
      id: "ch09.cafe",
      set: "square",
      at: "cafe",
      label: "A kávézó",
      steps: [{ if: has("ch09_quiet"), then: [{ goto: "cafe" }], else: [{ goto: "sipos" }] }],
    },

    // ======================================================= the beer hall ===
    {
      id: "ch09.barkeep",
      set: "beerhall",
      at: "barkeep",
      label: "A csapos",
      steps: [{ if: flag("ch09_barkeep"), then: [{ goto: "barkeep_more" }], else: [{ goto: "barkeep_first" }] }],
    },
    {
      id: "ch09.tabbook",
      set: "beerhall",
      at: "tabbook",
      label: "A füzet a pulton",
      steps: [
        {
          if: has("receipt"),
          then: ["A füzet már barna borítékban van, a pénztárgép mellett. Béla rajta tartja a könyökét."],
          else: [
            {
              if: flag("ch09_barkeep"),
              then: [{ goto: "tab" }],
              else: ["Ragacsos, kockás füzet a pult sarkán. Ahogy ránéz, a csapos lazán ráfekteti a törlőruhát."],
            },
          ],
        },
      ],
    },
    {
      id: "ch09.counter",
      set: "beerhall",
      at: "counter",
      label: "A pult",
      steps: [
        "A réz lábtartó fényesre koptatva. 2006-ban itt álltak vállt vállnak vetve, füstben.",
        "A cigarettát azóta kitiltották. A falak még emlékeznek rá.",
      ],
    },
    {
      id: "ch09.till",
      set: "beerhall",
      at: "till",
      label: "A pénztárgép",
      steps: ["Öreg, sárgult gép. A kijelzőn a pontos idő: a szervizes állítja, nem a csapos."],
    },
    {
      id: "ch09.clock",
      set: "beerhall",
      at: "clock",
      label: "A falióra",
      steps: [
        "A falióra öt óra negyvenet mutat. A karóráján öt óra harminc van.",
        "Tíz perc. Elromlott órán a különbség nem szokott ilyen kerek lenni.",
      ],
    },
    {
      id: "ch09.table",
      set: "beerhall",
      at: "table",
      label: "Az ablak melletti asztal",
      steps: [
        "A viaszosvásznon egymásba érő karikák: korsók nyoma, sok évé.",
        "Aki itt ül, a szobának hátat fordíthat. Aki szégyelli magát, az ilyen helyet keres.",
      ],
    },
    {
      id: "ch09.window",
      set: "beerhall",
      at: "window",
      label: "Az ablak",
      steps: [
        "Uránváros tömbjei, fehér erkélyekkel, a tetejükön antennák. Mögöttük a Mecsek, rajta a tévétorony.",
        "Arra, keletre a belváros. A Jókai tér innen nem látszik, de aki Pécsen nőtt fel, a sötétben is odatalál.",
      ],
    },
    {
      id: "ch09.regular",
      set: "beerhall",
      at: "regular",
      label: "Egy törzsvendég",
      steps: [
        "A sapkás öreg a korsója fölé hajol. „Maga rendőr? Vagy ügyvéd? Egyiket se szeretem.”",
        {
          choice: [
            {
              label: "Az egyik voltam, a másik vagyok",
              once: true,
              steps: [
                "„Akkor duplán nem.” Iszik egy kortyot, és csak azután folytatja.",
                "„A Béla mindent fölír. Aki itt egyszer adós maradt, az megvan neki. Még a halottak is.”",
              ],
            },
            { label: "Nem zavarom", steps: [] },
          ],
        },
      ],
    },
    {
      id: "ch09.exit",
      set: "beerhall",
      at: "exit",
      label: "Kifelé",
      steps: [
        {
          if: { all: [has("receipt"), not(solvedRoute)] },
          then: [{ goto: "walk_home" }],
          else: [
            {
              choice: [
                {
                  label: "Vissza a Jókai térre",
                  steps: [{ sfx: "door" }, { move: { set: "square", spawn: "car" } }],
                },
                { label: "Ki az utcára", steps: [{ move: { set: "uranvaros", spawn: "pub" } }] },
                { label: "Még marad", steps: [] },
              ],
            },
          ],
        },
      ],
    },

    // ======================================================== Uránváros ===
    {
      id: "ch09.ura_pub",
      set: "uranvaros",
      at: "pub",
      label: "A söröző",
      steps: [
        { move: { set: "beerhall" } },
        { if: no("ch09_beer"), then: [{ flag: "ch09_beer" }, { goto: "beer_arrive" }] },
      ],
    },
    {
      id: "ch09.ura_car",
      set: "uranvaros",
      at: "car",
      label: "A kocsi",
      steps: [
        {
          choice: [
            { label: "Vissza a Jókai térre", steps: [{ move: { set: "square", spawn: "car" } }] },
            { label: "Marad", steps: [] },
          ],
        },
      ],
    },
    {
      id: "ch09.ura_stop",
      set: "uranvaros",
      at: "stop",
      label: "A megálló a város felé",
      steps: [
        {
          if: flag("ch09_stop"),
          then: ["A mai menetrend. Az ő péntekéhez a 2006-os kell, azt Kelemen doktornő kéri ki."],
          else: [
            "Vasvázas váró. A söröző pontosan szemben van, az úttest túloldalán.",
            "A kifüggesztett menetrend a mai. Nyolc év alatt bármi változhatott rajta, és aki ma leolvassa, az a bíróságon semmit sem mond vele.",
            { sfx: "phone" },
            "Üzenetet küld Kelemennek: kérje ki a közlekedési vállalat irattárából a 2006. áprilisi menetrendet, pecséttel.",
            { flag: "ch09_stop" },
          ],
        },
      ],
    },
    {
      id: "ch09.ura_poststop",
      set: "uranvaros",
      at: "poststop",
      label: "A megálló a város felől",
      steps: [
        "Aki a belvárosból jön, itt száll le. A söröző ajtaja innen néhány tucat lépés.",
        {
          if: has("receipt"),
          then: ["A csapos szerint negyed tíz után érkezett, busszal. Ennél az oszlopnál léphetett le."],
        },
      ],
    },
    {
      id: "ch09.ura_shop",
      set: "uranvaros",
      at: "shop",
      label: "Az élelmiszerbolt",
      steps: [
        "Az üvegben kézzel írt karton: NINCS HITEL. Alatta konzervek, tejeszacskók, egy láda krumpli.",
        {
          if: has("receipt"),
          then: ["A szomszéd ajtó mögött valaki mégis hitelez. Csak a nevet fölírja, igazolványból."],
        },
      ],
    },
    {
      id: "ch09.ura_tower",
      set: "uranvaros",
      at: "tower",
      label: "A tízemeletes",
      steps: [
        "Sötétszürke toronyház, fehér erkélyekkel. A tetejéről ellátni a tévétoronyig.",
        "A 2006-os aktában egyetlen uránvárosi tanú sincs. Ennyi ablak, és senki nem kopogott be egyik mögé sem.",
      ],
    },
    {
      id: "ch09.ura_bells",
      set: "uranvaros",
      at: "bells",
      label: "A kaputábla",
      steps: [
        "Tizenkettes lépcsőház, emeletenként három csengő. A negyediknél, megfakulva, még ott a név: BARÁTH.",
        "Nyolc éve itt tartott házkutatást. Iratokat keresett, meg egy könyvet. A könyv nem volt fönt.",
        "A névtáblát azóta senki sem kaparta le. Vagy nem akarta.",
      ],
    },
    {
      id: "ch09.ura_art",
      set: "uranvaros",
      at: "bus_art",
      label: "A festett busz",
      steps: [
        "A transzformátorház falára sablonnal fújt csuklós busz, alatta: URÁNVÁROS.",
        "Aki itt nőtt fel, annak a város a busz másik végén kezdődik.",
      ],
    },
    {
      id: "ch09.ura_play",
      set: "uranvaros",
      at: "playground",
      label: "A játszótér",
      steps: [
        "A városrész az ötvenes években épült, a mecseki uránbánya dolgozóinak. A bánya bezárt, a név maradt.",
        "A padlécek pirosra mázolva, a hinták üresek.",
      ],
    },
    {
      id: "ch09.ura_woman",
      set: "uranvaros",
      at: "woman",
      label: "Asszony a megállóban",
      steps: [{ goto: "ura_woman" }],
    },
    {
      id: "ch09.ura_oldman",
      set: "uranvaros",
      at: "oldman",
      label: "A bácsi a padon",
      steps: [
        {
          if: flag("ch09_sieved"),
          then: [
            { say: "Nem kellek a bíróságra? Na, még jó. Úgyis fáj a derekam.", who: "oldman", name: "A bácsi a padon" },
          ],
          else: [{ goto: "ura_witness" }],
        },
      ],
    },
  ],

  actors: [
    { who: "caretaker", set: "square", at: "caretaker", pose: "stand" },
    { who: "pensioner", set: "square", at: "pensioner", pose: "sit" },
    { who: "youth", set: "square", at: "barista", pose: "stand" },
    { who: "barkeep", set: "beerhall", at: "barkeep", pose: "stand" },
    { who: "cabbie", set: "beerhall", at: "regular", pose: "sit" },
  ],

  scripts: {
    // -------------------------------------------------------------- Uránváros
    ura_arrive: [
      { view: "arrival" },
      "Uránváros. A bányászok városrésze: tízemeletesek, alacsony tömbök, köztük játszóterek és kopasz fák.",
      "Nyolc éve, egy péntek este Baráth Tibor itt ült egy sörözőben. Legalábbis egy blokk ezt mondja.",
      "Itt is lakott, néhány tömbnyire a nyomozó akkori konyhaablakától. Hozzá mégis csak egyszer ment át: házkutatási paranccsal.",
      { view: null },
    ],

    ura_woman: [
      { say: "Buszt vár? Akkor várhat, most ment el.", who: "townwoman", name: "Asszony a megállóban" },
      {
        choice: [
          {
            label: "Itt lakott 2006-ban is?",
            once: true,
            steps: [
              {
                say: "Negyven éve itt lakom. A menetrendből is láttam már vagy százfélét.",
                who: "townwoman",
                name: "Asszony a megállóban",
              },
              {
                say: "A régieket ki tenné el? Ráragasztják az újat, a többi szemét.",
                who: "townwoman",
                name: "Asszony a megállóban",
              },
              { goto: "ura_woman" },
            ],
          },
          {
            label: "Ismerte Baráth urat?",
            once: true,
            steps: [
              { say: "A tizenkettőből? Látásból. Mindig köszönt.", who: "townwoman", name: "Asszony a megállóban" },
              {
                say: "Aztán benne volt az újságban, és a lépcsőházban mind azt mondták, sose köszönt. Én is mondtam.",
                who: "townwoman",
                name: "Asszony a megállóban",
              },
              "Amit az emberek a letartóztatás után emlékeznek, az már az újságból is van.",
              { goto: "ura_woman" },
            ],
          },
          { label: "Viszontlátásra", steps: [] },
        ],
      },
    ],

    ura_witness: [
      "Kötött mellény, fehér bajusz, szemüveg. A pad a lépcsőházzal szemben áll, és láthatóan az övé.",
      { say: "Maga az ügyvéd, aki a Tibiért jár? Hallom a boltban.", who: "oldman", name: "A bácsi a padon" },
      {
        say: "Írjon föl tanúnak. Én mindent tudok arról az estéről. Szegény ember, segíteni kell rajta.",
        who: "oldman",
        name: "A bácsi a padon",
      },
      "A védő leül mellé. A segíteni akaró tanútól jobban fél, mint a hallgatagtól.",
      { puzzle: "ch09_witness" },
      { say: "Jó, jó. Lehet, hogy összekevertem egy-két estét. Nyolc év.", who: "oldman", name: "A bácsi a padon" },
      "Nem írja föl tanúnak. Aki jót akar mondani, és rosszul mondja, azt az ügyész a saját tanújává teszi.",
      { ev: "ch09_sieved" },
      { flag: "ch09_sieved" },
    ],

    // ---------------------------------------------------------------- the car
    car: [
      {
        choice: [
          {
            label: "Irány Uránváros",
            if: not(estateDone),
            steps: [
              "Negyedóráig tart, mire parkolót talál. A söröző a városrész keleti szélén van, egy tömbház földszintjén, névtábla nélkül.",
              { move: { set: "uranvaros", spawn: "car" } },
              { if: no("ch09_ura"), then: [{ flag: "ch09_ura" }, { goto: "ura_arrive" }] },
            ],
          },
          {
            label: "A sörözői blokk",
            once: true,
            steps: [
              "A negyedik kötetben, nejlontasakban: uránvárosi söröző, 2006. 04. 21., 21:38. Két korsó, három féldeci, készpénz.",
              "Név nincs rajta. A bíróság hiteltelennek tartotta: hónapok múlva került elő, egy télikabát béléséből.",
              "Akkor neki is jól jött, hogy nincs rajta név.",
              { goto: "car" },
            ],
          },
          {
            label: "A helyszíni fotók",
            once: true,
            steps: [
              "Barna boríték, a helyszínelő számozásával. Nem bontja ki.",
              "Nappal a fotó csak papír. Este a szoba mellé kell tenni, ugyanarról a helyről nézve.",
              { flag: "ch09_photos" },
              { goto: "car" },
            ],
          },
          {
            label: "Hívja Kelemen doktornőt",
            once: true,
            steps: [{ goto: "nora_call" }],
          },
          { label: "Becsukja a kocsiajtót", steps: [] },
        ],
      },
    ],

    nora_call: [
      { sfx: "phone" },
      "Kelemen Nóra a törvényszék folyosójáról veszi fel. Suttog.",
      "„Egyet kérek. Semmit ne vegyen el. Se füzetet, se könyvet, se egy szál gyufát.”",
      "„Fényképezze le, és kérje meg őket, hogy tegyék el lezárva.”",
      "„Amit maga zsebre tesz, arra a tárgyaláson azt mondják: a zsebéből került elő.”",
      { say: "Tudom. Nyomozó koromban én is ezt mondtam volna.", who: "defender" },
      "„Ezért mondom. Maga még mindig úgy nyúl a dolgokhoz, mintha le lehetne foglalni őket.”",
    ],

    // ---------------------------------------------------------------- the café
    cafe: [
      "A pincér törli az asztalt. „Kávé háromszázötven. Ha a bolt miatt jött, az ingatlanosok délelőtt szoktak.”",
      {
        choice: [
          {
            label: "Nem vagyok ingatlanos",
            once: true,
            steps: [
              "„Akkor újságíró. A Weisz bácsiról nem tudok semmit, én akkor még iskolába jártam.”",
              { goto: "cafe" },
            ],
          },
          { label: "Elmegy", steps: [] },
        ],
      },
    ],

    sipos: [
      "Az ablaknál idős úr, lapos sapkája az asztalon. Nyolc év alatt összement, de megismeri: Sipos Ferenc, a postás.",
      { say: "Maga az, aki a Tibit elvitte. Az én vallomásommal is.", who: "neighbor" },
      {
        say: "Igen. És csak azt kérdeztem, amit hallani akartam. Most mást kérdezek. Mi volt aznap a redőnnyel?",
        who: "defender",
      },
      { say: "A redőnnyel? Semmi. Hatkor lehúzta Gábor, és éjfélig, amíg ott ültem, meg se moccant.", who: "neighbor" },
      { say: "Honnan tudja?", who: "defender" },
      {
        say: "A szobám ablaka szemben van, és nyitva volt. Fájt a derekam, éjfél utánig ültem ott a rádióval.",
        who: "neighbor",
      },
      {
        say: "Azt a redőnyt, ha fölhúzzák, a halott is meghallja. Se redőny, se csengő. Egész este semmi.",
        who: "neighbor",
      },
      { say: "Ezt akkor miért nem mondta?", who: "defender" },
      { say: "Azt kérdezte, láttam-e Baráth urat. Láttam. Mást nem kérdezett.", who: "neighbor" },
      { ev: "ch09_quiet" },
      { say: "A Tibi nekem minden télen fölhordta a szenet. Maga meg gyilkosnak írta.", who: "neighbor" },
      "A védő nem mondja, hogy a jelentés óvatosan fogalmazott. Aki olvasta, gyilkost olvasott ki belőle.",
      nudge,
    ],

    // ----------------------------------------------------------- the caretaker
    caretaker_first: [
      "Kopasz, vastag bajuszú ember, a derékszíján akkora kulcscsomóval, hogy féloldalasan áll tőle.",
      { say: "Ha a boltot akarja megvenni, nem nálam kell érdeklődni. Az perben áll.", who: "caretaker" },
      { say: "Nem venni akarom. Baráth Tibor ügyében járok.", who: "defender" },
      "A kulcsok elhallgatnak. A férfi hosszan nézi, először a cipőjét, aztán az arcát.",
      {
        say: "Megismerem. Maga az a nyomozó. Akkor két dolgot kérdeztek: láttam-e idegent, és hallottam-e kiabálást.",
        who: "caretaker",
      },
      { say: "Nem láttam, nem hallottam. Most mit akar még? Ami le van zárva, azt hagyják békén.", who: "caretaker" },
      { say: "A kaput. Ki zárja, és mikor.", who: "defender" },
      { say: "A kaput? Azt még senki nem kérdezte.", who: "caretaker" },
      { say: "Én zárom. Tízkor. Ott van keretben, olvassa el maga, van szeme.", who: "caretaker" },
      "A keretben sárguló lap: „A kaput este tíz órakor be kell zárni.” Alatta: elfogadta a közgyűlés, 1998.",
      { say: "2006-ban is ez volt?", who: "defender" },
      {
        say: "Azóta egy betűt sem változott. A közgyűlés a postaládákon szokott összeveszni, a kapun soha.",
        who: "caretaker",
      },
      { say: "És kinek volt hozzá kulcsa?", who: "defender" },
      { say: "Kapukulcsot csak a lakók kaptak. Baráthnak sosem volt.", who: "caretaker" },
      { say: "Harminc évig járt ide a társához.", who: "defender" },
      {
        say: "Az utcai ajtón járt, a boltba. Egyszer kért kapukulcsot, régen. Mondtam neki: majd ha itt lakik.",
        who: "caretaker",
      },
      {
        say: "A panzió udvari szobája más. Annak az ajtaja az udvarra nyílik. Az a vendég már bent van, mire zárok.",
        who: "caretaker",
      },
      "Az udvari szoba. A védő megállja, hogy ne nézzen arrafelé.",
      { sfx: "camera" },
      "Lefényképezi a keretet, a pecsétet, a zárat.",
      { ev: "gate" },
      { puzzle: "ch09_keys" },
      "Tíz után a kapun belül az volt, aki ott lakott, vagy ott aludt. Aki kintről jött, csak a bolton át juthatott hátra.",
      "Hogy járt-e valaki a bolton át, arra nem a házirend felel. Arra a szoba.",
      {
        say: "Még valami. Én mindent fölírok. Megvannak a régi füzeteim is, lent a pincében, a befőttek mögött.",
        who: "caretaker",
      },
      { say: "A 2006-os is?", who: "defender" },
      {
        say: "Lehet. Az nem öt perc. Hívjon fel este, ha még érdekli. Addig meglátjuk, mit talál az ember.",
        who: "caretaker",
      },
      nudge,
    ],

    caretaker_again: [
      {
        choice: [
          {
            label: "A régi füzetek",
            once: true,
            steps: [
              { say: "Mondtam, este. A lépcsőházban egy égő van, ott nappal se látok.", who: "caretaker" },
              { goto: "caretaker_again" },
            ],
          },
          {
            label: "Haragszik rám?",
            once: true,
            steps: [
              { say: "Magára? A Tibire haragudtam. Azt hittem, ő tette, mert maguk azt mondták.", who: "caretaker" },
              { say: "Ha nem ő volt, akkor nyolc évig hiába köpködtem. Az rosszabb.", who: "caretaker" },
              { goto: "caretaker_again" },
            ],
          },
          { label: "Viszontlátásra", steps: [] },
        ],
      },
    ],

    // ----------------------------------------------------------- the pensioner
    pensioner_first: [
      "Ősz konty, vastag szemüveg. A kés meg sem áll a kezében, a héj egyetlen szalagban csüng.",
      { say: "Szoba nincs. Májusig semmi.", who: "pensioner" },
      { say: "Nem szobát keresek, hanem 2006 áprilisát. Itt aludt egy magas külföldi.", who: "defender" },
      {
        say: "Nyolc éve. Akkor kellett volna jönni, amikor még emlékeztem. Rendesen senki nem kérdezett.",
        who: "pensioner",
      },
      { say: "Én sem. Az az én hibám.", who: "defender" },
      "A kés megáll. Az asszony a szemüvege fölött végigméri, és eszébe jut, honnan ismeri.",
      { say: "Maga az. Aki a Tibit elvitte. És most maga akarja hazahozni?", who: "pensioner" },
      { say: "Igen.", who: "defender" },
      { say: "Ügyvéd. A nyomozó legalább elment, ha végzett. Az ügyvéd visszajár.", who: "pensioner" },
      { say: "Na, kérdezzen. De ne várja, hogy megkeressem helyette, amit maga vesztett el.", who: "pensioner" },
      { puzzle: "ch09_rozi" },
      "Az asszony leteszi a kést, és sokáig törli a kezét a kötényébe.",
      {
        say: "A vendégkönyveket nem dobom ki. Fönt vannak a padláson, egy dobozban, a karácsonyfadíszek mellett.",
        who: "pensioner",
      },
      "Negyedóra múlva cipősdobozzal ereszkedik le a lépcsőn. A vendégkönyv fedelén ezüst angyalhaj tapad.",
      { say: "Maga keresse. Én azt a hetet nem akarom még egyszer olvasni.", who: "pensioner" },
      { puzzle: "ch09_register" },
      { ev: "register" },
      "A 2006-os aktában ennek a lapnak a másolata van. Fekete-fehér. A zöld tintát azon senki nem láthatta.",
      "Elővesz a mappából négy lapot, és a vendégkönyv mellé teríti a kőasztalon.",
      { puzzle: "ch09_hand" },
      "Ugyanaz a ferde vonás, ötször. És az ötödik itt kelt, Pécsett, április 21-én: a gyilkosság napján.",
      "Egyezni látszik. Hogy ugyanaz a kéz írta-e, azt írásszakértő mondhatja ki, az eredetiről.",
      { ev: "ch09_hand" },
      { say: "Ezt a könyvet nem viszem el. Lefényképezem, maga pedig tegye borítékba.", who: "defender" },
      {
        say: "Ragassza le, írja rá a nevét és a mai napot. Ne adja oda senkinek, csak az ügyészségnek.",
        who: "defender",
      },
      { say: "Magának se?", who: "pensioner" },
      { say: "Nekem sem.", who: "defender" },
      { say: "Na. Ez az első értelmes, amit ma mondott.", who: "pensioner" },
      { sfx: "camera" },
      { goto: "night_before" },
    ],

    night_before: [
      "A boríték sarkát kétszer is végighúzza a körmével. Aztán magától folytatja.",
      {
        say: "Este előre fizetett. Megkérdezte, meddig van nyitva a kapu. Mondom: tízig. Mondja: mindegy, ő már bent van.",
        who: "pensioner",
      },
      {
        say: "Fél tizenegy körül nyikorgott az udvari szoba ajtaja. Azt hittem, kimegy egyet szívni.",
        who: "pensioner",
      },
      { say: "Reggel hatkor, kapunyitáskor ment el. Reggeli nélkül, pedig kifizette.", who: "pensioner" },
      { say: "Ezt miért nem mondta akkor?", who: "defender" },
      { say: "Mert akkor hazudtam. Maguk meg elhitték.", who: "pensioner" },
      "A rendőrök akkor még elöl voltak, a boltnál. A házat csak hétkor kezdték végigkérdezni. A hét órát ő maga hagyta jóvá.",
      "Szalvétára lerajzolja az udvart. Az udvari vendégszoba ajtaja hat lépésre van a bolt hátsó küszöbétől.",
      { ev: "ch09_night" },
      "A dobozt már vinné vissza, amikor megáll a keze. Az alján, hajcsatok között, rézkarikán egy kulcs.",
      {
        say: "Az udvari szoba fiókjában maradt, miután elment. Azt hittem, az övé. Eltettem, hátha ír érte.",
        who: "pensioner",
      },
      "Se cédula, se szám. Kopott sárgaréz, amilyet minden második pécsi udvarban talál az ember.",
      "Nem nyúl hozzá. Nyolc éve egy üres horgot jegyzett fel, és nem kereste, ami rajta lógott.",
      "Hogy ez az-e, azt nem a szeme fogja eldönteni. Előbb tudni kell, merre ment ki, aki elvitte.",
      { say: "Ezt is borítékba. Ugyanúgy, leragasztva, aláírva.", who: "defender" },
      { sfx: "camera" },
      { ev: "ch09_key" },
      nudge,
    ],

    pensioner_again: [
      {
        choice: [
          {
            label: "Látni onnan a boltot?",
            once: true,
            steps: [
              {
                say: "Ha Gábor lámpát gyújtott, az egész udvar látta. A zöld ajtó rácsa világított, mint a lampion.",
                who: "pensioner",
              },
              "Aki az udvari szobában virraszt, az tudja, mikor van ébren az antikvárius.",
              { goto: "pensioner_again" },
            ],
          },
          {
            label: "Milyen ember volt?",
            once: true,
            steps: [
              {
                say: "Magas, udvarias. Itt, a halántékán, egy fehér csík. A kávét bal kézzel fogta.",
                who: "pensioner",
              },
              { say: "A pultról elvett egy marék gyufát. Azt mondta, emlékbe.", who: "pensioner" },
              { goto: "pensioner_again" },
            ],
          },
          {
            label: "Eljön a bíróságra?",
            once: true,
            steps: [
              { say: "A Tibi miatt elmegyek. Magáért nem.", who: "pensioner" },
              { say: "Nekem ennyi is elég.", who: "defender" },
              { goto: "pensioner_again" },
            ],
          },
          { label: "Köszönöm", steps: [] },
        ],
      },
    ],

    // ----------------------------------------------------------- the beer hall
    beer_arrive: [
      "A falak barnássárgák, mintha még mindig füstölne valaki. Az asztalnál egyetlen vendég, a sarokban néma meccs.",
      "A pult mögött nagydarab ember törli a poharat. Úgy néz az ajtóra, mint aki a végrehajtót várja.",
    ],

    barkeep_first: [
      "Kopasz, rozmárbajuszú, nadrágtartós. A poharat nem teszi le, amíg beszél.",
      { say: "Mit adhatok?", who: "barkeep" },
      { say: "Egy kávét. És 2006. április 21-ét.", who: "defender" },
      { say: "A kávé kétszáznyolcvan. A másik nincs a táblán.", who: "barkeep" },
      { say: "Baráth Tibor. Itt fizetett, 21:38-kor. A blokkon nincs név.", who: "defender" },
      { say: "A fia járt itt egyszer azzal a cetlivel. Mondtam neki, itt naponta száz arc megfordul.", who: "barkeep" },
      { say: "És tényleg nem emlékezett?", who: "defender" },
      "A törlőruha megáll a pohárban.",
      { say: "Maga az, aki elvitte. Benne volt az újságban a képe. Most meg azt kérdi, emlékszem-e?", who: "barkeep" },
      { say: "Azt kérdezem, mit jegyzett fel.", who: "defender" },
      {
        say: "Aki fizet, azt elfelejtem. Aki nem, azt fölírom. A faliórát meg tíz perccel előre szoktam állítani.",
        who: "barkeep",
      },
      {
        say: "Húsz éve csinálom, hogy záróra előtt elinduljanak haza. A pénztárgépet a szervizes állítja, az pontos.",
        who: "barkeep",
      },
      "A pult végén, a törlőruha alól egy vastag, ragacsos füzet sarka kandikál ki.",
      { flag: "ch09_barkeep" },
      { goto: "barkeep_more" },
    ],

    barkeep_more: [
      {
        choice: [
          {
            label: "Miért nem szólt akkor?",
            once: true,
            steps: [
              { say: "Nem idézett meg senki. Se az ügyész, se a védő, se maga.", who: "barkeep" },
              {
                say: "Meg aki gyilkos mellett tanúskodik, annak a törzsvendégei is elmaradnak. Nem vagyok rá büszke.",
                who: "barkeep",
              },
              { goto: "barkeep_more" },
            ],
          },
          {
            label: "Mutassa a hitelfüzetet",
            if: not(has("receipt")),
            steps: [{ goto: "tab" }],
          },
          {
            label: "Mi történt fizetés után?",
            if: has("receipt"),
            once: true,
            steps: [
              "A csapos a csapok fölött az ablak felé néz, sokáig.",
              { say: "Van még, ami eszembe jut. De azt nem a pultnál mondom, ahol mindenki hallja.", who: "barkeep" },
              { say: "Leírom magának. Rendesen, aláírva. Estére meglesz.", who: "barkeep" },
              { goto: "barkeep_more" },
            ],
          },
          {
            label: "Kifizetem a tartozását",
            if: has("receipt"),
            once: true,
            steps: [
              "A keze már a tárcáján van, amikor meggondolja magát. Tanúnak ma egy forintot sem ad.",
              { say: "Nem. Majd ő fizeti ki, ha hazajött.", who: "defender" },
              { say: "Haza? Akkor tényleg hazajöhet?", who: "barkeep" },
              { say: "Azon vagyunk.", who: "defender" },
              { goto: "barkeep_more" },
            ],
          },
          { label: "Elég ennyi", steps: [] },
        ],
      },
    ],

    tab: [
      { say: "Nyolc év. A könyvelő szerint eddig kell megőrizni. Az idén akartam a kályhába tenni.", who: "barkeep" },
      { sfx: "page" },
      "Megnyálazza a hüvelykujját. 2006, április. Nevek, összegek, vastag áthúzások. Egy sor nincs áthúzva.",
      "„Ápr. 21. Baráth T. – 380 Ft. Gábor kifizeti. 9.50.” Alatta reszketeg aláírás.",
      {
        say: "Nem volt nála elég a számlára. Visszaszólt az ajtóból: a többit majd Gábor kifizeti. Ezt írtam be.",
        who: "barkeep",
      },
      {
        say: "Először láttam. Idegennek nem hitelezek: elkértem az igazolványát, abból írtam föl a nevét.",
        who: "barkeep",
      },
      {
        say: "Negyed tíz után szállt le a buszról. Három felest, rá két korsót. Úgy itta, mint aki büntet.",
        who: "barkeep",
      },
      "Gábor. Aki akkor még élt, és akiről ebben a teremben senki sem tudta, hogy nem éri meg a reggelt.",
      "Aki ölni indul, ritkán bízza a tartozását az áldozatra. Ez nem bizonyíték. Ezt csak magában teszi hozzá.",
      { puzzle: "ch09_tab" },
      { ev: "receipt" },
      { sfx: "camera" },
      "Lefényképezi a lapot meg a két órát. A csapos barna borítékba csúsztatja a füzetet, leragasztja, és ráírja a dátumot.",
      { say: "Ezt ne tegye a kályhába. Az ügyészség le fogja foglalni.", who: "defender" },
      { say: "Az ügyészség. Na, ez egyszer legalább nem a hitelt kéri rajtam számon.", who: "barkeep" },
      nudge,
    ],

    walk_home: [
      "Az ajtóban megáll. Hideg az este, a járdán munkából hazafelé tartók. Stoppert nem hozott, azt majd este.",
      "Előbb az útvonal kell: a legrövidebb, amin egy ember a sörözőtől a kapuig eljuthat.",
      { puzzle: "ch09_route" },
      { ev: "ch09_route" },
      "Végigmegy rajta a kocsival, ahol lehet, aztán a végét gyalog. A sarkokat felírja.",
      { sfx: "footstep" },
      { move: { set: "square", spawn: "car" } },
      "A Jókai téren már hosszúak az árnyékok.",
      nudge,
    ],

    // ---------------------------------------------------------------- the end
    evening: [
      "A téri padon ül, az ölében a jegyzettömb. Papírja van elég. Most sorrend kell.",
      { puzzle: "ch09_timeline" },
      "Este tíz után az udvarba kapukulcs nélkül nem lehetett bejutni. Az udvarban aznap éjjel aludt valaki, aki nem volt lakó.",
      "Az utcai redőny hatkor lement, és éjfél utánig nem mozdult. A vendég fiókjában meg maradt egy kulcs. Hogy mit nyit, még nem tudja.",
      "Ez még nem ítélet. Hogy a támadó az udvar felől jött-e, arra a szoba felel. Hogy Baráth odaérhetett-e tízig, arra a stopper.",
      "Baráth hazudott arról, hol volt. És a jelentés, amely ebből gyilkost csinált, a nyomozó aláírásával ment az ügyészségre.",
      "Sokáig nézi a saját nevét az akta borítóján.",
      { say: "A sorrend még nem bizonyíték, fiam. De legalább a hézagokat most nem maga töltötte ki.", who: "chief" },
      "A hang a fejében szól, a telefon a zsebében néma. A nap lemegy a Ferencesek utcája végén.",
      "A csomagtartóból kiveszi a fotókat, egy mérőszalagot és egy zseblámpát.",
      { sfx: "paper" },
      { flag: "ch09_done" },
      { end: true },
    ],
  },

  evidence: {
    ch09_sieved: {
      name: "A jóakaró tanú",
      text: "A padon ülő uránvárosi bácsi rádiót, éjféli fizetést és taxit „tud”. Mindhármat papír vagy tanú dönti meg. Nem idézteti meg.",
    },
    ch09_quiet: {
      name: "A postás éjszakája",
      text: "Sipos Ferenc: a redőnyt Weisz hatkor húzta le, éjfél utánig nem mozdult. Szemben, nyitott ablaknál ült éjfél utánig: redőnyt, csengőt nem hallott.",
    },
    ch09_key: {
      name: "Kulcs a vendég fiókjából",
      text: "A panziós talált tárgyai közül: a vendég után az udvari szoba fiókjában maradt. Kopott sárgaréz, cédula nélkül. Hogy melyik zárba való, még senki sem tudja.",
    },
    gate: {
      name: "Házirend: a kapu tízkor zár",
      text: "A házirend (1998) szerint a kaput este tízkor zárják; 2006-ban is így volt. Kapukulcsot csak a lakók kaptak; Baráthnak sosem volt.",
    },
    register: {
      name: "A panzió vendégkönyve",
      text: "„Keller”, 2006. április 21., érkezés 20.10, udvari szoba. Zöld tinta, a K szárát ferde vonás keresztezi. Margón: „reggeli nélkül”.",
    },
    ch09_hand: {
      name: "Öt zöld K",
      text: "Isztambul, Kairó, Buenos Aires, Tokió és a pécsi vendégkönyv K-ja egyezni látszik. Kimondani írásszakértőnek kell, eredetiről.",
    },
    ch09_night: {
      name: "A panziós emlékezete",
      text: "A vendég előre fizetett, a kapuzárásról kérdezett. Fél tizenegy körül nyikorgott az udvari szoba ajtaja. Hatkor ment el.",
    },
    receipt: {
      name: "A sörözői hitelfüzet",
      text: "„Ápr. 21. Baráth T. – 380 Ft. Gábor kifizeti. 9.50.” Aláírva. A falióra tíz percet siet: 21:40, két perccel a 21:38-as blokk után. Negyed tíz után érkezett, busszal.",
    },
    ch09_route: {
      name: "Út a sörözőtől a kapuig",
      text: "Uránvárosból keletre: Tüzér utca, Megyeri tér, Kórház tér, ferences templom, Jókai tér, onnan délre a kapuig. Időt mérni kell.",
    },
  },

  puzzles: {
    ch09_witness: {
      kind: "present",
      title: "A jóakaró tanú",
      intro: "Segíteni akar. Körönként egy mondata nem igaz: jelölje meg, és mutassa fel, ami megdönti.",
      speaker: "oldman",
      name: "A bácsi a padon",
      rounds: [
        {
          statements: [
            "A Tibit látásból ismerem vagy húsz éve.",
            "Azon a pénteken nyolctól egész este itthon volt, hallottam a rádióját.",
            "Özvegyember, egyedül élt a negyediken.",
          ],
          lie: 1,
          evidence: ["neighbor", "barath_lie", "ch08_barath", "receipt"],
          broken: "„Nem volt itthon? Hát akkor valaki más rádiója szólt. Vékonyak itt a falak.”",
          fail: "„Ezt az egész lépcsőház tudja.” Ide olyan kell, ami a Tibit aznap este máshol mutatja.",
        },
        {
          statements: [
            "A söröző a megállóval szemben van, az út túloldalán.",
            "Ott a Béla mindent fölír, aki adós marad.",
            "Éjfél körül fizetett, a blokkját is láttam.",
          ],
          lie: 2,
          evidence: ["ch07_slip", "receipt"],
          broken: "„Még tíz előtt fizetett? Akkor azt nem láttam. Csak gondoltam, hogy sokáig ült.”",
          fail: "„Ezt mindenki tudja errefelé.” Az óra ellen olyan papír kell, amelyen rajta van, mikor fizetett.",
        },
        {
          statements: [
            "Buszra szállni nálunk mindenki a megállóban szokott.",
            "A Tibi mindig taxival járt haza, jól keresett.",
            "A fia néha meglátogatta vasárnap.",
          ],
          lie: 1,
          evidence: ["ch02_bank", "ch08_barath", "receipt"],
          broken: "„Nohát. Akkor nem taxizott. Akkor úgy járt, mint én: busszal meg gyalog.”",
          fail: "„Én láttam, amit láttam.” Olyat mutasson, ami a pénzéről szól, vagy arról, hogyan ment haza.",
        },
      ],
      hints: [
        "Fiam, a jó szándék nem bizonyíték. Azt a mondatot keresse, amelyikre már van papírja vagy tanúja.",
        "Az estét a postás mondja meg. A fizetés óráját a blokk. A pénzt a banki levél.",
        "„Egész este itthon volt”: a postás. „Éjfélkor fizetett”: a sörözői blokk. „Taxival járt”: a banki felszólítás.",
      ],
      solution:
        "Nem ült egész este otthon: kilenc után a belvárosban látták. Fizetni 21:38-kor fizetett, nem éjfélkor. Taxira pedig annak, akit a bank négymillióért szorongat, aligha futotta.",
    },

    ch09_keys: {
      kind: "connect",
      title: "Tíz után",
      intro: "A kapu 22:00-kor zár. Ki hogyan juthatott ezután az udvarba?",
      left: ["A ház lakója", "A panzió udvari szobájának vendége", "Weisz Gábor, a boltban", "Baráth Tibor"],
      right: [
        "Saját kapukulccsal, az utcáról",
        "A szobája ajtaján, kapu nélkül",
        "A bolt hátsó ajtaján, belülről",
        "A kapun sehogy; legfeljebb a bolton át",
        "A kapu fölött átmászva, mint mindig",
        "Kapukulccsal, amit Weisztől kapott",
      ],
      pairs: [0, 1, 2, 3],
      fail: "A közös képviselő a fejét rázza. „Ilyet én nem mondtam. Gondolja végig még egyszer.”",
      hints: [
        "Fiam, a kapu annak nyílik, akinek kulcsa van. Akinek nincs, annak másik ajtó kell.",
        "Lakónak kapukulcs, vendégnek a szobaajtó, Weisznek a saját hátsó ajtaja. Baráthnak csak bolti kulcsa volt.",
        "Lakó: kapukulcs. Vendég: a szobája ajtaja. Weisz: a bolt hátsó ajtaja. Baráth: a kapun sehogy.",
      ],
      solution:
        "A lakónak kapukulcsa volt, a vendégnek a szobaajtaja nyílt az udvarra, Weisznek a saját hátsó ajtaja. Baráthnak csak utcai kulcsa: tíz után az udvarba sehogy, legfeljebb a bolton át.",
    },

    ch09_rozi: {
      kind: "present",
      title: "A panziós emlékezete",
      intro: "Körönként egy mondat nem igaz. Jelölje meg, és mutassa fel, amiből tudja.",
      speaker: "pensioner",
      rounds: [
        {
          statements: [
            "Harminc éve adok ki szobát ebben az udvarban.",
            "Azon az áprilisi héten nálam külföldi nem aludt.",
            "Áprilisban a rendőr csak azt kérdezte, hallottam-e kiabálást.",
            "Aki nálam alszik, azt beírom.",
          ],
          lie: 1,
          evidence: ["pension_bill"],
          broken: "„Az a számla… Igen. Egy éjszaka. Mellébeszéltem, mert nem akartam tudni róla.”",
          fail: "„Ezen nincs mit vitatni. Ne forgassa ki a szavaimat, ügyvéd úr.”",
        },
        {
          statements: [
            "A magas úr az udvari szobát kapta, csak az volt szabad.",
            "Reggelit nem kért, azt mondta, nem tudja, mikor kel.",
            "Gyufát mi soha nem adtunk a vendégnek.",
            "Németül beszélt velem, lassan, hogy értsem.",
          ],
          lie: 2,
          evidence: ["matches", "ch05_matches"],
          broken: "„Jó. Volt a pulton gyufa. Az uram nyomatta, három galambbal, száz skatulyát. Elfogyott.”",
          fail: "„Ez így volt. Nézzen utána, ha tud.”",
        },
        {
          statements: [
            "Reggel elment, és Pécsre többet be nem tette a lábát.",
            "Kapunyitáskor ment el, hatkor.",
            "A számlát még este kifizette.",
            "Utána egy hétig rendőrök jártak az udvarban.",
          ],
          lie: 0,
          evidence: ["funeral_photo"],
          broken: "„Mutassa… Ez ő, a fehér tinccsel. Hát visszajött a temetésre. Én meg elhittem, hogy hazament.”",
          fail: "„Ez nem hazugság. Ha az volna, tudnám.”",
        },
      ],
      hints: [
        "Fiam, nem rosszindulatból mond mást. Fél. Azt a mondatot keresse, amelyikre magánál van a papír.",
        "Elsőre a panzió saját számlája. Másodikra a három galamb a dobozon. Harmadikra egy fénykép a temetésről.",
        "„Külföldi nem aludt”: a panziószámla. „Gyufát nem adtunk”: a gyufásdoboz. „Be nem tette a lábát”: temetési fotó.",
      ],
      solution:
        "Külföldi igenis aludt nála: ott a számla. Gyufát adtak: három galambbal, a férje nyomatta. És az idegen nem tűnt el örökre: a temetésen ott állt. Félelemből mondott mást.",
    },

    ch09_register: {
      kind: "search",
      title: "A vendégkönyv, 2006. április",
      intro: "Keresse meg a zöld, áthúzott szárú K-t, a gazdája érkezési idejét, és a margón a ceruzás megjegyzést.",
      width: REG_W,
      height: REG_H,
      paint: paintRegister,
      targets: REG_TARGETS,
      hints: [
        "Fiam, a betű formája és a tinta színe. A kettő együtt. Az egyik magában még nem elég.",
        "Április 21-én ketten érkeztek. Zöld tinta, a K szárán ferde vonás; az idő ugyanabban a sorban van.",
        "Keller sora: jobbra az aláírás, középen az érkezés, 20.10, a lap jobb szélén a ceruzás két szó.",
      ],
      solution:
        "A zöld, áthúzott szárú K, mellette az érkezés, 20.10, és a margón ceruzával: „reggeli nélkül”. Fél órával a fax után már itt írta alá a nevét, a bolt udvarában.",
    },

    ch09_hand: {
      kind: "connect",
      title: "Öt zöld K",
      intro: "Ha egy kéztől valók, mit mond el az öt lap a gazdájáról? Mindegyikhez azt, amit az a lap elbír.",
      left: [
        "Isztambul, Osman füzete: „K. — 100 USD”",
        "Kairó, vendégkönyv: „04.22. — K. — 19-es”",
        "Buenos Aires: „Köszönöm a tokiói címet…”",
        "Tokió: bélyeges elismervény az előlegről",
        "Pécs, panzió: „Keller”, érkezés 20.10",
      ],
      right: [
        "Hétfőn a bazárban fizetett azért, hogy hová ment a nő",
        "26-án járt ott, de 22-ét írt: az érkezését leplezte",
        "A nő tokiói címét a gyűjtőtől szerezte meg",
        "Ő vette fel az előleget; Weisz neve sehol",
        "A gyilkosság estéjén a bolt udvarában szállt meg",
        "A gyilkosság éjjelén ő volt bent a boltban",
      ],
      pairs: [0, 1, 2, 3, 4],
      fail: "Egy lapról csak azt olvassa le, ami rajta van. Amit a helyszín dönt el, azt ne az aláírásra bízza.",
      hints: [
        "Fiam, mindegyik lap egy dolgot tud: hol járt a gazdája, mikor, vagy mit kapott. Többet ne kérjen tőle.",
        "A 22-re írt sor Kairóban a 25-ei alatt áll. A boltba egyik lap sem viszi be: az a szoba dolga.",
        "Bazár: fizetett a hírért. Kairó: visszakeltezett. Buenos Aires: címet szerzett. Tokió: előleg. Pécs: az udvarban aludt.",
      ],
      solution:
        "Isztambulban a hírt vette meg, Kairóban visszakeltezte magát, Buenos Airesben címet szerzett, Tokióban előleget vett fel, Pécsett az udvarban aludt. A boltba egyik aláírás sem viszi be. Azt a szoba mondja meg.",
    },

    ch09_tab: {
      kind: "quiz",
      title: "A blokk és a füzet",
      intro: "A blokkon: 21:38, név nélkül. A füzetben: „9.50”, aláírva. A csapos a faliórája szerint írta be.",
      question: "Mit jelent a füzet 9.50-e?",
      options: [
        {
          text: "Baráth még 21:50-kor is a pultnál volt, a blokk tehát másé",
          fail: "A falióra siet. Ami rajta 9.50, az a valóságban korábban volt.",
        },
        { text: "21:40 volt: két perccel a blokk után, ugyanaz a fizetés", correct: true },
        {
          text: "22:00 volt: a falióra tíz percet késik",
          fail: "Nem késik, siet. Hasonlítsa össze még egyszer a két órát.",
        },
        {
          text: "Semmit: a blokk pontos, a füzet nem tesz hozzá semmit",
          fail: "A füzetben név és aláírás van. A blokkon egyik sincs. Éppen ez a kettő kell egymás mellé.",
        },
      ],
      hints: [
        "Fiam, előbb azt döntse el, melyik óra hazudik, és merre.",
        "A falióra tíz perccel előre jár. A pénztárgép pontos, a blokk 21:38.",
        "9.50 a faliórán: 21:40 a valóságban. Két perccel a blokk után.",
      ],
      solution:
        "21:40. A falióra tíz percet siet, a 9.50 tehát két perccel a 21:38-as blokk után volt: ugyanaz a fizetés, és most már név és aláírás is van mellette.",
    },

    ch09_route: {
      kind: "route",
      title: "A sörözőtől a kapuig",
      intro: "A térképen észak van fent, a Mecsek felé. Járja be a legrövidebb utat, és álljon meg a kapunál.",
      grid: [
        "#########################",
        "#####.#...#######.#######",
        "#####.#.#####.....####.##",
        "#####...T..##.###.####.##",
        "#####.####.##.#..K..##.##",
        "#S....####.##.#.###..FJ.#",
        "###.######..M...###.##.##",
        "###.######.########.##G##",
        "###....B##.######...##.##",
        "##########.##############",
        "#########################",
      ],
      landmarks: {
        T: "Tüzér utca",
        M: "Megyeri tér",
        K: "Kórház tér",
        F: "ferences templom",
        J: "Jókai tér",
        B: "buszmegálló",
      },
      directions:
        "Kelet felé. A Tüzér utcán, aztán a Megyeri téren át. Tovább a Kórház térre, el a ferences templom mellett, a Jókai térig. Ott jobbra, dél felé: két lépéssel lejjebb a kapu.",
      hints: [
        "Fiam, kelet a térképen jobbra van. Az első sarkon még ne a buszhoz induljon.",
        "A nevek sorrendben jönnek: Tüzér utca, Megyeri tér, Kórház tér, templom, Jókai tér.",
        "A Jókai téren forduljon lefelé, és két lépéssel lejjebb álljon meg.",
      ],
      solution:
        "Kelet felé a Tüzér utcán, a Megyeri téren és a Kórház téren át, el a ferences templom mellett a Jókai térig, ott dél felé két lépés, és ott a kapu.",
    },

    ch09_timeline: {
      kind: "order",
      title: "Az az este",
      intro: "Péntek este, 2006. április 21., és a hajnal utána. Rakja sorba, ahogy történt.",
      items: [
        "Weisz a boltból faxot küld Kairóba: „Vidd el.”",
        "A magas úr beírja magát a panzió vendégkönyvébe",
        "A postás látja Baráthot elmenni a bolt előtt",
        "Baráth a sörözőben fizet, és adósságot ír alá",
        "A közös képviselő bezárja a kaput",
        "Keller Tokiót hívja: „Ma éjjel meglesz.”",
        "Megnyikordul a panzió udvari szobájának ajtaja",
        "A vendég reggeli nélkül elmegy",
      ],
      fail: "Valami előreszaladt. Minden eseményhez tartozik egy papír vagy egy tanú: nézze meg rajta az órát.",
      hints: [
        "Fiam, ne a történetet mesélje. Az órákat olvassa le a papírokról.",
        "Fax 19.42, vendégkönyv 20.10, postás kilenc után. A kapu 22.00-kor, a tokiói hívás 22.12-kor.",
        "Fax, vendégkönyv, postás, söröző, kapu, hívás, ajtónyikorgás, reggeli indulás.",
      ],
      solution:
        "Fax 19:42, vendégkönyv 20:10, a postás kilenc után, a blokk 21:38, a kapu 22:00, a hívás 22:12, az ajtónyikorgás, végül a reggeli indulás. Minden sorhoz papír vagy tanú tartozik.",
    },
  },

  objectives: [
    { text: "Kérdezze a közös képviselőt a kapuról.", done: { ev: "gate" } },
    { text: "Kérdezze a panziót: ki aludt az udvarban 2006. április 21-én?", done: { ev: "register" } },
    { text: "A kávézóban ül a postás, aki a bolttal szemben lakik.", done: { ev: "ch09_quiet" } },
    {
      text: "Menjen ki kocsival Uránvárosba, a sörözőbe.",
      when: { all: [no("ch09_ura"), no("ch09_beer")] },
      done: flag("ch09_ura"),
    },
    { text: "Uránváros: menjen be a sörözőbe.", when: flag("ch09_ura"), done: flag("ch09_beer") },
    { text: "Kérdezze meg a csapost, mit jegyzett fel.", when: flag("ch09_beer"), done: { ev: "receipt" } },
    { text: "Induljon el a sörözőből: járja be az utat a kapuig.", when: { ev: "receipt" }, done: solvedRoute },
    {
      text: "Uránváros: nézze meg a sörözővel szemközti megállót.",
      when: flag("ch09_ura"),
      done: flag("ch09_stop"),
    },
    {
      text: "Uránváros: hallgassa meg a padon ülő bácsit.",
      when: flag("ch09_ura"),
      done: flag("ch09_sieved"),
    },
    { text: "Rakja sorba azt az estét a téri padon.", when: allGathered, done: flag("ch09_done") },
  ],
};
