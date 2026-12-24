/**
 * ch04 — Cairo, Hotel Windsor, June 2006.
 *
 * Threads, in any order after the first word with the receptionist: the guest
 * and key books (compare), the old porter's memory (order), the barman's torn
 * cover sheet (assemble). Then the receptionist is confronted (present), the
 * fax is printed again, its time is verified against an independent clock
 * (anomaly a2), and room 21 gives the next address (search). The porter's tin
 * box (lock) is for the curious. Planted: green ink again, a backdated entry,
 * broken matches.
 */
import type { Chapter } from "../core/types";
import { DESK_H, DESK_TARGETS, DESK_W, paintDesk } from "../sets/hotel-desk";

export const canonChanges = [
  {
    was: "Nem illeszkedik: A fax péntek este ment el — a gyilkosság előtti napon, Weisz saját kezétől.",
    now: "Nem illeszkedik: A fax péntek este ment el — a gyilkosság estéjén, Weisz saját kezétől.",
    why: "A gyilkosság ugyanazon a pénteken (április 21.) történt, nem a következő napon.",
  },
];

/** The pencil lies beside the pad and is just as much hers. */
function deskTargets() {
  const [pad, folder, paper] = DESK_TARGETS;
  return [{ ...pad, w: 72, h: 70 }, folder, paper];
}

export const ch04: Chapter = {
  id: "ch04",
  title: "Kairó — Hotel Windsor",
  dateline: "2006 júniusa",
  set: "hotel",
  player: "detective",

  intro: [
    "2006 júniusa.",
    "A nyár eleji hőség ólmos.",
    "A taxi az Opera téri dudaszóból az Alfi Bej utcába kanyarodik, és megáll egy porszínű ház előtt. Fölötte: Hotel Windsor.",
    "A ház valaha egy királyi fürdő része volt, aztán brit tisztek klubja. A bútorok, úgy tetszik, azóta sem mozdultak.",
    "Odabent mahagónipult, kulcstábla, zsinóros telefonközpont. A ventilátor úgy forog, mint aki nem hisz a saját munkájában.",
    "Márta hat héttel korábban járt itt. Osman annyit mondott: a portán üzenet várta Pécsről.",
    "A magas úrnak Osman csak a várost mondta meg, a szállót nem. A kérdés az, hogy ennyi elég volt-e neki.",
  ],

  hotspots: [
    // --------------------------------------------------------------- reception
    {
      id: "ch04.reception",
      set: "hotel",
      at: "reception",
      label: "Hany úr, a recepciós",
      steps: [{ if: { flag: "ch04_met" }, then: [{ goto: "hany_talk" }], else: [{ goto: "hany_first" }] }],
    },
    {
      id: "ch04.guestbook",
      set: "hotel",
      at: "guestbook",
      label: "A vendégkönyv",
      steps: [
        {
          if: { solved: "ch04_register" },
          then: ["A zöld sor ugyanott áll, napokkal korábbra keltezve. A tinta nem lett idősebb tőle."],
          else: [
            {
              if: { flag: "ch04_met" },
              then: [
                "Hany úr a nyomozó elé fordítja a vendégkönyvet, mellé teszi a kulcskönyvet is. A lapok széle megsárgult.",
                { puzzle: "ch04_register" },
                { ev: "ch04_greenk" },
                { ev: "ch04_key21" },
                "Zöld tinta, a nagy K szárán ferde vonás. Ugyanaz a mozdulat, mint Osman füzetében.",
                "A magas úr itt volt. És azt akarta, hogy a könyvből úgy tűnjön: már szombaton itt volt.",
                "Miért akarná egy idegen, hogy úgy tudják: április 22-én Kairóban volt?",
              ],
              else: ["A könyv a pult belső felén fekszik. Előbb a gazdájával kell beszélni."],
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------ porter
    {
      id: "ch04.porter",
      set: "hotel",
      at: "porter",
      label: "Abu Sami, a lift őre",
      steps: [{ if: { flag: "ch04_sami" }, then: [{ goto: "sami_talk" }], else: [{ goto: "sami_first" }] }],
    },
    {
      id: "ch04.memo",
      set: "hotel",
      at: "memo",
      label: "Sorba rakja Abu Sami szavait",
      when: { all: [{ ev: "ch04_memo" }, { not: { solved: "ch04_nights" } }] },
      steps: [
        "A nyomozó leül a lift melletti padra. Abu Sami mindent megjegyzett, csak a naptárt nem tartja sokra.",
        { puzzle: "ch04_nights" },
        { ev: "ch04_timeline" },
        "Két éjszaka, egy csomagolás, egy távoli hívás. És másnap valaki, aki már csak a nyomát találta.",
        "Megint egy lépéssel mögötte.",
      ],
    },

    // --------------------------------------------------------------------- bar
    {
      id: "ch04.bar",
      set: "hotel",
      at: "bar",
      label: "Girgis, a mixer",
      steps: [{ if: { flag: "ch04_drink" }, then: [{ goto: "girgis_talk" }], else: [{ goto: "girgis_first" }] }],
    },
    {
      id: "ch04.scraps",
      set: "hotel",
      at: "scraps",
      label: "Az összetépett lap",
      when: { all: [{ flag: "ch04_scraps" }, { not: { solved: "ch04_cover" } }] },
      steps: [
        "Girgis egy hordófedélre gyűjti a cédulákat. Hőpapír, a hajtásoknál megbarnult.",
        { puzzle: "ch04_cover" },
        { ev: "ch04_cover" },
        "Weisz a portának írt, angolul, udvariasan. Azt kérte, senki másnak ne mutassák meg.",
        "A lap alján a gép sora: újranyomás a memóriából, április 26., 22:14. Márta akkor már majdnem két napja nem volt itt.",
      ],
    },

    // --------------------------------------------------------------------- fax
    {
      id: "ch04.fax",
      set: "hotel",
      at: "fax",
      label: "A faxgép",
      steps: [
        {
          if: { flag: "ch04_a2" },
          then: ["A gép halkan zümmög. A naplójában a péntek este azóta sem változott, és nem is fog."],
          else: [
            {
              if: { flag: "ch04_printed" },
              then: [{ goto: "fax_check" }],
              else: [
                "Sárgult műanyag, hőpapírtekercs, a kijelzőn egy villogó kettőspont.",
                "A memóriája őrzi a régi faxokat, de a kinyomtatásukhoz kód kell. A kód Hany úr fejében van.",
              ],
            },
          ],
        },
      ],
    },

    // ------------------------------------------------------------------ extras
    {
      id: "ch04.switchboard",
      set: "hotel",
      at: "switchboard",
      label: "A telefonközpont",
      steps: [
        {
          if: { flag: "ch04_met" },
          then: [
            "Dugaszok, zsinórok, sárgaréz csapófedelek. A tűn a kézzel írt hívásjegyek.",
            "Az egyik: április 24., 21:10, 21-es szoba, nemzetközi, hat perc. A számból csak az eleje olvasható: +54.",
            "Ötvennégy. A nyomozó belelapoz a telefonkönyv végébe: Argentína.",
            { ev: "ch04_slip" },
          ],
          else: ["Zsinóros telefonközpont. A kezelője ebédel, a zsinórok türelmesen lógnak."],
        },
      ],
    },
    {
      id: "ch04.keys",
      set: "hotel",
      at: "keys",
      label: "A kulcstábla",
      steps: [
        {
          if: { flag: "ch04_key" },
          then: ["Sárgaréz biléták, számozott rekeszek. A 21-es rekesz most üres, a kulcs a nyomozó zsebében van."],
          else: [
            "Sárgaréz biléták, számozott rekeszek. A 21-es rekeszben ott lóg a kulcs, mögötte egy összehajtott cédula.",
          ],
        },
        "A cédulán angolul, Hany úr írásával: „21 — a lefolyó eldugult, ne adjuk ki.” Hat hete lóg itt. A szerelő még gondolkodik rajta.",
      ],
    },
    {
      id: "ch04.antlers",
      set: "hotel",
      at: "antlers",
      label: "Az agancsok",
      steps: [
        "A bárfalon agancsok, régi fényképek, egy gitár, amelyen senki sem játszik.",
        "Egy bekeretezett tiszti csoportkép: komoly bajuszok, rövidnadrágok. Valamikor itt ők rendelték a limonádét.",
      ],
    },
    {
      id: "ch04.street",
      set: "hotel",
      at: "street",
      label: "Az utcai ablak",
      steps: [
        "Az ablakon túl sárga por, dudaszó, egy szamaras kordé, rajta dinnyék.",
        "Valahonnan az imára hívás hangja úszik be. A ventilátor tovább forog, mintha nem hallaná.",
        "Otthon most lehet, hogy esik. A nyomozó ezt nem tudja elképzelni.",
      ],
    },

    // ------------------------------------------------------------------- safe
    {
      id: "ch04.safe",
      set: "hotel",
      at: "safe",
      label: "Abu Sami pléhdoboza",
      when: { all: [{ flag: "ch04_tin" }, { not: { solved: "ch04_box" } }] },
      steps: [
        {
          if: { flag: "ch04_a2" },
          then: [
            "Abu Sami a térdére veszi a dobozt. Hét betűtárcsa, a festék a tárcsák körül fényesre kopott.",
            { puzzle: "ch04_box" },
            { ev: "ch04_letter" },
            "Aki ezt a szót beállítja, az vagy Gábortól jön, vagy nagyon figyelt.",
            "A borítékban egyetlen lap, Márta kézírásával. Nincs rajta bélyeg.",
            "„Gábor, megérkeztem. Az üzenetedet háromszor elolvastam. A csomagot nem bontom ki, ahogy kérted.”",
            "„Ha ez a levél valaha a kezedbe kerül, akkor valaki hazavitte, mert baj van. Vigyázz magadra. — M.”",
            "Weisz azt kérte: ne írjon. Márta megírta mégis, és nem adta fel.",
            "A nyomozó sokáig nem teszi vissza a borítékba. Márta nem tudta. Talán még most sem tudja.",
          ],
          else: [
            "Betűzár. Abu Sami ingatja a fejét: a hölgy a szót nem írta le neki.",
            "„Azt mondta, aki Gábortól jön, tudja, hogyan hívta őt Gábor.”",
          ],
        },
      ],
    },

    // -------------------------------------------------------------------- lift
    {
      id: "ch04.lift",
      set: "hotel",
      at: "lift",
      label: "A lift",
      steps: [
        {
          if: { flag: "ch04_key" },
          then: [
            "Abu Sami behúzza a farácsot, és megfordítja a sárgaréz kart. A kalitka nyögve elindul.",
            { sfx: "door" },
            { move: { set: "hotel", variant: "room", spawn: "default" } },
          ],
          else: [
            "Egyiptom legöregebb liftje, ha hinni lehet Abu Saminak. Fakalitka, kézi kar.",
            "Fölfelé csak kulccsal érdemes menni. A nyomozónak egyelőre nincs.",
          ],
        },
      ],
    },

    // -------------------------------------------------------------------- exit
    {
      id: "ch04.exit",
      set: "hotel",
      at: "exit",
      label: "A bejárat",
      steps: [
        {
          if: { all: [{ flag: "ch04_a2" }, { ev: "fax" }, { ev: "ch04_aldana" }] },
          then: [{ goto: "leave" }],
          else: [
            {
              if: { flag: "ch04_a2" },
              then: ["Még nem mehet. A 21-es szobában Márta hagyhatott valamit, ami megmondja, merre ment."],
              else: ["Még nem mehet. A portán várt üzenetet látnia kell, mégpedig a saját szemével."],
            },
          ],
        },
      ],
    },

    // ----------------------------------------------------------------- room 21
    {
      id: "ch04.desk",
      set: "hotel",
      at: "roomdesk",
      label: "Az íróasztal",
      steps: [
        {
          if: { solved: "ch04_room" },
          then: ["A tömb, a csont, a papírcsík. Egy könyvrestaurátor asztala, hat héttel később is."],
          else: [
            "A fiókot valaki kifeszítette, a zárja még görbe. Az asztallapon viszont mindent békén hagytak.",
            { puzzle: "ch04_room" },
            { ev: "ch04_tools" },
            "Hajtócsont, barna nyiradék, kenderfonál. Itt valaki új papírt tett egy csomagra, gondosan, hozzáértő kézzel.",
            "A jegyzettömb felső lapja üres. A nyomozó laposra fogja a ceruzát, és lassan átsatírozza.",
            "A fehér vonalakból betűk állnak össze: „Aldana — +54 11”. Alatta, apróbban: „Gábor: ha nincs tovább, hozzá.”",
            { ev: "ch04_aldana" },
            "Aki átkutatta a szobát, a fiókot feltörte. A tömbre rá sem nézett.",
          ],
        },
      ],
    },
    {
      id: "ch04.shutters",
      set: "hotel",
      at: "shutters",
      label: "A spaletta",
      steps: [
        "A zöld spaletta résein csíkokban jön be a délután. A párkányon por, és a porban két gyufaszál.",
        "Mindkettő kettétört, még meggyújtás előtt. Isztambulban egy magas úr gyufásdoboza maradt Osman pultján.",
        "Lehet, hogy ugyanaz a rossz gyufa. És a 21-es kulcsát egy éjjel valaki kölcsönkérte.",
        { ev: "ch04_stubs" },
      ],
    },
    {
      id: "ch04.bed",
      set: "hotel",
      at: "bed",
      label: "Az ágy",
      steps: [
        "Vaságy, fehér takaró, a matrac közepén régi horpadás. A párna alatt semmi.",
        "Valaki alaposan megnézte: a matrac sarka még mindig ki van fordítva.",
      ],
    },
    {
      id: "ch04.mirror",
      set: "hotel",
      at: "mirror",
      label: "A mosdó tükre",
      steps: [
        "Foltos tükör, porcelán lavór. A nyomozó egy fáradt, izzadt embert lát benne, nagyon messze otthonról.",
        "Márta is ide nézhetett, mielőtt elindult. Vajon tudta már, hogy követik?",
      ],
    },
    {
      id: "ch04.luggage",
      set: "hotel",
      at: "luggage",
      label: "A bőröndtartó",
      steps: [
        "Üres faváz. A hevederén egy régi poggyászcímke maradt, a fele leszakadt: „…IST – CAI”.",
        "Isztambulból Kairóba. A címke fele megmaradt, az útja folytatódik valahol.",
      ],
    },
    {
      id: "ch04.down",
      set: "hotel",
      at: "roomdoor",
      label: "Vissza a hallba",
      steps: [{ sfx: "door" }, { move: { set: "hotel", variant: "", spawn: "lift" } }],
    },
  ],

  actors: [
    { who: "receptionist", set: "hotel", at: "reception", pose: "stand" },
    { who: "oldclerk", set: "hotel", at: "porter", pose: "sit" },
    { who: "bartender", set: "hotel", at: "bar", pose: "stand" },
  ],

  scripts: {
    // -------------------------------------------------------------------- Hany
    hany_first: [
      "A pult mögött ingujjas, ősz halántékú férfi. A névtábláján: Hany. Angolul beszél, lassan, szavanként.",
      {
        say: "Üdvözlöm a Windsorban, uram. Szobát óhajt? Meleg víz reggel van, a ventilátor mindig.",
        who: "receptionist",
      },
      "A nyomozó az igazolványa mellé teszi Márta fényképét. Hany úr sokáig nézi, aztán mélyvörös italt tölt egy pohárba.",
      { say: "Karkadé. Hibiszkusz, hidegen. A vendégnek jár, a rendőrnek is.", who: "receptionist" },
      "A Hotel Windsor recepciósa emlékszik a magyar nőre — két éjszakát töltött itt, és faxot kapott.",
      {
        say: "Csendes hölgy. Nem panaszkodott, pedig a lift is elromlott. Aki nálunk nem panaszkodik, azt megjegyzem.",
        who: "receptionist",
      },
      {
        say: "A fax? Itt volt borítékban, mire megjött. A feladója kérte így. Többet nem tudok, uram.",
        who: "receptionist",
      },
      "A „többet nem tudok” gyorsabban jött, mint a többi mondat. A nyomozó ezt elteszi magában.",
      "A pult végén faxgép zümmög. A másolat még megvan a gépben, ahogy az a régi hotelekben lenni szokott.",
      {
        say: "A vendégkönyvet megnézheti. Az nyilvános, amennyire egy öreg szállodában bármi az.",
        who: "receptionist",
      },
      { flag: "ch04_met" },
      { goto: "hany_talk" },
    ],
    hany_talk: [
      {
        if: { flag: "ch04_printed" },
        then: [
          {
            choice: [
              {
                label: "A magas úrról",
                once: true,
                steps: [{ goto: "hany_keller" }],
              },
              {
                label: "A szobáról",
                steps: [
                  {
                    say: "A 21-es kulcsát odaadtam. Vigye fel a lifttel, és hozza vissza, ha kérhetem.",
                    who: "receptionist",
                  },
                  { goto: "hany_talk" },
                ],
              },
              { label: "Elég ennyi", steps: [] },
            ],
          },
        ],
        else: [
          {
            choice: [
              {
                label: "A hölgy érkezéséről",
                once: true,
                steps: [
                  {
                    say: "Vasárnap késő este. Taxival, egy bőrönddel meg egy táskával, amit nem adott ki a kezéből.",
                    who: "receptionist",
                  },
                  {
                    say: "A nevét beírta, aztán megkérdezte: van-e üzenet Magyarországról. Volt.",
                    who: "receptionist",
                  },
                  {
                    say: "Elolvasta az első sort, és leült a lépcsőre. Sokat nem nézek, uram. Nem illik.",
                    who: "receptionist",
                  },
                  { goto: "hany_talk" },
                ],
              },
              {
                label: "Húsz fontot csúsztat a pultra",
                once: true,
                steps: [
                  "A bankó eltűnik, mielőtt a ventilátor egyet fordulna.",
                  {
                    say: "Baksis. Köszönöm. Ettől nem lett jobb a memóriám, de jobb lett a kedvem.",
                    who: "receptionist",
                  },
                  {
                    say: "Mondok valamit ingyen: a mixer nem dob ki semmit. Azt beszélik, a hamutartót sem üríti.",
                    who: "receptionist",
                  },
                  { goto: "hany_talk" },
                ],
              },
              {
                label: "A hölgy elutazásáról",
                once: true,
                steps: [
                  {
                    say: "Kedden, még sötétben. Dollárral fizetett, és a számlát kétszer átolvasta. Nem bizalmatlanságból, azt hiszem.",
                    who: "receptionist",
                  },
                  {
                    say: "Inkább számolt. Aki így számol, annak hosszú útja van még, és rövid a pénze.",
                    who: "receptionist",
                  },
                  {
                    say: "Taxit a reptérre kért. Hogy onnan hová, azt nem kérdeztem. Kérdezni a rendőr dolga, uram.",
                    who: "receptionist",
                  },
                  { goto: "hany_talk" },
                ],
              },
              {
                label: "A liftről",
                once: true,
                steps: [
                  {
                    say: "Egyiptom legöregebb liftje. Időnként megáll, hogy emlékeztessen rá. Abu Sami ismeri a szeszélyeit.",
                    who: "receptionist",
                  },
                  { say: "Ő mindent lát belőle, mert lassan jár. A lift, nem Abu Sami.", who: "receptionist" },
                  { goto: "hany_talk" },
                ],
              },
              {
                label: "Szembesíti a tényekkel",
                if: { all: [{ ev: "ch04_greenk" }, { ev: "ch04_cover" }, { ev: "ch04_timeline" }] },
                steps: [{ puzzle: "ch04_present" }, { goto: "hany_confess" }],
              },
              { label: "Most nem kérdez többet", steps: [] },
            ],
          },
        ],
      },
    ],
    hany_confess: [
      "Hany úr leveszi a kezét a pultról. A fényezett fán ott marad a tenyere nyoma.",
      {
        say: "Ötven dollár volt. Azt mondta, a hölgy férje, és aggódik érte. Én pedig hinni akartam neki.",
        who: "receptionist",
      },
      {
        say: "Kinyomtattam neki a faxot, fedlappal. A fedlapot összetépte: azt mondta, arra nincs szüksége.",
        who: "receptionist",
      },
      {
        say: "Aztán a 21-es kulcsát kérte. Fél óra múlva hozta vissza. Nem talált semmit, mert a hölgy elvitte.",
        who: "receptionist",
      },
      "A nyomozó nem mondja ki, mit gondol az olyan aggódó férjről, aki hamis dátumot ír a vendégkönyvbe.",
      { say: "Kinyomtatom magának is. Ingyen. Ingyen, uram, ne nyúljon a zsebébe.", who: "receptionist" },
      "A gép felsír, hosszan, aztán a hőpapír lassan kikúszik a nyílásból.",
      { sfx: "fax" },
      "FAX — FELADÓ: JÓKAI ANTIKVÁRIUM, PÉCS IDŐ: 2006.04.21., PÉNTEK, 19:42",
      "„VIDD EL.",
      "NÁLAD BIZTONSÁGBAN LESZ.",
      "NE ÍRJ, NE HÍVJ.",
      "MAJD ÉN JELENTKEZEM. — G.”",
      { ev: "ch04_faxsheet" },
      {
        say: "És itt a 21-es kulcsa. A lefolyó rossz, különben minden a régi. Azóta nem adtuk ki.",
        who: "receptionist",
      },
      { flag: "ch04_printed" },
      { flag: "ch04_key" },
      "A fejlécet a feladó gépe nyomtatja, és annak az órája csak annyit ér, amilyen pontosan beállították.",
      "Mielőtt bármit építene rá, kell egy másik óra. A pult végén, a gép mellett lapul a naplója.",
    ],
    hany_keller: [
      {
        say: "Magas. Kifogástalanul beszélt angolul, de nem volt angol. A kabátját a melegben sem vette le.",
        who: "receptionist",
      },
      { say: "A saját tollával írt, a zöld tintára külön kényes volt. Az enyémet eltolta.", who: "receptionist" },
      {
        say: "Névnek csak egy betűt írt be. Másnap reggel fizetett, dollárban, és elment a reptérre.",
        who: "receptionist",
      },
      { goto: "hany_talk" },
    ],

    // ------------------------------------------------------------- the fax log
    fax_check: [
      "A napló egy keskeny papírcsík, rajta minden adás és vétel: dátum, idő, oldalszám.",
      "„04.21. 19:59 — vétel, Pécs, 2 oldal.” A fejléc 19:42-t mond. Melyik óra téved, és mennyit?",
      { puzzle: "ch04_clock" },
      "A gép tizenhét percet siet. Amit 19:59-nek ír, az valójában 19:42-kor érkezett.",
      "Április 21-én Kairóban és Pécsett ugyanannyi volt az óra: az egyiptomi nyári időszámítás csak egy héttel később kezdődött.",
      "Két független óra egyezik. A fejléc igazat mond.",
      "Nem illeszkedik: A fax péntek este ment el — a gyilkosság estéjén, Weisz saját kezétől.",
      "„Vidd el.”",
      "Ha Weisz maga adta oda a kötetet Mártának… akkor a gyilkosság éjjelén a könyv már nem is volt a boltban.",
      "Akkor mit vitt el a tettes?",
      "Semmit.",
      "Üres helyet talált.",
      { an: "a2" },
      { ev: "fax" },
      { flag: "ch04_a2" },
      "A nyomozó sokáig nézi a ventilátort. Aztán a telefonközpontot, mintha annak is volna mondanivalója.",
      { goto: "chief_call" },
    ],
    chief_call: [
      "Hany úr bedug egy zsinórt, teker egyet a karon, és átnyújtja a kagylót. Pécs recsegve jelentkezik.",
      { say: "Na, mondja. Ha ilyenkor hív, vagy megtalálta, vagy rosszul alszik.", who: "chief" },
      "A nyomozó felolvassa a faxot, aztán a két időpontot. A vonalban hosszú a csend.",
      { say: "Szép munka, fiam. Most elmondom, mit fog mondani rá az ügyész, hogy ne érje váratlanul.", who: "chief" },
      {
        say: "Ezt: Baráth erről nem tudott. Ő úgy tudhatta, a könyv még a polcon áll. Mehetett érte akkor is, ha a helye már üres volt.",
        who: "chief",
      },
      "Ez igaz. A nyomozó nem szereti, hogy igaz.",
      { say: "A fax a könyvet viszi el a boltból. A tettest nem viszi el onnan. Ezt írja fel magának.", who: "chief" },
      {
        say: "Keresse a lányt. Ő tudja, ki tudott még arról a polcról. És vigyázzon a melegben, ne igyon csapvizet.",
        who: "chief",
      },
      "Kattan a vonal. A nyomozó felírja mindkét mondatot, a csapvizeset is.",
    ],

    // -------------------------------------------------------------------- porter
    sami_first: [
      "A lift mellett kis sámlin ősz portás ül, a galabeján egy régi egyenruhakabát. Abu Sami.",
      "Arabul beszél, meg annyit angolul, amennyit a brit tisztektől az apja hozott haza.",
      { say: "A magyar hölgy? Emlékszem. Mindenre emlékszem, effendi. Csak nem abban a sorrendben.", who: "oldclerk" },
      { flag: "ch04_sami" },
      { goto: "sami_talk" },
    ],
    sami_talk: [
      {
        choice: [
          {
            label: "Mondja el, amire emlékszik",
            if: { not: { ev: "ch04_memo" } },
            steps: [
              {
                say: "A magas úr? Az a lifttel ment fel. Délben. A szerelő akkor csomagolta el a szerszámait, a lift megint járt.",
                who: "oldclerk",
              },
              {
                say: "A hölgy enyvet kért, meg barna papírt. Reggel volt, a kávém még forró. Egy csomagot akart még egyszer betekerni, hogy a sarka meg ne törjön.",
                who: "oldclerk",
              },
              { say: "A bőröndje nehéz volt. Felvittem a liften. A lift még jó volt. Akkor még.", who: "oldclerk" },
              {
                say: "Még aznap éjjel a lépcsőn olvasott egy papírt. Háromszor. A lift akkorra már megállt, azért ült ott.",
                who: "oldclerk",
              },
              {
                say: "A kis üveg enyvet este hozta vissza, és megkérdezte, hol a telefonos fiú. Messzire akart telefonálni.",
                who: "oldclerk",
              },
              {
                say: "Hajnalban ment. A bőröndöt gyalog vittem le. A taxinál azt kérdezte, hogy mondják spanyolul: köszönöm.",
                who: "oldclerk",
              },
              {
                say: "Este láttam a magas urat meg Hany urat. A fejük a faxgép fölött. A liftből láttam, lefelé jövet.",
                who: "oldclerk",
              },
              { ev: "ch04_memo" },
              "Hét emlék, naptár nélkül. A nyomozó mindet leírja, pont úgy, ahogy hallotta.",
              { goto: "sami_talk" },
            ],
          },
          {
            label: "A liftről",
            once: true,
            steps: [
              {
                say: "Ez a lift idősebb nálam. A kar balra: lefelé. Jobbra: fölfelé. Középen: Allah akarata.",
                who: "oldclerk",
              },
              {
                say: "Aki siet, gyalog megy. Aki gyalog megy, az nem mond nekem semmit. Ezért szeretem a liftet.",
                who: "oldclerk",
              },
              { goto: "sami_talk" },
            ],
          },
          {
            label: "A magas úr borravalójáról",
            once: true,
            if: { ev: "ch04_memo" },
            steps: [
              {
                say: "Adott egy tízfontost, és visszakért belőle ötöt. A liftben! Negyven éve ülök itt, nem kért tőlem vissza senki.",
                who: "oldclerk",
              },
              {
                say: "Aki a sajátját költi, az vagy adakozó, vagy fukar. Aki visszakér, az elszámol valakinek. Vagy nem akar.",
                who: "oldclerk",
              },
              {
                say: "A kabátja jó szövet volt, a cipője sarka kopott. Ezt a liftben látni, effendi: az ember a cipőket nézi.",
                who: "oldclerk",
              },
              { goto: "sami_talk" },
            ],
          },
          {
            label: "A hölgyről magáról",
            once: true,
            steps: [
              {
                say: "A keze mindig tiszta volt, de a körme mellett régi enyv. Dolgozó kéz. Nem úrhölgy, több annál.",
                who: "oldclerk",
              },
              {
                say: "A táskáját nem adta ide. Angolul mondta, hogy nem nehéz. Nehéz volt, láttam a vállán.",
                who: "oldclerk",
              },
              { say: "Sírni nem láttam. A lépcsőn sem. Csak sokáig nem állt fel.", who: "oldclerk" },
              { goto: "sami_talk" },
            ],
          },
          {
            label: "Hagyott-e itt valamit?",
            if: { not: { flag: "ch04_tin" } },
            once: true,
            steps: [
              "Abu Sami benéz a sámli alá, és egy lapos pléhdobozt húz elő.",
              { say: "Egy borítékot. Azt mondta: „Gábornak, ha jön érte valaki.” Maga Gábortól jön?", who: "oldclerk" },
              "A nyomozó egy pillanatig hallgat. Aztán azt mondja: igen, Gábor ügyében jött.",
              {
                say: "Akkor a szót is tudja. Azt mondta: aki Gábortól jön, tudja, minek hívta őt Gábor.",
                who: "oldclerk",
              },
              { flag: "ch04_tin" },
              { goto: "sami_talk" },
            ],
          },
          { label: "Elég ennyi", steps: [] },
        ],
      },
    ],

    // ------------------------------------------------------------------- barman
    girgis_first: [
      "A hordóbár félhomályos, a székek régi hordódongákból készültek. A pult mögött Girgis fényesít egy poharat.",
      { say: "Jó napot. Nálam előbb iszunk, aztán emlékszünk. Fordítva nem megy, próbáltam.", who: "bartender" },
      {
        prompt: "Girgis a polcra mutat.",
        choice: [
          {
            label: "Mentás limonádét kér",
            steps: [
              {
                say: "Bölcs választás. Aki délben mást iszik, az este már nem emlékszik, mit kérdezett.",
                who: "bartender",
              },
            ],
          },
          {
            label: "Egy Stella sört kér",
            steps: [{ say: "Stella, hideg. Amennyire itt bármi hideg lehet júniusban.", who: "bartender" }],
          },
        ],
      },
      { flag: "ch04_drink" },
      { goto: "girgis_talk" },
    ],
    girgis_talk: [
      {
        choice: [
          {
            label: "A magyar hölgyről",
            once: true,
            steps: [
              { say: "Teát ivott, mentával. Nem a bárban, a sarokasztalnál, háttal a falnak.", who: "bartender" },
              {
                say: "Aki háttal a falnak ül, az vagy katona volt, vagy nem szeretné, ha valaki hátulról érné utol.",
                who: "bartender",
              },
              { goto: "girgis_talk" },
            ],
          },
          {
            label: "A hamutartóról",
            if: { not: { flag: "ch04_scraps" } },
            steps: [
              "Girgis a pult alól előhúz egy nehéz réz hamutartót. A hamu között fehér papírcsíkok.",
              { say: "Egy magas úr tépte bele, hat hete. Én nem dobok ki semmit, amit nem értek.", who: "bartender" },
              "Gondosan a pultra teríti a cédulákat, mindegyiket az írásos oldalával fölfelé.",
              { flag: "ch04_scraps" },
              { goto: "girgis_talk" },
            ],
          },
          {
            label: "A magas úrról",
            once: true,
            steps: [
              {
                say: "Nem ivott. Állva gyújtott rá, a gyufája kétszer eltört, mire meggyulladt. Káromkodott, nem angolul.",
                who: "bartender",
              },
              {
                say: "Német volt? Talán. Vagy bármi, ami nem arab és nem angol. Nem vagyok professzor.",
                who: "bartender",
              },
              { goto: "girgis_talk" },
            ],
          },
          {
            label: "A hordókról",
            once: true,
            steps: [
              {
                say: "A tisztek idejében söröshordók voltak. Aztán valaki fűrészt fogott, és székek lettek belőlük.",
                who: "bartender",
              },
              { say: "Kényelmetlenek. Ezért nem alszik el rajtuk senki, és ezért jó a forgalom.", who: "bartender" },
              { goto: "girgis_talk" },
            ],
          },
          { label: "Fizet, és feláll", steps: [] },
        ],
      },
    ],

    // -------------------------------------------------------------------- leave
    leave: [
      "A nyomozó visszaadja a kulcsot. Argentína. Egy név, egy körzetszám, és Márta, aki spanyolul tanul köszönni.",
      "A magas úr nem látta a tömböt. Most először talán nem a nyomozó kullog mögötte.",
      {
        choice: [
          {
            label: "Indulás Buenos Airesbe",
            steps: [
              { say: "Effendi. Ha megtalálja a hölgyet, mondja meg neki: a liftet megjavították.", who: "oldclerk" },
              { stamp: "KAIRÓ" },
              { end: true },
            ],
          },
          { label: "Még körülnéz", steps: [] },
        ],
      },
    ],
  },

  evidence: {
    ch04_greenk: {
      name: "K. a vendégkönyvben",
      text: "„04.22. — K. — 19-es.” Zöld tinta, a K szárát ferde vonás keresztezi, mint Osmannál. A 04.25-i és a 04.26-i sor között áll: visszakeltezték.",
    },
    ch04_key21: {
      name: "Kulcskönyv: 21-es",
      text: "„04.26. 22:20 — 21-es kiadva: K. úr (19-es). — H.” Márta 25-én hajnalban leadta a kulcsot. A bejegyzés Hany úr kezétől.",
    },
    ch04_memo: {
      name: "Abu Sami hét emléke",
      text: "Lift, enyv és barna papír, lépcsőn olvasott papír, távoli hívás, hajnali taxi, magas úr, faxgép. Naptár nélkül, összekeverve.",
    },
    ch04_timeline: {
      name: "A két éjszaka rendje",
      text: "Márta megjött, a lépcsőn olvasta a faxot, reggel csomagolt, este telefonált, hajnalban ment. Utána jött a magas úr; este Hany úrral a faxnál.",
    },
    ch04_cover: {
      name: "Weisz fedlapja",
      text: "„…a mellékelt üzenet egy magyar vendégüké… senki másnak ne mutassák meg. Weisz Gábor.” Alul: újranyomás a memóriából, 04.26. 22:14.",
    },
    ch04_faxsheet: {
      name: "A fax másolata",
      text: "Jókai Antikvárium, Pécs, 2006.04.21., péntek, 19:42: „Vidd el. Nálad biztonságban lesz. Ne írj, ne hívj. Majd én jelentkezem. — G.”",
    },
    fax: {
      name: "Kairó: Weisz faxa",
      text: "Kairó: Weisz faxa — „Vidd el, nálad biztonságban lesz.” Feladva: 2006.04.21., péntek, 19:42. A vevő gép naplója, a sietést levonva, ezt megerősíti.",
    },
    ch04_slip: {
      name: "Hívásjegy: +54",
      text: "Április 24., 21:10, 21-es szoba, nemzetközi hívás, hat perc. A számból csak az eleje olvasható: +54, Argentína.",
    },
    ch04_tools: {
      name: "Hajtócsont a 21-esben",
      text: "Könyvkötő csont, barna csomagolópapír nyiradéka, kenderfonál. Márta itt tett még egy réteg papírt a csomagra. A régit nem bontotta fel.",
    },
    ch04_aldana: {
      name: "Aldana, +54 11",
      text: "A jegyzettömb átsatírozva: „Aldana — +54 11. Gábor: ha nincs tovább, hozzá.” A +54 11 Buenos Aires. Márta oda készült.",
    },
    ch04_stubs: {
      name: "Két törött gyufaszál",
      text: "A 21-es párkányán, meggyújtás előtt kettétörve. Valaki itt rossz gyufával próbált rágyújtani.",
    },
    ch04_letter: {
      name: "Márta el nem küldött levele",
      text: "„Gábor, megérkeztem… A csomagot nem bontom ki, ahogy kérted… Vigyázz magadra. — M.” Nem tudta, hogy Weisz már halott.",
    },
  },

  puzzles: {
    ch04_register: {
      kind: "compare",
      title: "Vendégkönyv és kulcskönyv",
      intro:
        "Mindkét könyvet időrendben, a ház rendje szerint vezetik. Jelölje meg azt a két sort, amely nincs rendben.",
      docs: [
        {
          title: "Vendégkönyv, 2006. április",
          style: "ledger",
          lines: [
            { id: "g_talbot", text: "04.22. — J. Talbot, London — 8-as szoba" },
            { id: "g_marta", text: "04.23. — Márta, Pécs — 21-es szoba — 2 éj" },
            { id: "g_ferrand", text: "04.24. — A. Ferrand, Lyon — 14-es szoba" },
            { id: "g_brandt", text: "04.25. — U. Brandt, Graz — 17-es szoba" },
            { id: "g_k", text: "04.22. — K. — 19-es szoba (zöld tintával)" },
            { id: "g_haddad", text: "04.26. — S. Haddad, Alexandria — 5-ös szoba" },
          ],
        },
        {
          title: "Kulcskönyv",
          style: "ledger",
          lines: [
            { id: "k_in", text: "04.23. 22:40 — 21-es kiadva: a magyar hölgy." },
            { id: "k_out", text: "04.25. 05:10 — 21-es leadva. A hölgy elutazott." },
            { id: "k_clean", text: "04.25. 11:00 — 21-es: dugulás, lezárva." },
            { id: "k_k", text: "04.26. 22:20 — 21-es kiadva: K. úr (19-es). — H." },
            { id: "k_gone", text: "04.27. 07:45 — 19-es leadva. Elutazott." },
          ],
        },
      ],
      wrong: ["g_k", "k_k"],
      fail: "Hany úr ártatlanul néz. „Az rendes bejegyzés, uram.” Keressen olyat, ami a dátumok vagy a szobák rendjébe nem fér.",
      hints: [
        "Fiam, a könyv sorban íródik. Aki visszafelé keltez, az vagy téved, vagy hazudik.",
        "Az egyik sor dátuma régebbi, mint a fölötte lévőé. A másikban valaki más szobájának kulcsát kapja meg.",
        "A vendégkönyvben a zöld K. sora, a kulcskönyvben a 04.26-i kiadás a 21-eshez.",
      ],
      solution:
        "A vendégkönyv időrendben íródik, mégis a 04.26. elé került egy 04.22-es sor: visszakeltezték. A kulcskönyvben pedig valaki, aki a 19-esben lakik, a nő kiürült 21-es szobájának kulcsát kapta meg.",
    },

    ch04_nights: {
      kind: "order",
      title: "Abu Sami naptára",
      intro: "Rakja időrendbe. Figyeljen a liftre: az egyszer elromlik, és egyszer megjavítják.",
      items: [
        "Abu Sami a liften viszi fel a magyar hölgy bőröndjét.",
        "Még az érkezés éjjelén a lépcsőn ülve olvas egy papírt, mert a lift már áll.",
        "Reggel enyvet és barna papírt kér, hogy egy csomagot újra betekerjen.",
        "Este visszaadja az enyvet, és távolsági hívást kér.",
        "Hajnalban Abu Sami gyalog viszi le a bőröndöt, a hölgy taxiba ül.",
        "A szerelő elkészül, és délben a magas úr lifttel megy fel.",
        "Este a magas úr és Hany úr a faxgép fölé hajol.",
      ],
      fail: "Abu Sami csóválja a fejét. „A lift, effendi. Amikor megy, megy. Amikor áll, mindenki gyalog jár.”",
      hints: [
        "Fiam, a liftnek három korszaka van: működik, áll, megint működik. Előbb ezt rakja rendbe.",
        "A hölgy érkezése, a lépcsőn olvasás, a reggeli enyv, az esti telefon, a hajnali taxi. Utána jön az idegen.",
        "Lift fel; papír a lépcsőn; enyv; telefon; hajnal; magas úr délben; faxgép este.",
      ],
      solution:
        "Fel a lifttel, papír a lépcsőn, mert a lift már áll, reggel enyv, este telefon, hajnalban gyalog le. Aztán a megjavított lift, a magas úr délben, este a faxgépnél. A magas úr egy nappal később érkezett.",
    },

    ch04_cover: {
      kind: "assemble",
      title: "A fedlap",
      intro: "Illessze össze a csíkokat. A gép saját sora a lap legalján van.",
      style: "fax",
      rows: [
        "JÓKAI ANTIKVÁRIUM, PÉCS — TELEFAX",
        "Tisztelt Porta! A mellékelt üzenet egy magyar",
        "vendégüké, aki vasárnap érkezik. Kérem,",
        "zárt borítékban adják át neki, és senki",
        "másnak ne mutassák meg. Tisztelettel:",
        "Weisz Gábor, antikvárius",
        "— Újranyomás a memóriából: 04.26. 22:14 —",
      ],
      fail: "Girgis félrehajtja a fejét. „Így az úr nem tudott írni. Senki sem tud így írni.”",
      hints: [
        "Fiam, a levél elején a feladó, a végén az aláírás. A közepét a mondat maga fűzi össze.",
        "„Egy magyar” után „vendégüké” jön. „És senki” után „másnak”.",
        "Fejléc, Tisztelt Porta, vendégüké, zárt borítékban, másnak, aláírás, legalul az újranyomás.",
      ],
      solution:
        "Feladó, „Tisztelt Porta”, egy magyar vendégüké, zárt borítékban, senki másnak, aláírás, és legalul a gép sora: újranyomás 04.26-án. Vagyis valaki más is elolvasta.",
    },

    ch04_present: {
      kind: "present",
      title: "Hany úr emlékezete",
      intro: "Minden körben keresse meg a hazugságot, és tegye elé, ami megtöri.",
      speaker: "receptionist",
      rounds: [
        {
          statements: [
            "A hölgy két éjszakát aludt nálunk.",
            "Utána magas európai nem járt itt érdeklődni.",
            "Aki nálunk megszáll, az beírja magát a könyvbe.",
          ],
          lie: 1,
          evidence: ["ch04_greenk", "ch04_timeline"],
          broken: "Hany úr a zöld betűre néz, aztán a lift felé. „Jó. Volt egy K. nevű úr. Sok ember jár itt, uram.”",
          fail: "„Ettől még senki sem érdeklődött.” Mutasson olyat, ami szerint itt volt az az ember.",
        },
        {
          statements: [
            "A faxot borítékban adtam át a hölgynek.",
            "Azt rajta kívül senki sem látta.",
            "A gép a londoni foglalások miatt kell.",
          ],
          lie: 1,
          evidence: ["ch04_cover"],
          broken: "Hany úr sokáig nézi a gép sorát. „Újranyomás.” A hangja elvékonyodik. „Az a gép mindent megjegyez.”",
          fail: "„És ez hol mondja, hogy más is látta?” Olyat keressen, ami a faxot még egyszer kihozta a gépből.",
        },
        {
          statements: [
            "Azon az estén tíz után én már nem voltam a pultnál.",
            "A kulcsokat a kulcstáblán tartjuk.",
            "A lift néha elromlik.",
          ],
          lie: 0,
          evidence: ["ch04_key21"],
          broken: "A saját betűje, a saját kézjegye, 22:20. Hany úr lassan bólint. „Igen. Ott voltam. Még utána is.”",
          fail: "„Ez nem mondja meg, hol voltam én.” Keressen valamit, amit ő maga írt le aznap este.",
        },
      ],
      hints: [
        "Fiam, a recepciós nem gonosz, csak elfogadott valamit, amit nem kellett volna. Mindhárom hazugsághoz van papírod.",
        "Az idegenre a zöld betű, a faxra a fedlap alja, az estére a saját kézírása.",
        "Elsőre a K. bejegyzés, másodikra Weisz fedlapja, harmadikra a kulcskönyv 21-es sora.",
      ],
      solution:
        "Magas idegen igenis kereste: a zöld betű a könyvben. A faxot más is látta: az újranyomás a gép sorában. És tíz után ott volt a pultnál: a saját kezével adta ki a 21-es kulcsát.",
    },

    ch04_clock: {
      kind: "connect",
      title: "Négy időpont",
      intro: "A londoni iroda percre 14:00-kor küld, a kairói naplóban mégis 14:17 áll. Melyik bejegyzés mit bizonyít?",
      left: [
        "A londoni küldemény a naplóban: 14:17",
        "Pécs faxa a kairói naplóban: 19:59",
        "A pécsi gép fejléce: 19:42",
        "Újranyomás a memóriából: 04.26. 22:14",
      ],
      right: [
        "A kairói gép órája tizenhét percet siet",
        "A fax valójában 19:42-kor ért Kairóba",
        "Ennyit mutatott a pécsi órája; magában még nem igazolás",
        "26-án, valójában 21:57-kor valaki újra kinyomtatta",
        "A fax valójában 20:16-kor ért Kairóba",
        "Márta 26-án este vette át a faxot a pultnál",
      ],
      pairs: [0, 1, 2, 3],
      fail: "Hany úr a falióra felé bök. „A gépem siet, uram. Amit leír, abból le kell vonni. Mindig.”",
      hints: [
        "Fiam, előbb azt mérje meg, mennyit téved a kairói gép. A londoni küldemény a hiteles óra.",
        "Tizenhét percet siet. Ezt vonja le a 19:59-ből és a 22:14-ből is. A fejléc a pécsi gép saját órája.",
        "London: a gép siet. 19:59: valójában 19:42. Fejléc: a pécsi óra, magában nem bizonyíték. 22:14: 21:57-es újranyomás.",
      ],
      solution:
        "A londoni küldemény méri meg a gépet: tizenhét percet siet. A 19:59 így 19:42, egyezik a pécsi fejléccel: két független óra. A 22:14 ugyanígy 21:57: valaki öt nappal később újra kinyomtatta.",
    },

    ch04_room: {
      kind: "search",
      title: "A 21-es asztala",
      intro: "Keressen három holmit, amely nem a szállodáé, hanem a vendégé volt.",
      width: DESK_W,
      height: DESK_H,
      paint: paintDesk,
      targets: deskTargets(),
      hints: [
        "Fiam, a szálloda holmiján rajta a szálloda neve, vagy úgyis ott volt mindig. A vendégé a többi.",
        "Egy könyvrestaurátor eszközt hord magával, papírt nyír, és jegyez. Ezt a hármat keresse.",
        "A lapos, világos csont, a barna papírcsíkok a fonallal, és a jegyzettömb.",
      ],
      solution:
        "A hajtócsont, a barna papír a kenderfonállal és a jegyzettömb. Egy könyvrestaurátor holmija: itt még egy réteg papírt tett a csomagra.",
    },

    ch04_box: {
      kind: "lock",
      title: "A pléhdoboz",
      intro: "Hét betűtárcsa. „Aki Gábortól jön, tudja, hogyan hívott engem.”",
      code: "KISLANY",
      clue: "Ahogy Weisz a tanítványát szólította. Ékezet nélkül, hét betű.",
      fail: "A fedél meg sem moccan. Abu Sami türelmesen vár, neki van ideje.",
      hints: [
        "Fiam, nem a nevét kéri. Azt, ahogy az öreg szólította. Ezt Pécsett hallotta valaki.",
        "A takarítónő is mondta, és a notesz is: pedig akkor már nem volt gyerek.",
        "„Kislány”, ékezet nélkül: K, I, S, L, A, N, Y.",
      ],
      solution:
        "KISLANY. Weisz így hívta Mártát, a takarítónő mondta, a noteszben is ott áll. Aki Gábortól jön, ezt tudja.",
    },
  },

  objectives: [
    { text: "Beszéljen a recepcióssal a magyar hölgyről.", done: { flag: "ch04_met" } },
    {
      text: "Nézze át a pulton a vendégkönyvet és a kulcskönyvet.",
      when: { flag: "ch04_met" },
      done: { ev: "ch04_greenk" },
    },
    {
      text: "A lift mellett ülő öreg portás sokat látott. Hallgassa meg.",
      when: { flag: "ch04_met" },
      done: { ev: "ch04_memo" },
    },
    {
      text: "A lift melletti padon rakja sorba, amit Abu Sami mondott.",
      when: { ev: "ch04_memo" },
      done: { ev: "ch04_timeline" },
    },
    {
      text: "A bárban is tudhatnak valamit. Igyon valamit a mixernél.",
      when: { flag: "ch04_met" },
      done: { flag: "ch04_scraps" },
    },
    {
      text: "Illessze össze a mixer céduláit a bárpultnál.",
      when: { flag: "ch04_scraps" },
      done: { ev: "ch04_cover" },
    },
    {
      text: "Szembesítse Hany urat azzal, amit összegyűjtött.",
      when: { all: [{ ev: "ch04_greenk" }, { ev: "ch04_cover" }, { ev: "ch04_timeline" }] },
      done: { flag: "ch04_printed" },
    },
    { text: "Ellenőrizze a fax idejét a gép naplójában.", when: { flag: "ch04_printed" }, done: { flag: "ch04_a2" } },
    { text: "Menjen fel a lifttel a 21-es szobába.", when: { flag: "ch04_a2" }, done: { ev: "ch04_aldana" } },
    { text: "Induljon tovább a szálló bejáratánál.", when: { ev: "ch04_aldana" }, done: { flag: "ch04_done" } },
  ],
};
