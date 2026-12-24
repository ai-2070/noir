/**
 * ch07 — The trial. Baranya Megyei Bíróság, autumn 2006.
 *
 * The corridor, where a witness not yet heard waits; the witness box, where
 * the player builds the prosecution's chain himself (connect) and then takes
 * the defence's only piece of paper apart (compare); the verdict, the
 * champagne at headquarters, and the night kitchen with the four details.
 *
 * Procedure: a tanács of one judge and two ülnökök, no jury and no gavel;
 * „A Magyar Köztársaság nevében”; 12 years, not yet final. The foreign papers
 * are in the file and set aside as unauthenticated.
 *
 * Planted for 2014: the till slip from the beer hall (21:38) that the court
 * calls unreliable, the barkeep nobody summoned, the clock of the courtyard.
 */
import type { Chapter, Cond } from "../core/types";
import { ANOMALIES } from "./canon";

export const canonChanges = [
  {
    was: "Az esküdtek arcán már az elején ott az ítélet.",
    now: "Az ülnökök arcán már az elején ott az ítélet.",
    why: "Magyarországon nincs esküdtszék: a megyei bíróságon egy hivatásos bíró és két ülnök alkot tanácsot.",
  },
];

const inHall: Cond = { not: { flag: "ch07_in" } };
const ready: Cond = { all: [{ flag: "ch07_file" }, { flag: "ch07_pros" }] };
const inCourt: Cond = { all: [{ flag: "ch07_in" }, { not: { flag: "ch07_verdict" } }] };
const atParty: Cond = { all: [{ flag: "ch07_verdict" }, { not: { flag: "ch07_home" } }] };
const atHome: Cond = { flag: "ch07_home" };

export const ch07: Chapter = {
  id: "ch07",
  title: "A tárgyalás",
  dateline: "Pécs, 2006 ősze",
  set: "court",
  variant: "hall",
  player: "detective",

  intro: [
    { card: { title: "Pécs — a tárgyalás, 2006 ősze", sub: "Baranya Megyei Bíróság" } },
    "A nyomozó a folyosón ül, kezében a négy várossal teli akta.",
    "A tárgyalás előtt még elküldte az őrmestert a Három Galambba. A panziós azt mondta, külföldi nem aludt nála.",
    "A vendégkönyv lapját az őrmester azért lemásolta. A másolat a negyedik kötet végére került.",
    "Az első napon a vádlottat hallgatták ki. A nyomozó nem volt bent: aki még nem vallott, az nem ülhet a teremben.",
    "A veszekedést Baráth beismerte, a bántalmazást tagadta. Az estéjéről megint mást mondott, mint tavasszal.",
    "Ma a tanúk következnek. A sorban a harmadik a nyomozó.",
  ],

  hotspots: [
    // ---------------------------------------------------------------- corridor
    {
      id: "ch07.file",
      set: "court",
      at: "hall_bench",
      label: "Az akta",
      when: inHall,
      steps: [
        "Négy kötet. Az elején Pécs, a végén idegen nyelvek: török, arab, spanyol, japán.",
        "A pecsétek, a fax, a fénykép, a panziószámla.",
        "Egyik sem Baráthról szól.",
        "Mind a négy be van fűzve. Mind a négy mellett ceruzás megjegyzés az ügyészségtől: „Hitelesítetlen külföldi irat.”",
        "A jogsegélykérelem Kairóba és Tokióba még nyáron elment. Válasz egyikre sem érkezett.",
        { flag: "ch07_file" },
      ],
    },
    {
      id: "ch07.notice",
      set: "court",
      at: "hall_notice",
      label: "A tárgyalási jegyzék",
      when: inHall,
      steps: [
        "„Emberölés bűntette. Vádlott: Baráth Tibor. Előzetes letartóztatásban.”",
        "Az ügyet tanács tárgyalja: egy hivatásos bíró, a tanács elnöke, és két ülnök. Az ülnök szavazata ugyanannyit ér.",
        "Az egyik ülnök nyugdíjas tanítónő, a másik a vízműtől jött. Mindkettő olvasta nyáron az újságot.",
      ],
    },
    {
      id: "ch07.prosecutor",
      set: "court",
      at: "hall_prosecutor",
      label: "Az ügyész",
      when: inHall,
      steps: [
        {
          if: { flag: "ch07_pros" },
          then: [{ say: "Csak a tényeket, nyomozó úr. Három van, és mind a három a magáé.", who: "prosecutor" }],
          else: [{ goto: "pros_first" }],
        },
      ],
    },
    {
      id: "ch07.lawyer",
      set: "court",
      at: "hall_lawyer",
      label: "A kirendelt védő",
      when: inHall,
      steps: [{ goto: "lawyer" }],
    },
    {
      id: "ch07.hall_chief",
      set: "court",
      at: "hall_chief",
      label: "Az öreg főnök",
      when: inHall,
      steps: [{ goto: "hall_chief" }],
    },
    {
      id: "ch07.door",
      set: "court",
      at: "hall_door",
      label: "A tárgyalóterem ajtaja",
      when: inHall,
      steps: [
        {
          if: ready,
          then: [
            {
              choice: [
                { label: "Itt az idő, bemegy", steps: [{ goto: "enter" }] },
                { label: "Még vár a folyosón", steps: [] },
              ],
            },
          ],
          else: [
            "Belülről tompa hang: a jegyzőkönyvvezető gépel. Még nem szólították.",
            "Addig van ideje átnézni az aktát, és megtudni, mit akar tőle az ügyész.",
          ],
        },
      ],
    },
    {
      id: "ch07.hall_exit",
      set: "court",
      at: "exit",
      label: "A lépcső",
      when: inHall,
      steps: ["Megidézték. Aki idézésre nem jelenik meg, azt elővezetik, és ez egy rendőrnek különösen kínos."],
    },

    // --------------------------------------------------------------- courtroom
    {
      id: "ch07.accused",
      set: "court",
      at: "accused",
      label: "Baráth Tibor",
      when: inCourt,
      steps: [
        "Fél év alatt húsz évet öregedett. A zakója ugyanaz a zöld, csak most lötyög rajta.",
        "Nem a bírót nézi, nem az ügyészt. A nyomozót.",
        { say: "Megtalálta a könyvet, nyomozó úr. Akkor engem miért tartanak még itt?", who: "barath" },
        "Az őr a vállára teszi a kezét. A nyomozó elfordul: a tanú a vádlottal nem beszélgethet.",
      ],
    },
    {
      id: "ch07.judge",
      set: "court",
      at: "judge",
      label: "A tanács",
      when: inCourt,
      steps: [
        "Középen a tanács elnöke, talárban. Két oldalán a két ülnök, ünneplőben.",
        "Nincs kalapács. Ha az elnök csendet akar, leveszi a szemüvegét, és vár.",
      ],
    },
    {
      id: "ch07.court_pros",
      set: "court",
      at: "prosecutor",
      label: "A vád asztala",
      when: inCourt,
      steps: [
        "Az ügyész magabiztos, és miért ne lenne az.",
        "A vád kerek: veszekedés a gyilkosság napján.",
        "Hazugság az alibiben.",
        "Örökség mint motívum.",
      ],
    },
    {
      id: "ch07.court_def",
      set: "court",
      at: "defense",
      label: "A védelem asztala",
      when: inCourt,
      steps: [
        "A védelem erőtlen.",
        "Az ügyvédnőnek ezen a héten még öt ügye van. Az aktát sárga kiemelővel olvasta – a feléig.",
        "Addig egyenletesek a jelölések. Onnantól egyetlen lapon sincs nyomuk.",
      ],
    },
    {
      id: "ch07.court_table",
      set: "court",
      at: "evidence_table",
      label: "A bűnjelek",
      when: inCourt,
      steps: [
        "Az olvasólámpa, bűnjelzacskóban. A társasági szerződés. A banki felszólítás. A főkönyv.",
        "A Verne nincs köztük. Márta azt mondta: a bíró kezébe adja, ha a bíróság kéri.",
        "A bíróság nem kérte. A könyv nem tárgya a vádnak.",
      ],
    },
    {
      id: "ch07.court_clerk",
      set: "court",
      at: "clerk",
      label: "A jegyzőkönyvvezető",
      when: inCourt,
      steps: ["Nem néz fel. Ami itt elhangzik, az nála marad meg. Ami nem hangzik el, az sehol."],
    },
    {
      id: "ch07.seat",
      set: "court",
      at: "gallery",
      label: "Leülni a padra",
      when: { all: [inCourt, { flag: "ch07_testified" }] },
      steps: [
        "A kihallgatott tanú maradhat. A nyomozó leül a hallgatóság első sorába, a kalapját a térdére teszi.",
        { goto: "closing" },
      ],
    },

    // ------------------------------------------------------------ headquarters
    {
      id: "ch07.champagne",
      set: "station",
      at: "desk",
      label: "A pezsgő",
      when: atParty,
      steps: [
        {
          if: { flag: "ch07_toast" },
          then: ["A poharak üresek. A dugó begurult a szekrény alá, holnap a takarító megtalálja."],
          else: [
            "Valaki a nyomozó kezébe nyomja a poharat. Meleg, és túl édes.",
            "A nyomozó is koccint.",
            "„Jó ügy volt”, mondják.",
            "„Szép munka”, mondják.",
            "Kérdezik, milyen volt Tokió. Azt mondja: meleg volt. Ennyit akarnak tudni róla.",
            { flag: "ch07_toast" },
          ],
        },
      ],
    },
    {
      id: "ch07.party_chief",
      set: "station",
      at: "chief",
      label: "Az öreg főnök",
      when: atParty,
      steps: [
        { say: "Tizenkét év. Az ügyész elégedett, a kapitány elégedett, az újság elégedett.", who: "chief" },
        { say: "És maga?", who: "detective" },
        { say: "Én a kerek ügyektől félek, fiam. Az élet ritkán olyan gömbölyű, mint egy vádirat.", who: "chief" },
        { say: "De ma maga ne féljen semmitől. Ma igyon, és aludjon.", who: "chief" },
      ],
    },
    {
      id: "ch07.party_board",
      set: "station",
      at: "board",
      label: "A parafatábla",
      when: atParty,
      steps: [
        "A fényképeket még nem szedték le. Weisz, a bolt, Baráth.",
        "A négy város cédulái a tábla szélére csúsztak, egymásra tűzve. Egy gombostű tartja mind a négyet.",
      ],
    },
    {
      id: "ch07.party_exit",
      set: "station",
      at: "exit",
      label: "Hazamenni",
      when: atParty,
      steps: [
        {
          if: { flag: "ch07_toast" },
          then: [{ goto: "home" }],
          else: ["Még nem mehet: a poharát sem vette el. Megsértődnének."],
        },
      ],
    },

    // ----------------------------------------------------------------- kitchen
    {
      id: "ch07.kitchen_file",
      set: "court",
      at: "kitchen_file",
      label: "Az akta",
      when: atHome,
      steps: [{ if: { flag: "ch07_read" }, then: [{ goto: "close_file" }], else: [{ goto: "night" }] }],
    },
    {
      id: "ch07.kitchen_window",
      set: "court",
      at: "kitchen_window",
      label: "Az ablak",
      when: atHome,
      steps: [
        "Negyedik emelet. Uránváros tömbjei sötétek, egy-egy konyhában ég még a villany.",
        "Valaki más is ébren van. Annak talán a gyereke beteg.",
      ],
    },
    {
      id: "ch07.kitchen_kettle",
      set: "court",
      at: "kitchen_kettle",
      label: "A kávéfőző",
      when: atHome,
      steps: ["Harmadszor tette fel. Negyedszer már nem fogja: a doboz alján csak a kanál zörög."],
    },
    {
      id: "ch07.kitchen_clock",
      set: "court",
      at: "kitchen_clock",
      label: "A konyhaóra",
      when: atHome,
      steps: ["Negyed három. Az óra jár, pontosan. Sipos úré hét percet sietne."],
    },
  ],

  actors: [
    // corridor
    { who: "chief", set: "court", at: "hall_chief", pose: "stand", when: inHall },
    { who: "prosecutor", set: "court", at: "hall_prosecutor", pose: "stand", when: inHall },
    { who: "liaison", set: "court", at: "hall_lawyer", pose: "stand", when: inHall },
    // courtroom
    { who: "judge", set: "court", at: "judge", pose: "desk", when: inCourt },
    { who: "juror", set: "court", at: "assessor", pose: "desk", when: inCourt },
    { who: "prosecutor", set: "court", at: "prosecutor", pose: "desk", when: inCourt },
    { who: "liaison", set: "court", at: "defense", pose: "desk", when: inCourt },
    { who: "barath", set: "court", at: "accused", pose: "sit", when: inCourt },
    { who: "guard", set: "court", at: "guard", pose: "stand", when: inCourt },
    // headquarters
    { who: "chief", set: "station", at: "chief", pose: "stand", when: atParty },
    { who: "policeman", set: "station", at: "policeman", pose: "stand", when: atParty },
  ],

  scripts: {
    pros_first: [
      "Az ügyész sovány, magas, piros nyakkendőben. A jegyzeteire rá sem néz.",
      { say: "Nyomozó úr. Hallom, sokat utazott.", who: "prosecutor" },
      { say: "Négy város. Az eredmény az aktában van.", who: "detective" },
      {
        say: "Az aktában van, igen. Hitelesítés nélkül. Egy fax másolata, egy szállodai cetli, egy fénykép.",
        who: "prosecutor",
      },
      {
        choice: [
          {
            label: "A könyv Tokióban van, érintetlen",
            steps: [
              "De a könyv megkerült, az előleg ügye polgári per lett, és az ügyészt a pécsi este érdekli, nem a tokiói trezor.",
              { say: "Ito úr perli, akit perelni tud. Az nem büntetőügy, legalábbis nem az enyém.", who: "prosecutor" },
              { say: "És Baráth nem tudta, hogy a könyv nincs a polcon. Maga írta a jelentésbe.", who: "prosecutor" },
            ],
          },
          {
            label: "Keller aznap Pécsett aludt",
            steps: [
              { say: "Aludt. Maga is mondja: aludt. Látott egy panziószámla bárkit is a boltban?", who: "prosecutor" },
              "De a könyv megkerült, az előleg ügye polgári per lett, és az ügyészt a pécsi este érdekli, nem a tokiói trezor.",
              { say: "Keller úr ellen Tokióban sikkasztás miatt folyik eljárás. Az az ő dolguk.", who: "prosecutor" },
            ],
          },
        ],
      },
      { say: "Odabent ne meséljen. A bíró kérdez, maga felel. Veszekedés, hazugság, indíték.", who: "prosecutor" },
      { say: "Ez a három tény a magáé. Jó munka volt. Ne rontsa el a végén.", who: "prosecutor" },
      { flag: "ch07_pros" },
    ],

    lawyer: [
      "Az ügyvédnő a falnak támaszkodva eszik egy pogácsát. Három dosszié a hóna alatt, egyik sem ez.",
      {
        choice: [
          {
            label: "Olvasta a külföldi iratokat?",
            once: true,
            steps: [
              "„Láttam őket. Indítványoztam, hogy vegyék figyelembe. Elutasították.”",
              "„Megfellebbezni az ítélettel együtt lehet. Ha lesz ítélet. Lesz.”",
              { goto: "lawyer" },
            ],
          },
          {
            label: "Mit mond Baráth az estéről?",
            once: true,
            steps: [
              "„Most azt, hogy ivott. A fia talált egy sörözői blokkot a télikabát bélésében.”",
              "„Fél évig otthon volt, most sörözőben. Mit gondol, mit hisznek el neki?”",
              "„A csapost nem indítványoztam megidézni. Név nincs a blokkon, egy csapos meg naponta száz arcot lát.”",
              { goto: "lawyer" },
            ],
          },
          { label: "Sok sikert", steps: ["„Az nálam ritkán fordul elő.”"] },
        ],
      },
    ],

    hall_chief: [
      {
        choice: [
          {
            label: "Mit mondjak odabent?",
            once: true,
            steps: [
              { say: "Tényt mondjon, fiam. Amit látott, azt. Amit gondol, azt tartsa meg estére.", who: "chief" },
              { goto: "hall_chief" },
            ],
          },
          {
            label: "Valami nem hagy nyugodni",
            once: true,
            steps: [
              { say: "Persze, hogy nem. Maga négy országban járt, a vád meg egy utcát ismer.", who: "chief" },
              {
                say: "De amíg nem tudja megmondani, ki volt ott, addig az a négy papír csak négy papír.",
                who: "chief",
              },
              { goto: "hall_chief" },
            ],
          },
          { label: "Várok a soromra", steps: [] },
        ],
      },
    ],

    // ------------------------------------------------------------- testimony
    enter: [
      "„Tanú!” – szól ki a teremőr. A nyomozó megigazítja a kabátját, és bemegy.",
      { sfx: "door" },
      { flag: "ch07_in" },
      { move: { set: "court", variant: "2006", spawn: "witness_in" } },
      { goto: "testimony" },
    ],

    testimony: [
      "Az ülnökök arcán már az elején ott az ítélet.",
      "A nyomozó megadja a nevét, a rendfokozatát, a szolgálati helyét. A vádlottnak sem rokona, sem haragosa.",
      { say: "Figyelmeztetem, hogy köteles az igazat vallani. A hamis tanúzást a törvény bünteti.", who: "judge" },
      { say: "Megértettem, Tisztelt Bíróság.", who: "detective" },
      { say: "Ön vezette a nyomozást. Mondja el, mi történt április huszonkettedikén.", who: "judge" },
      "A nyomozó elmondja: a zárt redőny, az ép zár, a halott a létra tövében. A három kulcs. A társ.",
      { say: "Tisztelt Bíróság! A vád három lábon áll: veszekedés, hazugság, indíték.", who: "prosecutor" },
      {
        say: "Három kérdésem lesz: mi történt délután, hol volt a vádlott este, és mit nyer ő a sértett halálával?",
        who: "prosecutor",
      },
      { say: "Tényeket kérek, tanú úr. A következtetést hagyja ránk.", who: "judge" },
      { puzzle: "ch07_chain" },
      "A három mondat egymás mellé kerül a jegyzőkönyvben. Kerek. A nyomozó hallja, milyen kerek.",
      {
        say: "Még valami. Az áldozat levele, április nyolcadikáról. Eredeti, saját kezű, összeillesztve. A tanú hozta haza.",
        who: "prosecutor",
      },
      "Az elnök az ügyész indítványára felolvassa, lassan: „Tibornak egy szót se: most bármit eladna.”",
      "Baráth felkapja a fejét. Ezt a mondatot most hallja először.",
      { say: "Gábor ezt írta? Rólam?", who: "barath" },
      { say: "A vádlott most hallgasson. Lesz alkalma észrevételt tenni.", who: "judge" },
      "Az egyik ülnök, a nyugdíjas tanítónő, előrehajol.",
      { say: "Bocsásson meg. Ha a könyv nem volt a polcon, akkor ki vitte el?", who: "juror" },
      { say: "Weisz maga adta át megőrzésre, péntek reggel. A nő elrepült vele.", who: "detective" },
      { say: "És ezt a vádlott tudta?", who: "juror" },
      {
        choice: [
          {
            label: "Nem tudhatta",
            steps: [
              { say: "Nem tudhatta. Ő úgy hihette, a könyv még ott áll.", who: "detective" },
              "Az ülnök bólint, és felír valamit. A nyomozó látja, mit hallott ki belőle: volt miért visszamennie.",
            ],
          },
          {
            label: "Nem tudom",
            steps: [
              { say: "Nem tudom.", who: "detective" },
              {
                say: "Amikor először kérdeztem, azt felelte, a polcon van. Őszintén csodálkozott, hogy nincs.",
                who: "detective",
              },
              { say: "Tehát úgy hihette, ott van. Köszönöm.", who: "juror" },
              "Az igazat mondta, és ez is a vád oldalára esett.",
            ],
          },
        ],
      },
      { say: "A védelemnek van kérdése?", who: "judge" },
      "Az ügyvédnő feláll, egy átlátszó tasakot tart a két ujja között. Benne gyűrött blokk.",
      "„Tisztelt Bíróság, védencem a kérdéses időben nem a boltban volt. Kérem, a tanú nézze meg.”",
      { puzzle: "ch07_slip" },
      { say: "Valaki fizetett a sörözőben 21 óra 38-kor. A blokk nem mondja meg, ki.", who: "detective" },
      { say: "A vádlott fél éven át azt vallotta, otthon volt. Mikor került elő ez a papír?", who: "judge" },
      "„Októberben, Tisztelt Bíróság. A védencem fia találta egy kabátbélésben.”",
      "Az elnök leveszi a szemüvegét, megtörli, visszateszi. Ennyi a válasza.",
      "A csapost nem idézte meg senki. A védelem sem kérte.",
      { ev: "ch07_slip" },
      { say: "Tanú úr, köszönöm. Ha nincs több kérdés, a teremben maradhat.", who: "judge" },
      "Nincs több kérdés. A nyomozó hátralép a tanúk helyéről, és a lába alatt megnyikordul a parketta.",
      { flag: "ch07_testified" },
    ],

    // ---------------------------------------------------------------- verdict
    closing: [
      { card: { title: "Harmadik nap", sub: "Perbeszédek és ítélet" } },
      "Az ügyész húsz percig beszél. Egyszer sem akad el.",
      { say: "Aki ártatlan, az nem hazudik arról, hol volt. Aki hazudik, annak van mit takarnia.", who: "prosecutor" },
      "Az ügyvédnő hét percig beszél. Az enyhítő körülményeket sorolja: büntetlen előélet, munkaviszony, a fia.",
      "Felmentést is kér, a végén, halkan, mint aki buszjegyet kér.",
      { say: "A vádlottat megilleti az utolsó szó joga.", who: "judge" },
      "Baráth feláll. A pad támlájába kapaszkodik.",
      { say: "Kilenc körül elmentem a bolt előtt. Bocsánatot akartam kérni. Égett a lámpa.", who: "barath" },
      {
        say: "Nem mertem bekopogni. Elmentem inni. Az utolsó forintomat a pultra tettem, és gyalog indultam haza.",
        who: "barath",
      },
      {
        say: "Azért mondtam, hogy otthon voltam, mert szégyelltem. A barátom meghalt, én meg leittam magam.",
        who: "barath",
      },
      "Aztán megkeresi a szemével a nyomozót.",
      { say: "Nem én voltam. Higgye el, nyomozó úr.", who: "barath" },
      "A nyomozó a kalapja karimáját forgatja. Nem néz fel.",
      { card: { title: "Ítélethirdetés", sub: "Mindenki álljon fel" } },
      { say: "A Magyar Köztársaság nevében!", who: "judge" },
      {
        say: "A bíróság Baráth Tibor vádlottat bűnösnek mondja ki emberölés bűntettében.",
        who: "judge",
      },
      { say: "Ezért tizenkét év börtönre ítéli, és hét évre eltiltja a közügyek gyakorlásától.", who: "judge" },
      "A nyereségvágyból elkövetett minősítést a tanács nem látja bizonyítottnak: nincs adat arra, hogy a vádlott haszonért ölt.",
      "A blokk név nélkül, hónapok múltán került elő, és ellentmond a korábbi vallomásnak. A bíróság hiteltelennek tartja.",
      "A külföldi iratok hitelesítetlenek. A bíróság mellőzi őket.",
      "A levél viszont a vád irata maradt: eredeti, a tanú hozta haza. A négy városból ennyi jutott be az ítéletbe.",
      "Az ügyész tudomásul veszi az ítéletet. A védelem felmentésért fellebbez. Az ítélet nem jogerős.",
      "Az előzetes letartóztatás a jogerős határozatig fennmarad.",
      { sfx: "stamp" },
      { sfx: "guilty" },
      "ÍTÉLET: BŰNÖS.",
      "Baráth Tibor, emberölés.",
      "A tárgyalóteremben taps.",
      { say: "Csendet kérek! Ez nem színház.", who: "judge" },
      "Az őr karon fogja Baráthot. Baráth az ajtóból még visszanéz, de már nem a nyomozóra: a padsorban a fiát keresi.",
      "Kézfogások. Az ügyészé határozott, a kapitányé meleg és hosszú.",
      "Valaki pezsgőt bont a kapitányságon.",
      { flag: "ch07_verdict" },
      { move: { set: "station", variant: "party" } },
    ],

    home: [
      { flag: "ch07_home" },
      { sfx: "door" },
      { card: { title: "Aznap éjjel", sub: "egy uránvárosi konyha" } },
      { move: { set: "court", variant: "kitchen" } },
      "Le kellene feküdnie. Ehelyett a konyhaasztalra teszi az akta másolatát, és felkapcsolja a lámpát.",
    ],

    // ------------------------------------------------------------------ night
    night: [
      "Először az elejétől a végéig. Másodszor a végétől az elejéig. Harmadszorra csak a mellékleteket.",
      "És mégis — éjjel, a sötét konyhában, az akta negyedik átolvasásánál — valami szúr.",
      "Apróságok, amiket akkor senki sem kérdezett meg.",
      "Négy lapot tesz egymás mellé az asztalon. A jegyzeteiben négy sor lesz belőlük.",
      { an: "a1" },
      ANOMALIES.a1,
      { an: "a2" },
      ANOMALIES.a2,
      { an: "a3" },
      ANOMALIES.a3,
      { an: "a4" },
      ANOMALIES.a4,
      "Egyik sem mondja, hogy Baráth ártatlan. Egyik sem mondja, hogy más a bűnös.",
      "Csak annyit mondanak, hogy nem férnek bele abba a történetbe, amelyet a bíróság elhitt.",
      { flag: "ch07_read" },
      { goto: "close_file" },
    ],

    close_file: [
      {
        prompt: "Mit tesz a nyomozó?",
        choice: [
          {
            label: "Felhívja az öreg főnököt",
            once: true,
            steps: [
              "A tárcsázás felénél megáll. Negyed három. És mit mondana? Hogy egy fax nem hagyja aludni?",
              "Visszateszi a kagylót.",
              { goto: "close_file" },
            ],
          },
          {
            label: "Még egyszer végignézi",
            once: true,
            steps: [
              "A négy lap ugyanazt mondja, mint tíz perce. Hitelesítés nélkül négy darab papír.",
              { goto: "close_file" },
            ],
          },
          {
            label: "Leteszi az aktát",
            steps: [
              "Az ember leteszi az aktát.",
              "Tavasszal az ítélőtábla helybenhagyja az ítéletet. Jogerős: tizenkét év.",
              "Az élet megy tovább.",
              "Nyolc évig.",
              { end: true },
            ],
          },
        ],
      },
    ],
  },

  evidence: {
    ch07_slip: {
      name: "A sörözői blokk",
      text: "Uránvárosi söröző, 2006. 04. 21., 21:38, készpénz. Név nincs rajta. Baráth fia októberben találta egy kabátban.",
    },
  },

  puzzles: {
    ch07_chain: {
      kind: "connect",
      title: "A tanú három válasza",
      intro: "Mindhárom kérdésre azt felelje, amit maga hallott, látott vagy iraton olvasott. Következtetést ne.",
      left: ["Mi történt aznap délután?", "Hol volt a vádlott este?", "Mit nyer a vádlott a halállal?"],
      right: [
        "A postás fél öt körül hallotta: „Add el, Gábor!”",
        "Baráth megfenyegette a társát, ezt az egész utca tudja.",
        "Pár perccel kilenc után a postás a bolt előtt látta.",
        "Baráth este a saját kulcsával bement a boltba.",
        "A szerződés szerint halálkor a társ válthatja meg a részt.",
        "Baráthnak kellett a pénz, ezért nem várhatott tovább.",
      ],
      pairs: [0, 2, 4],
      fail: "Az elnök leveszi a szemüvegét. „Tanú úr, azt mondja, amit tud. Nem azt, amit gondol.”",
      hints: [
        "Fiam, a bíróság tényt kér. Ami elé odafér, hogy „szerintem”, azt hagyja a folyosón.",
        "Fenyegetést senki nem hallott, a boltba senki nem látta bemenni. Azt mondja, amire papírja vagy tanúja van.",
        "Délután: a postás hallotta a kiabálást. Este: kilenc után látta. Nyereség: a szerződés halál esetére szóló pontja.",
      ],
      solution:
        "A postás kiabálást hallott, kilenc után látta Baráthot, és a szerződés szerint a részt a társ válthatja meg. A fenyegetés, a boltba lépés és a „nem várhatott” csak következtetés. Azt a tanú ne mondja ki.",
    },

    ch07_slip: {
      kind: "compare",
      title: "A védelem blokkja",
      intro: "Jelölje meg a védelem összes állítását, amelyet a blokk maga nem bizonyít.",
      docs: [
        {
          title: "Pénztárblokk",
          style: "receipt",
          lines: [
            { id: "s_place", text: "URÁNVÁROSI SÖRÖZŐ" },
            { id: "s_time", text: "2006. 04. 21.  21:38" },
            { id: "s_items", text: "2 korsó, 3 féldeci – KÉSZPÉNZ" },
          ],
        },
        {
          title: "A védő állításai",
          style: "paper",
          lines: [
            { id: "c_time", text: "21:38-kor a sörözőben fizettek." },
            { id: "c_items", text: "Két korsót és három felest ütöttek be." },
            { id: "c_who", text: "A számlát Baráth Tibor fizette ki." },
            { id: "c_drank", text: "Mind az öt italt egy ember itta meg." },
            { id: "c_cash", text: "A fizetés készpénzben történt." },
            { id: "c_since", text: "Baráth kilenc óta a sörözőben ült." },
            { id: "c_after", text: "Baráth onnan egyenesen hazament." },
          ],
        },
      ],
      wrong: ["c_who", "c_drank", "c_since", "c_after"],
      fail: "Az ügyvédnő a fejét rázza, az elnök türelmetlen. Csak az a biztos, ami a papíron tényleg rajta van.",
      hints: [
        "Fiam, a blokk helyet, időt és összeget tud. Embert nem ismer.",
        "Ami névről, arról, ki mit ivott meg, érkezésről vagy hazaútról szól, azt a pénztárgép nem látta.",
        "Nem bizonyítja: hogy Baráth fizetett, hogy egy ember itta meg, hogy kilenc óta ott ült, és hogy hazament.",
      ],
      solution:
        "A blokk helyet, időt, tételeket és a fizetés módját tudja. Azt nem, ki fizetett, hányan itták meg, mióta ültek ott, hová mentek. A védő négy dolgot olvasott bele. Egy jó ügyész mind a négyet észreveszi.",
    },
  },

  objectives: [
    { text: "Nézze át az aktát a padon.", when: inHall, done: { flag: "ch07_file" } },
    { text: "Beszéljen az ügyésszel a folyosón.", when: inHall, done: { flag: "ch07_pros" } },
    { text: "Menjen be a tárgyalóterembe.", when: { all: [inHall, ready] }, done: { flag: "ch07_in" } },
    { text: "Üljön le a hallgatóság padjára.", when: { flag: "ch07_testified" }, done: { flag: "ch07_verdict" } },
    { text: "Koccintson a kapitányságon, aztán menjen haza.", when: atParty, done: atHome },
    { text: "Nyissa ki az aktát a konyhaasztalon.", when: atHome, done: { flag: "ch07_read" } },
  ],
};
