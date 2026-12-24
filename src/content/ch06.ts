/**
 * Tokyo, August 2006: the crossing at Shibuya, Ito's empty case, the Interpol
 * copies, and Márta in a teahouse behind it. OWNER: lane C4.
 */
import type { Chapter, Cond, Step } from "../core/types";

const flag = (f: string): Cond => ({ flag: f });
const met = flag("ch06_marta_met");
const told: Cond = { ev: "marta_kept" };
const solvedCase: Cond = { all: [{ an: "a4" }, told] };
const itoMet = flag("ch06_ito_met");
const officeSeen: Cond = { any: [flag("ch06_office_seen"), itoMet] };
/** The way to the teahouse has been drawn, so it need not be asked again. */
const routeKnown: Cond = { solved: "ch06_route" };
/** The three things the square knows about the tall man. */
const squareClues: Cond = { all: [{ ev: "ch06_matchbox" }, { ev: "ch06_ask_book" }, { ev: "ch06_ask_paper" }] };

/** Whichever of the three comes last sets the detective to comparing them. */
const compareIfReady: Step = {
  if: { all: [squareClues, { not: { ev: "ch06_watch" } }] },
  then: [{ goto: "compare" }],
};

/** Once her account is out, she hands over what she could not read alone. */
const letter: Step[] = [
  "Márta a táskájába nyúl, és egy gyűrött borítékot tesz az asztalra.",
  { say: "Gábor levele. A táskám belső zsebébe csúsztatta, csak a repülőn találtam meg.", who: "marta" },
  { say: "Amikor Buenos Airesben megtudtam, széttéptem. Haragudtam rá, hogy nem mondott többet.", who: "marta" },
  { say: "Azóta nem bírom összerakni. Remeg a kezem.", who: "marta" },
  "Könyvkötő, akinek remeg a keze. A nyomozó nem mond semmit, csak maga elé húzza a darabokat.",
  { puzzle: "ch06_letter" },
  "A nyomozó a körmével rábök egy sorra: „Tibornak egy szót se.”",
  { say: "Nem bízott Baráthban.", who: "detective" },
  { say: "Olvassa el még egyszer. Az elejét.", who: "marta" },
  "„Megmérte a kötetet, és megkérdezte, hol tartom éjszakára.” A tokiói úr embere.",
  { say: "Az ember azt olvassa ki belőle, amit keres, nyomozó úr.", who: "marta" },
  "A nyomozó nem felel. A szót már nem lehet visszaszívni.",
  "Márta egyenként a borítékba rakja a darabokat, és átnyújtja.",
  { say: "Vigye el. A bíróságnak kell, nem nekem.", who: "marta" },
  "A nyomozó átvételi elismervényt ír. Márta elolvassa, aláírja, és az egyik példányt elteszi.",
  { ev: "ch06_letter" },
  { flag: "ch06_letter_read" },
  "Sokáig hallgatnak. A kanna közben elcsendesedik, a háziasszony halkan vizet tölt bele.",
  {
    say: "Augusztus közepén, Obon idején, Japánban sok helyen lámpást gyújtanak, hogy a halottak hazataláljanak.",
    who: "marta",
  },
  { say: "Gábor nem talál ide. Neki Pécsett kellene lámpást gyújtani.", who: "marta" },
  {
    choice: [
      {
        label: "Gyújtok egyet a bolt előtt.",
        steps: [
          { say: "Gyújtok egyet a bolt előtt.", who: "detective" },
          "Márta bólint. Most először néz úgy rá, mint aki nem a jelvényét látja.",
        ],
      },
      {
        label: "Jöjjön haza, gyújtsa meg maga.",
        steps: [
          { say: "Jöjjön haza, és gyújtsa meg maga.", who: "detective" },
          {
            say: "Amíg az a magas ember szabad, nem. A könyv meg én: valamelyikünk maradjon lakat alatt.",
            who: "marta",
          },
        ],
      },
    ],
  },
  "Az édesség papírjának hátára felír egy telefonszámot, és átcsúsztatja az asztalon.",
  { say: "Ez magának szól, nem az Interpolnak. Ha a bíróság egyszer hallani akar, hívjon.", who: "marta" },
  { ev: "ch06_number" },
];

export const ch06: Chapter = {
  id: "ch06",
  title: "Tokió — az előleg gazdája",
  dateline: "2006 augusztusa",
  set: "tokyo_street",
  player: "detective",
  intro: [
    { view: "arrival" },
    "Tokió augusztusban gőzfürdő. A kabócák úgy szólnak, mintha a villanyvezeték zúgna.",
    "A nyomozó Naritán száll le egyetlen bőrönddel. A váróban egy fiatalember tart magasba egy táblát a nevével.",
    "A vonat egy órán át visz a városba: rizsföld, raktár, lakótömb, aztán egyszerre csupa fény.",
    "A fiatalember közben egyszer sem telefonál. A kocsiban senki sem telefonál.",
    "Sibujánál szállnak ki. Meleg eső esik; a téren ezer ernyő vár a zöld lámpára.",
    { view: null },
    {
      say: "Sato vagyok, az Interpol japán nemzeti irodájától. A kérés Budapestről jött, a NEBEK-en keresztül.",
      who: "sato",
    },
    {
      say: "Ito úr ma este fogadja. Ha névjegyet ad, vegye át két kézzel, olvassa el, és ne tegye zsebre.",
      who: "sato",
    },
    { say: "És ha kérhetem: ő nem gyanúsított. Ő panaszos.", who: "sato" },
    "Németül beszélnek; amikor kell, Sato japánra fordít. A nyomozó megjegyzi a szót: panaszos.",
    { say: "A bőröndjét előreküldtem a szállodába. Ito úr kilencre vár; a taxi itt áll a tér szélén.", who: "sato" },
  ],
  hotspots: [
    // ------------------------------------------------------------- the office
    {
      id: "ch06.ito",
      set: "tokyo",
      at: "ito",
      label: "Ito úr",
      steps: [
        {
          if: flag("ch06_ito_met"),
          then: [{ goto: "ito_menu" }],
          else: [
            "Ito úr alacsony, ősz férfi, hibátlan öltönyben. Feláll, és két kézzel nyújtja a névjegyét.",
            {
              choice: [
                {
                  label: "Két kézzel veszi át, elolvassa.",
                  steps: [
                    "A nyomozó elolvassa, majd az asztal szélére, maga elé teszi. Ito úr arca egy árnyalatnyit megenyhül.",
                  ],
                },
                {
                  label: "Zsebre teszi, és kezet nyújt.",
                  steps: [
                    "Sato lehunyja a szemét. Ito úr udvariasan a zsebet nézi, aztán a kezet, végül megfogja.",
                    "A nyomozó előveszi a zsebéből a névjegyet, és szó nélkül az asztalra teszi.",
                  ],
                },
              ],
            },
            { say: "Kifizettem az előleget Weisz úrnak, tetemes összeget.", who: "ito" },
            { say: "A közvetítőm — Keller — hozta volna a kötetet.", who: "ito" },
            { say: "A könyv sosem érkezett meg.", who: "ito" },
            { say: "Keller eltűnt.", who: "ito" },
            { say: "Az előlegem is.", who: "ito" },
            { say: "Mondja, nyomozó úr… ki csapott be kit?", who: "ito" },
            { flag: "ch06_ito_met" },
            "A kérdés ott marad az üres tok fölött. A nyomozó nem siet a felelettel.",
            { goto: "ito_menu" },
          ],
        },
      ],
    },
    {
      id: "ch06.case",
      set: "tokyo",
      at: "case",
      label: "Az üres bőrtok",
      steps: [
        "Olajzöld bőr, vörös bársony. A bélés közepén pontosan egy könyvnyi mélyedés, üresen.",
        {
          if: flag("ch06_ito_met"),
          then: [
            "A fedél belsején finom kézírású címke: szélesség, magasság, gerincvastagság milliméterre, és egy dátum.",
            "„2006. április 10.”",
            { say: "Keller hozta a méreteket. A tokot másnap megrendeltem.", who: "ito" },
            "Legalább tizenegy nappal a gyilkosság előtt valaki a kezében tartotta a kötetet, és mérőszalagot tett rá.",
            { ev: "ch06_case" },
          ],
          else: ["Aki ilyen tokot rendel, az biztos a dolgában. Vagy abban volt."],
        },
      ],
    },
    {
      id: "ch06.phone",
      set: "tokyo",
      at: "phone",
      label: "A titkárság hívásnaplója",
      steps: [
        {
          if: flag("ch06_ito_met"),
          then: [
            "A telefon mellett kézzel vezetett napló, az üzenetrögzítő hívásai is benne. Sato végighúzza az ujját a soron, és fordítja.",
            "„Április 22., szombat, 05:12. Hívó: Keller. Üzenet: »A régiséges halogat. Ma éjjel meglesz. Reggel jelentkezem.«”",
            { say: "Reggel nem jelentkezett. Azóta sem.", who: "sato" },
            "Hajnali öt óra Tokióban. A nyomozót az érdekli, mennyit mutatott akkor a pécsi toronyóra.",
            { puzzle: "ch06_clock" },
            "Péntek este, tíz óra után tizenkét perccel. A bolt ilyenkor már rég zárva volt.",
            { puzzle: "ch06_call" },
            { ev: "ch06_call" },
          ],
          else: ["A titkárnő asztala. A naplóba beleolvasni a házigazda engedélye nélkül nem illik."],
        },
      ],
    },
    {
      id: "ch06.liaison",
      set: "tokyo",
      at: "liaison",
      label: "Sato és az akta",
      steps: [
        {
          if: flag("ch06_liaison_met"),
          then: [{ goto: "liaison_menu" }],
          else: [
            {
              say: "Amit Keller Ito úrnak elszámolt, azt Ito úr a feljelentéséhez csatolta. Itt van.",
              who: "sato",
            },
            { say: "Másolatok. Eredetit nem kap, az átvételt pedig aláírja.", who: "sato" },
            { flag: "ch06_liaison_met" },
            { goto: "liaison_menu" },
          ],
        },
      ],
    },
    {
      id: "ch06.file",
      set: "tokyo",
      at: "file",
      label: "A számlamásolatok",
      steps: [
        {
          if: { solved: "ch06_bills" },
          then: ["A panziószámla legfelül. Három kis galamb a fejlécen."],
          else: [
            {
              if: flag("ch06_ito_met"),
              then: [
                "Keller elszámolása Ito úrnak: útiköltség, szállás, vacsorák, és minden tételhez egy papír.",
                "Aki más pénzéből utazik, mindent eltesz. Még azt is, amit el kellett volna égetnie.",
                { puzzle: "ch06_bills" },
                { sfx: "paper" },
                "Nem illeszkedik: Keller nyomán az Interpol megküldi a számlamásolatokat.",
                "Egy pécsi panzió, az antikvárium udvara felőli utcában: KELLER — 2006.04.21–22.",
                "A számla fejlécén három madár: Három Galamb Panzió.",
                "Három fehér galamb a gyufásskatulyán. Isztambulban, aztán Aldana bárpultján.",
                "Keller Pécsett aludt a gyilkosság éjszakáján.",
                "Az akta szerint viszont senki sem kereste rajta ezt számon.",
                "Miért is tették volna — ott volt a tökéletes gyanúsított.",
                { an: "a4" },
                { ev: "pension_bill" },
                { sfx: "phone" },
                {
                  say: "Fiam, értem a galambokat. A bíróság viszont egy panziószámlát lát, nem gyilkost.",
                  who: "chief",
                },
                {
                  if: told,
                  then: [
                    {
                      say: "A nő megvan, a könyv megvan. A tettes viszont még nincs a bíró előtt. Gyűjtsön még.",
                      who: "chief",
                    },
                    { say: "Gyűjtök. A galamboknál kezdem.", who: "detective" },
                  ],
                  else: [
                    {
                      say: "Egy éjszaka a városban, ennyi. Keresse a nőt: ő tudja, mit mondott neki Weisz.",
                      who: "chief",
                    },
                    { say: "És hogy mitől félt.", who: "detective" },
                  ],
                },
              ],
              else: ["Lezárt mappa, Sato tenyere rajta. Előbb a panaszost illik meghallgatni."],
            },
          ],
        },
      ],
    },
    {
      id: "ch06.window",
      set: "tokyo",
      at: "window",
      label: "Az ablak",
      steps: [
        "A reluxa mögött neon villog. Odalent a tokiói pályaudvar vörös téglás homlokzata, a másik irányban a palota árkának sötétje.",
        "Harmincegy fok éjjel kilenckor. Pécsen most délután kettő, és a Széchenyi téren senki sem gondol Japánra.",
      ],
    },
    {
      id: "ch06.books",
      set: "tokyo",
      at: "books",
      label: "Ito üvegszekrénye",
      steps: [
        "Üveg mögött útleírások, régi térképek, néhány Verne japán kiadásban. Mind egyforma távolságra egymástól.",
        "A középső polcon egy hely üres. Senki nem tett oda semmit, hogy ne látsszék.",
      ],
    },
    {
      id: "ch06.bonsai",
      set: "tokyo",
      at: "bonsai",
      label: "A törpefenyő",
      steps: [
        { say: "Az apámé volt. Negyven éve metszem, és még mindig nincs kész.", who: "ito" },
        "A nyomozó ügyei között is akad ilyen.",
      ],
    },
    {
      id: "ch06.exit",
      set: "tokyo",
      at: "exit",
      label: "A lift",
      steps: [
        {
          if: solvedCase,
          then: [{ goto: "leave" }],
          else: [
            {
              if: itoMet,
              then: [
                {
                  choice: [
                    { label: "Le, és taxival vissza Sibujába.", steps: [{ goto: "to_square" }] },
                    {
                      label: "Egyenesen a teaházba.",
                      if: routeKnown,
                      steps: [
                        { sfx: "footstep" },
                        { move: { set: "tokyo", variant: "tea" } },
                        "A sarkokat most már nem kell számolnia. A papírlámpás ég, a háziasszony félreáll.",
                      ],
                    },
                    { label: "Még marad az irodában.", steps: [] },
                  ],
                },
              ],
              else: ["Aki egy órát sem tölt a panaszossal, annak Tokióban nem lesz második meghívása."],
            },
          ],
        },
      ],
    },
    // ------------------------------------------------------------- the teahouse
    {
      id: "ch06.marta",
      set: "tokyo",
      at: "marta",
      label: "Márta",
      // nobody finds her without the policeman's map
      when: routeKnown,
      steps: [
        {
          if: told,
          then: [{ goto: "marta_menu" }],
          else: [
            {
              if: met,
              then: [{ goto: "tea" }],
              else: [
                "Márta ott ül, és nem lepődik meg.",
                { say: "Tudtam, hogy egyszer ideér valaki.", who: "marta" },
                "Negyven körüli nő, a haja hátul egyszerű kontyban, a körme alatt halvány enyv. A szeme fáradt és szomorú.",
                { say: "Csak azt nem tudtam, ki lesz előbb. Maga, vagy az a magas férfi.", who: "marta" },
                { say: "A magyar rendőrségtől jöttem. Weisz Gábor ügyében.", who: "detective" },
                { say: "Üljön le. Itt nem beszélünk semmiről, amíg nem ittunk.", who: "marta" },
                { flag: "ch06_marta_met" },
                { goto: "tea" },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "ch06.kettle",
      set: "tokyo",
      at: "kettle",
      label: "A vaskanna",
      steps: [
        "A vaskanna halkan zúg a parázs fölött, mint szél a fenyők között.",
        "Matsukaze. A nyomozó egy percig hallgatja, és ezalatt nem gyanúsít senkit.",
      ],
    },
    {
      id: "ch06.tokonoma",
      set: "tokyo",
      at: "tokonoma",
      label: "A fali tekercs",
      steps: [
        "Fülkében tekercs, alatta egyetlen virágzó ág. Semmi más.",
        "A háziasszony mutatja: a tekercsen fenyő. Az ágat ma reggel vágta.",
        "Ahol egy tárgy van, ott az ember megnézi. Weisz boltjában ezer volt, és valaki mégis tudta, melyiket kérje.",
      ],
    },
    {
      id: "ch06.lantern",
      set: "tokyo",
      at: "stonelamp",
      label: "A kőlámpás",
      steps: ["Moha, nedves kő, gyertyányi fény. A sikátoron túl Sibuja dübörög, ide csak a moraja ér el."],
    },
    {
      id: "ch06.vending",
      set: "tokyo",
      at: "vending",
      label: "Az italautomata",
      steps: [
        "Hideg zöld tea, hideg árpatea, hideg kávé dobozban. Az egész gép úgy zúg, mintha maga is izzadna.",
        "A nyomozó vesz magának egy hideg teát. A visszajárót megszámolja: régi beidegződés.",
      ],
    },
    {
      id: "ch06.shoji",
      set: "tokyo",
      at: "shoji",
      label: "A papírfal",
      steps: ["A papír mögött a háziasszony árnyéka mozdul, aztán megáll. Figyel, de nem hallgatózik."],
    },
    {
      id: "ch06.gate",
      set: "tokyo",
      at: "gate",
      label: "A sikátor vége",
      steps: [
        {
          if: solvedCase,
          then: [{ goto: "leave_tea" }],
          else: [
            {
              if: told,
              then: ["Márta elmondta a magáét. Egy kérdés még az irodában vár: Keller papírjai."],
            },
            {
              choice: [
                { label: "Vissza Marunoucsiba.", steps: [{ goto: "back" }] },
                {
                  label: "Ki a térre, Sibujába.",
                  steps: [
                    { sfx: "footstep" },
                    { move: { set: "tokyo_street", spawn: "tea" } },
                    "A Center utca torkolatánál lép ki a térre. A neon után a teaház csendje valószerűtlen.",
                  ],
                },
                { label: "Maradok.", steps: [] },
              ],
            },
          ],
        },
      ],
    },
    // ------------------------------------------------------------- the square
    // the taxi comes first: it is the way "what now?" takes toward the office
    {
      id: "ch06.st.taxi",
      set: "tokyo_street",
      at: "taxi",
      label: "A taxi",
      steps: [{ goto: "taxi" }],
    },
    {
      id: "ch06.st.sato",
      set: "tokyo_street",
      at: "sato",
      label: "Sato",
      when: { not: officeSeen },
      steps: [
        "Sato ernyő nélkül áll a járda szélén, és úgy tesz, mintha nem esne.",
        {
          choice: [
            {
              label: "Miért itt szálltunk ki?",
              steps: [
                {
                  say: "A szállodája két sarokra van. És ha valaki a vonattól követ minket, itt elveszíti.",
                  who: "sato",
                },
                { say: "Vagy mi őt.", who: "detective" },
                { say: "Igen. Ez a tér mindkettőre jó.", who: "sato" },
              ],
            },
            { label: "Induljunk Ito úrhoz.", steps: [{ goto: "taxi" }] },
            { label: "Előbb körülnézek.", steps: [] },
          ],
        },
      ],
    },
    {
      id: "ch06.st.koban",
      set: "tokyo_street",
      at: "koban_officer",
      label: "A rendőr a sarki őrsnél",
      steps: [
        {
          if: itoMet,
          then: [
            {
              if: { flag: "ch06_koban_met" },
              then: [],
              else: [
                "Fiatal rendőr, gyűrött ingnyak, hófehér kesztyű. Meghajol, és a térképre mutat, mielőtt bármit kérdeznének.",
                { flag: "ch06_koban_met" },
              ],
            },
            { goto: "koban_menu" },
          ],
          else: ["A fiatal rendőr a naplója fölé hajol, és japánul kérdez valamit. Sato nélkül ez nem fog menni."],
        },
      ],
    },
    {
      id: "ch06.st.books",
      set: "tokyo_street",
      at: "bookseller",
      label: "Az öreg könyvárus",
      steps: [
        {
          if: { flag: "ch06_books_met" },
          then: [],
          else: [
            "Az öreg a ponyva alatt ül, ölében nyitott könyv. A nyomozó németül köszön, és az öreg fölkapja a fejét.",
            {
              say: "Német filológiát tanultam, ötven éve. Azóta a boltban még senki sem kérdezett rá.",
              who: "oldman",
              name: "Az öreg könyvárus",
            },
            { flag: "ch06_books_met" },
          ],
        },
        { goto: "books_menu" },
      ],
    },
    {
      id: "ch06.st.paper",
      set: "tokyo_street",
      at: "paperseller",
      label: "A papírárus",
      steps: [
        {
          if: itoMet,
          then: [
            {
              if: { flag: "ch06_paper_met" },
              then: [],
              else: [
                "Kötényes idős asszony, hosszú ujjakkal. Sem németül, sem angolul nem felel, csak mosolyog.",
                "A nyomozó tárcsázza Satót, és átnyújtja a telefont.",
                { flag: "ch06_paper_met" },
              ],
            },
            { goto: "paper_menu" },
          ],
          else: ["Kötényes idős asszony mosolyog, és japánul mond valamit az esőről. Vagy a papírról."],
        },
      ],
    },
    {
      id: "ch06.st.booth",
      set: "tokyo_street",
      at: "booth",
      label: "A telefonfülke",
      steps: [
        "Zöld kártyás telefon, a polcon viaszos karika, a küszöbnél elázott gyufaszálak. A seprű még nem járt erre.",
        "Aki ide beáll, pont a papírbolt ajtaját látja, őt pedig senki sem nézi: hiszen telefonál.",
      ],
    },
    {
      id: "ch06.st.crossing",
      set: "tokyo_street",
      at: "crossing",
      label: "A kereszteződés",
      steps: [
        "Zöldre vált a lámpa, és minden sarokról egyszerre indulnak. Átlósan is. Senki nem ér hozzá senkihez.",
        "Mögöttük zöld csíkos vonat dübörög a hídon. Aki itt követ valakit, egy fázis alatt elveszíti. Vagy megtalálja.",
      ],
    },
    {
      id: "ch06.st.hachiko",
      set: "tokyo_street",
      at: "hachiko",
      label: "A bronzkutya",
      steps: [
        "Ülő akita a talapzaton, körülötte mindenki vár valakire. Hacsikó: itt várta a gazdáját, majdnem tíz évig.",
        "A gazda az egyetemen halt meg, és nem jött meg a vonattal. Az első szobrot a háborúban beolvasztották; ez a második.",
        "A nyomozó a Ferencesek utcai boltra gondol: lehúzott redőny, és senki sem várja, hogy kinyissák.",
      ],
    },
    {
      id: "ch06.st.screen",
      set: "tokyo_street",
      at: "screen",
      label: "Az óriás képernyő",
      steps: [
        "Időjárás, harmincegy fok. Aztán az autópályák: negyven kilométeres sor. Obonra mindenki hazaindul a halottaihoz.",
        "Pécsen ilyenkor még senki sem gondol a temetőre. Az majd novemberben.",
      ],
    },
    {
      id: "ch06.st.ramen",
      set: "tokyo_street",
      at: "ramen",
      label: "A levesbár",
      steps: [
        "Jegyautomata, hat szék, gőz. A nyomozó bedob egy ötszázast, és az első gombot nyomja meg. Csípős lesz.",
        "A mellette ülő hivatalnok hangosan szürcsöl. Itt ez dicséret. A nyomozó egy tál alatt sem tanulja meg.",
      ],
    },
    {
      id: "ch06.st.umbrellas",
      set: "tokyo_street",
      at: "umbrellas",
      label: "Az ernyőtartó",
      steps: [
        "Átlátszó ernyők, egyforma fehér nyéllel. Néhány száz jenért bármelyik sarkon kapni.",
        "Aki nem akarja, hogy személyleírást adjanak róla, ilyet vesz: alóla mindent lát, róla meg csak az ernyő marad meg.",
      ],
    },
    {
      id: "ch06.st.pachinko",
      set: "tokyo_street",
      at: "pachinko",
      label: "A pacsinkószalon",
      steps: [
        "Kinyílik az üvegajtó, és úgy csap ki a zaj, mint egy kazánházból. Odabent sorban ülnek, senki sem néz föl.",
        "Az ajtó mellett két cserép fenyő: az új gépek tiszteletére. Aki két órára el akar tűnni, ide ül.",
      ],
    },
    {
      id: "ch06.st.arch",
      set: "tokyo_street",
      at: "arch",
      label: "A Center utca torka",
      steps: [
        {
          if: routeKnown,
          then: [{ goto: "again" }],
          else: [
            "Karaoke, gyorsétterem, neon, amíg a szem ellát. Márta teaháza ennél csendesebb helyen lehet.",
            "Aldana annyit tudott: Matsukaze, Sibuja mögött. Ehhez valaki kell, aki ismeri a sarkokat.",
          ],
        },
      ],
    },
  ],
  actors: [
    { who: "ito", set: "tokyo", at: "ito", pose: "desk" },
    { who: "sato", set: "tokyo", at: "liaison" },
    { who: "marta", set: "tokyo", at: "marta", pose: "sit" },
    { who: "sato", set: "tokyo_street", at: "sato", when: { not: officeSeen } },
    { who: "policeman", set: "tokyo_street", at: "koban_officer" },
    { who: "oldman", set: "tokyo_street", at: "bookseller" },
    { who: "florist", set: "tokyo_street", at: "paperseller" },
  ],
  scripts: {
    ito_menu: [
      {
        choice: [
          {
            label: "Hogyan fizette ki az előleget?",
            once: true,
            steps: [
              { say: "Keller úr kezébe, jenben, készpénzben. Ő viszi el Pécsre, mondta.", who: "ito" },
              {
                say: "Weisz úrnak? Közvetlenül? Soha. Keller úr szerint Weisz úr nem beszél idegen nyelveket.",
                who: "ito",
              },
              "Weisz négy nyelven levelezett. A nyomozó ezt most nem teszi szóvá.",
              {
                say: "Van elismervény. Japánban harmincezer jen fölött bélyeg is jár rá, az aláírás pedig átmegy a bélyegen.",
                who: "ito",
              },
              "A papíron hivatalos illetékbélyeg. Rajta keresztül, hogy még egyszer ne lehessen felhasználni, aláírás zöld tintával.",
              "Nagy K, a szárát ferde vonás keresztezi.",
              "Osman füzetében, a kairói vendégkönyvben, Aldana kandallójában, és most a pénz papírján.",
              { say: "Az összeget Keller úr vette át. Weisz úr neve nincs rajta.", who: "sato" },
              { ev: "ito_advance" },
              { flag: "ch06_receipt" },
              { goto: "ito_menu" },
            ],
          },
          {
            label: "Miért bízott Kellerben?",
            once: true,
            steps: [
              { say: "Két éve ismerem. Kétszer hozott könyvet, pontosan, sértetlenül.", who: "ito" },
              { say: "Aki csalni akar, a harmadik alkalomra tartogatja. Ezt utólag tudom.", who: "ito" },
              { goto: "ito_menu" },
            ],
          },
          {
            label: "Miért éppen ez a kötet?",
            once: true,
            steps: [
              {
                say: "Fogg úr Japánon is átutazik. Az apám fordításban olvasta, én pedig az apám hangján hallottam.",
                who: "ito",
              },
              { say: "Régóta gyűjtöm, milyennek látta a világ Japánt, és Japán a világot.", who: "ito" },
              { say: "Egy magyar kiadás, ugyanabban az évtizedben: ilyen messziről még nem volt tanúm.", who: "ito" },
              { goto: "ito_menu" },
            ],
          },
          {
            label: "Mit tud Keller útjáról?",
            once: true,
            steps: [
              {
                say: "Telefonált Pécsről, aztán Isztambulból, Kairóból, Buenos Airesből. Mindig azt mondta: már majdnem.",
                who: "ito",
              },
              { say: "Isztambul, Kairó, Buenos Aires. Most Tokió.", who: "detective" },
              { say: "Tokióban nálam nem járt. Ha a városban van, nem miattam van itt.", who: "ito" },
              "A nyomozó az ablak felé néz. Ha nem Ito miatt, akkor a nő miatt.",
              { goto: "ito_menu" },
            ],
          },
          {
            label: "Mit vár a magyar rendőrségtől?",
            once: true,
            steps: [
              { say: "A pénzt leírtam. A tokot nem tudom leírni: minden reggel látom.", who: "ito" },
              { say: "Weisz úr haláláról Sato úrtól hallottam. Két hónappal azután, hogy megtörtént.", who: "ito" },
              {
                say: "Addig azt hittem, egy öreg kereskedő elvette a pénzemet, és hallgat. Rosszat gondoltam róla.",
                who: "ito",
              },
              "Kis szünet. A légkondicionáló leáll egy pillanatra; hallani a kabócákat.",
              {
                say: "Szeretnék tőle bocsánatot kérni. Mivel nem lehet, legalább tudni szeretném, kitől kell még.",
                who: "ito",
              },
              { goto: "ito_menu" },
            ],
          },
          { label: "Köszönöm, ennyi mára.", steps: [] },
        ],
      },
    ],
    liaison_menu: [
      {
        choice: [
          {
            label: "Hogyan jutott Keller a mappába?",
            once: true,
            steps: [
              {
                say: "Ito úr feljelentése nálunk landolt. A névről Budapesten is kiderült egy s más: két hamis cím, három útlevél.",
                who: "sato",
              },
              { say: "Elfogatóparancs nincs. Gyilkossággal senki nem gyanúsítja. Sikkasztással én.", who: "sato" },
              { goto: "liaison_menu" },
            ],
          },
          {
            label: "Itt van Tokióban?",
            once: true,
            steps: [
              {
                say: "A reptéri adatok szerint három napja. Szállodát nem jelentett. Figyeljük, amennyire tudjuk.",
                who: "sato",
              },
              { say: "Ha a nőt keresi: ne vezesse egyenesen hozzá. Menjen gyalog, és nézzen hátra.", who: "sato" },
              { goto: "liaison_menu" },
            ],
          },
          {
            label: "Miért segít ennyit?",
            once: true,
            steps: [
              { say: "Mert kérték, szabályosan. Három példányban, pecséttel.", who: "sato" },
              "Sato az órájára néz, aztán a nyakkendőjét lazítja meg fél ujjnyit.",
              {
                say: "És mert a feljegyzés szerint Pécsett valakit már letartóztattak, a sikkasztó meg itt sétál.",
                who: "sato",
              },
              { say: "Nekem ez a két papír nem fér egy mappába. Magának?", who: "sato" },
              { say: "Még nem tudom.", who: "detective" },
              { goto: "liaison_menu" },
            ],
          },
          { label: "Majd még visszatérek.", steps: [] },
        ],
      },
    ],
    seek: [
      {
        choice: [
          { label: "Elindul a teaházat megkeresni.", steps: [{ goto: "seek_go" }] },
          { label: "Még körülnéz.", steps: [] },
        ],
      },
    ],
    seek_go: [
      "Matsukaze, Sibuja mögött. Aldana ennyit tudott, és Tokióban a legtöbb utcának nincs neve.",
      "A sarki rendőrőrsön egy fiatal rendőr hosszan gondolkodik, aztán tollat vesz elő, és térképet rajzol. Sato telefonon fordít.",
      { say: "Itt nem utcára mennek, uram. Sarkokra. Számolja őket.", who: "sato" },
      { puzzle: "ch06_route" },
      { sfx: "footstep" },
      { card: { title: "Matsukaze", sub: "Teaház Sibuja mögött" } },
      { move: { set: "tokyo", variant: "tea" } },
      "Egy teaház a Sibuja mögötti csendes utcában.",
      "Papírlámpás, indigókék függöny, lépőkövek. A háziasszony meghajol, és kérdés nélkül félreáll.",
      "A nyomozó a küszöbnél leveszi a cipőjét. A bal zokniján lyuk van; a háziasszony udvariasan nem látja.",
      "Útközben háromszor nézett hátra. Háromszor csak hazafelé igyekvő öltönyösöket látott.",
    ],
    taxi: [
      "A taxi hátsó ajtaja magától nyílik ki. A sofőr fehér kesztyűt visel, a fejtámlákon horgolt csipke.",
      {
        if: officeSeen,
        then: [
          {
            choice: [
              {
                label: "Vissza Marunoucsiba.",
                steps: [{ sfx: "door" }, { move: { set: "tokyo", variant: "" } }],
              },
              { label: "Még marad a téren.", steps: [] },
            ],
          },
        ],
        else: [
          {
            choice: [
              {
                label: "Beszáll, irány Ito úr.",
                steps: [
                  { sfx: "door" },
                  { card: { title: "Marunoucsi", sub: "Este kilenc. Harmincegy fok." } },
                  { move: { set: "tokyo", variant: "" } },
                  "Ito úr irodája a Marunoucsi negyedben van, az íróasztalán egyetlen tárgy: egy üres, méretre készült bőrtok.",
                  "Egy könyvnek.",
                  { flag: "ch06_office_seen" },
                ],
              },
              { label: "Még körülnéz a téren.", steps: [] },
            ],
          },
        ],
      },
    ],
    to_square: [
      { sfx: "footstep" },
      { move: { set: "tokyo_street", spawn: "taxi" } },
      {
        if: { flag: "ch06_square_warned" },
        then: [],
        else: [
          "Alig száll ki a taxiból, megszólal a telefonja.",
          {
            say: "Még valami. Keller három napja a városban van. Ha a nőt keresi, Sibujában keresi.",
            who: "sato",
            name: "Sato, telefonon",
          },
          {
            say: "Mielőtt hozzá megy, nézzen körül: kérdezett-e itt valaki utána.",
            who: "sato",
            name: "Sato, telefonon",
          },
          { flag: "ch06_square_warned" },
        ],
      },
    ],
    koban_menu: [
      {
        choice: [
          {
            label: "Elindul a teaházat megkeresni.",
            if: { all: [itoMet, { not: routeKnown }] },
            steps: [{ goto: "seek_go" }],
          },
          {
            label: "Belenéz a talált tárgyak naplójába.",
            if: { all: [itoMet, { not: { ev: "ch06_matchbox" } }] },
            steps: [
              "Az őrs pultján vastag napló: ernyő, bérlet, egy gyerek fél szandálja. Sato a telefonban fordítja a friss sorokat.",
              {
                say: "Tegnapelőtt este, eső. A papírbolttal szemközti fülkében egy gyufásskatulya és tizennégy szál gyufa.",
                who: "sato",
                name: "Sato, telefonon",
              },
              {
                say: "Egy takarítónő adta le. Nálunk mindent beírnak, azt is, ami szemét.",
                who: "sato",
                name: "Sato, telefonon",
              },
              "A rendőr átlátszó tasakot tesz a pultra. A skatulyán három fehér galamb.",
              "Isztambulban már látta, aztán Aldana bárpultján. A szálak közt kettő el sem égett: kettétörve, ép fejjel.",
              { if: { ev: "ch01_match" }, then: ["Ilyet borítékoltatott Pécsett, az udvari ajtó küszöbéről."] },
              { if: { an: "a4" }, then: ["És ugyanez a három galamb ül egy pécsi panzió számlájának fejlécén."] },
              { ev: "ch06_matchbox" },
              compareIfReady,
            ],
          },
          {
            label: "Mit visznek be ide a legtöbben?",
            once: true,
            steps: [
              {
                say: "Azt mondja: ernyőt. Tegnap negyvenhetet. Pénztárcát is, abból meg semmi sem hiányzik.",
                who: "sato",
                name: "Sato, telefonon",
              },
              "A nyomozó elég régóta rendőr, hogy ezt kétszer is megkérdezze magában.",
              { goto: "koban_menu" },
            ],
          },
          { label: "Meghajol, és továbbmegy.", steps: [] },
        ],
      },
    ],
    books_menu: [
      {
        choice: [
          {
            label: "Kérdezett itt mostanában valami külföldi?",
            if: { all: [itoMet, { not: { ev: "ch06_ask_book" } }] },
            steps: [
              {
                say: "Egy magas úr. A bal halántékán fehér tincs. Teát kínáltam, bal kézzel vette el.",
                who: "oldman",
                name: "Az öreg könyvárus",
              },
              {
                say: "Azt mondta angolul: „Könyvkötő nőt keresek.” Külföldit, aki régi kötéseket javít.",
                who: "oldman",
                name: "Az öreg könyvárus",
              },
              {
                say: "Megmondtam, hogy Tokióban sok a könyvkötő, és mind japán.",
                who: "oldman",
                name: "Az öreg könyvárus",
              },
              "Az öreg a pénztárfiókból cédulát vesz elő: telefonszám, alatta zöld tintával nagy K, a szárán ferde vonás.",
              { say: "Fölhívta?", who: "detective" },
              {
                say: "Aki így keres egy asszonyt, annak nem szoktam segíteni.",
                who: "oldman",
                name: "Az öreg könyvárus",
              },
              { ev: "ch06_ask_book" },
              compareIfReady,
            ],
          },
          {
            label: "Sok a régi könyv errefelé?",
            once: true,
            steps: [
              {
                say: "A nagy antikváriumok Dzsinbócsóban vannak. Aki ott nem talál valamit, ide jön. Vagy sehova.",
                who: "oldman",
                name: "Az öreg könyvárus",
              },
              {
                say: "Verne Gyulát is tartok. Magyarul még sosem volt a kezemben.",
                who: "oldman",
                name: "Az öreg könyvárus",
              },
              "A nyomozó nem mondja meg neki, mennyit érne egy bizonyos kötet. Vagy mibe került.",
              { goto: "books_menu" },
            ],
          },
          { label: "Viszontlátásra.", steps: [] },
        ],
      },
    ],
    paper_menu: [
      {
        choice: [
          {
            label: "Kereste valaki a boltban egy vevőjét?",
            if: { all: [itoMet, { not: { ev: "ch06_ask_paper" } }] },
            steps: [
              "Sato a telefonban kérdez, az asszony hosszan felel, Sato röviden fordít.",
              {
                say: "Egy magas külföldi, két napja. Azt kérdezte: jár-e ide egy külföldi nő.",
                who: "sato",
                name: "Sato, telefonon",
              },
              { say: "Nem felelt neki. Idegennek nem beszél a vevőiről.", who: "sato", name: "Sato, telefonon" },
              "A nyomozó leteszi a pultra az igazolványát. Az asszony sokáig olvassa, pedig magyarul van.",
              "Aztán kinyitja a rendelőfüzetet. Két hete egy sor: a legvékonyabb eperháncs papírból egy ív.",
              "Alatta új bejegyzés: még egy ív, péntekre.",
              {
                say: "Külföldi asszony, kontyban a haja. Nevet nem mondott, csak annyit: javításhoz kell.",
                who: "sato",
                name: "Sato, telefonon",
              },
              "Könyvkötők ilyennel foltozzák a szakadt lapot.",
              { ev: "ch06_ask_paper" },
              compareIfReady,
            ],
          },
          {
            label: "Mire jó ilyen vékony papír?",
            once: true,
            steps: [
              {
                say: "Búzakeményítővel ragasztják. Ha rosszul sikerült, vízzel le lehet venni, és újrakezdeni.",
                who: "sato",
                name: "Sato, telefonon",
              },
              "Az asszony a lámpa elé tart egy ívet. A rostokon átlátszik az eső.",
              { goto: "paper_menu" },
            ],
          },
          { label: "Meghajol, és kilép.", steps: [] },
        ],
      },
    ],
    compare: [
      "A nyomozó megáll az eresz alatt, és sorba rakja magában, amit a tér tud a magas emberről.",
      { puzzle: "ch06_watch" },
      "Keller tudja, kit keres, csak azt nem, hogy hol lakik. De talált egy helyet, ahová a nő visszamegy.",
      { sfx: "phone" },
      {
        say: "Szólok az őrsnek. Pénteken ránéznek a boltra. Ennél többet nem ígérhetek.",
        who: "sato",
        name: "Sato, telefonon",
      },
      { ev: "ch06_watch" },
    ],
    again: [
      {
        choice: [
          {
            label: "Vissza a teaházba.",
            steps: [
              { sfx: "footstep" },
              { move: { set: "tokyo", variant: "tea" } },
              "A sarkokat most már nem kell számolnia. A papírlámpás ég, a háziasszony félreáll.",
            ],
          },
          { label: "Még a téren marad.", steps: [] },
        ],
      },
    ],
    back: [
      { move: { set: "tokyo", variant: "" } },
      "Vissza Marunoucsiba. Az irodában még ég a lámpa az üres tok fölött.",
    ],
    tea: [
      "A háziasszony egy papíron falatnyi édességet tesz a nyomozó elé, aztán a csészét.",
      {
        choice: [
          {
            label: "Előbb az édességet eszi meg.",
            steps: ["Márta észreveszi, hogy a nyomozó a háziasszony kezét figyelte. Nem szól."],
          },
          {
            label: "Azonnal a teáért nyúl.",
            steps: [{ say: "Előbb az édeset. Utána a keserű nem keserű.", who: "marta" }],
          },
        ],
      },
      "A csésze díszes oldala a nyomozó felé néz.",
      {
        choice: [
          {
            label: "Elfordítja, mielőtt iszik.",
            steps: ["Két kis mozdulattal, az óramutató járása szerint. A háziasszony szeme elégedetten rebben."],
          },
          {
            label: "Úgy issza, ahogy kapta.",
            steps: [{ say: "Forgassa el. A díszes oldal a vendég felé néz. Nem onnan iszunk.", who: "marta" }],
          },
        ],
      },
      { say: "Nem ez a próba, ne féljen. Ez csak tea.", who: "marta" },
      {
        say: "A próba az, hogy tudja-e már, amit kérdezni fog. Aki csak a könyvet akarja, mindenre bólint.",
        who: "marta",
      },
      { say: "Mondok magának ezt-azt. Szóljon, ha valami nem igaz.", who: "marta" },
      { puzzle: "ch06_trust" },
      "Márta sokáig néz a csészéjébe. Amikor felemeli a szemét, mintha másik ember ülne ott.",
      { say: "Jó. Maga nem bólintani jött.", who: "marta" },
      { say: "Gábor félt az utolsó hetekben.", who: "marta" },
      {
        say: "Éjjel kétszer is lement megnézni a hátsó ajtót. Reggel a székét a hátsó ajtó előtt találtam.",
        who: "marta",
      },
      { say: "Azt mondta: ha baj lesz, vidd el, és ne nézz hátra.", who: "marta" },
      { say: "Pénteken a kezembe adta.", who: "marta" },
      {
        say: "Azt hittem, csak óvatos öregember. Felültem a gépre, és az útlevélvizsgálatnál még mosolyogtam is rajta.",
        who: "marta",
      },
      { say: "Nem loptam el, nyomozó úr.", who: "marta" },
      { say: "Őriztem.", who: "marta" },
      { say: "A kötet egy tokiói banki trezorban van.", who: "marta" },
      { say: "Érintetlen.", who: "marta" },
      { ev: "marta_kept" },
      { sfx: "success" },
      { goto: "marta_menu" },
    ],
    marta_menu: [
      {
        choice: [
          {
            label: "Mikor tudta meg, hogy meghalt?",
            once: true,
            steps: [
              {
                say: "Júniusban, Buenos Airesben. Egy kedves öregúr részvétét fejezte ki, két korty whisky között.",
                who: "marta",
              },
              { say: "Először azt hittem, rosszul értem a németet. Aztán, hogy másik Weiszről beszél.", who: "marta" },
              { say: "Letettem a poharat. Nem akartam, hogy eltörjön.", who: "marta" },
              {
                say: "Hogy miért csak akkor? Gábor azt írta: ne írj, ne hívj. Panzióban vártam, magyar újság nélkül.",
                who: "marta",
              },
              {
                say: "Kairóból fölhívtam a számot, amit adott. Azt felelték, a Señor júniusig Európában van.",
                who: "marta",
              },
              { goto: "marta_menu" },
            ],
          },
          {
            label: "Miért nem jött haza?",
            once: true,
            steps: [
              { say: "Kairó után éreztem, hogy jön mögöttem valaki. Buenos Airesben már tudtam.", who: "marta" },
              {
                say: "Aztán olvastam, hogy Tibort elvitték. Ha hazaviszem a könyvet, ki őrzi, amíg engem kérdeznek?",
                who: "marta",
              },
              { goto: "marta_menu" },
            ],
          },
          {
            label: "Milyen ember Baráth Tibor?",
            once: true,
            steps: [
              { say: "Tibor a pókot is egy papírlapon viszi ki az ajtó elé.", who: "marta" },
              { say: "Harminc évig veszekedtek, és másnap reggel mindig együtt kávéztak.", who: "marta" },
              { say: "Hazudott, hogy hol volt aznap este.", who: "detective" },
              { say: "Az ember akkor is hazudik, ha csak szégyelli magát.", who: "marta" },
              { goto: "marta_menu" },
            ],
          },
          {
            label: "Gábortól tanulta a mesterséget?",
            once: true,
            steps: [
              { say: "Tizenkilenc éves voltam, és elszakítottam egy előzéklapot. Azt hittem, elzavar.", who: "marta" },
              { say: "Azt mondta: a könyv türelmes, légy az te is. És újrakezdtük.", who: "marta" },
              {
                say: "A legfelső polcról mindig ő adta le, amit kértem. Egyszer engedte, hogy felmenjek. Egyetlenegyszer.",
                who: "marta",
              },
              { say: "Lentről fogta a létrát, két kézzel, mintha a Dóm tornyán járnék.", who: "marta" },
              { goto: "marta_menu" },
            ],
          },
          {
            label: "Megmutatja a temetés fotóját.",
            once: true,
            steps: [
              "Márta sokáig nézi a hátsó sort. A keze megáll a kanna fölött.",
              { say: "Ő az. Kétszer járt a boltban. Amint leült, Gábor mindkétszer hazaküldött.", who: "marta" },
              { say: "A temetésen is ott volt?", who: "marta" },
              { say: "A hátsó sorban. Magát várta.", who: "detective" },
              "Nem felel. A temetésre ő nem mehetett el, a másik igen.",
              { goto: "marta_menu" },
            ],
          },
          {
            label: "Milyen volt az a péntek reggel?",
            once: true,
            steps: [
              { say: "Hat előtt már bent volt. Kávét főzött, ami nála csak ünnepnapokon fordult elő.", who: "marta" },
              {
                say: "A kötet már be volt csomagolva, barna papírba, ferdén. Harminc éven át mindig egyenesen csomagolt.",
                who: "marta",
              },
              {
                say: "Kezembe adta a repülőjegyet, és rám szólt: vigyem a saját Vernémet is, abból pénz lesz, ha kell.",
                who: "marta",
              },
              { say: "Megkérdeztem, mikor jöjjek vissza. Azt mondta: amikor már nem érdekel senkit.", who: "marta" },
              "A kanna fölött a gőz egyenesen száll. Márta addig nézi, amíg a hangja visszajön.",
              {
                say: "Esett. A sarokig mellettem jött a barna kabátjában, és a csomag fölé tartotta az ernyőt.",
                who: "marta",
              },
              {
                say: "Ott megállt, és integetett. Nem szokott. Még egyszer visszanéztem, pedig kérte, hogy ne.",
                who: "marta",
              },
              { goto: "marta_menu" },
            ],
          },
          {
            label: "Mi lesz most a könyvvel?",
            once: true,
            steps: [
              {
                say: "Nem az enyém. Sosem mondta, hogy az. Azt mondta, vigyem el, nem azt, hogy tartsam meg.",
                who: "marta",
              },
              { say: "Ha bíróság kéri, a bíróságnak adom. A kezébe, nem futárral.", who: "marta" },
              { say: "És addig?", who: "detective" },
              {
                say: "Addig havonta egyszer lemegyek a trezorba, és megnézem a páratartalmat. A könyv türelmes.",
                who: "marta",
              },
              { goto: "marta_menu" },
            ],
          },
          {
            label: "A magas ember Tokióban van.",
            once: true,
            steps: [
              { say: "A magas ember Tokióban van. Három napja.", who: "detective" },
              "Márta nem rezzen össze. Megigazítja a csészét, hogy a díszes oldala megint kifelé nézzen.",
              {
                say: "Tudom. Nem láttam, de tudom. Kairó óta érzem. Buenos Airesben aztán ott állt a túloldali járdán.",
                who: "marta",
              },
              { say: "Itt még nem láttam. Ez a legrosszabb.", who: "marta" },
              { say: "A japán rendőrség tud védelmet adni.", who: "detective" },
              {
                say: "A rendőrség jegyzőkönyvet tud adni. A háziasszony meg egy hátsó ajtót, egy unokaöccsöt és egy kisteherautót.",
                who: "marta",
              },
              { say: "Holnaptól máshol alszom. Ne kérdezze, hol, és akkor nem kell hazudnia.", who: "marta" },
              { goto: "marta_menu" },
            ],
          },
          {
            label: "Megmutatja a panziószámlát.",
            if: { an: "a4" },
            once: true,
            steps: [
              "Márta a fejlécet nézi, a három galambot, aztán a dátumot. Sokáig a dátumot.",
              { say: "Az udvar túloldalán. Amikor Gábor este lámpát gyújtott, onnan látni lehetett.", who: "marta" },
              { say: "Pénteken jött? Én akkor már délelőtt elmentem. Ha csak este indulok…", who: "marta" },
              { say: "Ha este indul, most nincs kötet, és talán maga sincs.", who: "detective" },
              { say: "Azt nem tudhatja.", who: "marta" },
              { say: "Nem. Azt viszont tudom, hogy ő ezért küldte el reggel.", who: "detective" },
              "Márta a tenyerébe fogja a csészét, pedig már kihűlt.",
              { goto: "marta_menu" },
            ],
          },
          {
            label: "A papírboltról kérdez.",
            if: { ev: "ch06_watch" },
            once: true,
            steps: [
              { say: "Ne menjen pénteken a papírboltba. A magas ember azt figyeli.", who: "detective" },
              "Márta keze megáll a csésze fölött.",
              { say: "Egy ívet rendeltem. Egyetlenegyet.", who: "marta" },
              { say: "Egy ív. Könyvhöz kevés.", who: "detective" },
              {
                if: flag("ch06_letter_read"),
                then: [{ say: "A levélhez kellett volna. Most már magánál van.", who: "marta" }],
                else: [{ say: "Nem könyvhöz kell.", who: "marta" }],
              },
              {
                say: "Jó, nem megyek. Az unokaöccs majd elhozza, ha az a férfi már nem áll ott. Vagy sehogy.",
                who: "marta",
              },
              { goto: "marta_menu" },
            ],
          },
          {
            label: "Volt még valami a kötet mellett?",
            if: { not: flag("ch06_letter_read") },
            steps: letter,
          },
          {
            label: "Egyelőre ennyi.",
            steps: [
              {
                if: flag("ch06_letter_read"),
                then: [],
                else: [{ say: "Várjon. Van még valami, amit látnia kell.", who: "marta" }, ...letter],
              },
            ],
          },
        ],
      },
    ],
    leave_tea: [
      "A sikátor végén a nyomozó megáll, és visszanéz. A papírfal mögött ég a lámpa.",
      "A háziasszony utánaszól valamit, és egy papírba csomagolt édességet nyom a kezébe: az útra.",
      "Az utca túlfelén senki. Ez Tokióban, este tízkor, maga is gyanús.",
      { move: { set: "tokyo", variant: "" } },
      { goto: "leave" },
    ],
    leave: [
      "Ito úr a liftig kíséri. Sato fordít, bár most alig van mit.",
      {
        say: "Nem a pénzt akarom vissza, nyomozó úr. Tudni akarom, hogy nem én fizettem egy ember haláláért.",
        who: "ito",
      },
      { say: "Nem maga fizetett érte. A pénze el sem jutott Weiszhez.", who: "detective" },
      "Ito úr sokáig meghajolva marad. A tokot becsukja, de nem teszi el.",
      { sfx: "phone" },
      { say: "Megvan a nő?", who: "chief" },
      { say: "Megvan a könyv is. Trezorban, érintetlenül.", who: "detective" },
      { say: "A tárgyalás ősszel lesz. Jöjjön haza, fiam, és hozzon olyat, amit a bíró a kezébe vehet.", who: "chief" },
      { stamp: "TOKIÓ" },
      "Hazarepülni. A tárgyalás vár.",
      { card: { title: "Tokió – Frankfurt – Budapest", sub: "Tizennyolc óra, ablak melletti ülés." } },
      "Az akta a térdén. Pecsét, fax, temetési fotó, panziószámla. Négy papír, és egyik sem illik a vádirathoz.",
      "A vádirat viszont vaskos: veszekedés, hazugság, üzletrész. Azt is az ő jelentéseiből rakták össze, és az is szépen összeillik.",
      "Valahol Szibéria fölött arra jut, hogy egy panziószámla még nem gyilkosság.",
      "Fix felügyelő is végig biztos volt a dolgában, útban hazafelé.",
      { end: true },
    ],
  },
  evidence: {
    ito_advance: {
      name: "Ito előlege",
      text: "Az előleget Keller vette át Tokióban, jenben. A bélyeges elismervényen zöld tinta, ferde vonású K; Weisz neve sehol.",
    },
    marta_kept: {
      name: "Márta vallomása",
      text: "Weisz péntek reggel maga adta át a kötetet Mártának megőrzésre. Márta nem lopta el. A könyv tokiói banki trezorban van.",
    },
    pension_bill: {
      name: "Három Galamb Panzió",
      text: "Számla Pécsről, az antikvárium udvara felőli utcából: KELLER, 2006.04.21–22. A fejlécen három galamb.",
    },
    ch06_case: {
      name: "Az üres tok",
      text: "Milliméterre szabott bőrtok. A méreteket Keller vitte Tokióba 2006. április 10-én.",
    },
    ch06_call: {
      name: "A hajnali hívás",
      text: "Keller Tokiót hívta: „A régiséges halogat. Ma éjjel meglesz.” Pécsett ekkor április 21., 22:12 volt.",
    },
    ch06_letter: {
      name: "Weisz levele Mártának",
      text: "„A tokiói úr embere megint itt járt. Megmérte a kötetet… Ha baj lesz, vidd el… Tibornak egy szót se: most bármit eladna.” (ápr. 8.)",
    },
    ch06_number: {
      name: "Márta telefonszáma",
      text: "Egy teaházi édesség papírján. „Magának szól, nem az Interpolnak.”",
    },
    ch06_matchbox: {
      name: "Skatulya a talált tárgyak közt",
      text: "A sibujai papírbolttal szemközti telefonfülkéből: három galambos skatulya, tizennégy szál, köztük törött is.",
    },
    ch06_ask_book: {
      name: "A könyvárus látogatója",
      text: "Magas, fehér tincses férfi könyvkötő nőt keresett. A hátrahagyott cédulán zöld tintás, ferde vonású K.",
    },
    ch06_ask_paper: {
      name: "A rendelőfüzet",
      text: "Kontyos külföldi nő javítópapírt vett, és péntekre még egy ívet kért. A magas ember a boltban nem kapott választ.",
    },
    ch06_watch: {
      name: "A papírbolt előtt",
      text: "Keller Márta mesterségét ismeri, a címét nem. A papírboltot figyeli, ahová a nő pénteken visszamenne.",
    },
  },
  puzzles: {
    ch06_watch: {
      kind: "quiz",
      title: "Mit tud a magas ember?",
      intro:
        "Egy kérdés a könyvesboltban, egy zöld K egy cédulán, egy fülke tele törött gyufával, egy sor a rendelőfüzetben.",
      question: "Mire készül?",
      options: [
        {
          text: "Már tudja, hol lakik a nő, és éjszaka akar bejutni hozzá",
          fail: "„Aki tudja a lakást, az nem kérdezősködik a boltokban, fiam.”",
        },
        {
          text: "A papírboltot figyeli, hogy onnan kövesse haza a nőt",
          correct: true,
        },
        {
          text: "Magát lesi a fülkéből, hogy magán keresztül jusson el a nőhöz",
          fail: "„Magát? Az a skatulya tegnapelőtt este került elő. Akkor maga még itt sem volt.”",
        },
        {
          text: "Feladta: a számát otthagyta a könyvárusnál, és hazakészül",
          fail: "„Aki feladta, az nem ácsorog egy fülkében tizennégy szál gyufányit.”",
        },
      ],
      hints: [
        "„Mindegyik apróság egy dolgot mond, fiam: mit tud, mit nem tud, hol állt, és mikor érdemes ott állnia.”",
        "„A könyvárusnál a mesterségét mondta, mert a címét nem tudja. A fülke a papírbolt ajtajára néz.”",
        "„Lakása nincs meg, a boltja megvan, és a nő pénteken jön az ívért. Ott fog állni.”",
      ],
      solution:
        "A nő mesterségét tudja, a címét nem. A fülkéből a papírbolt ajtaját látni, és a sok szál hosszú várakozás. A nő pénteken jön az ívért: onnan akarja hazáig követni.",
    },
    ch06_route: {
      kind: "route",
      title: "A rendőr térképe",
      intro: "Utcanevek nincsenek. Induljon a rendőrőrsről, és kövesse a rendőr útmutatását sarokról sarokra.",
      grid: [
        "##########G####",
        "######.###.####",
        "######.###.####",
        "######T...B...#",
        "####.#.######.#",
        "####.#.######.#",
        "##P...A....##.#",
        "#..####.#######",
        "##.####.#######",
        "#KS####.#######",
        "###############",
      ],
      landmarks: {
        K: "koban (rendőrőrs)",
        P: "pacsinkószalon",
        A: "italautomata",
        T: "kis szentély piros kapuval",
        B: "biciklibolt",
      },
      directions:
        "Észak felé a villogó pacsinkószalonig. Ott keletre, a második sarkon álló italautomatáig. Onnan északra a piros kapuig, keletre a bicikliboltig, végül északra: ahol fenyő hajol a kapura.",
      hints: [
        "„Fiam, maga Pécsett is tud térkép nélkül járni. Itt is a sarkokat számolja, ne a neveket.”",
        "„Előbb a pacsinkó, utána az automata, aztán a piros kapu, végül a bicikliknél fordul.”",
        "„Észak a pacsinkóig, kelet az automatáig, észak a kapuig, kelet a bicikliboltig, észak a fenyőig.”",
      ],
      solution:
        "A rendőrőrsről északra a pacsinkóig, keletre a második saroknál álló automatáig, északra a piros kapuig, keletre a bicikliboltig, és északra, ahol a fenyő hajol.",
    },
    ch06_clock: {
      kind: "clock",
      title: "Hány óra volt Pécsett?",
      intro:
        "Keller Tokióba telefonált. Japán a világidőnél kilenc órával, Magyarország nyári időszámításban kettővel jár előrébb.",
      question: "Tokióban április 22-én 05:12 volt. Hány óra volt ekkor Pécsett? (24 órás formában)",
      answer: "22:12",
      start: "05:12",
      fail: "„A nap Japánban kel előbb, fiam, nem Baranyában.”",
      hints: [
        "„A két óra közötti különbséget számolja ki, ne a két számot adja össze.”",
        "„Kilencből kettő: hét óra. Tokió jár elöl.”",
        "„Öt óra tizenkettőből hét óra: előző este huszonkét óra tizenkettő.”",
      ],
      solution:
        "Előző este 22:12. Tokió hét órával jár Pécs előtt, ezt le kell vonni: 05:12-ből 22:12 lesz, április 21-én.",
    },
    ch06_call: {
      kind: "quiz",
      title: "Mit mond a hívás?",
      intro: "„A régiséges halogat. Ma éjjel meglesz. Reggel jelentkezem.” Péntek, 22:12, pécsi idő szerint.",
      question: "Mit bizonyít ez a hívás önmagában?",
      options: [
        {
          text: "Hogy Keller ölte meg Weisz Gábort",
          fail: "„Halogatásról beszél, nem halálról. Ezt a védő egy mondattal elsöpri.”",
        },
        { text: "Hogy Keller péntek este még arra számított: éjjel megszerzi a kötetet", correct: true },
        {
          text: "Hogy Weisz megkapta az előleget, és húzta az időt",
          fail: "„Az előleget Keller vette át. Hogy tovább is adta, azt ez a mondat nem mondja.”",
        },
        {
          text: "Hogy Márta Keller megbízásából vitte el a könyvet",
          fail: "„Ha Márta neki dolgozna, mit kellene még éjjel megszerezni?”",
        },
      ],
      hints: [
        "„Azt írja le, ami a mondatban benne van. Ne azt, amit szeretne benne látni.”",
        "„Este tízkor még azt hiszi, meglesz. Mit akar, és mikor?”",
        "„Péntek este még várt a könyvre, és éjszakára tervezett vele. Ennyi, de ennyi biztos.”",
      ],
      solution:
        "Azt, hogy péntek este tízkor még várt a könyvre, és éjszakára tervezett vele. Gyilkosságot nem bizonyít, és azt sem, hogy Weisz tudott a pénzről. De hogy akkor még nem volt nála semmi, azt igen.",
    },
    ch06_bills: {
      kind: "compare",
      title: "Keller elszámolása",
      intro: "Jelölje meg Keller tételei közül azokat, amelyek nem lehetnek igazak.",
      docs: [
        {
          title: "Keller költségelszámolása",
          style: "receipt",
          lines: [
            { id: "a1", text: "Ápr. 21., 14:00 – Pécs: előleg átadva Weisz úrnak, készpénzben" },
            { id: "a2", text: "Ápr. 21. – vonatjegy Budapest–Pécs, érkezés 19:44" },
            { id: "a3", text: "Ápr. 21–22. – Három Galamb Panzió, Pécs, 1 éjszaka" },
            { id: "a4", text: "Ápr. 21., 23:00 – üzleti vacsora, Budapest (júniusban pótolva)" },
          ],
        },
        {
          title: "Ami biztos",
          style: "paper",
          lines: [
            { id: "b1", text: "A panziószámlára ütött idő: ápr. 21., 20:10" },
            { id: "b2", text: "A vonatút Budapestről Pécsre kb. három óra" },
            { id: "b3", text: "Weisz aláírásával semmilyen átvételi papír nincs" },
            { id: "b4", text: "Weisz péntek este a boltból küldte a faxot Kairóba" },
          ],
        },
      ],
      wrong: ["a1", "a4"],
      fail: "Sato megrázza a fejét. „Ezt a védő fél perc alatt megmagyarázza.”",
      hints: [
        "„Egy ember egyszerre csak egy helyen lehet, fiam. Nézze az órákat.”",
        "„Ha háromnegyed nyolckor érkezett a vonata, hol járt délután kettőkor? És tizenegykor?”",
        "„A délutáni átadás is, a pesti vacsora is hamis. Jelölje meg mindkettőt.”",
      ],
      solution:
        "Kettőkor még úton volt, a vonata csak 19:44-kor ért be: a délutáni átadás kitaláció. Tizenegykor nem lehetett Budapesten, ha nyolctól Pécsett aludt. Az előleget magánál tartotta.",
    },
    ch06_trust: {
      kind: "present",
      title: "Márta próbája",
      intro:
        "Márta minden körben szándékosan hazudik egyet. Jelölje meg a hamis mondatot, és mutassa fel, miből tudja.",
      speaker: "marta",
      rounds: [
        {
          statements: [
            "Gábortól tanultam a könyvkötést.",
            "Pécsről szombaton indultam el, amikor már híre ment a dolognak.",
            "A kötetet nem akartam eladni.",
          ],
          lie: 1,
          evidence: ["entry_stamp", "ch02_passenger"],
          broken: "„Péntek. Igen. Péntek délután már Törökországban voltam.”",
          fail: "„Ezt honnan vitatná, nyomozó úr? Ott sem volt.”",
        },
        {
          statements: [
            "Isztambulban Gábor kötetét tettem pénzzé, kellett az útiköltség.",
            "Az öreg kereskedő teát töltött, mielőtt pénzről beszélt.",
            "Kairóba éjjel érkeztem.",
          ],
          lie: 0,
          evidence: ["sold_other"],
          broken: "„A sajátomat adtam el, egy későbbi kiadást. Fájt, de kellett a pénz.”",
          fail: "„Ebben nincs miért kételkednie. Vagy tud róla valamit?”",
        },
        {
          statements: [
            "Kairóban Gábortól egy sort sem kaptam.",
            "Két éjszakát aludtam a Windsorban.",
            "A portás nem kérdezett semmit.",
          ],
          lie: 0,
          evidence: ["fax", "ch04_faxsheet", "ch04_cover", "ch04_letter"],
          broken: "„Az üzenet. Még azt is megtalálta.”",
          fail: "„Ezen ne akadjon fenn, nyomozó úr.”",
        },
      ],
      hints: [
        "„Nem ellenség ül magával szemben, fiam. Azt akarja hallani, hogy végigjárta utána az utat.”",
        "„Mikor lépte át a határt, mit adott el Isztambulban, és mit kapott Kairóban. Mindhárom az aktában van.”",
        "„Sorban: a szombati indulás ellen a pecsét, Gábor kötete ellen az eladott könyv, az »egy sort sem« ellen a fax.”",
      ],
      solution:
        "Nem szombaton indult, hanem pénteken: ott a pecsét. Nem Gábor kötetét adta el, hanem a sajátját. És kapott tőle egy sort: a faxot. Mindhárom próbára a saját útja felel.",
    },
    ch06_letter: {
      kind: "assemble",
      title: "A széttépett levél",
      intro: "Weisz Gábor levele, darabokban. Illessze össze.",
      style: "paper",
      rows: [
        "Márta,",
        "a tokiói úr embere ma megint itt járt.",
        "Megmérte a kötetet, és megkérdezte, hol tartom éjszakára. Nem tetszik nekem.",
        "Ha baj lesz, vidd el, és ne nézz hátra.",
        "És ha elvitted, Tibornak egy szót se: most bármit eladna.",
        "G. — április 8.",
      ],
      fail: "Márta a fejét rázza. „Ő nem így írt.”",
      hints: [
        "„Megszólítás fölül, keltezés alul. Közte előbb az, ami történt, utána a teendő.”",
        "„Látogató, mérés, baj esetén elvinni, és utána kinek ne szóljon.”",
        "„Márta; a tokiói úr embere; megmérte; ha baj lesz; Tibornak egy szót se; G.”",
      ],
      solution:
        "Megszólítás, a tokiói úr embere, aki megmérte a kötetet, „ha baj lesz, vidd el”, és „Tibornak egy szót se”. Tehát Márta nem lopott: megőrzött. És Weisz a vevő emberétől félt, nem a társától.",
    },
  },
  objectives: [
    { text: "Hallgassa meg Ito urat.", done: itoMet },
    // with her across the table, she comes before the office papers
    { text: "Nyerje el Márta bizalmát.", when: met, done: told },
    { text: "Kérdezze meg Mártát, volt-e még valami a kötet mellett.", when: told, done: flag("ch06_letter_read") },
    { text: "Kérdezze Ito urat az előlegről.", when: itoMet, done: { ev: "ito_advance" } },
    { text: "Nézze meg a hívásnaplót a titkárság asztalán.", when: itoMet, done: { ev: "ch06_call" } },
    { text: "Vizsgálja át Keller számlamásolatait Sato asztalán.", when: itoMet, done: { an: "a4" } },
    {
      text: "Nézzen körül a sibujai téren: kereste-e itt valaki Mártát.",
      when: { all: [itoMet, { not: routeKnown }] },
      done: squareClues,
    },
    {
      text: "Kérdezze meg a sarki rendőrőrsön, merre van Márta teaháza.",
      when: itoMet,
      done: { any: [routeKnown, met] },
    },
    { text: "Keresse meg Mártát a teaházban.", when: routeKnown, done: met },
    {
      text: "Az irodában még várnak Keller számlái: a sikátor végén indulhat vissza.",
      when: { all: [told, { not: { an: "a4" } }] },
      done: { an: "a4" },
    },
    { text: "Indulhat haza: a sikátor végén vagy a liftnél.", when: solvedCase, done: flag("ch06_done") },
  ],
};

export const canonChanges = [
  {
    was: "Bizonyíték: Egy teaház a Sibuja mögötti csendes utcában.",
    now: "Egy teaház a Sibuja mögötti csendes utcában.",
    why: "A „Bizonyíték:” címke a vázlat felületéhez tartozik, nem a történethez.",
  },
];
