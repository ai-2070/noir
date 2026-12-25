/**
 * ch08 — Another office. Pécs, February 2014. The detective is a defence lawyer
 * now; Baráth, eight years older, asks for him by name.
 *
 * Office (the draft motion) → prison visiting room (Baráth, the shop key) →
 * office (an old colleague, the file read again, the old chief on the phone).
 * Procedure: whoever investigated a case cannot defend in it (Be. 45. §), so a
 * young colleague signs as védő and he will be heard as a witness.
 */
import type { Chapter, Cond, Step } from "../core/types";

export const canonChanges = [
  {
    was: "Perújítási kérelem.",
    now: "Perújítási indítvány.",
    why: "A büntetőeljárásban a beadvány neve indítvány, nem kérelem.",
  },
  {
    was: "A papírral nem lehet többre menni — a tanúk emlékezete kopott, Keller azóta is körözés alatt, a bíróság papírt már eleget látott.",
    now: "A papírral nem lehet többre menni — a tanúk emlékezete kopott, Keller azóta sincs meg, a bíróság papírt már eleget látott.",
    why: "2006 óta Kellert senki nem körözte: az elfogatóparancs csak a perújítás végén születik meg.",
  },
];

const flag = (f: string): Cond => ({ flag: f });
const no = (f: string): Cond => ({ not: { flag: f } });
/** Between two beats of the story. */
const during = (from: string, until: string): Cond => ({ all: [flag(from), no(until)] });

/** The file, read again: the judgment first, then the four things that stick out. */
const reread: Step[] = [
  "Aztán a védő kinyitja a nyolcéves aktát, és odalapoz, ahova nyolc éve minden éjjel: a négy aprósághoz, ami nem illik a képbe.",
  { sfx: "page" },
  { card: { title: "Az akta újraolvasva" } },
  "Papíron a vád most is kerek.",
  "Veszekedés, hazugság, örökség.",
  "Elolvassa az ítélet indokolását, mondatról mondatra, mintha idegen írás volna. Pedig a fele az ő jelentése.",
  { puzzle: "ch08_judgment" },
  { ev: "ch08_gaps" },
  "A mellékletben a boncjegyzőkönyv: a halántékseb az alsó polc élébe illik. A halál percét az orvos sem tudja.",
  "A lámpa kapcsolóján elkent, azonosíthatatlan nyom, senkihez sem köthető, Baráthhoz sem. Akkor nem tartotta érdekesnek.",
  "Három mondat alatt nincs semmi. Ugyanez a három tartotta össze a történetet, amit ő vitt be az ügyészségre.",
  "De a négy részlet nyolc év után is kiáll a sorból:",
  "Márta már a gyilkosság előtt elutazott.",
  "Weisz pénteken maga küldte el a kötetet.",
  "Keller ott volt a temetésen.",
  "Keller Pécsett aludt aznap éjjel.",
  "A négy papír benne van az aktában. A bíróság 2006-ban félretette őket: hitelesítetlen külföldi iratok, mondta.",
  "Kelemen doktornő mellé húz egy széket. „Akkor ne azt mondjuk, hogy megvannak. Azt mondjuk meg, mivel lesznek hitelesek.”",
  { puzzle: "ch08_anomalies" },
  "A védő hátradől. Négy új bizonyíték, négy hosszú levelezés. És egyik sem mondja meg, ki állt Weisz mögött a boltban.",
  "A papír nyolc éve ugyanazt mondja.",
  "A papírral nem lehet többre menni — a tanúk emlékezete kopott, Keller azóta sincs meg, a bíróság papírt már eleget látott.",
  "Éjfél. A lámpa alatt a telefon. Egy embert ismer, akit ilyenkor is fel lehet hívni.",
  { flag: "ch08_reread" },
];

export const ch08: Chapter = {
  id: "ch08",
  title: "A másik oldal",
  dateline: "Pécs, 2014 — egy másik iroda",
  set: "office",
  player: "defender",

  intro: [
    "Az ajtón már más tábla áll: ÜGYVÉDI IRODA — VÉDELEM BÜNTETŐÜGYEKBEN.",
    "A nyomozóból védő lett.",
    "Furcsa pálya, mondják a régi kollégák.",
    "Ő csak annyit szokott felelni: ugyanaz a munka, a másik oldaláról nézve.",
    "Nyolc év. A haja deres, a világos ballonkabát helyett sötét felöltőben jár, a kalapot a fogason hagyta.",
    "Az asztalon új akta.",
    "Perújítási indítvány.",
    "Egyelőre csak a váza. Kelemen Nóra írta, az iroda fiatal ügyvédje: három oldal, és a harmadiknak a fele üres.",
    "A borítóján ismerős név: BARÁTH TIBOR, nyolcadik éve büntetésben, végig ártatlanságát hangoztatva.",
  ],

  hotspots: [
    // ------------------------------------------------------------ the morning
    {
      id: "ch08.draft",
      set: "office",
      at: "file",
      label: "A beadvány váza",
      when: no("ch08_left"),
      steps: [
        { sfx: "paper" },
        "Tiszta, pontos mondatok. A tényállás, az ítélet száma, az elítélt adatai. Aztán egy cím: „Új bizonyítékok”.",
        "Alatta semmi.",
        "A margón ceruzával, Kelemen apró betűivel: „408. §: olyan új bizonyíték kell, amely valószínűvé teszi a felmentést.”",
        "Alatta: „A tény lehet régi. A bizonyítéknak kell újnak lennie.”",
        "És még lejjebb, kétszer aláhúzva: „Az ügyészségen adjuk be, nem a bíróságon!”",
        { flag: "ch08_draft" },
      ],
    },
    {
      id: "ch08.kelemen",
      set: "office",
      at: "vera",
      label: "Kelemen doktornő",
      steps: [
        {
          if: flag("ch08_left"),
          then: [
            {
              if: flag("ch08_reread"),
              then: ["„Menjen” – mondja, fel sem nézve. „A beadvány megvár. A bolt nyolc éve vár.”"],
              else: [
                "„A doboz az asztalán van” – mondja. „Négy kötet. Az elsőnél elakadtam: minden lapján a maga neve.”",
              ],
            },
          ],
          else: [{ goto: "kelemen_first" }],
        },
      ],
    },

    // ------------------------------------------------------- around the office
    {
      id: "ch08.plaque",
      set: "office",
      at: "plaque",
      label: "A réztábla",
      steps: [
        "Amikor felcsavarozta, egy régi kollégája megállt a járdán, és sokáig olvasta.",
        "„Na” – mondta végül. „Most már maga is a másik csapatban játszik.”",
        "A védő akkor nem felelt. Ma sem tudná, mit feleljen: ő a csapatokat sosem szerette.",
      ],
    },
    {
      id: "ch08.coat",
      set: "office",
      at: "coatrack",
      label: "A fogas",
      steps: [
        "A régi, világos ballonkabát még itt lóg, felette a kalap. Senkinek nem adta oda. Nem is veszi fel.",
        "A zsebében egy elfelejtett zseton az isztambuli villamoshoz, még 2006 májusából.",
      ],
    },
    {
      id: "ch08.cat",
      set: "office",
      at: "cat",
      label: "A macska",
      steps: [
        "A macska a régi. Lassabban ugrik fel a fotelbe, és már nem nézi meg, ki jött.",
        "Neki nyolc év alatt semmi nem változott, csak a vacsora ideje.",
      ],
    },
    {
      id: "ch08.safe",
      set: "office",
      at: "safe",
      label: "A széf",
      steps: [
        "A szolgálati igazolványát le kellett adnia. A széfben most meghatalmazások, bélyegző, és egy régi notesz.",
        "A noteszben a 2006-os kérdései. A lap alján egy, amit sosem húzott ki: „Az udvar?”",
        "A kérdés mellé akkor odaírta: nem fontos.",
      ],
    },
    {
      id: "ch08.shelf",
      set: "office",
      at: "bookshelf",
      label: "A könyvespolc",
      steps: [
        "Büntetőeljárási kommentár, kriminalisztika a saját ceruzás jegyzeteivel, és egy piros kötésű, olcsó Verne.",
        "Utánnyomás. 2006 óta áll itt. Elolvasta kétszer, és azóta jobban érti, mit nem értett Weiszről.",
      ],
    },
    {
      id: "ch08.calendar",
      set: "office",
      at: "calendar",
      label: "A naptár",
      steps: [
        "2014, február. Az egyik nap be van karikázva: azon jött a levél a börtönből.",
        "Két sor, tintával: „Tisztelt nyomozó úr. Tudom, hogy már nem az. Jöjjön el mégis.”",
      ],
    },
    {
      id: "ch08.radio",
      set: "office",
      at: "radio",
      label: "A rádió",
      steps: [
        { sfx: "click" },
        "„…a Pécsi Törvényszék ma három ügyben hirdet ítéletet…”",
        "Lehalkítja. Nyolc éve még úgy hívták: Baranya Megyei Bíróság. A neve változott, az ítélete nem.",
      ],
    },
    {
      id: "ch08.photos",
      set: "office",
      at: "photo",
      label: "A száradó képek",
      steps: [
        "A sötétkamrában a tél képei lógnak csipeszen: a Jókai tér, az Elefántos ház, a szökőkút vízcsatornája.",
        "Az antikvárium redőnye mindegyik képen le van húzva. Nem szándékosan fényképezte. Vagy de.",
      ],
    },
    {
      id: "ch08.window",
      set: "office",
      at: "window",
      label: "Az ablak",
      steps: ["A tetőkön olvad a hó. A Mecsek felől köd ereszkedik, és fél ötkor már égnek a lámpák."],
    },

    // ------------------------------------------------------------- the prison
    {
      id: "ch08.barath",
      set: "prison",
      at: "barath",
      label: "Baráth Tibor",
      steps: [{ if: flag("ch08_asked"), then: [{ goto: "barath_talk" }], else: [{ goto: "barath_first" }] }],
    },
    {
      id: "ch08.guard",
      set: "prison",
      at: "guard",
      label: "Az őr",
      steps: [
        { say: "Rendes ember. Nem panaszkodik, nem üzletel.", who: "guard" },
        { say: "Csak nyolc éve ugyanazt mondja. A többiek fél év után abbahagyják.", who: "guard" },
      ],
    },
    {
      id: "ch08.rules",
      set: "prison",
      at: "rules",
      label: "A házirend",
      steps: [
        "A látogatás hatvan perc. Tárgyat átadni csak az őrön keresztül. A kezek végig a pulton.",
        "Az utolsó pontot valaki a körmével aláhúzta: „Rendkívüli esetben a látogatás megszakítható.”",
      ],
    },
    {
      id: "ch08.barred",
      set: "prison",
      at: "window",
      label: "A rácsos ablak",
      steps: [
        "Egy darab februári ég, hat vasrúd mögött.",
        "Aki a középső széken ül, az ebből a darabból lát a legtöbbet. Baráth a középső széket választotta.",
      ],
    },
    {
      id: "ch08.lockers",
      set: "prison",
      at: "lockers",
      label: "A látogatói szekrények",
      steps: [
        "A telefonját és a kulcsait le kellett adnia, a négyes rekeszbe.",
        "Egy percig olyan, mintha ő lenne bent. Aztán eszébe jut, hogy neki hatvan perc múlva visszaadják.",
      ],
    },
    {
      id: "ch08.logbook",
      set: "prison",
      at: "logbook",
      label: "A látogatási napló",
      steps: [
        "A napló nyitva. Fejjel lefelé is elolvassa: ehhez nem kell engedély, csak gyakorlat.",
        "Baráth neve mellett idén eddig egyetlen látogató: Kelemen Nóra. Alá most a sajátját írja.",
      ],
    },

    // --------------------------------------------------- the file, the phone
    {
      id: "ch08.reread",
      set: "office",
      at: "file",
      label: "A nyolcéves akta",
      when: { all: [flag("ch08_colleague"), no("ch08_reread")] },
      steps: reread,
    },
    {
      id: "ch08.phone",
      set: "office",
      at: "phone_2014",
      label: "A telefon",
      steps: [
        {
          if: flag("ch08_reread"),
          then: [{ goto: "phone" }],
          else: ["A telefon hallgat. Mielőtt bárkit felhív, tudnia kell, mit akar kérdezni."],
        },
      ],
    },
    {
      id: "ch08.leave",
      set: "office",
      at: "exit",
      label: "Indulás",
      when: during("ch08_chief", "ch08_done"),
      steps: [
        "A védő a kulcsot a tenyerében forgatja. Kopott sárgaréz, a bilétán ceruzával: utcai.",
        "A bolt azóta is áll, lezárva, porosan, érintetlenül.",
        "Az örökség sorsa nyolc éve a peren múlik.",
        "A kulcs megvan.",
        "Reggel a Jókai téren kezdi. Nappal, ahogy egy idegen látná: a teret, a kaput, az udvart.",
        { flag: "ch08_done" },
        { end: true },
      ],
    },
  ],

  actors: [
    { who: "lawyer", set: "office", at: "colleague", pose: "sit" },
    { who: "policeman", set: "office", at: "caller", pose: "stand", when: during("ch08_left", "ch08_colleague") },
    { who: "barath", set: "prison", at: "barath", pose: "sit" },
    { who: "guard", set: "prison", at: "guard", pose: "stand" },
  ],

  scripts: {
    kelemen_first: [
      {
        if: flag("ch08_met"),
        then: [{ goto: "kelemen_talk" }],
        else: [
          "Kelemen Nóra felnéz a laptopjából. Huszonkilenc éves, 2006-ban még egyetemista volt. Ezért jó.",
          "„Baráth úr beszélni akar” – mondja. „Nem velem. Magával. Név szerint.”",
          "Az új ügyvédje szerint az öreg már nem a szabadulásért küzd.",
          "Az igazságért.",
          "„Ezt ő mondta így” – teszi hozzá a doktornő. „Én csak leírtam.”",
          { flag: "ch08_met" },
          { goto: "kelemen_talk" },
        ],
      },
    ],
    kelemen_talk: [
      {
        choice: [
          {
            label: "Mit tud róla?",
            once: true,
            steps: [
              "„Ötvenkilenc éves. A börtön könyvtárában dolgozik. Fegyelmije nem volt, látogatója alig.”",
              "„Kegyelmi kérvényt soha nem adott be. Azt mondja, kegyelmet a bűnös kér.”",
              { goto: "kelemen_talk" },
            ],
          },
          {
            label: "Mi lehet az új bizonyíték?",
            once: true,
            steps: [
              "„Tanú, akit akkor nem hallgattak meg. Irat, amit akkor nem hitelesítettek. Vizsgálat, amit nem végeztek el.”",
              "„A régi aktából nem lesz perújítás” – mondja. „Csak abból, ami hozzájön.”",
              { goto: "kelemen_talk" },
            ],
          },
          {
            label: "Miért vállalta el?",
            once: true,
            steps: [
              "„Mert az indokolásban háromszor szerepel az »életszerű«.”",
              "A védő nem szól. A szót annak idején a saját jelentéséből vették át.",
              { goto: "kelemen_talk" },
            ],
          },
          {
            label: "Elmegyek hozzá",
            steps: [
              "„Itt a meghatalmazás, ha kérne valamit a letétjéből” – nyújtja át. „Vele kell aláíratni.”",
              { flag: "ch08_visit" },
              { move: { set: "prison" } },
              "A beszélő hosszú pult, rajta sárgaréz korlát. Neoncső, radiátor, a falon házirend.",
              "Az őr kinyitja a vasajtót. Baráth Tibor jön be, behúzott vállal, és leül a túloldalon.",
              "Mind a nyolc év látszik rajta: a haja fehér, a nyaka vékony, a szemüvege szárát ragasztószalag tartja.",
            ],
          },
          { label: "Később", steps: [] },
        ],
      },
    ],

    barath_first: [
      { say: "Megöregedett, nyomozó úr.", who: "barath" },
      { say: "Maga is.", who: "defender" },
      "Baráth sokáig a saját kezét nézi a pulton.",
      { say: "Magát kérem védőnek, nyomozó úr.", who: "barath" },
      { say: "Maga rakta össze az aktát — maga tudja, hol hibás.", who: "barath" },
      "A szoba sokáig csendes.",
      {
        prompt: "Mit felel?",
        choice: [
          { label: "A védője nem lehetek", steps: [{ goto: "not_counsel" }] },
          {
            label: "Nem ígérem, hogy igaza lesz",
            steps: [
              {
                say: "Azt nem ígérhetem, hogy igaza lesz. Azt igen, hogy mindent megnézek. Azt is, ami maga ellen szól.",
                who: "defender",
              },
              { say: "Nyolc éve senki nem mondott nekem ennyit.", who: "barath" },
              { goto: "not_counsel" },
            ],
          },
        ],
      },
    ],
    not_counsel: [
      {
        say: "A védője nem lehetek. Aki az ügyben nyomozott, vagy tanú benne, az nem védhet. Ezt törvény mondja ki.",
        who: "defender",
      },
      { say: "Akkor minek jött?", who: "barath" },
      {
        say: "Mert dolgozni nem tilos. A beadványt Kelemen doktornő jegyzi, ő a védője. Engem tanúként hallgatnak majd meg.",
        who: "defender",
      },
      { say: "Tanúként. A saját aktája ellen.", who: "barath" },
      { say: "A saját aktám ellen.", who: "defender" },
      "Baráth bólint. Úgy, mint aki régen várta, hogy valaki ezt így, kerek mondatban kimondja.",
      { flag: "ch08_asked" },
      { goto: "barath_talk" },
    ],
    barath_talk: [
      {
        choice: [
          {
            label: "Mondja el azt az estét",
            once: true,
            steps: [
              { say: "Délután ordítottam vele. Hogy adjuk el az egészet. Azt felelte: amíg ő él, nem.", who: "barath" },
              {
                say: "Kilenc körül elmentem a bolt előtt. Égett a lámpa, nem mertem bekopogni. Ezt akkor is mondtam.",
                who: "barath",
              },
              {
                say: "Elmentem inni, ki Uránba, egy sörözőbe, ahol nem ismer senki.",
                who: "barath",
              },
              { say: "Az utolsó forintomat a pultra tettem, és gyalog indultam haza.", who: "barath" },
              {
                say: "Hogy mikor értem haza, nem tudom. Reggel a nappali padlóján ébredtem, cipőben.",
                who: "barath",
              },
              { say: "Aztán jöttek maguk, és én azt mondtam: nyolctól otthon voltam.", who: "barath" },
              { say: "Miért?", who: "defender" },
              {
                say: "Mert szégyelltem magam. Gábort megölték, én meg közben leittam magam.",
                who: "barath",
              },
              { ev: "ch08_barath" },
              { goto: "barath_talk" },
            ],
          },
          {
            label: "Volt kulcsa a kapuhoz?",
            once: true,
            steps: [
              {
                say: "A kapuhoz? Azt csak a lakók kaptak. Nekem sosem volt. Nekem a bolt utcai kulcsa volt, azt lefoglalták.",
                who: "barath",
              },
              "Ezt 2006-ban senki nem kérdezte meg tőle. Magától sem hozta szóba.",
              { ev: "ch08_gatekey" },
              { goto: "barath_talk" },
            ],
          },
          {
            label: "Weisz levele Mártának",
            once: true,
            steps: [
              {
                say: "Emlékszik: „Tibornak egy szót se: most bármit eladna.” Az ügyész megint a fejéhez fogja vágni.",
                who: "defender",
              },
              "Baráth leveszi a szemüvegét, és sokáig törli az inge szélével.",
              { say: "A tárgyaláson hallottam először. Nyolc éve forgatom a fejemben.", who: "barath" },
              {
                say: "Igaza volt. A fiam adósságáért álltam jót, négymillióért. Akkor bármit eladtam volna. A Vernét is. Őt nem.",
                who: "barath",
              },
              { say: "Ha a bíróságon megkérdezik, ezt így mondja el. Ne szépítse.", who: "defender" },
              { goto: "barath_talk" },
            ],
          },
          {
            label: "Haragszik rám?",
            once: true,
            steps: [
              {
                say: "Az első két évben minden este megírtam fejben a beszédet, amit egyszer majd magához intézek.",
                who: "barath",
              },
              {
                say: "Aztán elfogyott a harag. Maradt, hogy egyvalaki tudja, hol hibás az akta. Aki összerakta.",
                who: "barath",
              },
              { goto: "barath_talk" },
            ],
          },
          {
            label: "Ha feltételessel kimehetne?",
            once: true,
            steps: [
              { say: "A feltételesnél jó pont, ha az ember megbánja. Nekem nincs mit megbánnom.", who: "barath" },
              {
                say: "Előbb-utóbb kimegyek én így is, úgy is. De gyilkosként nem akarok kimenni.",
                who: "barath",
              },
              { goto: "barath_talk" },
            ],
          },
          {
            label: "Kérem a bolt kulcsát",
            once: true,
            steps: [
              {
                say: "A bolt fele az enyém. A másik felét a szerződés szerint megválthatnám Gábor örökösétől. Amíg gyilkosnak mondanak, nem teszem.",
                who: "barath",
              },
              {
                say: "A kulcsot az ítélet után visszaadták, a letétemben van. Menjen be, és nézze meg, amit nem nézett meg.",
                who: "barath",
              },
              "A védő Baráth elé teszi a meghatalmazást. Ő lassan, betűről betűre írja alá.",
              { say: "Letétből csak átvételi elismervény ellenében. Várjon.", who: "guard" },
              { sfx: "stamp" },
              "Tíz perc múlva az őr barna borítékkal jön vissza. Rajta filctollal: „BARÁTH T. – 1 db kulcs”.",
              { ev: "ch08_key" },
              { goto: "barath_talk" },
            ],
          },
          {
            label: "Most mennem kell",
            if: { ev: "ch08_key" },
            steps: [
              "A védő feláll. Baráth a pultra támaszkodik, és nem néz fel.",
              "Az őr már int neki, amikor mégis utánaszól.",
              { say: "Nyomozó úr. Ha nem talál semmit, azt is mondja meg.", who: "barath" },
              { say: "Megmondom.", who: "defender" },
              { sfx: "door" },
              { flag: "ch08_left" },
              { move: { set: "office" } },
              "Mire visszaér, sötét van. Kelemen doktornő nem kérdez semmit, csak egy dobozt tesz az asztalára.",
              "A bíróság irattárából: a 2006-os akta másolata, négy vaskos kötet. A doktornő kérte ki, védőként.",
              { sfx: "knock" },
              { goto: "colleague" },
            ],
          },
          { label: "Egy pillanat", steps: [] },
        ],
      },
    ],

    colleague: [
      "Az ajtóban a régi ügyeletes áll. Őszülő bajusz, civil kabát. Nem veszi le, és nem ül le.",
      { say: "Hallom, bent járt Baráthnál. A városban az ember mindent hall, ha akar.", who: "policeman" },
      { say: "Én hívtam fel azon a hajnalon negyed ötkor. Emlékszik? „Jöjjön, főnök.”", who: "policeman" },
      { say: "Emlékszem.", who: "defender" },
      {
        say: "Akkor azt mondtam, jöjjön. Most azt kérem: hagyja. Az az ügy a fél osztályé volt, és maga nekimegy.",
        who: "policeman",
      },
      {
        prompt: "Mit felel?",
        choice: [
          {
            label: "Nem az osztálynak megyek neki",
            steps: [
              { say: "Nem az osztálynak. Az aktának.", who: "defender" },
              { say: "Az aktát maga írta. Ha az hibás, maga a hibás.", who: "policeman" },
              { say: "Igen.", who: "defender" },
              "Erre a másik nem készült. Sokáig nézi, mintha keresné benne a régit.",
            ],
          },
          {
            label: "Baráth nyolc éve ül",
            steps: [
              { say: "Jogerős ítélettel.", who: "policeman" },
              { say: "A jogerő nem azt jelenti, hogy igaz. Azt jelenti, hogy lezárták.", who: "defender" },
              { say: "Ügyvédbeszéd. Hamar megtanulta.", who: "policeman" },
            ],
          },
        ],
      },
      "Az ajtóból még visszaszól, de már nem fordul meg.",
      { say: "Azt a boltot nyolc éve ki se nyitották. Ami akkor bent volt, ma is bent van.", who: "policeman" },
      { sfx: "door" },
      { flag: "ch08_colleague" },
    ],

    phone: [
      {
        choice: [
          {
            label: "Az öreg főnököt",
            if: no("ch08_chief"),
            steps: [{ goto: "chief_call" }],
          },
          {
            label: "Mártát, Tokióban",
            if: { all: [{ ev: "ch06_number" }, no("ch08_marta")] },
            steps: [{ goto: "marta_call" }],
          },
          { label: "Leteszi", steps: [] },
        ],
      },
    ],
    chief_call: [
      "Az öreg főnök száma még megvan. Nyugdíjba ment, azóta méhészkedik valahol Orfű fölött.",
      "Nyolc éve, egy éjjel a tárcsázás felénél letette. Most végigtárcsázza.",
      { sfx: "phone" },
      { say: "Tudtam, hogy egyszer még felhív, fiam. Télen a méhek alszanak, én meg nem.", who: "chief" },
      { say: "A Baráth-ügy, főnök.", who: "defender" },
      "A vonal túlsó végén sokáig csak a tűz pattog a kályhában.",
      {
        say: "Maga akkor jó munkát végzett. Ez a baj: jó aktát csinált. Megmondtam, a kerek ügytől kell félni.",
        who: "chief",
      },
      { say: "Az akta csak annyit ér, amennyit a kérdései.", who: "chief" },
      { say: "Volt nekem egy mesterem. Amikor elakadtunk, mindig ezt mondta:", who: "chief" },
      { say: "Ha a papír nem felel — kérdezd a szobát.", who: "chief" },
      {
        say: "De előbb mondja el nekem, hogy megy az ilyesmi. Aki az eljárást elrontja, azon a szoba sem segít.",
        who: "chief",
      },
      { puzzle: "ch08_path" },
      { say: "Jól van. És még valami: amit maga lát éjjel, egyedül, az semmit nem bizonyít.", who: "chief" },
      {
        say: "Arra való, hogy megtudja, mit kérjen: bizonyítási kísérletet. Azt a bíróság rendeli el, nem maga.",
        who: "chief",
      },
      { sfx: "click" },
      { flag: "ch08_chief" },
    ],
    marta_call: [
      "Tokióban már reggel nyolc. Márta a második csengetésre veszi fel.",
      { sfx: "phone" },
      { say: "Ezt a számot csak egy embernek adtam meg. Megtörtént valami?", who: "marta" },
      { say: "Még nem. De fog: perújítást kérünk.", who: "defender" },
      "A vonalban hosszú csend, aztán egy teáscsésze koccanása.",
      { say: "Nyolc éve megígértem: ha bíróság kéri, a bíróságnak adom. A kezébe.", who: "marta" },
      { say: "Akkor hazajövök. Gábor miatt nem tudtam. Tibor miatt muszáj.", who: "marta" },
      { flag: "ch08_marta" },
    ],
  },

  evidence: {
    ch08_barath: {
      name: "Baráth elmondása, 2014",
      text: "„Az utolsó forintomat a pultra tettem, és gyalog indultam haza.” Azt, hogy nyolctól otthon volt, szégyenből hazudta.",
    },
    ch08_gatekey: {
      name: "Kapukulcs",
      text: "Baráth szerint a ház kapujához csak a lakók kaptak kulcsot, neki sosem volt. 2006-ban ezt senki nem kérdezte meg.",
    },
    ch08_key: {
      name: "A bolt utcai kulcsa",
      text: "Baráth letétjéből, meghatalmazással és átvételi elismervénnyel. A bolt fele Baráthé, a másik fele sorsa a peren múlik.",
    },
    ch08_gaps: {
      name: "Az ítélet három hézaga",
      text: "Semmi nem bizonyítja, hogy Baráth aznap este bement a boltba, hogy a vitát folytatni ment vissza, és hogy ő rántotta meg a létrát.",
    },
  },

  puzzles: {
    ch08_judgment: {
      kind: "compare",
      title: "Az indokolás és az iratok",
      intro:
        "Jelölje meg az indokolás azon mondatait, amelyeket egyetlen irat sem bizonyít: ezeket csak kikövetkeztették.",
      docs: [
        {
          title: "Az ítélet indokolásából, 2006",
          style: "paper",
          lines: [
            { id: "j1", text: "A vádlott a bolt társtulajdonosa." },
            { id: "j2", text: "Aznap délután veszekedtek." },
            { id: "j3", text: "Az estéjéről valótlant állított." },
            { id: "j4", text: "Este a saját kulcsával bement a boltba." },
            { id: "j5", text: "A vádlott a vitát folytatni ment vissza." },
            { id: "j6", text: "Dulakodás közben ő rántotta meg a létrát." },
          ],
        },
        {
          title: "Iratjegyzék – bizonyítékok",
          style: "paper",
          lines: [
            { id: "b1", text: "Társasági szerződés: fele-fele arány." },
            { id: "b2", text: "Postás: fél öt körül kiabálás a boltban." },
            { id: "b3", text: "Postás: kilenc után a bolt előtt látta." },
            { id: "b4", text: "Kulcscsomó: a bolt utcai kulcsa." },
            { id: "b5", text: "Udvari kulcs: nem került elő." },
            { id: "b6", text: "A kötet: senkinél nem került elő." },
            { id: "b7", text: "Fax, hívásnapló, panziószámla:" },
            { id: "b8", text: "hitelesítetlen, mellőzve." },
          ],
        },
      ],
      wrong: ["j4", "j5", "j6"],
      fail: "Ami valószínű, az még nem bizonyított. Minden mondat mellé tegyen iratot, vagy jelölje meg.",
      hints: [
        "Fiam, a kulcs a zsebben még nem kulcs a zárban.",
        "A szerződés meg a postás megáll. Ami aznap este a boltban történt, arra egy irat sincs.",
        "Jelölje: saját kulccsal bement; a vitát folytatni ment vissza; ő rántotta meg a létrát. A többi megáll.",
      ],
      solution:
        "A szerződés, a postás és az alibi megáll. De hogy a saját kulcsával bement, a vitát folytatni ment vissza, és ő rántotta meg a létrát: egyik mögött sincs irat. Ez a történet, nem a bizonyíték.",
    },
    ch08_anomalies: {
      kind: "connect",
      title: "Mivel lesznek hitelesek?",
      intro:
        "A négy részletet papír mutatja, de a papírt 2006-ban félretették. Párosítsa mindegyiket azzal, ami hitelt adhat neki.",
      left: [
        "Márta előtte elutazott: pecsét",
        "Weisz küldte el a kötetet: fax",
        "Keller a temetésen: fotó",
        "Keller Pécsett aludt: panziószámla",
      ],
      right: [
        "A panzió eredeti vendégkönyve",
        "Márta vallomása: neki szólt az üzenet",
        "A 2006-os ítélet újbóli felolvasása",
        "Arcképszakértő a fényképhez",
        "Baráth újabb, határozott tagadása",
        "Török határforgalmi adat, jogsegéllyel",
      ],
      pairs: [5, 1, 3, 0],
      fail: "Attól, hogy valamit újra mondunk, még nem lesz új bizonyíték. Ki vagy mi igazolhatja kívülről?",
      hints: [
        "Fiam, mindegyikhez olyan kell, aki vagy ami 2006-ban nem volt ott a teremben.",
        "A pecsétet a határ tudja, a faxot a címzett, az arcot a szakértő, a számlát a saját könyve.",
        "Pecsét: török adat. Fax: Márta. Fotó: arcképszakértő. Panziószámla: vendégkönyv.",
      ],
      solution:
        "Mindegyikhez külső igazolás kell: a pecséthez török adat jogsegéllyel, a faxhoz a címzett vallomása, a fényképhez arcképszakértő, a számlához a panzió eredeti vendégkönyve.",
    },
    ch08_path: {
      kind: "order",
      title: "A perújítás útja",
      intro:
        "Annak idején a megyei bíróság ítélkezett, ezért a perújítás elrendeléséről az ítélőtábla dönt. Rakja sorba.",
      items: [
        "Új bizonyítékok összegyűjtése",
        "Perújítási indítvány benyújtása az ügyészségen",
        "Az ügyész véleménnyel a Pécsi Ítélőtáblához küldi az indítványt",
        "Az ítélőtábla elrendeli a perújítást",
        "A Pécsi Törvényszék tárgyalást tart",
        "A törvényszék dönt: hatályon kívül helyezés vagy az indítvány elutasítása",
      ],
      fail: "Valami előreszaladt. Az indítvány nem ugrik sort, és a bíróság nem ítél, amíg nincs elrendelve.",
      hints: [
        "Fiam, először legyen mit beadni. És nézze meg, hová kell beadni.",
        "Nem a bíróságnál kezdi: az ügyésznél. A tábla csak elrendel, a tárgyalás a törvényszéken van.",
        "Bizonyíték, ügyészség, tábla megkapja, tábla elrendel, törvényszék tárgyal, törvényszék dönt.",
      ],
      solution:
        "Bizonyíték, indítvány az ügyészségen, az ügyész az ítélőtáblához küldi, a tábla elrendeli, a törvényszék tárgyal, aztán dönt. Aki sort ugrik, annak visszaadják.",
    },
  },

  objectives: [
    {
      text: "Nézze meg a beadvány vázát az íróasztalon.",
      done: { any: [flag("ch08_draft"), flag("ch08_visit")] },
    },
    { text: "Beszéljen Kelemen doktornővel.", done: flag("ch08_visit") },
    { text: "Beszéljen Baráth Tiborral.", when: flag("ch08_visit"), done: flag("ch08_asked") },
    { text: "Kérje el Baráthtól a bolt kulcsát.", when: flag("ch08_asked"), done: { ev: "ch08_key" } },
    { text: "Búcsúzzon el Baráthtól.", when: { ev: "ch08_key" }, done: flag("ch08_left") },
    { text: "Olvassa újra az aktát az íróasztalon.", when: flag("ch08_colleague"), done: flag("ch08_reread") },
    { text: "Hívja fel az öreg főnököt.", when: flag("ch08_reread"), done: flag("ch08_chief") },
    { text: "Induljon: az iroda ajtaja.", when: flag("ch08_chief"), done: flag("ch08_done") },
  ],
};
