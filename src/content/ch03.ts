/**
 * ch03 — Istanbul, May 2006: the Eminönü waterfront and the Grand Bazaar.
 *
 * The detective arrives on the quay below the bazaar and walks up. Once Osman
 * has talked, the tall man is followed back down to the bridge head, where an
 * eager simit seller is a lesson in what a witness is worth (compare).
 *
 * Threads, in any order once Osman's stall is found: the border officer's entry
 * record (clock), Osman and his counter (search), the bookbinder's press
 * (compare). Then Osman is confronted (present), the two days are put back in
 * order, and the papers meet: anomaly a1. Planted here: the green crossed K and
 * the three-pigeon matchbook of the tall man.
 */
import type { Chapter } from "../core/types";
import { paintStall, STALL_H, STALL_TARGETS, STALL_W } from "../sets/bazaar-counter";

export const canonChanges = [
  {
    was: "Nem illeszkedik: Osman megmutatja a nyugtát, mellette a nő beutazó pecsétjének másolata, amit a határon rögzítettek: GIRIŞ — 2006.04.21.",
    now: "Nem illeszkedik: Osman megmutatja a nyugtát, mellette a nő beutazó pecsétjének másolata, amit a határon rögzítettek: GİRİŞ — 2006.04.21.",
    why: "Török helyesírás: pontos İ.",
  },
  {
    was: "Márta egy nappal a gyilkosság előtt lépett be Törökországba.",
    now: "Márta a gyilkosság előtt lépett be Törökországba.",
    why: "A pecsét és a gyilkosság ugyanarra a napra esik (2006. április 21.).",
  },
];

/** The spent match lies beside its book: to a player it is one thing, so it counts. */
function stallTargets() {
  const [entry, receipt, matches] = STALL_TARGETS;
  return [entry, receipt, { ...matches, h: 38 }];
}

export const ch03: Chapter = {
  id: "ch03",
  title: "Isztambul — a Fedett Bazár",
  dateline: "2006 májusa",
  set: "istanbul_street",
  player: "detective",

  intro: [
    // before the first line: the recap of a game resumed mid-arrival reads it
    { flag: "ch03_ashore" },
    { view: "arrival" },
    "2006 májusa.",
    "Isztambul meleg, a levegőben kávé, sült hal és kipufogógáz szaga. A nyomozó inge már a taxiban a hátára tapad.",
    "A sofőr Eminönünél megáll, és a domb felé bök. A bazárig ilyenkor gyalog gyorsabb.",
    "Előtte az Aranyszarv-öböl és a Galata híd, a korlátnál sorban a horgászok. A túlparton kúpos torony áll ki a háztetők közül.",
    { view: null },
    "Az utaslisták szerint Márta április 21-én, pénteken repült ide. Azóta senki nem hallott róla.",
    "Az öreg főnök a reptéri buszig kísérte. „Ahová a nő ment, fiam, oda ment a könyv is.”",
    "Weisz noteszében egyetlen isztambuli név áll: Osman. Mellette ennyi: „Kapalı Çarşı, könyvek”.",
    "A Nuruosmaniye-kapu mögött kezdődik a Fedett Bazár: hatvanegynéhány utca, több ezer bolt, egyetlen keresett ember.",
    "A nyomozó zsebében két dolog lapul: a magyar igazolványa és egy fénymásolat a főkönyv utolsó lapjáról.",
    "„M. — Isztambul? — péntek este.” A kérdőjel miatt jött ide.",
  ],

  hotspots: [
    // ------------------------------------------------------------- the waterfront
    {
      id: "ch03.way",
      set: "istanbul_street",
      at: "bazaar_way",
      label: "Föl a bazárba",
      steps: [
        {
          if: { flag: "ch03_inside" },
          then: [{ move: { set: "bazaar" } }],
          else: [
            "Negyedóra kaptató Mahmutpaşa boltjai között, ruhaállványok és teherhordók hátán tornyosuló bálák közt.",
            { flag: "ch03_inside" },
            { move: { set: "bazaar" } },
            "Odabent festett boltívek, réz, szőnyeg, lámpások. Valahol üvegpoharak csörögnek egy tálcán.",
          ],
        },
      ],
    },
    {
      id: "ch03.simit",
      set: "istanbul_street",
      at: "simit",
      label: "A szimitárus",
      steps: [
        {
          if: { flag: "ch03_quay" },
          then: [{ goto: "simit_after" }],
          else: [
            {
              if: { all: [{ flag: "ch03_confessed" }, { ev: "entry_stamp" }] },
              then: [{ goto: "witness" }],
              else: [{ goto: "simit_shop" }],
            },
          ],
        },
      ],
    },
    {
      id: "ch03.seed",
      set: "istanbul_street",
      at: "seed",
      label: "A galambeledel-árus",
      steps: [{ goto: "seed_talk" }],
    },
    {
      id: "ch03.fisher",
      set: "istanbul_street",
      at: "fisher",
      label: "Az öreg horgász",
      steps: [{ goto: "fisher_talk" }],
    },
    {
      id: "ch03.mosque",
      set: "istanbul_street",
      at: "mosque",
      label: "Az Új mecset",
      steps: [
        "Yeni Cami, azaz Új mecset. Több mint háromszáz éve nem új: 1665-ben adták át.",
        "Kupola kupola hátán, két karcsú minaret. A lépcsőn emberek ülnek, lábuknál galambok, fejük fölött sirályok.",
      ],
    },
    {
      id: "ch03.bridge",
      set: "istanbul_street",
      at: "bridge",
      label: "A Galata híd",
      steps: [
        "Két emelet: fönt villamos, autó és horgászbot botnál, lent halsütők és teázók. A villamos alatt az egész híd megremeg.",
        "A mostani híd 1994 óta áll. A régi, amely pontonokon úszott a vízen, leégett, és elvontatták.",
      ],
    },
    {
      id: "ch03.tower",
      set: "istanbul_street",
      at: "tower",
      label: "A torony a túlparton",
      steps: [
        "A Galata-torony. Genovaiak rakták hatszáz évnél is régebben, a tetejéről sokáig tűzőrök lesték a várost.",
        "Onnan az egész öböl belátható. A nyomozó most egyetlen embert szeretne látni belőle.",
      ],
    },
    {
      id: "ch03.grill",
      set: "istanbul_street",
      at: "grill",
      label: "A halsütő",
      steps: [
        "Faszén fölött sül a makréla, a füst egyenesen a nyomozó ingébe megy. Ez volt az a sült hal, amit már a taxiban érzett.",
        "Fél kenyér, egy szelet hal, hagyma, papírba csavarva. Az árus nem kérdez semmit, csak citromot nyom rá.",
      ],
    },
    {
      id: "ch03.iskele",
      set: "istanbul_street",
      at: "iskele",
      label: "A hajómenetrend",
      steps: [
        "Eminönü móló. Üsküdar, Kadıköy: a járatok sűrűn követik egymást, a pénztárnál jegy helyett zsetont adnak.",
        "Húsz perc, és az ember egy másik földrészen száll partra. El lehet tűnni innen útlevél nélkül is.",
      ],
    },
    {
      id: "ch03.taxi",
      set: "istanbul_street",
      at: "taxi",
      label: "A sárga taksi",
      steps: [
        "Sárga taksik sorban, mind egyforma, mindegyikben ugyanaz a fáradt sofőr. A reptér innen annyi, amennyit a forgalom enged.",
        {
          if: { ev: "entry_stamp" },
          then: [
            "Aki péntek este hat körül száll le, a bazárt már aligha találja nyitva. Márta leghamarabb szombat reggel juthatott oda.",
          ],
        },
      ],
    },
    {
      id: "ch03.rabbit",
      set: "istanbul_street",
      at: "rabbit",
      label: "A jósnyúl",
      steps: [
        "Fehér nyúl ül a tálcán, előtte összehajtott cédulák. Egy líráért az orrával kiválaszt egyet.",
        {
          choice: [
            {
              label: "Fizet a nyúlnak",
              steps: [
                "A nyúl sokáig szaglászik, aztán kitol egy rózsaszín cédulát: „Sabır acıdır, meyvesi tatlıdır.”",
                "A gazdája németre fordítja: a türelem keserű, a gyümölcse édes. Az ügyész ezt nem venné fel bizonyítéknak.",
              ],
            },
            { label: "Továbbmegy", steps: [] },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------ teaman
    {
      id: "ch03.teaman",
      set: "bazaar",
      at: "teaman",
      label: "A teás",
      steps: [{ if: { flag: "ch03_found" }, then: [{ goto: "teaman_talk" }], else: [{ goto: "teaman_first" }] }],
    },

    // ----------------------------------------------------------------- officer
    {
      id: "ch03.officer",
      set: "bazaar",
      at: "officer",
      label: "Aydın hadnagy",
      steps: [{ if: { flag: "ch03_officer" }, then: [{ goto: "officer_talk" }], else: [{ goto: "officer_first" }] }],
    },

    // ------------------------------------------------------------------- osman
    {
      id: "ch03.osman",
      set: "bazaar",
      at: "osman",
      label: "Osman",
      steps: [
        {
          if: { flag: "ch03_found" },
          then: [{ if: { flag: "ch03_greeted" }, then: [{ goto: "osman_talk" }], else: [{ goto: "osman_first" }] }],
          else: [
            "Egy a sok könyvesstand közül. A nyomozó még nem tudja, melyik Osmané, és egy rossz kérdés itt gyorsan körbejár.",
            "A teásfiú a csorgókút felől mutogat. Ő tudja, ki hol ül.",
          ],
        },
      ],
    },
    {
      id: "ch03.counter",
      set: "bazaar",
      at: "counter",
      label: "Osman pultja",
      when: { all: [{ flag: "ch03_greeted" }, { not: { solved: "ch03_stall" } }] },
      steps: [
        {
          if: { flag: "ch03_told" },
          then: [
            "Osman hátul a kannával matat, háttal. A nyomozó a pultra hajol, és nem nyúl semmihez.",
            { puzzle: "ch03_stall" },
            { ev: "matches" },
            "Gyufásdoboz, három galambbal. A fedél felső szélét, ahol a név volna, letépték.",
            { ev: "ch03_receipt" },
            "Tűre szúrt nyugta, szombati dátummal. Egy Verne-kötet ára, kifizetve.",
            { ev: "ch03_greenk" },
            "Osman füzetében egy sor más tintával íródott: zölddel. A nagy K szárát ferde vonás keresztezi.",
            "A nyomozó megjegyzi a vonást. Az ilyet ritkán tanulja az ember: a keze csinálja magától.",
          ],
          else: [
            "Osman a pultra könyököl, mintha a testével takarná. Így nem lehet körülnézni.",
            "Előbb beszélnie kell vele.",
          ],
        },
      ],
    },
    {
      id: "ch03.morning",
      set: "bazaar",
      at: "stool",
      label: "Sorba rakja a történteket",
      when: {
        all: [
          { flag: "ch03_confessed" },
          { ev: "ch03_teaboy" },
          { ev: "ch03_binderlog" },
          { not: { flag: "ch03_ordered" } },
        ],
      },
      steps: [
        "A nyomozó leül az alacsony sámlira, és a térdére teszi a noteszét. A vallomásokban szombat és hétfő keveredik.",
        { puzzle: "ch03_morning" },
        { flag: "ch03_ordered" },
        "A magas úr akkor érkezett, amikor Márta már elment. A Vernét meg sem látta.",
        "Egy lépéssel mögötte járt. Vajon mióta?",
      ],
    },
    {
      id: "ch03.papers",
      set: "bazaar",
      at: "papers",
      label: "A papírok ellenőrzése",
      when: {
        all: [{ flag: "ch03_ordered" }, { ev: "entry_stamp" }, { ev: "sold_other" }, { not: { flag: "ch03_a1" } }],
      },
      steps: [
        "A nyugta és a pecsét másolata egymás mellé kerül a pulton. Osman a lámpát közelebb húzza.",
        "Nem illeszkedik: Osman megmutatja a nyugtát, mellette a nő beutazó pecsétjének másolata, amit a határon rögzítettek: GİRİŞ — 2006.04.21.",
        "Márta a gyilkosság előtt lépett be Törökországba.",
        "A gyilkosság éjjelén már nem volt Pécsett.",
        { an: "a1" },
        "A nyomozó az akta margóján aláhúzza a dátumot. Aztán áthúzza az aláhúzást, mintha nem is volna fontos.",
        "Baráth attól még hazudott. Egy eltűnt nő senkit nem ment fel.",
        { flag: "ch03_a1" },
      ],
    },

    // ------------------------------------------------------------------ binder
    {
      id: "ch03.binder",
      set: "bazaar",
      at: "binder",
      label: "A könyvkötő",
      steps: [
        {
          if: { flag: "ch03_told" },
          then: [{ if: { flag: "ch03_binder" }, then: [{ goto: "binder_talk" }], else: [{ goto: "binder_first" }] }],
          else: [
            "Keskeny műhely, enyv és bőr szaga. A mester fel sem néz a présről.",
            "„Ma nincs vásár. Előbb Osmant kérdezze.”",
          ],
        },
      ],
    },

    // ------------------------------------------------------------------ extras
    {
      id: "ch03.sahaf",
      set: "bazaar",
      at: "bust",
      label: "A könyvpiac udvara",
      steps: [
        "A bazár nyugati kapuja mellett nyílik a Sahaflar udvara, a régikönyv-árusoké. Itt nem kiabálnak.",
        "Középen mellszobor: İbrahim Müteferrika, a török könyvnyomtatás úttörője. A talapzatán galamb ül.",
        "Az asztalokon arab, görög, francia könyvek. Az egyik halom alján egy foszlott Jókai-kötet.",
        "A nyomozó letörli róla a port. Otthon, a Ferencesek utcájában, Weisz Gábor csinálta volna ugyanígy.",
      ],
    },
    {
      id: "ch03.lantern",
      set: "bazaar",
      at: "lantern",
      label: "A lámpaárus",
      steps: [
        "Üvegmozaik lámpások lógnak a boltívről, zöldek, kékek, mézszínűek. Az árus egyet meglök, hadd lengjen.",
        "„Magyar? Vegyen lámpást. Sötét helyen jól jön.”",
        "A nyomozó azt feleli, hogy sötét helyet eleget látott mostanában. Az árus vállat von, és kisebbre veszi a lángot.",
      ],
    },
    {
      id: "ch03.carpet",
      set: "bazaar",
      at: "carpet",
      label: "A szőnyegkereskedő",
      steps: [
        "A kereskedő egy kék kelimet terít ki, mielőtt a nyomozó bármit mondana.",
        "„Kétszáz líra. Magának, mert szomorúnak látszik, százötven.”",
        {
          choice: [
            { label: "A magas európairól kérdez", steps: [{ goto: "carpet_man" }] },
            { label: "Továbbmegy", steps: [] },
          ],
        },
      ],
    },
    {
      id: "ch03.fountain",
      set: "bazaar",
      at: "fountain",
      label: "A csorgókút",
      steps: [
        "Márványtál, vékony vízsugár. A boltosok itt öblítik a teáspoharakat, ha a teás nem figyel.",
        "A nyomozó megmossa a kezét. A víz hideg, és egy percre a Jókai téri kő nedves szagát hozza vissza.",
      ],
    },
    {
      id: "ch03.pricebook",
      set: "bazaar",
      at: "pricebook",
      label: "Osman árjegyzéke",
      when: { all: [{ flag: "ch03_confessed" }, { not: { solved: "ch03_code" } }] },
      steps: [
        "A polc végén vastag, bőrbe kötött árjegyzék. Számok helyett betűk állnak benne.",
        { puzzle: "ch03_code" },
        { ev: "ch03_price" },
        "Négyszáz líra egy későbbi kiadásért, amely a piacon negyvenet ér.",
        {
          say: "Öregembert nem illik azon rajtakapni, hogy jószívű. Ne adja tovább.",
          who: "osman",
        },
      ],
    },

    // -------------------------------------------------------------------- exit
    {
      id: "ch03.exit",
      set: "bazaar",
      at: "exit",
      label: "A kapu felé",
      steps: [
        {
          if: { all: [{ flag: "ch03_a1" }, { ev: "matches" }, { ev: "sold_other" }, { ev: "entry_stamp" }] },
          then: [
            {
              if: { flag: "ch03_quay" },
              then: [{ goto: "leave" }],
              else: [
                "A magas úr hajtókáján szezámmag volt. Aki szimitet árul a hídfőnél, az talán emlékszik rá.",
                { goto: "gate_out" },
              ],
            },
          ],
          else: [
            {
              if: { flag: "ch03_found" },
              then: ["Még nem mehet. A nő nyoma itt még nincs a végén."],
              else: ["Még nem mehet. Előbb meg kell találnia Osmant. A teás talán segít."],
            },
            { goto: "gate_out" },
          ],
        },
      ],
    },
  ],

  actors: [
    { who: "teaboy", set: "bazaar", at: "teaman", pose: "stand" },
    { who: "officer", set: "bazaar", at: "officer", pose: "desk" },
    { who: "osman", set: "bazaar", at: "osman", pose: "sit" },
    { who: "binder", set: "bazaar", at: "binder", pose: "lean" },
    { who: "youth", set: "istanbul_street", at: "simit", pose: "stand" },
    { who: "florist", set: "istanbul_street", at: "seed", pose: "stand" },
    { who: "oldman", set: "istanbul_street", at: "fisher", pose: "sit" },
  ],

  scripts: {
    // -------------------------------------------------------------- waterfront
    gate_out: [
      {
        choice: [
          { label: "Lemegy a partra", steps: [{ move: { set: "istanbul_street", spawn: "bazaar_way" } }] },
          { label: "Marad a bazárban", steps: [] },
        ],
      },
    ],

    simit_shop: [
      "Piros üvegkocsi, benne gúlában a szezámos karikák. Az árus már nyúl is a papírért, mielőtt a nyomozó megszólalna.",
      {
        choice: [
          {
            label: "Vesz egy szimitet",
            steps: [
              { say: "Friss! Reggeli, déli, esti, mind friss. Fél líra.", who: "youth", name: "A szimitárus" },
              "Még meleg. A szezámmag fele a nyomozó hajtókáján köt ki, és ott is marad egész délelőtt.",
              { goto: "simit_shop" },
            ],
          },
          {
            label: "A magyar nőről kérdez",
            once: true,
            steps: [
              {
                say: "Magyar nő? Persze hogy láttam. Szőke volt? Barna? Mondja csak, és én megmondom.",
                who: "youth",
                name: "A szimitárus",
              },
              "Aki így felel, az bármire emlékszik. Kérdezni akkor érdemes, ha van mire, és tudni kell, hogyan.",
              { goto: "simit_shop" },
            ],
          },
          { label: "Elég ennyi", steps: [] },
        ],
      },
    ],

    witness: [
      "Aki a hídfőtől gyalog megy a bazárba, a piros kocsi előtt megy el. Ha a magas úr erre jött, itt is elment.",
      { say: "Magas európai? Hétfőn? Bey, hétfőn sok volt.", who: "youth", name: "A szimitárus" },
      "A nyomozó nem ír le senkit. Csak azt kérdezi: ki volt hétfőn az, akire emlékszik?",
      {
        say: "Egy hosszú ember. Télikabátban, ilyen melegben. Vett egy szimitet, és megállt rágyújtani. A gyufája eltört.",
        who: "youth",
        name: "A szimitárus",
      },
      "Idáig magától mondta. Innen a nyomozó kérdez rosszul, készakarva: meg akarja tudni, mennyit ér a többi.",
      "„Bajusza volt, ugye?” „Volt, nagy.” „Fiatal volt, igaz?” „Nem az. Érett.”",
      "„Piros esernyője is volt?” „Piros, bey.”",
      "„Látta itt a nőt is?” „Péntek délben. Itt ette a szimitjét.” „És a férfi hová ment?” „A jegyárus szerint a bazárba.”",
      "A nyomozó mindent leír, a kérdéssel együtt. A noteszben most sok mondat áll, és nem mind ér ugyanannyit.",
      { puzzle: "ch03_witness" },
      { ev: "ch03_simit" },
      "Ami magától jött, vagy a sugallat ellenére, az megáll. A többi a kérdező szava, tévedés, vagy másé.",
      { flag: "ch03_quay" },
    ],

    simit_after: [
      {
        say: "Még valami, bey? Kérdezzen bátran, amit kérdez, arra emlékezni fogok.",
        who: "youth",
        name: "A szimitárus",
      },
      "A nyomozó megköszöni. Pontosan ettől tart.",
    ],

    seed_talk: [
      "Alacsony asszony fejkendőben, előtte bádogtányérok sorban, bennük búza. A galambok úgy várnak, mint akik előre fizettek.",
      {
        choice: [
          {
            label: "Vesz egy tányér magot",
            steps: [
              "A nyomozó szétszórja. A tér egy percre csupa szárny, és az asszony elégedetten bólint.",
              { say: "Egy tányér a madaraknak, egy jókívánság magának.", who: "florist", name: "A galambeledel-árus" },
              { goto: "seed_talk" },
            ],
          },
          {
            label: "A magyar nőről kérdez",
            if: { not: { ev: "ch03_sunday" } },
            steps: [
              {
                if: { flag: "ch03_confessed" },
                then: [
                  "A nyomozó nem ír le senkit. Azt kérdezi: a hétvégén látott-e olyat, aki ült itt, és nem etetett.",
                  {
                    say: "Aki nem etet, az kevés. Vasárnap délután egy asszony ült a lépcsőn. Idegen. Csöndes.",
                    who: "florist",
                    name: "A galambeledel-árus",
                  },
                  {
                    say: "A táskáját két karral tartotta, mint más a gyereket. Magot nem vett. Nem is kínáltam.",
                    who: "florist",
                    name: "A galambeledel-árus",
                  },
                  "Osman szerint Márta egyszer sem tette le a táskát. A nyomozó ezt írja fel: lehetett ő.",
                  { ev: "ch03_sunday" },
                ],
                else: [
                  {
                    say: "Arcot nem nézek, bey. Kezet nézek: ad-e pénzt, vagy nem.",
                    who: "florist",
                    name: "A galambeledel-árus",
                  },
                ],
              },
              { goto: "seed_talk" },
            ],
          },
          { label: "Elég ennyi", steps: [] },
        ],
      },
    ],

    fisher_talk: [
      "Halasládán ül, vödrében ujjnyi halak. A zsinórt két ujja közt tartja, és nem néz rá.",
      {
        choice: [
          {
            label: "Mit fog?",
            once: true,
            steps: [
              {
                say: "Isztavrit. Kicsi, de sok. Aki itt nagyra vár, éhen marad.",
                who: "oldman",
                name: "Az öreg horgász",
              },
              { goto: "fisher_talk" },
            ],
          },
          {
            label: "A vízről",
            once: true,
            steps: [
              {
                say: "A Boszporuszban fönt a Fekete-tenger folyik lefelé, lent a Márvány-tenger megy visszafelé.",
                who: "oldman",
                name: "Az öreg horgász",
              },
              {
                say: "Aki csak a tetejét nézi, rosszul mondja meg, merre viszi a víz, ami belekerült.",
                who: "oldman",
                name: "Az öreg horgász",
              },
              "A nyomozó ezt nem írja fel. Aztán mégis.",
              { goto: "fisher_talk" },
            ],
          },
          {
            label: "A magas úrról",
            once: true,
            if: { flag: "ch03_confessed" },
            steps: [
              {
                say: "Én a zsinórt nézem. A szimitárus nézi az embereket. Látni sokat lát, ha hagyják.",
                who: "oldman",
                name: "Az öreg horgász",
              },
              {
                say: "Csak ne mondja meg neki, mit látott. Mert megköszöni, és attól fogva látta.",
                who: "oldman",
                name: "Az öreg horgász",
              },
              { goto: "fisher_talk" },
            ],
          },
          { label: "Elég ennyi", steps: [] },
        ],
      },
    ],

    // ------------------------------------------------------------------ teaman
    teaman_first: [
      "A teás három láncon függő tálcát lóbál, és meg sem áll. A poharak nem koccannak össze.",
      { say: "Osman? A könyves Osman? Aki teát iszik, de sosem fizet előre?", who: "teaboy" },
      { say: "Itt minden utca egyforma, bey. Jegyezze meg, amit mondok, mert kétszer nem mondom el.", who: "teaboy" },
      { puzzle: "ch03_route" },
      { say: "Megtalálta. Ez itt ritka tudomány.", who: "teaboy" },
      "A teás csettint, és odébb siklik a tálcájával.",
      { flag: "ch03_found" },
    ],
    teaman_talk: [
      {
        choice: [
          {
            label: "A szombati teákról",
            if: { not: { ev: "ch03_teaboy" } },
            steps: [
              {
                if: { flag: "ch03_confessed" },
                then: [
                  {
                    say: "Osman már beszélt? Akkor beszélhetek én is. A teás füle azé, aki a teát fizeti.",
                    who: "teaboy",
                  },
                  {
                    say: "Szombat reggel az asszony egy csomagot ölelt. Az első körnél Kairóról kérdezett.",
                    who: "teaboy",
                  },
                  {
                    say: "A második körnél Osman már a pénzt számolta. Harmadik kör nem volt, mert elsietett.",
                    who: "teaboy",
                  },
                  { ev: "ch03_teaboy" },
                ],
                else: [
                  { say: "Melyik asszony? Osman fizeti a teámat, bey. Amíg ő hallgat, én is.", who: "teaboy" },
                  "A teás a mennyezetet nézi, ahol a festett indák körbefutnak, és nem végződnek sehol.",
                ],
              },
              { goto: "teaman_talk" },
            ],
          },
          {
            label: "A magas európairól",
            once: true,
            if: { flag: "ch03_confessed" },
            steps: [
              {
                say: "Aki nem kért teát? Hétfőn, Osmannál. Kétszer kínáltam, kétszer legyintett, a harmadiknál rám sem nézett.",
                who: "teaboy",
              },
              {
                say: "Aki itt nem kér teát, az siet, vagy nem akarja, hogy megjegyezzék. Én pont azt jegyzem meg, aki nem kér.",
                who: "teaboy",
              },
              {
                say: "A kabátja meleg volt ehhez az időhöz. A bal zsebét valami kemény húzta. Könyv volt, vagy kulcs.",
                who: "teaboy",
              },
              { goto: "teaman_talk" },
            ],
          },
          {
            label: "A teázás rendjéről",
            once: true,
            steps: [
              {
                say: "A poharat a pereménél fogja, mert a dereka forró. A tányéron két cukor, az a vendégé.",
                who: "teaboy",
              },
              {
                say: "A felső kannában az erős tea, az alsóban a víz. A gazda dönti el, hány rész melyikből.",
                who: "teaboy",
              },
              {
                say: "Ha elég volt, a kanalat keresztbe fekteti a poháron. Aki nem fekteti, annak töltök, amíg bírja.",
                who: "teaboy",
              },
              "A nyomozó megjegyzi. Eddig azt hitte, a kanál arra való, hogy keverjenek vele.",
              { goto: "teaman_talk" },
            ],
          },
          { label: "Elég ennyi", steps: [] },
        ],
      },
    ],

    // ------------------------------------------------------------------ carpet
    carpet_man: [
      "„Magas? Hétfőn gyújtott rá valaki a kútnál. Rossz volt a gyufája, kétszer is eltört.”",
      "„A dobozon madarak voltak. Nem a mi gyárunkban készült, a mienkre félhold van nyomtatva.”",
      "„Galamb volt, három. Többet nem láttam, nem is vett tőlem semmit.”",
    ],

    // ----------------------------------------------------------------- officer
    officer_first: [
      "Az őrs egyetlen asztal, egy ventilátor és egy monitor. Aydın hadnagy a harmadik teáját issza.",
      "Az öreg főnök Pécsről telefonált az ügyében. Hogy kit kért meg, azt a nyomozó sosem tudja meg.",
      {
        say: "Maga magyar. Maguk mindig sietnek. A beléptetés adatait ma reggel kértem le a repülőtérről.",
        who: "officer",
      },
      "Lassan, gondosan beszél németül. A nyomozó ennyit még ért.",
      { say: "Márta asszony április 21-én, pénteken lépett be. Maga most azt kérdezi: hánykor.", who: "officer" },
      { say: "De mondja: a maga órája szerint akarja tudni, vagy az enyém szerint?", who: "officer" },
      "A nyomozó tudja, hogy ez nem szőrszálhasogatás. Egy alibi percekből áll, és a percnek országa is van.",
      "Aydın a monitorra bök: 17:50. A nyomozó a margón visszafelé számol. A menetidőket még Ferihegyen írta ki magának.",
      { puzzle: "ch03_clock" },
      { ev: "entry_stamp" },
      {
        say: "A gépi bejegyzés: GİRİŞ — 2006.04.21. A másolat a magáé, hiteles példányt csak diplomáciai úton kaphat.",
        who: "officer",
      },
      "Aydın aláírja, lepecsételi, és egy darab itatóssal leitatja a pecsétet.",
      { flag: "ch03_officer" },
    ],
    officer_talk: [
      {
        choice: [
          {
            label: "A magas európairól",
            once: true,
            steps: [
              {
                say: "Hétfőn a repülőtéren vagy ötszáz magas európai érkezett. Nevet hozzon, ne centimétert.",
                who: "officer",
              },
              { say: "Ha nevet hoz, átnézem. Ha nem hoz, iszom még egy teát.", who: "officer" },
              { goto: "officer_talk" },
            ],
          },
          {
            label: "A nő utazásáról",
            once: true,
            steps: [
              { say: "Vasárnap este kiléptető pecsétet kapott. Kairóba repült. Ennyi, amit látok.", who: "officer" },
              { say: "Hogy mit vitt magával, azt nem látom. Könyvet nem vámolunk, uram.", who: "officer" },
              { goto: "officer_talk" },
            ],
          },
          {
            label: "Hazatelefonál Pécsre",
            once: true,
            steps: [{ goto: "chief_call" }],
          },
          { label: "Köszönöm, ennyi", steps: [{ say: "Ha még egy Márta jön, szólok.", who: "officer" }] },
        ],
      },
    ],

    chief_call: [
      "Aydın odatolja az asztali telefont, és mutatja: röviden. A vonal sercen, aztán Pécs szól bele.",
      {
        say: "Na, fiam, süt a nap? Itt esik. Az ügyész nyárra vádat akar, és azt mondja, a nő mellékszál.",
        who: "chief",
      },
      {
        say: "Baráth most azt mondja, sétált, de hogy merre, azt nem. Aki így takargat egy estét, az szégyell valamit.",
        who: "chief",
      },
      {
        say: "A hátsó ajtó kulcsa meg nem került elő. Ezt már csak én emlegetem, és rám is egyre csúnyábban néznek.",
        who: "chief",
      },
      "A nyomozó röviden beszámol: bazár, teás, könyves. A vonalban gyufa sercen, az öreg rágyújt.",
      {
        choice: [
          {
            label: "Hogyan kérdezze Osmant?",
            steps: [
              {
                say: "Aki teát ad, annak igazat adjon cserébe. Mondja meg neki, mi történt a barátjával, mielőtt bármit kér.",
                who: "chief",
              },
              { say: "Aztán hagyja egy percre magára. Amit akkor nem őriz, azt nézze meg.", who: "chief" },
            ],
          },
          {
            label: "Mi legyen, ha a nő ártatlan?",
            steps: [
              {
                say: "Akkor megtudja, hogy az. Nem azért ment ki, hogy igaza legyen, hanem hogy tudja, mi történt.",
                who: "chief",
              },
              "A nyomozó ezt felírja. Aztán nem húzza alá.",
            ],
          },
        ],
      },
      { say: "És fiam: a blokkot tegye el. A gazdasági nem hisz a teának.", who: "chief" },
    ],

    // ------------------------------------------------------------------- osman
    osman_first: [
      "A Kapalı Çarşı könyves szűk soránál egy öreg kereskedő, Osman, gyanakodva méregeti a magyar igazolványt, aztán teát tölt.",
      { say: "Rendőr. Magyar rendőr. Nálam még nem járt magyar rendőr.", who: "osman" },
      "Ízes, ráérős magyarsággal beszél. A néhai felesége győri volt, ő tanította.",
      { say: "A bazárban előbb tea, aztán kérdés. Aki sorrendet cserél, üres kézzel megy haza.", who: "osman" },
      { goto: "tea" },
    ],
    tea: [
      {
        prompt: "Osman a nyomozó elé teszi a karcsú poharat.",
        choice: [
          {
            label: "Elfogadja a teát",
            steps: [
              "Pohár a tányéron, mellette két kockacukor. A nyomozó a peremnél fogja meg, ahogy Osman.",
              { say: "Jó. Maga legalább nem gyorsabb a teánál. Kérdezzen.", who: "osman" },
              { flag: "ch03_greeted" },
              { goto: "osman_talk" },
            ],
          },
          {
            label: "Tejet kér hozzá",
            steps: [{ say: "Tej? Itt a tea teát jelent. Próbálja újra.", who: "osman" }, { goto: "tea" }],
          },
          {
            label: "Rögtön a tárgyra tér",
            steps: [
              { say: "Akkor a tárgyat is oldja meg maga.", who: "osman" },
              "Osman hátat fordít, és port törölni kezd. Sokáig törli. Aztán újra tölt.",
              { goto: "tea" },
            ],
          },
        ],
      },
    ],
    osman_talk: [
      {
        if: { flag: "ch03_confessed" },
        then: [{ goto: "osman_after" }],
        else: [
          {
            choice: [
              {
                label: "A magyar nőről",
                once: true,
                steps: [
                  { say: "Magyar asszony? Itt naponta ezer asszony jár. Magyarra nem emlékszem.", who: "osman" },
                  "Közben a tekintete egy pillanatra a pult mögötti tűre téved, amelyen papírszeletek sorakoznak.",
                  { flag: "ch03_asked" },
                  { goto: "osman_talk" },
                ],
              },
              {
                label: "Weisz Gáborról",
                once: true,
                steps: [{ goto: "osman_gabor" }],
              },
              {
                label: "Vesz egy képeslapot",
                once: true,
                steps: [{ goto: "postcard" }],
              },
              {
                label: "Elé teszi, amit talált",
                if: { all: [{ ev: "ch03_book" }, { ev: "matches" }, { ev: "ch03_greenk" }] },
                steps: [{ puzzle: "ch03_present" }, { goto: "confession" }],
              },
              { label: "Most nem kérdez többet", steps: [] },
            ],
          },
        ],
      },
    ],
    osman_gabor: [
      { say: "Gábor? Húsz éve levelezünk. Ő küldi nekem a Jókait, én küldöm neki a régi térképeket.", who: "osman" },
      { say: "Ha magyar rendőr jön az ő nevével, az nem jó hír. Mi van Gáborral?", who: "osman" },
      "A nyomozó megmondja. Péntek éjjel, a boltjában, a létra tövében.",
      "Osman kezében megáll a kanna. A teát nem tölti tovább, nem is teszi le.",
      {
        say: "Péntek éjjel? Nem. Márciusban még azt írta, nyáron eljön, és megiszunk együtt egy egész kannával.",
        who: "osman",
      },
      "Sokáig csak a kanna fedele koccan.",
      { say: "Kérem. Hagyjon egy percet a teámmal.", who: "osman" },
      "Osman hátramegy a kannához. A pult magára marad.",
      { flag: "ch03_told" },
      "Ilyen hírt senki sem fogad ugyanazzal az arccal. Se jó tanú, se rossz.",
    ],
    postcard: [
      "Osman egy kartondobozból sárgult képeslapot vesz elő: a pécsi Széchenyi tér, a kupolás templommal.",
      { say: "Gábor küldte. Nyolcvan líra.", who: "osman" },
      {
        choice: [
          {
            label: "Húsz lírát ajánl",
            steps: [{ say: "Húsz? Ennyiért a bélyeget adom róla.", who: "osman" }, { goto: "postcard_2" }],
          },
          {
            label: "Ötven lírát ajánl",
            steps: [{ goto: "postcard_2" }],
          },
        ],
      },
    ],
    postcard_2: [
      { say: "Hatvan, és a tea a ház ajándéka. Ennél jobban Gábor sem tudott alkudni.", who: "osman" },
      "A nyomozó fizet. A lap hátán Weisz apró betűi: „Nálatok szép a sok dzsámi, de a mi templomunk is az volt. G.”",
      { ev: "ch03_postcard" },
      { goto: "osman_talk" },
    ],
    confession: [
      "Osman sokáig nem szól. Aztán leveszi a szemüvegét, és megtörli a lámpa alatt.",
      { say: "A nő? Igen, járt itt.", who: "osman" },
      { say: "Magyar volt, szomorú szemű.", who: "osman" },
      { say: "Mártának hívták.", who: "osman" },
      { say: "Eladott nekem egy Vernét — de nem azt, amit maga keres.", who: "osman" },
      { say: "Egy későbbi kiadást.", who: "osman" },
      { say: "Az útiköltségre kellett neki, azt mondta.", who: "osman" },
      "Tehát M. — Márta — itt járt, és pénzzé tett egy másik Vernét.",
      "Az első kiadás nincs nála?",
      "Vagy nem akarta eladni?",
      { ev: "sold_other" },
      { say: "Gábor márciusban azt írta: ha a lány jön, adjak neki teát, és segítsek tovább.", who: "osman" },
      { say: "Azt is írta: Kairóban, a Windsor szállóban üzenet fogja várni. A portán.", who: "osman" },
      {
        say: "Hétfőn jött a magas úr. Tudta a lány nevét, tudta Gáborét is. Azt mondta, Gábor küldte utána.",
        who: "osman",
      },
      { say: "Azt mondta, megváltozott a terv. Vett egy rongyos francia zsebkönyvet. Száz dollárért.", who: "osman" },
      { say: "Én meg megmondtam neki: Kairó. A szállót nem mondtam. Az Isten látja, azt nem mondtam.", who: "osman" },
      "Hétfő. Gábor addigra három napja halott volt. Vagy még pénteken küldte, vagy a magas úr hazudott.",
      {
        say: "A hajtókáján szezámmag volt. Aki a hídfőtől gyalog jön föl ide, az reggel útközben szimitet eszik.",
        who: "osman",
      },
      { ev: "ch03_windsor" },
      { flag: "ch03_confessed" },
    ],
    osman_after: [
      {
        choice: [
          {
            label: "A magas úr külsejéről",
            once: true,
            steps: [
              { say: "Magas, sovány, rendes kabát. Európai. Hogy angol, német vagy magyar, nem tudom.", who: "osman" },
              { say: "Rágyújtott a könyvek között. Ezt nálam nem szokás. A gyufáját itt felejtette.", who: "osman" },
              { goto: "osman_after" },
            ],
          },
          {
            label: "A tintájáról",
            once: true,
            steps: [
              { say: "Saját töltőtolla volt, zöld tintával. Az enyémet nem akarta.", who: "osman" },
              {
                say: "Aki a saját tollát hordja, az azt akarja, hogy ne felejtsék el. Vagy csak finnyás.",
                who: "osman",
              },
              { goto: "osman_after" },
            ],
          },
          {
            label: "Mit mondott a lány magáról?",
            once: true,
            steps: [
              {
                say: "Keveset. A kezét nézte, meg a táskáját. A táskát egyszer sem tette le, még a tea mellett sem.",
                who: "osman",
              },
              {
                say: "Azt kérdezte: lehet-e valamit őrizni úgy, hogy az ember maga sem néz rá. Azt mondtam: a feleségem leveleit én is így őrzöm.",
                who: "osman",
              },
              { say: "Akkor először mosolygott. Aztán azt mondta, hogy ígéretet tett, és elment.", who: "osman" },
              { goto: "osman_after" },
            ],
          },
          {
            label: "A többi gyűjtőről",
            once: true,
            steps: [
              {
                say: "Hétfőn egy idős dél-amerikai úr is itt volt, gyűjtő. Tavasszal mindig jön, Vernét keres.",
                who: "osman",
              },
              { say: "Egymás mellett álltak, a magas úr meg ő, és nem szóltak egymáshoz.", who: "osman" },
              { goto: "osman_after" },
            ],
          },
          {
            label: "Gáborról",
            once: true,
            steps: [
              {
                say: "Nem volt könnyű ember. A könyvet jobban szerette, mint a vevőt. A lányt még jobban.",
                who: "osman",
              },
              {
                say: "Azt írta: ha valami történne vele, a lány ne nézzen hátra. Nem értettem. Most értem.",
                who: "osman",
              },
              { goto: "osman_after" },
            ],
          },
          { label: "Elég ennyi", steps: [] },
        ],
      },
    ],

    // ------------------------------------------------------------------ binder
    binder_first: [
      "Két pulttal arrébb, egy keskeny műhelyben Selim mester dolgozik. Bőr, cérna, enyv, és a prés csavarja.",
      { say: "Rendőr? Nálam csak régi könyv van. Azt meg nem lehet letartóztatni.", who: "binder" },
      "A mester ujjai barnák a ragasztótól. A prés alatt valami vörös lapul, barna papírral letakarva.",
      { flag: "ch03_binder" },
      { goto: "binder_talk" },
    ],
    binder_talk: [
      {
        choice: [
          {
            label: "A könyvkötésről kérdez",
            once: true,
            steps: [
              {
                say: "A jó kötés olyan, mint a jó hazugság: a gerinc tartja. Ha a gerinc megrogyik, minden kiesik.",
                who: "binder",
              },
              {
                say: "A rossz mester ragaszt. A jó mester varr. A varrást újra lehet csinálni, a ragasztást soha.",
                who: "binder",
              },
              {
                say: "Gábor ezt tanította egy lánynak is. Az a lány járt is nálam. Jobban varrt, mint én annyi idős koromban.",
                who: "binder",
              },
              { flag: "ch03_binder_trust" },
              { goto: "binder_talk" },
            ],
          },
          {
            label: "Weisz Gábor haláláról",
            once: true,
            steps: [
              "A mester leteszi a csontvakarót.",
              {
                say: "Osman most mondta el, sírt közben. Gábor tíz évig vitatkozott velem a ragasztóról. Igaza volt.",
                who: "binder",
              },
              { say: "Akkor maga nem kereskedő. Maga az igazat keresi. Nézze meg, amit nézni kell.", who: "binder" },
              { flag: "ch03_binder_trust" },
              { goto: "binder_talk" },
            ],
          },
          {
            label: "A zöld bejegyzésről",
            once: true,
            if: { ev: "ch03_greenk" },
            steps: [
              {
                say: "Láttam, Osman megmutatta. Jó tinta, nem bazári. Aki ilyennel ír, az tölti a tollát, és hordja magával az üveget is.",
                who: "binder",
              },
              {
                say: "Harminc éve nézek bejegyzéseket könyvekben. Az ember eltorzíthatja a nevét, lassíthat, dőlhet balra.",
                who: "binder",
              },
              {
                say: "De ahol a tolla megszokásból visszafordul, ott nem figyel oda. Az a kis vonás a K-n ilyen.",
                who: "binder",
              },
              {
                say: "Ha valahol még egyszer meglátja, ne a szépségét nézze. Azt, hogy honnan indul, és merre fut ki.",
                who: "binder",
              },
              { goto: "binder_talk" },
            ],
          },
          {
            label: "A prés alatti könyvről",
            if: { not: { ev: "ch03_book" } },
            steps: [
              {
                if: { flag: "ch03_binder_trust" },
                then: [
                  { say: "Ez nem az enyém. Osman hozta. Nézze, de ne vigye. És mondja meg, mit lát.", who: "binder" },
                  "A mester kinyitja a prést, és a nyomozó elé tolja a kötetet, mellé a saját céduláját is.",
                  { puzzle: "ch03_editions" },
                  { ev: "ch03_book" },
                  { say: "Látta? Nem az, amit maga keres. De ezt valaki nagyon szerette.", who: "binder" },
                  "A nyomozó az előzéken a ceruzás sort nézi. Az „M” hurkát ugyanaz a kéz húzta, mint a főkönyvben.",
                  "A naptárát is a nyomozó elé teszi: nem akarja, hogy később mást mondjanak helyette.",
                  { ev: "ch03_binderlog" },
                ],
                else: [
                  {
                    say: "A prés alatt prés van. Meg egy kevés türelem, amit maga még nem érdemelt ki.",
                    who: "binder",
                  },
                ],
              },
              { goto: "binder_talk" },
            ],
          },
          { label: "Elég ennyi", steps: [] },
        ],
      },
    ],

    // -------------------------------------------------------------------- exit
    leave: [
      "Estefelé a boltosok leeresztik a rácsokat. A lámpások alatt a teás még egy utolsó kört visz, pedig senki nem kérte.",
      "A nyomozó zsebében egy lepecsételt nyomtatvány, egy lerajzolt zöld K és az Osmantól kapott gyufásdoboz. Az ügyész egyiket sem kérte.",
      "A nyomozó a tarkóját törli. A magas úr minden jel szerint oda tart, ahová a nő: Kairóba.",
      {
        choice: [
          {
            label: "Indulás Kairóba",
            steps: [
              "Osman a kapuig kíséri, pedig az üzletet sosem hagyja ott.",
              { say: "Ha megtalálja a lányt, mondja meg neki: a teája ki van fizetve.", who: "osman" },
              { stamp: "ISZTAMBUL" },
              { end: true },
            ],
          },
          { label: "Még körülnéz", steps: [] },
        ],
      },
    ],
  },

  evidence: {
    ch03_simit: {
      name: "A szimitárus tanúsága",
      text: "Eminönü, hétfő: hosszú, nem fiatal ember télikabátban, a gyufája eltört. A többi nem tanúság: sugallat, tévedés, hallomás.",
    },
    ch03_sunday: {
      name: "Asszony a mecset lépcsőjén",
      text: "Vasárnap délután csöndes, idegen asszony ült az Új mecset lépcsőjén, táskáját két karral tartva. Lehetett Márta.",
    },
    sold_other: {
      name: "Márta egy másik Vernét adott el",
      text: "Isztambul: Márta eladott egy MÁSIK Vernét útiköltségre. A sajátját, egy későbbi kiadást. A magas úr ezt nem látta.",
    },
    entry_stamp: {
      name: "Márta beutazó pecsétje",
      text: "GİRİŞ — 2006.04.21. Atatürk repülőtér, helyi idő szerint 17:50. Pécsett akkor 16:50 volt. Pécsről legkésőbb 11:05-kor indulhatott.",
    },
    matches: {
      name: "Három galambos gyufa",
      text: "A magas úr gyufásdoboza Osman pultján. Három galamb rajta, a felirat felső fele letépve. Nem török gyártmánynak látszik.",
    },
    ch03_book: {
      name: "Márta saját Vernéje",
      text: "A prés alatt: későbbi kiadás. Az előzéken ceruzával: „Mártának, az első jó kötésedért. G.” Weisz kézírása.",
    },
    ch03_receipt: {
      name: "Osman nyugtája",
      text: "2006.04.22., szombat: egy Verne-kötet ára, kifizetve. Osman a nyugtát mindig csak a pénz átadása után írja meg.",
    },
    ch03_greenk: {
      name: "Zöld tintás bejegyzés",
      text: "Hétfő, ápr. 24.: „K. — francia zsebkönyv — 100 USD”. Zöld tinta, a K szárát ferde vonás keresztezi. A margón Osman ceruzája: „értéke 5 líra”.",
    },
    ch03_windsor: {
      name: "Tovább: Kairó",
      text: "Osman: Márta Kairóba indult, a Windsor portáján üzenet várja Pécsről. A magas úrnak csak a várost mondta el, a szállót nem.",
    },
    ch03_teaboy: {
      name: "A teás vallomása",
      text: "Szombat: az első körnél Márta a csomagot ölelte, és Kairóról kérdezett. A másodiknál Osman a pénzt számolta. Harmadik kör nem volt.",
    },
    ch03_binderlog: {
      name: "Selim mester naptára",
      text: "Szombat délután: „Osman hozta a vörös kötetet, prés alá.” Hétfő: „Magas úr az ajtóban, a mutatóujja még zöld a friss tintától.”",
    },
    ch03_postcard: {
      name: "Pécsi képeslap",
      text: "A Széchenyi tér a kupolás templommal. A hátán: „Nálatok szép a sok dzsámi, de a mi templomunk is az volt. G.”",
    },
    ch03_price: {
      name: "Amit Osman fizetett",
      text: "Négyszáz líra egy negyven lírás könyvért. Osman nem vett előnyt Márta szorultságából, hanem segített.",
    },
  },

  puzzles: {
    ch03_witness: {
      kind: "compare",
      title: "Mit ér a tanú?",
      intro:
        "Jelölje meg, ami nem kerülhet az aktába: amit a kérdés adott a tanú szájába, amit mástól hallott, és ami nem történhetett meg.",
      docs: [
        {
          title: "A nyomozó jegyzete",
          style: "paper",
          lines: [
            { id: "w_who", text: "Ki állt meg hétfőn? „Egy hosszú ember.”" },
            { id: "w_coat", text: "Mit viselt? „Télikabátot. Melegben!”" },
            { id: "w_match", text: "Mivel gyújtott rá? „Gyufával. Eltört.”" },
            { id: "w_must", text: "Bajusza volt, ugye? „Volt, nagy.”" },
            { id: "w_young", text: "Fiatal volt, igaz? „Nem az. Érett.”" },
            { id: "w_umbrella", text: "Piros esernyője is volt? „Piros, bey.”" },
            { id: "w_woman", text: "Látta a nőt is? „Péntek délben. Evett.”" },
            { id: "w_where", text: "Hová ment? „Jegyárus szerint a bazárba.”" },
          ],
        },
        {
          title: "Amit biztosan tud",
          style: "ledger",
          lines: [
            { id: "f_entry", text: "Márta belépett: pénteken, 17:50." },
            { id: "f_osman", text: "Szombat reggel: Márta Osmannál." },
            { id: "f_tall", text: "Hétfő: a magas úr a bazárban." },
          ],
        },
      ],
      wrong: ["w_must", "w_umbrella", "w_woman", "w_where"],
      fail: "„Fiam, ne azt nézze, mit mondott. Azt nézze, honnan vette: magától, a maga szájából, vagy máséból.”",
      hints: [
        "Fiam, háromféle rossz válasz van: amit maga adott a szájába, amit mástól hallott, és ami nem történhetett meg.",
        "Az „ugye” és az „is” sugall. De aki a sugallatnak ellentmond, annak azt a szavát elteheti.",
        "Jelölje meg a nagy bajuszt, a piros esernyőt, a péntek delet és a jegyárus szavát.",
      ],
      solution:
        "A bajuszra és az esernyőre csak rábólintott. Péntek délben a nő még nem ért ide. A jegyárus szava hallomás. Megmarad: hosszú, érett ember, télikabát, törött gyufa. A „nem fiatal” a sugallat ellenére jött, ezért erős.",
    },

    ch03_route: {
      kind: "route",
      title: "Út Osmanhoz",
      intro: "A teás egyszer mondja el. A térképen észak fent, a Nuruosmaniye-kapu keleten.",
      grid: [
        "#################",
        "##G##....#...####",
        "##.##.##.#.#.####",
        "##.##.##...#...##",
        "#..C..L.K.###.###",
        "#.###B##.##...###",
        "#.#....#.##.#####",
        "#.#.##.#.##.#####",
        "#...#....Z....AS#",
        "#################",
      ],
      landmarks: {
        A: "Nuruosmaniye-kapu",
        Z: "szőnyeges",
        K: "csorgókút",
        L: "lámpaárus",
        B: "az öreg Bedesten kapuja",
        C: "teaház",
      },
      directions:
        "A kapun be, egyenesen nyugatnak az aranyművesek utcáján. A második keresztutcánál jobbra, a csorgókútig. A kútnál balra. A lámpaárus mellett el, a Bedesten kapuja bal kézre marad. A teaház után az első sikátor jobbra, és annak a legvégén ül Osman.",
      hints: [
        "Fiam, a térképen nyugat balra van. Az első keresztutcát hagyja el, ne siessen befordulni.",
        "A kútig észak felé megy, onnan nyugatnak. Aki nyugatnak megy, annak a jobbja észak, a balja dél.",
        "A kapuból nyugatra, a második felfelé vivő utca, a kútnál balra, a teaház után az első felfelé nyíló sikátor vége.",
      ],
      solution:
        "A kapun be nyugatra, a második felfelé vivő utcán a kútig, ott balra, a lámpaárus mellett el, és a teaház utáni első sikátor legvégén ül Osman.",
    },

    ch03_stall: {
      kind: "search",
      title: "Osman pultja",
      intro: "Három dolgot keressen: ami nem Osmané, ami más tintával íródott, és ami szombati.",
      width: STALL_W,
      height: STALL_H,
      paint: paintStall,
      targets: stallTargets(),
      hints: [
        "Fiam, a rendetlenség nem bizonyíték. A rendben a kivétel az: ami nem oda való.",
        "A füzetben minden sor fekete, egy kivételével. A tűn egy cédula dátumot visel. A sarokban doboz hever.",
        "A nyitott füzet zöld sora, a tűre szúrt nyugta, és a jobb alsó sarokban a három galambos gyufásdoboz.",
      ],
      solution:
        "Ami nem oda való: a gyufásdoboz, mert nem török. A más tinta a zöld bejegyzés, ferde vonású K-val. A szombati a tűre szúrt nyugta. Aki a gyufát itt hagyta, az írt a füzetbe.",
    },

    ch03_editions: {
      kind: "compare",
      title: "Melyik kiadás ez?",
      intro:
        "Selim mester céduláján a szabályok. Jelölje meg a kötet azon adatait, amelyek kizárják, hogy ez az 1875-ös első.",
      docs: [
        {
          title: "Selim mester cédulája",
          style: "paper",
          lines: [
            { id: "rule_first", text: "A keresett első magyar kiadás éve: 1875." },
            { id: "rule_money", text: "Korona csak 1892 óta van. Előtte forintban és krajcárban áraztak." },
            { id: "rule_spell", text: "A régi címlapokon „cz” áll. Az egyszerű „c” jóval későbbi szedés." },
            { id: "rule_edition", text: "Az első kiadás nem nevezi magát sokadiknak." },
          ],
        },
        {
          title: "A prés alatti kötet",
          style: "ledger",
          lines: [
            { id: "b_cloth", text: "Vörös vászonkötés, aranyozott gerinc, sarkai kopottak." },
            { id: "b_title", text: "Címlap: „Utazás a Föld körül nyolcvan nap alatt.”" },
            { id: "b_pict", text: "Verne Gyula regénye, sok egészoldalas képpel." },
            { id: "b_edition", text: "A címlap alján: „Ötödik kiadás.”" },
            { id: "b_price", text: "A hátsó táblán nyomtatott ár: 4 korona." },
            { id: "b_note", text: "Az előzéken ceruzával: „Mártának, az első jó kötésedért. G.”" },
            { id: "b_spine", text: "A gerinc alja felfeslett, az egyik ív kilazult." },
          ],
        },
      ],
      wrong: ["b_title", "b_edition", "b_price"],
      fail: "A mester a fejét rázza. „A kopás nem kor. A javítás sem. Azt nézze, amit a nyomdász írt bele.”",
      hints: [
        "Fiam, a könyv bármikor megöregedhet, de nem tud visszafiatalodni. Keresse, ami 1875-ben még nem létezett.",
        "Három sor buktatja le: a pénz neve, a szó írásmódja, és az, amit a kiadás magáról mond.",
        "Jelölje meg a címlap „nyolcvan” szavát, az „Ötödik kiadás” sort és a 4 koronás árat.",
      ],
      solution:
        "1875-ben még nem volt korona, a régi címlapon „nyolczvan” áll, és az első kiadás nem nevezi magát ötödiknek. A kopás, a javítás és az ajánlás semmit nem mond a korról. Ez Márta saját példánya.",
    },

    ch03_present: {
      kind: "present",
      title: "Osman hallgatása",
      intro: "Keresse meg a három hazugságot, és tegye elé, ami megtöri.",
      speaker: "osman",
      rounds: [
        {
          statements: [
            "Tavasszal sok a külföldi a bazárban.",
            "Magyar asszony? Nem emlékszem ilyenre.",
            "Könyvet nem mindenkitől veszek.",
          ],
          lie: 1,
          evidence: ["ch03_book", "ch03_teaboy"],
          broken: "Osman sokáig hallgat, aztán bólint. „Jó. Járt itt. Gábor küldte hozzám, mit tagadjam.”",
          fail: "„Ez nem bizonyít semmit” — csóválja a fejét Osman. Olyat mutasson, ami a nőt ide köti.",
        },
        {
          statements: [
            "Az asszony egyedül jött, egyedül ment el.",
            "A kötetet még aznap Selimhez vittem.",
            "Az asszonyt azóta senki sem kereste nálam.",
          ],
          lie: 2,
          evidence: ["matches", "ch03_greenk"],
          broken: "Osman a tenyerét az asztalra teszi. „Jó. Keresték. A magas úr, a gyufás.”",
          fail: "„Ettől még senki sem kereste.” Valami kell, amit egy idegen hagyott nála.",
        },
        {
          statements: [
            "A magas úr csak egy francia zsebkönyvet vett, semmi mást.",
            "A nevét nem tudom.",
            "Rosszul beszélt törökül.",
          ],
          lie: 0,
          evidence: ["ch03_greenk"],
          broken:
            "„Száz dollár egy zsebkönyvért.” Osman arca elsötétül. „Nem a könyvet fizette. Azt, amit mondtam neki.”",
          fail: "„És ez mit mond arról, hogy mit adtam neki?”",
        },
      ],
      hints: [
        "Fiam, az öreg nem gonosz, csak szégyelli magát. A könyv, a doboz, a tinta — mindegyik egy hazugságra való.",
        "Az asszonyt a könyvkötőnél lévő kötet bizonyítja. A keresőt a gyufa. A fizetséget a zöld sor.",
        "Elsőre: „Nem emlékszem”, rá Márta könyve. Másodikra: „senki sem kereste”, rá a gyufa. Harmadikra: „semmi mást”, rá a zöld bejegyzés.",
      ],
      solution:
        "Hogy a nő nem járt itt: a saját kötete megcáfolja. Hogy senki sem kereste: a gyufa. Hogy a magas úr csak zsebkönyvet vett: a zöld bejegyzés, száz dollár egy ötlírás könyvért. A hírt fizette meg.",
    },

    ch03_clock: {
      kind: "clock",
      title: "Meddig volt Pécsett?",
      intro: "A beutazó pecsét percre szól. Számoljon vissza: meddig lehetett a nő legkésőbb Pécsett?",
      question:
        "Belépés 17:50, helyi idő; ott egy órával előbbre járnak. A repülőút 2 óra, a beszállást 45 perccel indulás előtt zárják, Pécsről Ferihegyig 3 óra. Legkésőbb mikor indult el Pécsről?",
      answer: "11:05",
      start: "17:50",
      fail: "Aydın megkocogtatja a karóráját. „Előbb az órát váltsa át, aztán menjen visszafelé: repülő, beszállás, vonat.”",
      hints: [
        "Fiam, visszafelé számoljon: a pecséttől a pécsi küszöbig. És előbb legyen mindenből pécsi idő.",
        "A pecsét pécsi idő szerint 16:50. Ebből jön le a repülés, a beszállás zárása és a Ferihegyig tartó út.",
        "16:50-ből két óra: 14:50. Még 45 perc: 14:05. Még három óra: 11:05.",
      ],
      solution:
        "11:05. Pécsi idő szerint 16:50-kor ért le; a gép 14:50-kor szállt fel, a beszállás 14:05-kor zárult, Ferihegyre pedig három óra az út. A délutáni veszekedéskor a nő már rég úton volt.",
    },

    ch03_morning: {
      kind: "order",
      title: "Szombat és hétfő",
      intro: "A teás, a mester és a nyugta együtt kiadja. Rakja időrendbe.",
      items: [
        "Márta megérkezik Osmanhoz, barna papírba csomagolt könyvvel.",
        "Az első tea mellett Márta a kairói útról kérdez.",
        "A második tea mellett Osman leszámolja a pénzt.",
        "Osman megírja a nyugtát.",
        "A vörös kötet Selim mester prése alá kerül.",
        "A magas úr zöld tintával ír Osman füzetébe.",
        "A magas úr Selim ajtajában áll, még zöld ujjal.",
      ],
      fail: "Valami nincs a helyén. A nyugta a pénz után jön, a zöld ujj a tinta után.",
      hints: [
        "Fiam, előbb szombat, aztán hétfő. A teák száma megmondja a sorrendet a csomag és a pénz között.",
        "A könyv csak azután megy a préshez, hogy Osman megvette, és megírta a nyugtát. A friss tinta még zöld a mester ajtajában.",
        "Érkezés, Kairó, pénz, nyugta, prés, zöld bejegyzés, és végül a magas úr a mester ajtajában.",
      ],
      solution:
        "Érkezés, az első teánál a kairói út, a másodiknál a pénz, a nyugta, aztán a prés alá kerül a kötet. Hétfőn a magas úr zöld tintával ír, és még zöld ujjal áll Selim ajtajában. Egy nappal a nő mögött.",
    },

    ch03_code: {
      kind: "cipher",
      title: "Osman árkódja",
      intro: "Az árjegyzékben Márta könyve mellett ennyi áll: „kifizetve: ÉVV líra”.",
      cipher: "ÉVV",
      answer: "400",
      clue: "A pult fölött a felesége boltjának táblája: HŰSÉGKÖNYV. Betűnként (az N és az Y külön) 1, 2 … 9, a tizedik 0.",
      fail: "Osman elmosolyodik. „Ez nem annyi. Számolja végig: H az egy, Ű a kettő…”",
      hints: [
        "Fiam, minden betű egy számjegy. Kezdje a tábla elején, és számoljon az ujján.",
        "H=1, Ű=2, S=3, É=4, G=5, K=6, Ö=7, N=8, Y=9, V=0.",
        "É a negyedik, V a tizedik, vagyis nulla: négyszáz.",
      ],
      solution:
        "400. A HŰSÉGKÖNYV betűi sorban 1-től 9-ig, a tizedik nulla: É a negyedik, V a tizedik. Négyszáz líra egy negyvenlírás könyvért: az öreg nem kihasználta Mártát, hanem segített neki.",
    },
  },

  objectives: [
    {
      text: "Induljon a bazárba: a hídfőtől balra, föl a Mahmutpaşa utcán.",
      when: { flag: "ch03_ashore" },
      done: { flag: "ch03_inside" },
    },
    { text: "Kérdezze meg a teást, hol ül Osman.", done: { flag: "ch03_found" } },
    { text: "A rendőrőrsön ellenőrizze Márta beléptetését.", done: { ev: "entry_stamp" } },
    {
      text: "Teázzon Osmannal, és mondja el neki, mi történt Weisszel.",
      when: { flag: "ch03_found" },
      done: { flag: "ch03_told" },
    },
    { text: "Amíg Osman hátul van, nézze meg a pultját.", when: { flag: "ch03_told" }, done: { solved: "ch03_stall" } },
    {
      text: "Selim mester présel valamit. Nyerje el a bizalmát.",
      when: { flag: "ch03_told" },
      done: { ev: "ch03_book" },
    },
    {
      text: "Szembesítse Osmant azzal, amit talált.",
      when: { all: [{ ev: "ch03_book" }, { ev: "matches" }, { ev: "ch03_greenk" }] },
      done: { flag: "ch03_confessed" },
    },
    {
      text: "A teás most már beszél. Kérdezze a szombatról.",
      when: { flag: "ch03_confessed" },
      done: { ev: "ch03_teaboy" },
    },
    {
      text: "Az alacsony sámlin rakja sorba a két nap eseményeit.",
      when: { all: [{ flag: "ch03_confessed" }, { ev: "ch03_teaboy" }] },
      done: { flag: "ch03_ordered" },
    },
    {
      text: "Vesse össze a pulton a nyugtát a beutazó pecséttel.",
      when: { all: [{ flag: "ch03_ordered" }, { ev: "entry_stamp" }] },
      done: { flag: "ch03_a1" },
    },
    {
      text: "Menjen le Eminönübe: a hídfőnél hátha emlékeznek a magas úrra.",
      when: { all: [{ flag: "ch03_confessed" }, { ev: "entry_stamp" }] },
      done: { flag: "ch03_quay" },
    },
    {
      text: "Induljon Kairóba a bazár kapujánál.",
      when: { all: [{ flag: "ch03_a1" }, { flag: "ch03_quay" }] },
      done: { flag: "ch03_done" },
    },
  ],
};
