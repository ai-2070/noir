/**
 * Tokyo, August 2006: Ito's empty case, the Interpol copies, and Márta in a
 * teahouse behind Shibuya. OWNER: lane C4.
 */
import type { Chapter, Cond, Step } from "../core/types";

const flag = (f: string): Cond => ({ flag: f });
const met = flag("ch06_marta_met");
const told: Cond = { ev: "marta_kept" };
const solvedCase: Cond = { all: [{ an: "a4" }, told] };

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
  set: "tokyo",
  player: "detective",
  intro: [
    "Tokió augusztusban gőzfürdő. A kabócák úgy szólnak, mintha a villanyvezeték zúgna.",
    "A nyomozó Naritán száll le egyetlen bőrönddel. A váróban egy fiatalember tart magasba egy táblát a nevével.",
    "A vonat egy órán át visz a városba: rizsföld, raktár, lakótömb, aztán egyszerre csupa fény.",
    "A fiatalember közben egyszer sem telefonál. A kocsiban senki sem telefonál.",
    {
      say: "Sato vagyok, az Interpol japán nemzeti irodájától. A kérés Budapestről jött, a NEBEK-en keresztül.",
      who: "liaison",
    },
    {
      say: "Ito úr ma este fogadja. Ha névjegyet ad, vegye át két kézzel, olvassa el, és ne tegye zsebre.",
      who: "liaison",
    },
    { say: "És ha kérhetem: ő nem gyanúsított. Ő panaszos.", who: "liaison" },
    "Németül beszélnek; amikor kell, Sato japánra fordít. A nyomozó megjegyzi a szót: panaszos.",
    { card: { title: "Marunoucsi", sub: "Este kilenc. Harmincegy fok." } },
    "Ito úr irodája a Marunoucsi negyedben van, az íróasztalán egyetlen tárgy: egy üres, méretre készült bőrtok.",
    "Egy könyvnek.",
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
            { say: "Reggel nem jelentkezett. Azóta sem.", who: "liaison" },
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
              who: "liaison",
            },
            { say: "Másolatok. Eredetit nem kap, az átvételt pedig aláírja.", who: "liaison" },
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
              if: flag("ch06_ito_met"),
              then: [{ if: met, then: [{ goto: "again" }], else: [{ goto: "seek" }] }],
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
              then: ["Márta elmondta a magáét. Egy kérdés még az irodában vár: Keller papírjai.", { goto: "back" }],
              else: [
                {
                  choice: [
                    { label: "Vissza Marunoucsiba.", steps: [{ goto: "back" }] },
                    { label: "Maradok.", steps: [] },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
  actors: [
    { who: "ito", set: "tokyo", at: "ito", pose: "desk" },
    { who: "liaison", set: "tokyo", at: "liaison" },
    { who: "marta", set: "tokyo", at: "marta", pose: "sit" },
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
              { say: "Az összeget Keller úr vette át. Weisz úr neve nincs rajta.", who: "liaison" },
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
                who: "liaison",
              },
              { say: "Elfogatóparancs nincs. Gyilkossággal senki nem gyanúsítja. Sikkasztással én.", who: "liaison" },
              { goto: "liaison_menu" },
            ],
          },
          {
            label: "Itt van Tokióban?",
            once: true,
            steps: [
              {
                say: "A reptéri adatok szerint három napja. Szállodát nem jelentett. Figyeljük, amennyire tudjuk.",
                who: "liaison",
              },
              { say: "Ha a nőt keresi: ne vezesse egyenesen hozzá. Menjen gyalog, és nézzen hátra.", who: "liaison" },
              { goto: "liaison_menu" },
            ],
          },
          {
            label: "Miért segít ennyit?",
            once: true,
            steps: [
              { say: "Mert kérték, szabályosan. Három példányban, pecséttel.", who: "liaison" },
              "Sato az órájára néz, aztán a nyakkendőjét lazítja meg fél ujjnyit.",
              {
                say: "És mert a feljegyzés szerint Pécsett valakit már letartóztattak, a sikkasztó meg itt sétál.",
                who: "liaison",
              },
              { say: "Nekem ez a két papír nem fér egy mappába. Magának?", who: "liaison" },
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
          {
            label: "Elindul a teaházat megkeresni.",
            steps: [
              "Matsukaze, Sibuja mögött. Aldana ennyit tudott, és Tokióban a legtöbb utcának nincs neve.",
              "A sarki rendőrőrsön egy fiatal rendőr hosszan gondolkodik, aztán tollat vesz elő, és térképet rajzol. Sato telefonon fordít.",
              { say: "Itt nem utcára mennek, uram. Sarkokra. Számolja őket.", who: "liaison" },
              { puzzle: "ch06_route" },
              { sfx: "footstep" },
              { card: { title: "Matsukaze", sub: "Teaház Sibuja mögött" } },
              { move: { set: "tokyo", variant: "tea" } },
              "Egy teaház a Sibuja mögötti csendes utcában.",
              "Papírlámpás, indigókék függöny, lépőkövek. A háziasszony meghajol, és kérdés nélkül félreáll.",
              "A nyomozó a küszöbnél leveszi a cipőjét. A bal zokniján lyuk van; a háziasszony udvariasan nem látja.",
              "Útközben háromszor nézett hátra. Háromszor csak hazafelé igyekvő öltönyösöket látott.",
            ],
          },
          { label: "Még marad az irodában.", steps: [] },
        ],
      },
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
          { label: "Még marad az irodában.", steps: [] },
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
  },
  puzzles: {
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
    { text: "Hallgassa meg Ito urat.", done: flag("ch06_ito_met") },
    { text: "Kérdezze Ito urat az előlegről.", when: flag("ch06_ito_met"), done: { ev: "ito_advance" } },
    { text: "Nézze meg a hívásnaplót a titkárság asztalán.", when: flag("ch06_ito_met"), done: { ev: "ch06_call" } },
    { text: "Vizsgálja át Keller számlamásolatait Sato asztalán.", when: flag("ch06_ito_met"), done: { an: "a4" } },
    { text: "Induljon a lift felé, és keresse meg Márta teaházát.", when: flag("ch06_ito_met"), done: met },
    { text: "Nyerje el Márta bizalmát.", when: met, done: told },
    { text: "Kérdezze meg Mártát, volt-e még valami a kötet mellett.", when: told, done: flag("ch06_letter_read") },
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
