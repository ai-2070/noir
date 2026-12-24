/**
 * Buenos Aires, July 2006: Señor Aldana trades what he knows for proof that the
 * visitor knows Verne, then has to be caught in three lies. The chapter starts
 * in the square before the Recoleta cemetery; his house is a door off it. Two
 * people there saw the woman and the man who followed her. OWNER: lane C4.
 */
import type { Chapter, Cond, Step } from "../core/types";
import { paintPhotos, PHOTO_H, PHOTO_TARGETS, PHOTO_W } from "../sets/villa-photo";

const flag = (f: string): Cond => ({ flag: f });
const read: Cond = { all: [flag("ch05_map"), flag("ch05_book")] };
const armed: Cond = { all: [{ ev: "green_ink" }, { ev: "ch05_late" }, { ev: "ch05_bartender" }] };

const heard: Cond = { all: [flag("ch05_kiosk"), flag("ch05_florist")] };
const weighed: Cond = { solved: "ch05_witness" };

/** Through the gate and into the house; the host's welcome is said once. */
const enter: Step[] = [
  { sfx: "door" },
  { move: { set: "villa" } },
  {
    if: { any: [flag("ch05_inside"), flag("ch05_met")] },
    then: [],
    else: [
      "A ház előcsarnokában régi papír, bőr és narancshéj szaga. A falakon keretben hajójegyek, egy sem Aldana nevére szól.",
      "A házigazda ősz, vékony, sötétzöld bársonyzakóban. A mellényzsebéből egy nagyító nyele kandikál ki.",
      { say: "Jöjjön be. Kint tél van, bent pedig Verne.", who: "aldana" },
      {
        say: "Maga az a magyar nyomozó. A cipője elárulta: gyűjtők nem hordanak ilyen praktikus cipőt.",
        who: "aldana",
      },
      "Németül beszél, lassan és pontosan. A nyomozó ugyanígy: ez most mindkettőjüknek kapóra jön.",
      { flag: "ch05_inside" },
    ],
  },
];

/** Out to the square: by day until the truth is told, by lamplight after. */
const leaveHouse = (variant: "" | "evening"): Step => ({ move: { set: "buenos_street", variant, spawn: "gate" } });

const kiosk = (say: string): Step => ({ say, who: "neighbor", name: "Az újságárus" });
const florist = (say: string): Step => ({ say, who: "juror", name: "A virágárusnő" });
const driver = (say: string): Step => ({ say, who: "caretaker", name: "A taxisofőr" });
const ask = (say: string): Step => ({ say, who: "detective" });

/** What can be looked at in the square. */
const square: Chapter["hotspots"] = [
  {
    id: "ch05.house_door",
    set: "buenos_street",
    at: "villa_door",
    label: "Aldana kapuja",
    steps: enter,
  },
  {
    id: "ch05.kiosk",
    set: "buenos_street",
    at: "kiosk",
    label: "Az újságárus",
    steps: [
      {
        if: flag("ch05_kiosk"),
        then: [kiosk("Amit láttam, elmondtam. Amit gondolok, azt is, ingyen.")],
        else: [
          "Az újságárus zöld vasbódéból árul. A nyomozó megmutatja neki a hölgy útlevélfotójának másolatát.",
          kiosk("Hat évig dolgoztam Hamburgban, beszélhet németül. A hölgyet láttam, igen. És nem csak őt."),
          ask("Kit még?"),
          kiosk("Júniusban, este, egy magas úr állt a túloldalon. Magasabb volt nálam egy fejjel."),
          kiosk("Gyufát gyújtott, öngyújtót nem. Reggel törött szálakat sepertem a helyén."),
          kiosk("A hölgy férje volt, az biztos. Látszott rajta."),
          kiosk("Újságot nem vett, a zsalus ház kapuját nézte. A hölgy észre sem vette."),
          kiosk("Két este is ott állt, zárásig. A kabátja alatt biztosan fegyver volt."),
          "A nyomozó mindent leír. A magáét is, az újságárusét is, egyelőre egy oszlopba.",
          { flag: "ch05_kiosk" },
        ],
      },
    ],
  },
  {
    id: "ch05.florist",
    set: "buenos_street",
    at: "florist",
    label: "A virágárusnő",
    steps: [
      {
        if: flag("ch05_florist"),
        then: [florist("Fehér szegfű volt. Azt nem sokan kérik egy szálat.")],
        else: [
          "A virágárusnő nagyanyja volgai német volt. Ennyi németség az unokára is ragadt.",
          florist("Ez a nő? Hetekig ült a padon a nagy fa alatt, ölében a táskával."),
          florist("Pénz volt benne, azért szorította. A zsalus ház ablakait figyelte."),
          florist("Egy délután bement a kapun. Kifelé a csuklójával törölte a szemét."),
          florist("A szerelme halt meg, attól sírt. Az ilyet látni."),
          florist("Aztán vett egy fehér szegfűt, és letette a temető oszlopa mellé."),
          florist("Azóta nem láttam. A kapus szerint rég elutazott."),
          "A nyomozó átnéz az oszlopok felé. A szegfűt azóta elsöpörték.",
          { flag: "ch05_florist" },
        ],
      },
    ],
  },
  {
    id: "ch05.taxi",
    set: "buenos_street",
    at: "taxi",
    label: "A taxisofőr",
    steps: [
      {
        if: flag("ch05_truth"),
        then: [
          {
            if: weighed,
            then: [{ goto: "leave" }],
            else: [
              driver("A tokiói gép éjfél előtt indul, señor. Ráérünk. Az óra úgyis jár."),
              ask("Előbb még megkérdezek két embert a téren."),
            ],
          },
        ],
        else: [
          driver("Németül beszél? Akkor ma se mondja hangosan: a németek vertek ki minket, tizenegyesekkel."),
          driver("A zsalus házba megy? Aldana úr. Elmondtam már: a bolond, aki egy könyvért átrepüli az óceánt."),
          "A sofőr leállítja a motort, az órát viszont nem.",
        ],
      },
    ],
  },
  {
    id: "ch05.bench",
    set: "buenos_street",
    at: "bench",
    label: "A pad a nagy fa alatt",
    steps: [
      {
        if: weighed,
        then: [
          "Innen a téren át látni a zsalus házat. Aki itt ül, nem akar közelebb menni, amíg nincs otthon a gazda.",
        ],
        else: [
          {
            if: heard,
            then: [
              "A nyomozó leül oda, ahol a hölgy ült, és a térdén kinyitja a noteszt. Két tanú, egy oszlop.",
              { puzzle: "ch05_witness" },
              { ev: "ch05_watch" },
              "Aki két este egy kaput néz, az nem könyvet keres. Embert.",
              "A táskában pedig aligha pénz volt. A fax szerint Weisz a kötetet adta a kezébe.",
            ],
            else: [
              "Kopott pad a gumifa alatt. A téren át idelátszanak Aldana zsalui.",
              "Aki itt üldögél, az vár valakit. Vagy azt akarja, hogy ezt higgyék róla.",
            ],
          },
        ],
      },
    ],
  },
  {
    id: "ch05.portico",
    set: "buenos_street",
    at: "portico",
    label: "A temető kapuja",
    steps: [
      "Négy dór oszlop, mögöttük vasrács. A homlokzaton: REQUIESCANT IN PACE. Nyugodjanak békében.",
      "Weiszt május ötödikén temették el Pécsett. Az ő nyugalmával az ügy még nem végzett.",
      "Az a fajta mondat, amit az élők íratnak ki. A nyomozó még nem látott ügyet, amely ettől lezárult volna.",
    ],
  },
  {
    id: "ch05.church",
    set: "buenos_street",
    at: "church",
    label: "A Pilar-templom",
    steps: [
      "Fehérre meszelt templom, a toronysüvegen kék-fehér csempék. Régebbi, mint a város legtöbb háza.",
      "Az órája Londonban készült. Fogg is onnan indult; Aldana bizonyára számon tartja.",
      "A rácskapu zárva. A nyomozó úgysem gyónni jött.",
    ],
  },
  {
    id: "ch05.gomero",
    set: "buenos_street",
    at: "gomero",
    label: "A nagy gumifa",
    steps: [
      "Gumifa, akkora, mint egy ház. A vízszintes ágai alá mankókat állítottak, különben letörnének.",
      "Aldana harminc évig várt egy könyvre. A fa láthatóan jóval régebben vár itt valamire.",
    ],
  },
  {
    id: "ch05.street_clock",
    set: "buenos_street",
    at: "street_clock",
    label: "Az utcai óra",
    steps: [
      {
        if: flag("ch05_truth"),
        then: ["Hét óra is elmúlt. Pécsett éjfél után jár, az öreg most biztosan nem alszik, csak azt mondja."],
        else: [
          "Öt perc múlva öt. Pécsett mindjárt este tíz.",
          "Az öreg ilyenkor teszi le a poharát, és azt mondja: holnap is lesz nyomozás.",
        ],
      },
    ],
  },
  {
    id: "ch05.books",
    set: "buenos_street",
    at: "books",
    label: "A könyvárus standja",
    steps: [
      "Használt könyvek a ponyva alatt. Egy ládában „La vuelta al mundo en ochenta días”, puha kötésben.",
      "A könyvárus ötven pesót sem kérne érte. Aldana nem válogat ládából: amit ő keres, az nem kerül oda.",
      "Egy gerincen friss, ügyetlen ragasztás. Egy könyvkötő ezt szebben csinálta volna.",
    ],
  },
  {
    id: "ch05.dogs",
    set: "buenos_street",
    at: "dogs",
    label: "A kutyasétáltató",
    steps: [
      "Négy póráz egy kézben. Buenos Airesben a kutyasétáltatás rendes foglalkozás.",
      "A kutyák minden idegent megszaglásznak. Kár, hogy vallomást egyik sem tehet.",
    ],
  },
  {
    id: "ch05.flag",
    set: "buenos_street",
    at: "flag",
    label: "A megfakult zászló",
    steps: [
      "Égszínkék-fehér zászló egy póznán. A világbajnokság nekik június végén véget ért, a zászló maradt.",
      "Van, aki nem szívesen ismeri el, hogy valaminek vége. A nyomozó otthon is tud ilyet.",
    ],
  },
  {
    id: "ch05.cafe",
    set: "buenos_street",
    at: "cafe",
    label: "A kávéház terasza",
    steps: [
      "Becsukott napernyők, márványlapú asztalok. Júliusban csak az ül ki, aki nem fél a huzattól.",
      "Egy kávé a gumifa alatt annyiba kerül, hogy a gazdaságin külön indoklást kérnének hozzá.",
    ],
  },
  {
    id: "ch05.busstop",
    set: "buenos_street",
    at: "busstop",
    label: "A 60-as megállója",
    steps: [
      "A 60-as busz a Constitución pályaudvartól a Tigre deltájáig jár.",
      "Aki a végéig ül rajta, csónakok között találja magát. A nő nem erre ment: ő nem eltűnni akart.",
    ],
  },
  {
    id: "ch05.phonebox",
    set: "buenos_street",
    at: "phonebox",
    label: "A telefonfülke",
    steps: [
      "Piros fülke, londoni szabású. A készüléken kártyanyílás, mellette karcolt számok.",
      "A hölgy Kairóból egy Buenos Aires-i számot hívott. Valahol ezen a környéken sokáig csöngött egy telefon.",
    ],
  },
];

/** What the photograph hands over, once. */
const photo: Step[] = [
  "A bárpulton ezüstkeretes fénykép: Aldana júniusi Verne-estje. Poharak, nevetés, szivarfüst.",
  "A nyomozó az aktatáskájából elővesz egy borítékot: a temetés fotóit. Weiszt május 5-én temették.",
  "„A temetésre mindenki elmegy, aki kíváncsi” – mondta az öreg. Azóta a rendőrségi fényképész a sírkertbe is kimegy.",
  { puzzle: "ch05_photo" },
  { sfx: "camera" },
  "Nem illeszkedik: Aldana bárpultján fénykép a múlt hónapból — vendégek, poharak.",
  "A tükörben, háttal, egy magas férfi.",
  "Háttal állt a gépnek, és biztonságban érezte magát. A tükör viszont megmutatja a fél arcát.",
  "A nyomozó hideg ujjakkal fordítja a fény felé: ezt az arcot látta már.",
  "Pécsett.",
  "Weisz temetésén, a hátsó sorban.",
  "Keller ott volt a temetésen.",
  { an: "a3" },
  { ev: "funeral_photo" },
  "Mit keres egy könyvügynök egy pécsi temetőben? Nem Weiszt gyászolja. Azt várja, hogy valaki megjelenjen.",
  "A tükör sarkában a szemközti fal órája is látszik. Természetesen fordítva.",
];

/**
 * The whole figure counts, not only the head; in the bar the man seen from
 * behind is the same man as his face in the mirror.
 */
function photoTargets() {
  const [funeral, mirror, matches] = PHOTO_TARGETS;
  return [
    { ...funeral, h: 36 },
    { ...mirror, h: 38, also: [{ x: 155, y: 34, w: 12, h: 50 }] },
    { ...matches, x: 169, y: 82, w: 16, h: 13 },
  ];
}

export const ch05: Chapter = {
  id: "ch05",
  title: "Buenos Aires — a gyűjtő villája",
  dateline: "2006 júliusa",
  set: "buenos_street",
  player: "detective",
  intro: [
    "Buenos Airesben július van, vagyis tél. A nyomozó a kairói kemence után most felhajtja a gallérját.",
    "A nő nyoma ide vezet. És aki ezen a földrészen Vernét mond, az Aldanát is mond.",
    { view: "arrival" },
    "A taxi a recoletai temető magas fala mellett kanyarodik el, aztán megáll a kapu előtti téren.",
    "Recoleta, kovácsoltvas kapuk, könyvtárszoba, amelyben egy kisváros elférne.",
    "Fehér dór oszlopok, mögöttük kripták kupolái. Mellettük meszelt templom, a tornyán kék-fehér csempe.",
    "A tér szélén akkora gumifa, hogy az ágait mankók tartják. Egy erkélyen még lóg a kifakult zászló.",
    "A sofőr nem kér útbaigazítást. Itt mindenki tudja, hol lakik a bolond, aki egy könyvért átrepüli az óceánt.",
    "Repülőjegy, szálloda, taxi: a számlák a belső zsebben. A gazdaságin minden tételnél fel fognak szisszenni.",
    { view: null },
    "A kapu két szárnya nyitva. Valaki számított a látogatóra.",
  ],
  hotspots: [
    ...square,
    {
      id: "ch05.aldana",
      set: "villa",
      at: "aldana_lib",
      label: "Señor Aldana",
      when: { not: flag("ch05_passed") },
      steps: [
        {
          if: flag("ch05_met"),
          then: [{ goto: "aldana_intro" }],
          else: [
            "Señor Aldana, a kontinens leghíresebb Verne-gyűjtője, whiskyt tölt, és nevet.",
            { say: "A magyar első kiadás?", who: "aldana" },
            { say: "Harminc éve vadászom rá.", who: "aldana" },
            { say: "De elkéstem, nyomozó.", who: "aldana" },
            { say: "Ahogy maga is.", who: "aldana" },
            { say: "Honnan veszi, hogy elkéstem?", who: "detective" },
            { say: "Onnan, hogy itt ül, és nem a könyv mellett.", who: "aldana" },
            { flag: "ch05_met" },
            { goto: "aldana_intro" },
          ],
        },
      ],
    },
    {
      id: "ch05.map",
      set: "villa",
      at: "map",
      label: "A térkép a kandalló fölött",
      steps: [
        "A kandalló fölött régi térkép. Piros fonál fut rajta Londontól Londonig, rézfejű szögek jelölik a megállókat.",
        "London, Szuez, Bombay, Kalkutta, Hongkong, Jokohama, San Francisco, New York, Liverpool.",
        "Minden szög mellett apró, hegyes ceruzajegyzet. A gyűjtő a saját emlékezetében sem bízik.",
        "Szuez: „egy detektív – Fix”. India: „a vasút vége: elefánt; a máglya”. Hongkong: „ópium”.",
        "Jokohama: „cirkusz”. Amerika: „indiánok”. Az Atlanti-óceán fölött: „elfogy a szén”. Liverpool: „kézbilincs”.",
        {
          if: flag("ch05_map"),
          then: [],
          else: [
            "A nyomozó mindezt bemásolja a noteszébe. Régi szokás: amit leírt, azt nem kell még egyszer megkérdeznie.",
          ],
        },
        { flag: "ch05_map" },
        { ev: "ch05_route" },
      ],
    },
    {
      id: "ch05.book",
      set: "villa",
      at: "lectern",
      label: "A nyitott kötet",
      steps: [
        "A pulpituson nyitott kötet: Verne, „Le tour du monde en quatre-vingts jours”, francia kiadás.",
        "A margón Aldana német ceruzajegyzetei. Németül a nyomozó is elboldogul.",
        "Az utolsó fejezet mellett: „Aki kelet felé megy, a nap elé siet. Fokonként négy perc. A teljes körön egy nap.”",
        "Néhány lappal előbb: „Fix Liverpoolban elfogja. A valódi tolvaj akkor már három napja rács mögött ült. Szegény Fix.”",
        "A „Szegény Fix” kétszer alá van húzva.",
        { flag: "ch05_book" },
        { ev: "ch05_day" },
      ],
    },
    {
      id: "ch05.shelves",
      set: "villa",
      at: "shelves",
      label: "A Verne-polc",
      steps: [
        "Verne-kiadások, gerinccel kifelé: francia, angol, német, orosz, japán. Harmincegy nyelv.",
        "A sor végén egy hely üresen áll, rajta kis réztábla: „MAGYAR – 1875”.",
        "Ugyanannak a könyvnek két üres helye van a világon: egy Pécsett, egy Recoletában.",
        "Csakhogy a pécsi nem azért üres, mert valaki még nem találta meg.",
      ],
    },
    {
      id: "ch05.ladder",
      set: "villa",
      at: "ladder",
      label: "A könyvtári létra",
      steps: [
        "Gördülő létra, rézsínen. A felső fokon ott felejtett könyvjelző: egy pécsi antikvárium cédulája.",
        "„Jókai Antikvárium – Pécs, Ferencesek utcája.” A sarkában ceruzával egy évszám: 1994.",
        "A nyomozó meglöki a létrát. Hangtalanul gurul odébb. Ez most valamiért nem tetszik neki.",
      ],
    },
    {
      id: "ch05.desk",
      set: "villa",
      at: "desk",
      label: "A levelesdoboz",
      steps: [
        {
          if: flag("ch05_passed"),
          then: [
            "Aldana átint a másik szobából: olvashatja. A levelek évek szerint, zsineggel átkötve.",
            "Weisz kézírása. Apró, dőlt betűk: kiadások, árak, néha egy panasz. „Tibor megint eladná a fél boltot.”",
            "Az utolsó levél 2006 márciusában kelt.",
            "„Ha egyszer egy barátom bekopog hozzád, ne kérdezd, mit hoz. Adj neki széket és egy pohár vizet.”",
            "A nyomozó kétszer is elolvassa. Márciusban Weisz még senkitől sem félt. Vagy már igen?",
            { ev: "ch05_letter" },
          ],
          else: [
            "Az íróasztalon levelesdoboz. A házigazda engedélye nélkül illetlenség volna beleolvasni.",
            "Aldana a doboz fölött a nyomozóra néz. Egyelőre nem kínálja.",
          ],
        },
      ],
    },
    {
      id: "ch05.globe",
      set: "villa",
      at: "globe",
      label: "A földgömb",
      steps: [
        "A földgömbön apró gombostűk: minden város, ahol Aldana Verne-kötetet vett.",
        "Magyarországnál egy kis lyuk, de tű nincs benne. Egyszer beleszúrta, aztán kivette. Korán örült.",
      ],
    },
    {
      id: "ch05.vitrine",
      set: "villa",
      at: "vitrine",
      label: "Az üvegtárló",
      steps: [
        "Üveg alatt öt első kiadás, vörös bársonyon. Mindegyik mellett kártya: hol, mennyiért, kitől.",
        "A hatodik hely üres. A kártyáján egyetlen ár, ceruzával, aztán vastagon áthúzva.",
      ],
    },
    {
      id: "ch05.piano",
      set: "villa",
      at: "piano",
      label: "A pianínó",
      steps: [
        "Nyitott kotta, por nincs a billentyűkön. Itt játszik valaki, de ma nem volt kedve.",
        {
          if: flag("ch05_trade"),
          then: [
            { say: "Péntekenként Señor maga játszik. Mindig ugyanazon a három helyen hibázik.", who: "bartender" },
          ],
        },
      ],
    },
    {
      id: "ch05.fire",
      set: "villa",
      at: "fireplace",
      label: "A kandalló",
      steps: [
        {
          if: flag("ch05_passed"),
          then: [
            {
              if: { solved: "ch05_note" },
              then: ["A parázs. Ami visszaadható volt, azt már visszaadta."],
              else: [
                "A rostély mögött, ahová a láng nem ér el, apró, tépett papírdarabok. Az egyiken zöld tinta.",
                "A nyomozó előveszi a csipeszét, amit húsz éve hord magánál.",
                { puzzle: "ch05_note" },
                { ev: "green_ink" },
                "Az aláírás egy nagy K, a szárát ferde vonás keresztezi.",
                "Ezt a vonást Osman füzetében látta először, aztán a kairói vendégkönyvben.",
              ],
            },
          ],
          else: [
            "A kandallóban parázs, a rostély mögött megperzselt papírfoszlányok.",
            "Az ember nem kotorászik a vendéglátója tüzében. Még nem.",
          ],
        },
      ],
    },
    {
      id: "ch05.bartender_early",
      set: "villa",
      at: "bartender",
      label: "A mixer",
      when: { not: flag("ch05_passed") },
      steps: [
        "A mixer udvariasan biccent, és tovább törölgeti a poharat.",
        { say: "Előbb Señor, uram. Aztán én.", who: "bartender" },
      ],
    },
    {
      id: "ch05.bartender",
      set: "villa",
      at: "bartender",
      label: "A mixer",
      when: flag("ch05_passed"),
      steps: [
        {
          if: flag("ch05_bar"),
          then: [{ goto: "bar_menu" }],
          else: [
            "A mixer fehér ingben, feltűrt ujjal törölget. A szifon sziszeg egyet, mintha helyette válaszolna.",
            { say: "A vendégekről annyit mondok, amennyit a számla.", who: "bartender" },
            { flag: "ch05_bar" },
            { goto: "bar_menu" },
          ],
        },
      ],
    },
    {
      id: "ch05.matchjar",
      set: "villa",
      at: "matchjar",
      label: "A gyufás skatulyák",
      steps: [
        {
          if: flag("ch05_trade"),
          then: [
            "Negyvenegy ország gyufája egy befőttesüvegben. Aki iszik, az rágyújt; aki rágyújt, az itt felejti a skatulyát.",
          ],
          else: [
            "Befőttesüveg a pulton, tele gyufás skatulyákkal. A mixer rátenyerel a fedelére, és mosolyog.",
            "Nem most. Előbb beszélgetni kell vele.",
          ],
        },
      ],
    },
    {
      id: "ch05.photo",
      set: "villa",
      at: "photo",
      label: "A fénykép a bárpulton",
      steps: [
        {
          if: flag("ch05_passed"),
          then: [
            {
              if: { solved: "ch05_clock" },
              then: ["A fénykép. A tükörben Keller arca, fölötte a fordított óra: huszonkét óra húsz."],
              else: [
                { if: { solved: "ch05_photo" }, then: ["A tükörben a szemközti fal órája. Fordítva."], else: photo },
                { puzzle: "ch05_clock" },
                { ev: "ch05_late" },
                "Huszonkét óra húsz. A magas úr akkor még a pultnál állt.",
                { goto: "call_home" },
              ],
            },
          ],
          else: ["Ezüstkeretes fénykép a bárpulton. Előbb a házigazda, aztán a fényképei."],
        },
      ],
    },
    {
      id: "ch05.keller",
      set: "villa",
      at: "aldana_bar",
      label: "Aldana a pultnál",
      when: { all: [flag("ch05_passed"), { not: flag("ch05_truth") }] },
      steps: [
        {
          if: flag("ch05_keller"),
          then: [{ goto: "aldana_bar_menu" }],
          else: [
            { say: "Mártát keresem. Járt magánál?", who: "detective" },
            { say: "Járt. A kötetet nem láttam. Ma már tudom, hogy a táskájában volt.", who: "aldana" },
            { say: "Járt itt előttem egy ügynök — magas férfi, európai, Kellernek mondta magát.", who: "aldana" },
            { say: "Ő is a nőt kereste.", who: "aldana" },
            { say: "Kétszer keresztezte az utamat: egyszer itt, egyszer Isztambulban.", who: "aldana" },
            { say: "Maga Isztambulban is járt?", who: "detective" },
            { say: "Áprilisban, egy árverés miatt. A Fedett Bazárban láttam meg, a könyves sor végén.", who: "aldana" },
            {
              say: "Gyufával gyújtott rá, a skatulyán három fehér galamb. Az ilyet megjegyzi az ember.",
              who: "aldana",
            },
            { say: "Mindig egy lépéssel a nő mögött.", who: "aldana" },
            { say: "Ahogy maga is.", who: "aldana" },
            { ev: "keller_agent" },
            "Tehát nem csak a rendőrség keresi Mártát.",
            "Cherchez la femme — de már ketten keresik.",
            { flag: "ch05_keller" },
            { goto: "aldana_bar_menu" },
          ],
        },
      ],
    },
    {
      id: "ch05.aldana_after",
      set: "villa",
      at: "aldana_bar",
      label: "Aldana a pultnál",
      when: flag("ch05_truth"),
      steps: [
        "Aldana a whiskyt nézi, de nem iszik belőle.",
        { say: "Matsukaze, Sibuja mögött. Menjen, amíg nem késő.", who: "aldana" },
      ],
    },
    {
      id: "ch05.exit",
      set: "villa",
      at: "exit",
      label: "A vaskapu",
      steps: [
        {
          if: flag("ch05_truth"),
          then: [
            leaveHouse("evening"),
            {
              if: flag("ch05_out"),
              then: [],
              else: ["Odakint közben esett egy keveset, aztán meggyújtották a lámpákat.", { flag: "ch05_out" }],
            },
          ],
          else: [
            "A kapu nyitva. De a könyvtárban és a bárpultnál még maradtak megválaszolatlan kérdések.",
            {
              choice: [
                { label: "Kimegyek egy percre a térre.", steps: [leaveHouse("")] },
                { label: "Még maradok.", steps: [] },
              ],
            },
          ],
        },
      ],
    },
  ],
  actors: [
    { who: "aldana", set: "villa", at: "aldana_lib", when: { not: flag("ch05_passed") } },
    { who: "aldana", set: "villa", at: "aldana_bar", pose: "lean", when: flag("ch05_passed") },
    { who: "bartender", set: "villa", at: "bartender" },
    { who: "neighbor", set: "buenos_street", at: "kiosk" },
    { who: "juror", set: "buenos_street", at: "florist" },
    { who: "caretaker", set: "buenos_street", at: "taxi" },
  ],
  scripts: {
    aldana_intro: [
      {
        choice: [
          {
            label: "A nőről jöttem kérdezni.",
            once: true,
            steps: [
              { say: "Nem. Aki a hölgyről akar beszélni velem, előbb Vernéről beszél velem.", who: "aldana" },
              {
                say: "Különben csak egy újabb úr, aki a könyv árát kérdezi, és a hölgyet is hozzászámolja.",
                who: "aldana",
              },
              { goto: "aldana_intro" },
            ],
          },
          {
            label: "Miért éppen Verne?",
            once: true,
            steps: [
              {
                say: "Nyolcéves voltam. Kanyaró. Sötét szoba, anyám az ágy szélén, félhangosan olvasott.",
                who: "aldana",
              },
              {
                say: "Mire a lázam lement, Passepartout Jokohamában volt. Én meg halálosan megsértődtem.",
                who: "aldana",
              },
              { say: "Nélkülem ment tovább. Azóta utána utazom. Harmincegy nyelven. Egy hiányzik.", who: "aldana" },
              { goto: "aldana_intro" },
            ],
          },
          {
            label: "Ismerte Weisz Gábort?",
            once: true,
            steps: [
              { say: "Tizenkét éve jártam Pécsett. Kis tér a sarkon, a bolt ajtaja fölött csengő.", who: "aldana" },
              {
                say: "Kértem, mutasson meg valamit a legfelső polcról. Nyúltam a létráért, ő már fönn volt.",
                who: "aldana",
              },
              { say: "Azt mondta: a könyvet mindig a kereskedő adja le. A vevő sosem mászik fel.", who: "aldana" },
              {
                say: "Ötvenkét éves volt akkor. Az ilyen ember hatvannégy évesen sem szokik le semmiről.",
                who: "aldana",
              },
              { goto: "aldana_intro" },
            ],
          },
          {
            label: "Mit ér az a magyar kötet?",
            once: true,
            steps: [
              {
                say: "Pénzben? Annyit, amennyit egy bolond hajlandó adni érte. Én vagyok az egyik bolond.",
                who: "aldana",
              },
              {
                say: "Franklin-Társulat, Budapest, 1875. Szász Károly fordította. Ezt álmomból felkeltve is tudom.",
                who: "aldana",
              },
              {
                say: "Háromszor írtam Gábornak, hogy adja el. Háromszor felelte: majd ha meghaltam, kérdezze a boltot.",
                who: "aldana",
              },
              { say: "Akkor sem volt vicces. Most még kevésbé.", who: "aldana" },
              { goto: "aldana_intro" },
            ],
          },
          {
            label: "Rendben. Vizsgáztasson.",
            steps: [
              {
                if: read,
                then: [{ goto: "exam" }],
                else: [
                  { say: "Még nem. Nem ismerek rosszabbat annál, aki a borítóról felel.", who: "aldana" },
                  {
                    say: "A kandalló fölött Fogg útja, a pulpituson a nyitott kötet. A könyvtár a magáé.",
                    who: "aldana",
                  },
                  { say: "Ha elolvasta, amit a margóra írtam, jöjjön vissza. Utána kérdezek.", who: "aldana" },
                ],
              },
            ],
          },
          { label: "Előbb körülnézek.", steps: [] },
        ],
      },
    ],
    exam: [
      {
        say: "Jó. Fix a regényben végig Fogg nyomában liheg. Lássuk, maga sorba tudja-e rakni a hölgyét és az árnyékát.",
        who: "aldana",
      },
      { say: "Nyolc kártya. Aki jól rakja ki, az látja, ki ment elöl, és ki loholt utána.", who: "aldana" },
      { puzzle: "ch05_route" },
      "Aldana sokáig nézi a két utat, aztán elégedetten megemeli a poharát.",
      { say: "Nem rossz. Most a nehezebbik.", who: "aldana" },
      {
        say: "Fogg Londonba ér, és azt hiszi, pár perccel lekéste a határidőt. Hogyhogy mégsem késte le?",
        who: "aldana",
      },
      { puzzle: "ch05_day" },
      {
        say: "Úgy van. Aki keletre megy, a nap elé siet. A naptár pedig nem várja meg, hogy észrevegye.",
        who: "aldana",
      },
      { say: "Vagyis a dátum attól függ, honnan nézzük.", who: "detective" },
      { say: "A dátum attól függ, ki számolja. Ezt egy nyomozónak tudnia kell.", who: "aldana" },
      "Aldana tölt még egy ujjnyit. A nyomozó nem kér.",
      { say: "És tudja, ki a nyomozó abban a regényben? Fix felügyelő.", who: "aldana" },
      { say: "Végigüldözi Foggot a világon, mindig egy lépéssel mögötte. Liverpoolban végre elfogja.", who: "aldana" },
      { say: "És akkor mi derül ki?", who: "aldana" },
      { say: "Hogy az igazi tolvajt három nappal korábban elfogták.", who: "detective" },
      { say: "Látja. Maga tényleg olvasott.", who: "aldana" },
      "Aldana nevet. A nyomozó most nem.",
      { flag: "ch05_passed" },
      { sfx: "success" },
      { say: "Jöjjön a bárpulthoz. Ott könnyebben megy az őszinteség.", who: "aldana" },
    ],
    bar_menu: [
      {
        choice: [
          {
            label: "Mit ivott a magas úr?",
            once: true,
            steps: [
              { say: "Whiskyt, jég nélkül. Bal kézben a pohár, jobb kézben a gyufa.", who: "bartender" },
              { say: "Gyufa, nem öngyújtó. Ilyet ma már csak az öregek és a vidékiek csinálnak.", who: "bartender" },
              { goto: "bar_menu" },
            ],
          },
          {
            label: "Kik voltak itt a júniusi estén?",
            once: true,
            steps: [
              {
                say: "Egy közjegyző, a felesége, két özvegy könyvbarát, egy fogorvos. A magas úr és én.",
                who: "bartender",
              },
              { say: "Hat vendég. Señor azt mondja, nyolc. Ő a poharakat is beleszámolja.", who: "bartender" },
              { goto: "bar_menu" },
            ],
          },
          {
            label: "Milyen ember Señor?",
            once: true,
            steps: [
              {
                say: "Huszonkét éve szolgálom ki. Egyszer láttam sírni: beázott a tető, és eláztatott egy kötetet.",
                who: "bartender",
              },
              { say: "Egyébként jó ember. A könyvek közelében kicsit kevésbé.", who: "bartender" },
              { say: "Június óta nem rendez estét. De ezt nem tőlem tudja.", who: "bartender" },
              { goto: "bar_menu" },
            ],
          },
          {
            label: "A magyar hölgyről kérdezek.",
            if: { not: flag("ch05_trade") },
            steps: [
              { say: "Nem emlékszem magyar hölgyekre.", who: "bartender" },
              "A pohár nem áll meg a kezében. Csak a tekintete.",
              { say: "Maga magyar, ugye? Akkor kérdeznék valamit én is.", who: "bartender" },
              { goto: "grandmother" },
            ],
          },
          {
            label: "Mutasson egy gyufásdobozt.",
            if: flag("ch05_trade"),
            once: true,
            steps: [
              { say: "Gyűjtöm őket. Amit a vendég a pulton hagy, az az enyém.", who: "bartender" },
              "A befőttesüvegből lapos skatulyát emel ki: három fehér galamb, alatta a felirat leázott.",
              { say: "Ezt a magas úr hagyta itt a júniusi estén.", who: "bartender" },
              { say: "Három galamb.", who: "detective" },
              { ev: "ch05_matches" },
              "A nyomozó borítékba teszi, átvételi elismervényt ír, és aláíratja a mixerrel.",
              "Valahol a világon van egy hely, ahol ezt a három galambot osztogatják.",
              { goto: "bar_menu" },
            ],
          },
          {
            label: "Üzent valamit a magas úr?",
            if: flag("ch05_trade"),
            once: true,
            steps: [
              {
                say: "Indulás előtt a pultnál írt pár sort Señornak. Zöld tintával, nagy töltőtollal.",
                who: "bartender",
              },
              { say: "Señor elolvasta, darabokra tépte, és a könyvtárban a tűzre dobta.", who: "bartender" },
              { say: "A hamu nem eszik meg mindent, uram.", who: "bartender" },
              { flag: "ch05_hint_note" },
              { goto: "bar_menu" },
            ],
          },
          { label: "Köszönöm, ennyi.", steps: [] },
        ],
      },
    ],
    grandmother: [
      {
        say: "A nagyanyám magyar volt. Esténként azt mondta nekem: csilagom. Sosem tudtam meg, mit jelent.",
        who: "bartender",
      },
      {
        choice: [
          {
            label: "„Kincsem.”",
            once: true,
            steps: [
              { say: "Azt is mondta, de ritkábban. Ebben benne volt az ég. Ezt biztosan tudom.", who: "bartender" },
              { goto: "grandmother" },
            ],
          },
          {
            label: "„Csillagom.”",
            steps: [
              { say: "Csillagom. Csillag, ami az égen van. És az is, akit az ember nagyon szeret.", who: "detective" },
              "A mixer leteszi a poharat. Sokáig a pult erezetét nézi.",
              { say: "Negyven évig nem tudtam, hogy ezt mondta nekem.", who: "bartender" },
              { say: "Jó. A hölgy vizet kért, és nem itta meg.", who: "bartender" },
              { say: "A szalvétára felírt egy tokiói címet. Aztán sokáig ült, egyenes háttal.", who: "bartender" },
              { say: "A csuklójával törölte a szemét, hogy el ne maszatolja a betűket.", who: "bartender" },
              { flag: "ch05_trade" },
              { ev: "ch05_bartender" },
              { goto: "bar_menu" },
            ],
          },
          { label: "Gondolkodom rajta.", steps: [] },
        ],
      },
    ],
    aldana_bar_menu: [
      {
        choice: [
          {
            label: "Mit akart Keller?",
            once: true,
            steps: [
              { say: "Ajánlatot tett. Akkora számot mondott, amilyet ember csak más pénzéből mond.", who: "aldana" },
              { say: "Kinevettem. Nem volt mit eladnom neki.", who: "aldana" },
              { goto: "aldana_bar_menu" },
            ],
          },
          {
            label: "Meddig tartott a júniusi este?",
            once: true,
            steps: [
              { say: "Tíz órakor bezártam a bárt, és mindenki hazament. Ő is.", who: "aldana" },
              { goto: "aldana_bar_menu" },
            ],
          },
          {
            label: "Mit kérdezett a hölgy?",
            once: true,
            steps: [
              {
                say: "A kötésről. Mivel tisztítsa a régi bőrt, mit tegyen a nedvesség ellen. Semmi egyébről.",
                who: "aldana",
              },
              { goto: "aldana_bar_menu" },
            ],
          },
          {
            label: "Mondott Kellernek a nőről?",
            once: true,
            steps: [
              { say: "Neki? Semmit. Gyűjtő ember nem adja ki egy hölgy dolgait.", who: "aldana" },
              { goto: "aldana_bar_menu" },
            ],
          },
          {
            label: "Ismeri a tokiói vevőt?",
            once: true,
            steps: [
              {
                say: "Ito urat? Levélből. Két kötetet halászott el előlem, és mindkétszer szép kézírású levélben kért elnézést.",
                who: "aldana",
              },
              { say: "Becsületes ember. Aki a megbízásából utazik, azért nem mernék jótállni.", who: "aldana" },
              { goto: "aldana_bar_menu" },
            ],
          },
          {
            label: "Sajnálja Fixet. Miért?",
            once: true,
            steps: [
              { say: "Mert jó rendőr volt. Nem lusta, nem megvesztegethető, nem ostoba.", who: "aldana" },
              {
                say: "Megvolt a személyleírás, megvolt az ember, aki ráillik. Onnantól mindent ahhoz mért.",
                who: "aldana",
              },
              {
                say: "Minél jobban dolgozott, annál messzebb került a tolvajtól. Ez a legdrágább tévedés.",
                who: "aldana",
              },
              "A nyomozónak eszébe jut egy pécsi ember, aki hazudott az estéjéről, és akire minden olyan szépen ráillik.",
              { say: "Maga elhallgatott.", who: "aldana" },
              { say: "Szomjas vagyok.", who: "detective" },
              { goto: "aldana_bar_menu" },
            ],
          },
          {
            label: "Kié lenne a kötet, ha előkerül?",
            once: true,
            steps: [
              {
                say: "Ha Gábor eladta, a vevőé. Ha nem, az örökösöké. Ha elajándékozta, azé, akinek a kezébe adta.",
                who: "aldana",
              },
              { say: "És ha ellopták?", who: "detective" },
              { say: "Aki könyvet lop, az nem azt kérdezi, hogyan óvja a kötést a nedvességtől.", who: "aldana" },
              { say: "Ezt nem jegyzőkönyvbe mondom. Azt maga úgyis egy rendőr eszével írja.", who: "aldana" },
              { goto: "aldana_bar_menu" },
            ],
          },
          {
            label: "Szembesítem a tényekkel.",
            if: armed,
            steps: [{ puzzle: "ch05_aldana" }, { goto: "confession" }],
          },
          { label: "Még gondolkodom.", steps: [] },
        ],
      },
    ],
    confession: [
      { say: "Elég. Elég volt, nyomozó.", who: "aldana" },
      "Leteszi a poharat. A keze most először nem biztos.",
      { say: "Két nappal a júniusi este előtt járt itt a hölgy. Ott ült, azon a széken.", who: "aldana" },
      { say: "A körme alatt enyv volt. Könyvkötőkéz. Az ilyet megismeri az ember.", who: "aldana" },
      { say: "Kairóból keresett, de én még Európában voltam. Megvárt. Hetekig, egy olcsó panzióban.", who: "aldana" },
      {
        say: "A régi kötésekről kérdezett. Aztán, gondoltam, illik: részvétemet fejeztem ki Gábor miatt.",
        who: "aldana",
      },
      { say: "Egy gyűjtői körlevélben olvastam: meghalt, az üzlettársát letartóztatták.", who: "aldana" },
      { say: "Azt hittem, tudja.", who: "aldana" },
      "Aldana a sarokban álló üres székre néz.",
      { say: "Nem tudta.", who: "aldana" },
      {
        say: "Nem sírt hangosan. Letette a poharat, óvatosan, mint egy lapot, amit nem szabad meggyűrni.",
        who: "aldana",
      },
      {
        say: "Egy óra múlva megkérdezte: a tokiói vevő becsületes ember-e. A címet a szalvétára írta fel.",
        who: "aldana",
      },
      {
        say: "Azt mondtam: az. A közvetítőiben ne bízzon. Ha félti a kötetet, tegye trezorba, és maga menjen hozzá.",
        who: "aldana",
      },
      { say: "És adtam neki még egy címet. Egy régi barátnőm teaháza Sibuja mögött: Matsukaze.", who: "aldana" },
      { say: "Így hívják a forró kanna énekét. Szél a fenyők között.", who: "aldana" },
      { say: "Aztán ezt a címet Kellernek is megadta.", who: "detective" },
      "Aldana sokáig hallgat. Odakint egy autó lassan elgurul a kapu előtt.",
      { say: "Azt ígérte, ha megszerzi a kötetet, az első ajánlat az enyém.", who: "aldana" },
      { say: "Harminc évig vadásztam. Egy este alatt adtam el.", who: "aldana" },
      { say: "Nem a könyvet. Őt.", who: "aldana" },
      { flag: "ch05_truth" },
      { ev: "ch05_teahouse" },
      { say: "Menjen utána, de ne vezessen senkit a nyomára.", who: "aldana" },
      { say: "És ha látja, ne beszéljen neki rólam. Nem érdemlem meg.", who: "aldana" },
      "A házigazda a gramofon felé nyúl, aztán mégsem teszi rá a tűt.",
      { say: "Még valami. Ha a kötet egyszer hazakerül, megengedik, hogy egy öregember megnézze?", who: "aldana" },
      {
        choice: [
          {
            label: "Megnézheti. A létrát én tartom.",
            steps: [
              { say: "Megnézheti. A létrát én tartom.", who: "detective" },
              { say: "Nem. A létrán a kereskedő megy föl. Így illik.", who: "aldana" },
              "Aztán eszébe jut, hogy a boltnak nincs már kereskedője, és sokáig nem néz fel.",
            ],
          },
          {
            label: "Ezt nem én döntöm el.",
            steps: [
              { say: "Ezt nem én döntöm el.", who: "detective" },
              {
                say: "Nem. Azt hiszem, a hölgy dönti el. Azt tőle kellene kérnem. Nem fogom.",
                who: "aldana",
              },
            ],
          },
        ],
      },
      "Cherchez la femme, mondta az öreg. Aldana nem kereste a nőt. Ő csak megmondta, hol találják.",
    ],
    call_home: [
      "A nyomozó a ház telefonjáról Pécset hívja. Otthon ilyenkor már rég alszik a város.",
      { sfx: "phone" },
      { say: "Mi van, fiam? Itt éjszaka van. Remélem, maga talált meg valakit, és nem fordítva.", who: "chief" },
      { say: "A temetés fotója, hátsó sor. Magas férfi, fehér tinccsel a bal halántékán.", who: "detective" },
      "Papír zizeg. Gyufa sercen. Sokáig csak a vonal zúg.",
      { say: "Megvan. Én küldtem ki a fényképészt, és a hátsó sort nem néztem meg.", who: "chief" },
      { say: "Az elsőt néztem. Ki sír, ki nem. A hátsó sorban a kíváncsiak állnak, gondoltam.", who: "chief" },
      { say: "Ez a kíváncsi júniusban Argentínában koccintott.", who: "detective" },
      {
        say: "Akkor jegyezze fel, de ne szeressen bele. Attól, hogy valaki ott volt egy temetésen, még nem ölt embert.",
        who: "chief",
      },
      { say: "Attól sem, hogy hazudott az estéjéről.", who: "detective" },
      { say: "Ne okoskodjon éjszaka. Aludjon.", who: "chief" },
      "A kagyló koppan. Az öreg nem mondta, hogy nincs igaza.",
    ],
    leave: [
      "A mixer siet utána a kapuból: Magyarországról keresik, telefonon.",
      { sfx: "phone" },
      { say: "Fiam, itthon a társ ül, a vád meg kerek. Mit keres maga még a világ másik felén?", who: "chief" },
      { say: "A könyvet.", who: "detective" },
      { say: "Akkor keresse a nőt. És igyekezzen: aki egy lépéssel mögötte jár, az hamar utoléri.", who: "chief" },
      { say: "Akkor nekem kettőt kell lépnem.", who: "detective" },
      { stamp: "B. AIRES" },
      "Az utolsó cím: Tokió.",
      { end: true },
    ],
  },
  evidence: {
    keller_agent: {
      name: "Keller, az „ügynök”",
      text: "Buenos Aires: egy Keller nevű ügynök is a kötetet hajszolja. Magas, európai. Aldana Isztambulban is látta.",
    },
    funeral_photo: {
      name: "Két fénykép",
      text: "A bárbeli kép tükrében látható magas férfi Weisz május 5-i temetésén is ott állt, a hátsó sorban: fehér tincs a bal halántékán.",
    },
    green_ink: {
      name: "Zöld tintás levél",
      text: "„Señor Aldana, köszönöm a tokiói címet…” Zöld töltőtolltinta, aláírásnak nagy K, ferde vonással a szárán.",
    },
    ch05_route: {
      name: "Fogg útja (Aldana térképe)",
      text: "London – Szuez (Fix) – India: elefánt, máglya – Hongkong: ópium – Jokohama: cirkusz – Amerika: indiánok – Atlanti-óceán: elfogy a szén – Liverpool: kézbilincs.",
    },
    ch05_day: {
      name: "A kötet margója",
      text: "„Aki kelet felé megy, a nap elé siet: fokonként négy perc, a teljes körön egy nap.” Liverpoolnál: „A valódi tolvaj akkor már három napja rács mögött ült.”",
    },
    ch05_bartender: {
      name: "A mixer emlékezete",
      text: "A magyar hölgy vizet kért, és nem itta meg. Egy tokiói címet írt a szalvétára, és sírt.",
    },
    ch05_matches: {
      name: "Három galambos skatulya",
      text: "A magas úr hagyta Aldana bárpultján: három fehér galamb, a felirat leázott. Isztambulban is ilyen volt nála.",
    },
    ch05_late: {
      name: "A tükörbeli óra",
      text: "A júniusi estén 22:20-kor a magas férfi még Aldana bárpultjánál állt.",
    },
    ch05_teahouse: {
      name: "Matsukaze teaház",
      text: "Aldana egy barátnőjének teaháza Sibuja mögött. Ide küldte Mártát – és ezt a címet Keller is megkapta.",
    },
    ch05_watch: {
      name: "A figyelő a túloldalon",
      text: "Az újságárus: júniusban egy magas úr két este Aldana kapuját nézte, gyufával gyújtott rá. A virágárusnő: a hölgy kifelé jövet a csuklójával törölte a szemét.",
    },
    ch05_letter: {
      name: "Weisz márciusi levele",
      text: "„Ha egyszer egy barátom bekopog hozzád, ne kérdezd, mit hoz. Adj neki széket és egy pohár vizet.” (2006. március, Aldanának)",
    },
  },
  puzzles: {
    ch05_witness: {
      kind: "compare",
      title: "Két tanú a téren",
      intro: "A védő majd megkérdezi: látta, vagy csak gondolja? Jelöljön meg mindent, amit a tanú nem maga látott.",
      docs: [
        {
          title: "Az újságárus",
          style: "paper",
          lines: [
            { id: "k1", text: "Júniusban, este, a túloldalon állt." },
            { id: "k2", text: "Magasabb volt nálam egy fejjel." },
            { id: "k3", text: "Gyufát gyújtott, öngyújtót nem." },
            { id: "k4", text: "A hölgy férje volt, az biztos." },
            { id: "k5", text: "Újságot nem vett, a kaput nézte." },
            { id: "k6", text: "A hölgy észre sem vette." },
            { id: "k7", text: "Két este is ott állt, zárásig." },
            { id: "k8", text: "A kabátja alatt biztosan fegyver volt." },
          ],
        },
        {
          title: "A virágárusnő",
          style: "paper",
          lines: [
            { id: "v1", text: "Hetekig ült a padon, ölében a táskával." },
            { id: "v2", text: "A táskában pénz volt, azért szorította." },
            { id: "v3", text: "A zsalus ház ablakait figyelte." },
            { id: "v4", text: "Egy délután bement a kapun." },
            { id: "v5", text: "Kifelé a csuklójával törölte a szemét." },
            { id: "v6", text: "A szerelme halt meg, attól sírt." },
            { id: "v7", text: "Vett egy fehér szegfűt." },
            { id: "v8", text: "A kapus szerint rég elutazott." },
          ],
        },
      ],
      wrong: ["k4", "k6", "k8", "v2", "v6", "v8"],
      fail: "„Fiam, a tanú arról beszélhet, amit maga látott. A többit hagyja meg az ügyésznek.”",
      hints: [
        "„Kétféle mondat van egy vallomásban, fiam: amit a tanú látott, és amit hozzágondolt.”",
        "„Senki nem lát a táskába, a kabát alá, se a más fejébe. És amit a kapus mondott, azt a kapus mondja.”",
        "„Húzza ki a férjet, a fegyvert, a pénzt, a szerelmet, a kapus hírét, és hogy a nő nem vette észre.”",
      ],
      solution:
        "Férj, fegyver, pénz, szerelem: találgatás. Hogy a nő nem vette észre, azt senki sem láthatta. A kapus híre másodkézből való. Marad: egy magas úr két este a kaput nézte, és a nő a szemét törölte.",
    },
    ch05_route: {
      kind: "order",
      title: "A hölgy és az árnyéka",
      intro:
        "Nyolc kártya két útról: a magyar hölgyéről és a magas úréról. Rakja időrendbe; a napokat az aktából szedje össze.",
      items: [
        "A hölgy beutazó pecsétet kap Isztambulban",
        "Pécsről fax indul Kairóba: „Vidd el.”",
        "Osman nyugtát ír a hölgynek egy Verne-kötetről",
        "A hölgy a Windsor lépcsőjén olvassa a faxot",
        "A magas úr zöld tintával ír Osman füzetébe",
        "A hölgy a kairói szállóból Buenos Airest hívja",
        "A hölgy hajnalban kiköltözik a Windsorból",
        "A magas úr megkapja a kiürült 21-es kulcsát",
      ],
      fail: "Aldana megcsóválja a fejét. „Nem, nyomozó. A hölgy minden lépése mellé oda van írva a dátum. A maga aktájában.”",
      hints: [
        "„Fiam, ne a történetet mesélje, a napokat keresse ki. Az aktában mindegyik kártyához van papír.”",
        "„Péntek: pecsét, aztán fax. Szombat: nyugta. A lépcső a hívás előtti éjszaka. A zöld tinta hétfő, napközben.”",
        "„Pecsét, fax, nyugta, lépcső, zöld tinta, hívás, kiköltözés, 21-es kulcs. A magas úr mindig egy lépéssel hátrébb.”",
      ],
      solution:
        "Pecsét, fax, nyugta, lépcső, zöld tinta, hívás, kiköltözés, 21-es kulcs. A magas úr mindkét városban akkor ért oda, amikor a nő már elment. Nem együtt utaztak: a nyomában járt.",
    },
    ch05_day: {
      kind: "quiz",
      title: "Az utolsó nap",
      intro: "Aldana kérdez. A válasz a nyitott kötet margóján állt.",
      question: "Fogg azt hiszi, pár perccel lekéste a határidőt. Hogyhogy mégsem késte le?",
      options: [
        {
          text: "A Reform Klub órája késett, ezért a határidő kitolódott",
          fail: "„Egy londoni klubban az óra nem késik, nyomozó. A klub abból él.”",
        },
        {
          text: "Fix visszaállította a naptárát, hogy jóvátegye a tévedését",
          fail: "„Fix sok mindent elrontott, de a naptárhoz nem nyúlt.”",
        },
        { text: "Kelet felé haladva nyert egy napot: egy nappal korábban van, mint hitte", correct: true },
        {
          text: "A fogadás szabályai szerint a vasárnap nem számított",
          fail: "„Akkor minden szélhámos vasárnap utazna.”",
        },
      ],
      hints: [
        "„Gondoljon a napra, fiam. Aki elébe megy, az hamarabb kel.”",
        "„Fokonként négy perc, háromszázhatvan fok. Szorozza össze.”",
        "„Keletnek ment, és nyert egy napot. Azt hitte, vasárnap van, pedig még csak szombat volt.”",
      ],
      solution:
        "Kelet felé haladva a nap elé siet az ember: minden foknyi útért négy percet nyer, a teljes körön egy egész napot. Fogg azt hitte, vasárnap van, pedig még csak szombat volt.",
    },
    ch05_photo: {
      kind: "search",
      title: "Két fénykép",
      intro:
        "Balra a pécsi temetés, jobbra Aldana júniusi estje. Jelölje meg a temetés hátsó sorában azt, akit a bárban is megtalál, aztán ott a tükörképét, és ami a pulton ismerős.",
      width: PHOTO_W,
      height: PHOTO_H,
      paint: paintPhotos,
      targets: photoTargets(),
      hints: [
        "„Arcot nehéz megjegyezni, fiam. Keressen ismertetőjegyet: hajat, sálat, tartást. És ne feledje, a tükör megfordít.”",
        "„A temetésen leghátul áll egy, a többinél egy fejjel magasabb, fehér tinccsel. A pulton meg három fehér pötty.”",
        "„Bal kép: a leghátsó magas alak a fehér tinccsel. Jobb kép: ugyanez a tükörben, és a gyufásskatulya a pulton.”",
      ],
      solution:
        "A temetés hátsó sorában a fehér tincses magas férfi; a bárban ugyanő a tükörben, fordított tinccsel; a pulton a három galambos skatulya. Egy arc két világrészben, ugyanazzal a gyufával.",
    },
    ch05_clock: {
      kind: "clock",
      title: "A tükörbeli óra",
      intro: "A kép este készült. A tükörben a szemközti fal órája látszik, fordítva.",
      question: "A tükörben az óra 1:40-et mutat. Hány óra volt valójában? (24 órás formában)",
      answer: "22:20",
      start: "01:40",
      fail: "„Este volt, fiam, és tükörben nézi.”",
      hints: [
        "„Tartsa a saját óráját tükör elé, fiam. Hová kerül a hármas?”",
        "„A tükörképet tizenkét órából kell kivonni. És ne feledje: este van.”",
        "„Tizenkettőből egy óra negyven perc: tíz óra húsz. Este, tehát huszonkettő húsz.”",
      ],
      solution:
        "22:20. A tükör fordít: a látott időt tizenkét órából kell kivonni, 12:00 mínusz 1:40 az 10:20, és este volt. A magas férfi tíz után még a pultnál állt.",
    },
    ch05_note: {
      kind: "assemble",
      title: "Zöld tintás foszlányok",
      intro: "A kandalló hamujából kimentett darabok. Illessze össze a levelet.",
      style: "paper",
      rows: [
        "Señor Aldana,",
        "köszönöm a tokiói címet.",
        "Ha a hölgy ott van, ahová küldte,",
        "a kötetre az első ajánlat a magáé.",
        "Szerdán este repülök; addig, ha magyarok kérdeznék, maga nem ismer engem.",
        "— K.",
      ],
      fail: "Így a foszlányok nem adnak ki levelet.",
      hints: [
        "„Levél elején megszólítás, a végén aláírás. A két szélét tegye le először.”",
        "„Előbb a köszönet, aztán a feltétel meg az ígéret. Az utazás a vége felé jön.”",
        "„Megszólítás, cím, »Ha a hölgy…«, ajánlat, szerda, magyarok, K.”",
      ],
      solution:
        "Megszólítás, köszönet a tokiói címért, az ígéret a kötetről, a szerdai repülő, a figyelmeztetés és a K. Aldana tehát megadta a címet, és most fél.",
    },
    ch05_aldana: {
      kind: "present",
      title: "Aldana három hazugsága",
      intro: "Aldana háromszor hazudik. Minden körben jelölje meg a hamis mondatot, és mutassa fel, ami megdönti.",
      speaker: "aldana",
      rounds: [
        {
          statements: [
            "Az a júniusi este semmiben sem különbözött a többitől.",
            "Tíz órakor bezártam a bárt, és mindenki hazament.",
            "A képet a mixerem készítette, az én gépemmel.",
          ],
          lie: 1,
          evidence: ["ch05_late"],
          broken: "Aldana a fénykép tükrébe néz. „Jó. Tíz után még ketten maradtunk itt.”",
          fail: "„Ebben nincs mit cáfolnia, nyomozó.”",
        },
        {
          statements: [
            "A hölgy a kötésekről kérdezett.",
            "Semmi egyébről nem beszélt, és semmit nem írt fel.",
            "A nevét nem kérdeztem: tudtam, hogy nem mondaná meg.",
          ],
          lie: 1,
          evidence: ["ch05_bartender"],
          broken: "„A szalvéta… A fiú mindent lát, amit egy pohár fölött látni lehet.”",
          fail: "„Ezzel még nem cáfolt meg semmit, nyomozó.”",
        },
        {
          statements: [
            "Keller ajánlatot tett a kötetre, én kinevettem.",
            "Nem mondtam neki semmit arról, hová ment a hölgy.",
            "Azóta nem hallottam felőle.",
          ],
          lie: 1,
          evidence: ["green_ink"],
          broken: "Sokáig nézi a zöld betűket. „Köszönöm a tokiói címet. Még meg is köszönte.”",
          fail: "„Ezzel nem fog meg, nyomozó.”",
        },
      ],
      hints: [
        "„Ez az ember nem gyilkos, fiam, csak gyűjtő. De a gyűjtő is hazudik, ha szégyelli magát.”",
        "„Hazudott a zárásról, a szalvétáról és a hallgatásáról. Mindegyikre van papírja.”",
        "„Elsőre a tükörbeli órát, másodikra a mixer vallomását, harmadikra a zöld tintás levelet mutassa.”",
      ],
      solution:
        "Tíz órakor nem zárt: a tükörbeli óra 22:20-at mutat. A nő írt valamit: a mixer látta a szalvétát. És ő mondta meg Kellernek, hová ment: a zöld tintás levél meg is köszöni.",
    },
  },
  objectives: [
    { text: "Beszéljen Señor Aldanával. A háza a tér bal oldalán áll.", done: flag("ch05_met") },
    {
      text: "Olvasson utána: a térkép a kandalló fölött és a nyitott kötet a pulpituson.",
      when: flag("ch05_met"),
      done: read,
    },
    { text: "Álljon Aldana Verne-vizsgája elé.", when: read, done: flag("ch05_passed") },
    { text: "Kérdezze ki Aldanát a bárpultnál.", when: flag("ch05_passed"), done: flag("ch05_keller") },
    { text: "Beszéljen a mixerrel.", when: flag("ch05_passed"), done: flag("ch05_trade") },
    { text: "Vizsgálja meg a fényképet a bárpulton.", when: flag("ch05_passed"), done: { ev: "ch05_late" } },
    {
      text: "A mixer szerint a zöld tintás levél a könyvtár kandallójába került.",
      when: flag("ch05_hint_note"),
      done: { ev: "green_ink" },
    },
    {
      text: "Nézze meg a könyvtár kandallójának hamuját is.",
      when: { all: [flag("ch05_passed"), flag("ch05_trade"), { not: flag("ch05_hint_note") }] },
      done: { ev: "green_ink" },
    },
    {
      text: "Szembesítse Aldanát a három hazugságával.",
      when: { all: [armed, flag("ch05_keller")] },
      done: flag("ch05_truth"),
    },
    { text: "Kérdezze meg a téren az újságárust és a virágárusnőt.", when: flag("ch05_truth"), done: heard },
    { text: "Vesse össze a két vallomást a padon, a nagy fa alatt.", when: heard, done: weighed },
    {
      text: "Induljon tovább: a taxi a téren vár.",
      when: { all: [flag("ch05_truth"), weighed] },
      done: flag("ch05_done"),
    },
  ],
};
