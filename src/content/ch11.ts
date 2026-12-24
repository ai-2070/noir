/**
 * ch11 — Trial, again. Pécsi Törvényszék, autumn 2014. The retrial.
 *
 * The prosecutor forwarded the motion, the Pécsi Ítélőtábla ordered the retrial,
 * a new bench hears it (one judge, two lay assessors). The detective is a
 * witness; a young colleague sits as védő. The shop is rebuilt in the courtroom
 * (bizonyítási kísérlet), the reconstruction is given in order, the prosecutor's
 * objections are answered from the file, the judge climbs the ladder and Márta
 * brings the book. The prosecutor himself moves for acquittal on the second day.
 */
import type { Chapter, Cond, Step } from "../core/types";

export const canonChanges = [
  {
    was: "A vád képviselője a második tárgyalási napon ejti a vádat.",
    now: "Az ügyész a második tárgyalási napon a perbeszédében maga indítványozza a felmentést.",
    why: "A vád elejtése az eljárás megszüntetéséhez vezetne, nem felmentő ítélethez. Felmentés akkor lehet, ha az ügyész a perbeszédében ezt indítványozza, és a bíróság ítél.",
  },
];

const flag = (f: string): Cond => ({ flag: f });
const no = (f: string): Cond => ({ not: { flag: f } });
/** Between two beats of the story. */
const during = (from: string, until: string): Cond => ({ all: [flag(from), no(until)] });

/** Each rebuilt piece checks whether it was the last one. */
const builtCheck: Step = {
  if: { all: [flag("ch11_ladder"), flag("ch11_shelf"), flag("ch11_chalk")] },
  then: [{ goto: "built" }],
};

export const ch11: Chapter = {
  id: "ch11",
  title: "A tárgyalás — másodszor",
  dateline: "Pécsi Törvényszék, 2014 ősze",
  set: "court",
  variant: "2014",
  player: "defender",

  intro: [
    "Februárban az indítvány az ügyészségre kerül. Az ügyész a véleményével együtt a Pécsi Ítélőtáblához küldi.",
    "Júniusban a tábla elrendeli a perújítást. Ősszel a Pécsi Törvényszék tárgyalja az ügyet.",
    "Új tanács: egy bíró és két ülnök. Aki 2006-ban ítélt, ebben az ügyben nem ülhet újra.",
    "A vádlottak padján Baráth, ugyanabban a zöld zakóban, mint 2006-ban. Ma két számmal nagy rá.",
    "A védői asztalnál Kelemen doktornő ül. A hajdani nyomozó ma tanú: a folyosón vár, amíg szólítják.",
    "A folyosó padján Márta ül. A térdén barna papírba csomagolt valami. Nem néz rá, de mindkét keze rajta van.",
    { sfx: "door" },
    "A jegyzőkönyvvezető kihajol az ajtón, és a nevét szólítja. Nyolc éve ugyanebben a házban a vád tanúja volt.",
    { say: "Tanú, mondja meg a nevét, a foglalkozását, és hogy milyen kapcsolatban áll az üggyel.", who: "judge" },
    { say: "Ügyvéd vagyok. 2006-ban én vezettem a nyomozást ebben az ügyben.", who: "defender" },
    { say: "Érdeke fűződik az ügy kimeneteléhez?", who: "judge" },
    {
      say: "Igen. Az első ítélet az én nyomozásomra épült. Ha téves, akkor én tévedtem először.",
      who: "defender",
    },
    "A bíró sokáig nézi a szemüvege fölött. Aztán diktál a jegyzőkönyvbe.",
    { say: "Figyelmeztetem, hogy a hamis tanúzást a törvény bünteti. Megértette?", who: "judge" },
    { say: "Megértettem.", who: "defender" },
    "A tanács a védelem indítványára bizonyítási kísérletet rendelt el. A bolt szűk a tanácsnak, ezért a teremben állítják fel, a 2006-os fotók szerint.",
    "A védő nem beszédet tart.",
    "Tanúként nem is tarthatna.",
    "Felépítteti a termben a boltot.",
    { flag: "ch11_start" },
  ],

  hotspots: [
    // --------------------------------------------------------- the shop, rebuilt
    {
      id: "ch11.ladder",
      set: "court",
      at: "ladder",
      label: "A létra",
      when: during("ch11_start", "ch11_ladder"),
      steps: [
        "Ugyanaz a létra. A boltból hozták át, lepecsételve. Az ötödik fok most is reccsen.",
        "A teremőr felállította, de egy tenyérrel odébb, mint a fotón. Egy tenyér, és már más a látószög.",
        "A lábát a boltban lemért négy porfolt szerint igazítják helyre. A teremőr mérőszalaggal méri, a jegyzőkönyvvezető írja.",
        { flag: "ch11_ladder" },
        builtCheck,
      ],
    },
    {
      id: "ch11.shelf",
      set: "court",
      at: "shelf",
      label: "A polcsor",
      when: during("ch11_start", "ch11_shelf"),
      steps: [
        "Két magas polcsor, ahogy a hátsó ajtó előtt álltak. A könyvek helyén most kartondobozok, a magasságuk centire egyezik.",
        "A legfelső polcon egyetlen hely marad üresen. Pontosan akkora, mint az 1875-ös kötet.",
        { flag: "ch11_shelf" },
        builtCheck,
      ],
    },
    {
      id: "ch11.chalk",
      set: "court",
      at: "evidence_table",
      label: "Kréta és fotók",
      when: during("ch11_start", "ch11_chalk"),
      steps: [
        "A tárgyi bizonyítékok asztalán a 2006-os helyszíni fotók, sorban, a helyszínelő számozásával.",
        "A krétavonalakat tegnap este húzták meg.",
        { say: "Elnök úr, két vonal rossz helyen van. Megengedi, hogy kijavítsam?", who: "defender" },
        { say: "Tegye meg. A jegyzőkönyv rögzíti.", who: "judge" },
        "Az ügyvéd letérdel, és kijavítja a két vonalat: az utcai ajtó befelé nyílik, fölötte a csengő.",
        "A hátsó ajtó zsanérja a polc felőli oldalon van. Nyitva maga is takar egy sarkot.",
        { sfx: "tick" },
        "Aztán a lámpa, a test helye. Nyolc éve ezt más rajzolta meg. Ő csak aláírta.",
        { flag: "ch11_chalk" },
        builtCheck,
      ],
    },

    // ------------------------------------------------------ the reconstruction
    {
      id: "ch11.witness",
      set: "court",
      at: "witness",
      label: "A tanúk helye",
      when: during("ch11_built", "ch11_ordered"),
      steps: [
        { say: "Kérem, mondja el, mit állapított meg. Sorban.", who: "judge" },
        {
          say: "Először a hely: honnan jött a támadó, mit talált, merre ment el. Aztán az idő: mikor zárult be az udvar, és ki volt bent.",
          who: "defender",
        },
        { puzzle: "ch11_order" },
        "Kelemen doktornő egyenként teszi a bírói asztalra a mellékleteket. A számozásuk a tanú mondatait követi.",
        {
          say: "A 2006-os jegyzőkönyvben van egy sor: az udvari ajtó kulcsa nincs meg. Miért nem kereste?",
          who: "judge",
        },
        "Ezt a kérdést várta. Nyolc éve senki nem tette fel neki.",
        {
          say: "Mert nem kellett a történetemhez. A társnak utcai kulcsa volt, hátsó ajtó nem kellett hozzá.",
          who: "defender",
        },
        { say: "Pedig a zár kívülről is zárható. Aki a kulcsot elvitte, az az udvar felé ment el.", who: "defender" },
        "A bíró lassan diktálja a jegyzőkönyvbe. Baráth felemeli a fejét, és először néz egyenesen a tanúra.",
        { flag: "ch11_ordered" },
      ],
    },
    {
      id: "ch11.climb",
      set: "court",
      at: "ladder",
      label: "A bíró és a létra",
      when: during("ch11_ordered", "ch11_climbed"),
      steps: [
        "Kelemen doktornő feláll. „A védelem indítványozza, hogy a tanács elnöke maga győződjön meg a látószögről.”",
        // the bench empties and the judge walks out onto the shop floor
        { flag: "ch11_judge_down" },
        { sfx: "footstep" },
        "Az elnök lejön a pulpitusról, átvág a krétavonalakon, és megáll a létra lábánál.",
        "A bírót meghívja a létra tetejére — a bíró, némi habozás után, felmászik, és lenéz az utcai ajtóra.",
        { sfx: "footstep" },
        "A teremőr mindkét kezével fogja a létrát. A bíró a talárt a térde fölé húzza. Az ötödik fok megreccsen.",
        // he is up the ladder: what the screen shows next is what he sees
        { flag: "ch11_judge_up" },
        { view: "ladder_top" },
        "Hosszan néz.",
        "A teremben csend.",
        { say: "Innen az utcai ajtót látom. A csengőt is.", who: "judge" },
        { say: "Azt a sarkot ott hátul, a polcok mögött, nem.", who: "judge" },
        { view: null },
        { flag: "ch11_judge_off" },
        { sfx: "footstep" },
        "A bíró lemászik. A talárja ujján porcsík, és nem söpri le.",
        { say: "Jegyzőkönyvbe: a tanács elnöke a látószöget maga ellenőrizte.", who: "judge" },
        { flag: "ch11_climbed" },
      ],
    },
    {
      id: "ch11.exhibits",
      set: "court",
      at: "evidence_table",
      label: "Az idő bizonyítékai",
      when: during("ch11_climbed", "ch11_exhibits"),
      steps: [
        "Aztán a stopper.",
        { sfx: "stopwatch" },
        "Huszonhat perc a sörözőtől az udvari kapuig. A teremőr maga is végigment rajta, és huszonhetet mért.",
        "Az utcai oldal.",
        {
          say: "A redőny hatkor lement, és amíg ott ültem, meg se moccant. A derekam miatt éjfél utánig ültem az ablakban.",
          who: "neighbor",
        },
        "A blokk.",
        "A csapos a tanúk helyére áll, és a sapkáját gyűrögeti.",
        { say: "Az utolsó forintját a pulton hagyta. Buszra se maradt neki. Gyalog indult, láttam.", who: "barkeep" },
        { say: "És ha mégis volt bérlete?", who: "prosecutor" },
        {
          say: "A menetrend szerint a fizetése után a legközelebbi busz 22:01-kor indult. Bérlettel is később ért volna oda.",
          who: "defender",
        },
        { say: "Nyolc év után erre hogy emlékszik?", who: "prosecutor" },
        {
          say: "Mert visszaszólt az ajtóból: a többit majd Gábor kifizeti. Ilyet nálam senki nem mondott.",
          who: "barkeep",
        },
        "Baráth lehajtja a fejét.",
        "A kapuzárás.",
        "A közös képviselő a kabátja alól veszi elő a füzetet, és csak a bíró kezébe adja.",
        { say: "„22.00: kapu zárva. W. úr az udvari ajtajában, jó éjt köszön.” Aznap este írtam.", who: "caretaker" },
        { say: "Kapukulcsot csak a lakók kaptak. Baráth úrnak sosem volt.", who: "caretaker" },
        { say: "Tíz után senki nem engedett be senkit. Másnap végigkérdeztem a házat.", who: "caretaker" },
        "A panzió alaprajza.",
        "A panziós asszony a rajzra bök: a vendégszoba ajtaja az udvarra nyílik, hat lépésre a bolt hátsó küszöbétől.",
        { say: "A magas úr reggel hatkor ment el, kapunyitáskor. A számlát este kifizette előre.", who: "pensioner" },
        "Aztán a bíró elé teszi a lepecsételt borítékot: a kulcsot az udvari szoba fiókjából.",
        "A zárszakértő a boltból kiszerelt záron próbálja ki, a tanács előtt. A kulcs könnyen fordul: zár, és nyit.",
        "Nyolc évig senki sem tudta, mit nyit. Most a jegyzőkönyvben áll.",
        "A kairói fax.",
        { sfx: "paper" },
        "A 2006-os jogsegélykérelmekre nyolc év alatt nem jött válasz. A megismételtekre igen.",
        "A szálloda gépi naplója és a fax hitelesített másolata: „Vidd el. Nálad biztonságban lesz.” Péntek, 19:42.",
        "Megjött a török jogsegély is: a határforgalmi adat szerint Márta április 21-én, helyi idő szerint 17:50-kor lépett be.",
        "Japán pecséttel érkezett a hívásnapló is: Keller pécsi idő szerint 22:12-kor telefonált Tokióba. „Ma éjjel meglesz.”",
        "Aztán az igazságügyi írásszakértő: a pécsi és a kairói vendégkönyv, a tokiói elismervény, a Buenos Aires-i levél aláírása egy kéztől való.",
        "Zöld tinta. A nagy K szárán ferde vonás.",
        "Az arcképszakértő a temetési fotót vetette össze Keller útlevélképeivel: a hátsó sorban ő áll.",
        "És a kairói vendégkönyv: a 25-ei sor alatt a magas úr 22-ére írta be magát. Aki ártatlan, nem keltez vissza.",
        "Egy kis bűnjeltasak 2006-ból: kettétört gyufaszál az udvari ajtó küszöbéről. Weisz nem dohányzott.",
        "Végül a jegyzőkönyvvezető felolvassa a takarítónő 2006-os vallomását: „Gábor úr mindig maga ment föl. Vevőt soha nem engedett a létrára.”",
        { ev: "ch11_expert" },
        { ev: "ch11_experiment" },
        "Az ügyész végig jegyzetel. Amikor a jegyzőkönyvvezető a végére ér, leteszi a tollat, és feláll.",
        { flag: "ch11_exhibits" },
      ],
    },

    // ------------------------------------------------------------ the objections
    {
      id: "ch11.objections",
      set: "court",
      at: "prosecutor",
      label: "Az ügyész",
      when: during("ch11_exhibits", "ch11_answered"),
      steps: [
        {
          say: "Mielőtt bármit mondanék: nekem is az a dolgom, hogy ne ítéljenek el ártatlant. Ezért kérdezek.",
          who: "prosecutor",
        },
        { puzzle: "ch11_objections" },
        { say: "Még egy kérdés, ez már nem az iratokról. Mikor kételkedett először?", who: "prosecutor" },
        { say: "Az ítélet napján, éjjel, a konyhaasztalnál. Négy apróság nem fért a képbe.", who: "defender" },
        { say: "És mit kezdett velük?", who: "prosecutor" },
        {
          say: "Semmit. A papírok már bent voltak az aktában, mellőzve. Letettem az aktát. Nyolc évre.",
          who: "defender",
        },
        "A teremben senki nem mozdul. Ezt nem kellett volna mondania, és ezt nem lehetett kihagyni.",
        { say: "Köszönöm. Több kérdésem nincs.", who: "prosecutor" },
        "Az ügyész leül, és sokáig nézi a saját jegyzeteit. Aztán az egészet áthúzza egyetlen vonallal.",
        { flag: "ch11_answered" },
      ],
    },
    {
      id: "ch11.juror",
      set: "court",
      at: "assessor",
      label: "Az ülnök kérdése",
      when: during("ch11_answered", "ch11_juror"),
      steps: [
        "Az egyik ülnök, ősz hajú asszony, harminc évig könyvtáros volt. Eddig egyszer sem szólt. Most jelentkezik.",
        {
          say: "Egy dolgot nem értek. A sértett hátul beengedett valakit. Miért nem lehetett az a társa? Őt ismerte.",
          who: "juror",
        },
        { puzzle: "ch11_backdoor" },
        "Az asszony bólint, felír egy szót, és kétszer aláhúzza.",
        { say: "Köszönöm. Szólítsák a következő tanút: Márta asszonyt.", who: "judge" },
        { sfx: "door" },
        { flag: "ch11_juror" },
        { flag: "ch11_marta_in" },
      ],
    },

    // ---------------------------------------------------------------- the book
    {
      id: "ch11.marta",
      set: "court",
      at: "marta",
      label: "Márta",
      when: during("ch11_marta_in", "ch11_book"),
      steps: [
        "A tokiói trezorból hazatért, érintetlen kötet — Márta hozza be, két kézzel, úgy, ahogy nyolc éve őrzi.",
        "Az asztalra teszi a barna csomagot. A papírt maga bontja ki, lassan, ahogy restaurátor bont.",
        "Vörös vászonkötés, aranyozott cím. Utazás a Föld körül nyolczvan nap alatt. 1875.",
        { say: "Honnan van ez a könyv?", who: "judge" },
        { say: "Gábor adta a kezembe, a boltban, péntek reggel. „Vidd el” – ezt mondta.", who: "marta" },
        { say: "Azt mondta, a tokiói úr embere már kétszer járt nála.", who: "marta" },
        { say: "Aznap már repültem. A faxát Kairóban kaptam meg, a szállodában.", who: "marta" },
        { say: "Miért nem jelentkezett 2006-ban?", who: "prosecutor" },
        "Márta sokáig a könyvet nézi, nem az ügyészt.",
        {
          say: "Mert azt kérte, ne írjak, ne hívjak. Mire megtudtam, hogy meghalt, ez volt az utolsó kérése. Nem mertem megszegni.",
          who: "marta",
        },
        { say: "Nyolc éve megmondtam: ha a bíróság kéri, a kezébe adom. Akkor nem kérte senki. Tessék.", who: "marta" },
        "A bíró a könyvet nem veszi el rögtön. Előbb a talárjába törli a tenyerét.",
        "Ahogy a bíró fellapozza, az előzéklap mögül bolti cédula csúszik elő, apró, dőlt betűkkel: „Márta őrzi. 2006. IV. 21.”",
        "Márta a szájához emeli a kezét. Ezt ő sem látta: a csomagot nyolc éve nem bontotta ki.",
        { ev: "ch11_book" },
        { flag: "ch11_book" },
        { goto: "second_day" },
      ],
    },

    // ------------------------------------------------------------- the corridor
    {
      id: "ch11.corridor",
      set: "court",
      at: "door",
      label: "A folyosóra",
      when: during("ch11_verdict", "ch11_done"),
      steps: [
        { sfx: "door" },
        "A folyosón Baráth megáll a védő előtt.",
        "Sokáig nem szól.",
        "A kezében a börtönből hozott vászonszatyor: benne a szemüvege tokja és egy könyvtári könyv, amit elfelejtett leadni.",
        "Aztán csak ennyit:",
        { say: "Maga tartóztatott le.", who: "barath" },
        { say: "És maga hozott ki.", who: "barath" },
        {
          say: "Nem tudom, melyikért vagyok hálásabb — de azt tudom, hogy mindkettőt ugyanaz az ember csinálta: aki nem tudott aludni az aktától.",
          who: "barath",
        },
        "Az ügyvéd nem felel. Nincs rá jó mondata, és rosszat most nem akar mondani.",
        "Baráth bólint, és elindul a lépcső felé. Az alján egy harminc körüli férfi áll, a karján egy régi télikabát.",
        "Abban a kabátban volt a blokk. Baráth a második fokon megáll, a korlátba kapaszkodik. Aztán lemegy a fiához.",
        { flag: "ch11_done" },
        { end: true },
      ],
    },

    // --------------------------------------------------------- the courtroom
    {
      id: "ch11.kelemen",
      set: "court",
      at: "defense",
      label: "Kelemen doktornő",
      steps: [
        {
          if: flag("ch11_verdict"),
          then: ["„A kártalanításról majd holnap” – súgja. Baráth meg sem hallja."],
          else: [
            {
              if: flag("ch11_exhibits"),
              then: [
                "Tanúval a teremben nem tanácskozik. A folyosón még azt kérte: „Ne magyarázkodjon. Feleljen a kérdésre, egy mondattal. Aztán várjon.”",
              ],
              else: [
                "Nem fordul felé. A tárgyalás előtt, a folyosón még azt mondta: „Csak azt mondja, amit látott és mért. A következtetés a tanácsé.”",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "ch11.accused",
      set: "court",
      at: "accused",
      label: "A vádlott padja",
      when: during("ch11_built", "ch11_verdict"),
      steps: [
        "Baráth nem néz a felépített boltra. Aztán mégis odanéz, a polcra, ahol az üres hely van.",
        { say: "Gábor oda mindig maga ment föl. Engem sem engedett.", who: "barath" },
      ],
    },
    {
      id: "ch11.gallery",
      set: "court",
      at: "gallery",
      label: "A hallgatóság",
      steps: [
        "A hátsó sorban az öreg főnök ül, kalapja a térdén. Kétszer köhög, hogy észrevegyék.",
        { say: "Ne nézzen rám, fiam. Nem maga miatt jöttem. A méhek megvannak nélkülem.", who: "chief" },
      ],
    },
    {
      id: "ch11.clerk",
      set: "court",
      at: "clerk",
      label: "A jegyzőkönyvvezető",
      steps: [
        "A jegyzőkönyvvezető gyorsan gépel. A képernyőn egy idézet az ügyvéd saját 2006-os jelentéséből, dőlt betűvel.",
        "„A vádlott a kérdéses időben a helyszínen tartózkodhatott.” Akkor azt hitte, ez óvatos mondat.",
      ],
    },
  ],

  actors: [
    {
      who: "judge",
      set: "court",
      at: "judge",
      pose: "sit",
      when: { any: [no("ch11_judge_down"), flag("ch11_climbed")] },
    },
    // three rungs up, while the view from the top is on screen
    {
      who: "judge",
      set: "court",
      at: "ladder_rung",
      pose: "climb",
      when: { all: [flag("ch11_judge_up"), no("ch11_judge_off")] },
    },
    // at the foot of the ladder, before he goes up and after he comes down
    {
      who: "judge",
      set: "court",
      at: "shelf",
      pose: "stand",
      when: {
        all: [flag("ch11_judge_down"), no("ch11_climbed"), { any: [no("ch11_judge_up"), flag("ch11_judge_off")] }],
      },
    },
    { who: "juror", set: "court", at: "assessor", pose: "sit" },
    { who: "juror", set: "court", at: "assessor2", pose: "sit" },
    { who: "guard", set: "court", at: "guard", pose: "stand", when: no("ch11_verdict") },
    { who: "prosecutor", set: "court", at: "prosecutor", pose: "sit" },
    { who: "lawyer", set: "court", at: "defense", pose: "sit" },
    { who: "chief", set: "court", at: "gallery", pose: "sit" },
    { who: "barath", set: "court", at: "accused", pose: "sit", when: no("ch11_verdict") },
    { who: "barath", set: "court", at: "door", pose: "stand", when: flag("ch11_verdict") },
    { who: "marta", set: "court", at: "marta", pose: "stand", when: flag("ch11_marta_in") },
  ],

  scripts: {
    built: [
      "A teremőr hátralép. A terem közepén ott a bolt: létra, polcsor, két ajtó helye, a földön fehér vonalak.",
      "Az ajtók szöge, kréta a padlón.",
      "Baráth előrehajol a padon. Nyolc éve látta utoljára.",
      { flag: "ch11_built" },
    ],
    second_day: [
      { card: { title: "A második tárgyalási nap" } },
      "Reggel kilenc. Az ablakon át ferde, őszi fény esik a felépített boltra. A krétát éjjel senki nem törölte le.",
      { say: "A bizonyítást befejezettnek nyilvánítom. A perbeszédek következnek.", who: "judge" },
      "Az ügyész a második tárgyalási napon a perbeszédében maga indítványozza a felmentést.",
      {
        say: "A bizonyítékok szerint a bűncselekményt nem a vádlott követte el. Indítványozom, hogy a Tisztelt Törvényszék mentse fel.",
        who: "prosecutor",
      },
      "Kelemen doktornő védőbeszéde három mondat. A harmadik: „Nincs mit hozzátennem.”",
      { say: "Vádlott, öné az utolsó szó.", who: "judge" },
      "Baráth elsőre nem tud felállni. Másodszorra sikerül.",
      {
        say: "Nyolc évig mondtam, hogy nem én voltam. Most nem mondom. Most a szoba mondta el helyettem.",
        who: "barath",
      },
      { card: { title: "Magyarország nevében" } },
      {
        say: "A törvényszék a Baranya Megyei Bíróságnak az ítélőtábla által helybenhagyott ítéletét hatályon kívül helyezi.",
        who: "judge",
      },
      {
        say: "Baráth Tibort az ellene emberölés bűntette miatt emelt vád alól felmenti, és elrendeli a szabadon bocsátását.",
        who: "judge",
      },
      { sfx: "acquittal" },
      "Az ítélet: FELMENTÉS.",
      "Az ügyész tudomásul veszi. A vádlott és a védő is. Az ítélet jogerős.",
      "Baráth Tibor szabad.",
      "Az ügyészség a panzió egykori vendége ellen új nyomozást rendelt el.",
      "Keller ellen nemzetközi elfogatóparancs van érvényben.",
      "A terem lassan ürül. Baráth a könyvet nézi a bírói asztalon, aztán Mártához hajol.",
      {
        say: "Gábor rád bízta. Döntsd el te, kié legyen. Nekem elég, ha nem teszik pénzzé.",
        who: "barath",
      },
      { flag: "ch11_verdict" },
    ],
  },

  evidence: {
    ch11_experiment: {
      name: "Bizonyítási kísérlet jegyzőkönyve",
      text: "A tanács elnöke a létra tetejéről maga látta: az utcai ajtó és a csengő szemben, a hátsó ajtó a polcok takarásában.",
    },
    ch11_expert: {
      name: "Írásszakértői vélemény",
      text: "A pécsi és a kairói vendégkönyv, a tokiói elismervény és a Buenos Aires-i levél aláírása ugyanattól a kéztől származik: Kellerétől.",
    },
    ch11_book: {
      name: "Az 1875-ös kötet",
      text: "Weisz péntek reggel adta át Mártának; benne cédula: „Márta őrzi. 2006. IV. 21.” A gyilkosság éjjelén nem volt a boltban.",
    },
  },

  puzzles: {
    ch11_order: {
      kind: "order",
      title: "A rekonstrukció",
      intro:
        "Először a hely: honnan jött a támadó, mit talált, merre ment el. Aztán az idő: a kapu, Baráth útja, ki volt bent.",
      items: [
        "A létráról látszik az utcai ajtó: onnan nem lehetett meglepni",
        "A támadó a hátsó ajtón jött, Weisz maga engedte be",
        "A Verne helye üres volt: a kötet péntek reggel elment",
        "A támadó kívülről zárta be a hátsó ajtót, és elvitte a kulcsot",
        "A kapu 22:00-kor zárt, Weisz akkor még az ajtajában állt",
        "Baráth 21:38-as blokkja és 26 perc út: legkorábban 22:04",
        "Aki tíz után a kapun belül volt: a panzió vendége",
      ],
      fail: "A bíró felnéz. A sorrend ugrál a hely és az idő között, és az ülnökök elvesztik a fonalat.",
      hints: [
        "Fiam, a bíróság nem a történetet kéri, hanem a bizonyítást. Hely, aztán óra.",
        "Kezdje azzal, ami kizárja az utcai ajtót. Az időnél előbb a kapu, aztán Baráth, végül a vendég.",
        "Látószög, hátsó ajtó, üres hely, bezárt ajtó, kapu, huszonhat perc, panzió.",
      ],
      solution:
        "Látószög, hátsó ajtó, üres hely, bezárt ajtó; aztán a kapu, a huszonhat perc és a panzió. Előbb a hely, aztán az óra: így nem hagy rést.",
    },
    ch11_objections: {
      kind: "present",
      title: "Az ügyész ellenvetései",
      intro: "Körönként egy állítás nem áll meg. Jelölje meg, és mutassa fel, ami megdönti.",
      speaker: "prosecutor",
      rounds: [
        {
          statements: [
            "A vádlottnak volt kulcsa a bolt utcai ajtajához.",
            "A sértett hatkor lehúzta a bolt redőnyét.",
            "A vádlott este tízkor is fölhúzhatta: a téren senki sem figyelt.",
          ],
          lie: 2,
          evidence: ["ch09_quiet"],
          broken:
            "„Figyelt valaki. Sipos Ferenc a nyitott ablaknál ült éjfélig: se redőny, se csengő. Az utcai ajtón senki nem ment be.”",
          fail: "Ez nem mondja meg, hallotta-e valaki a redőnyt. Ki lakik szemben?",
        },
        {
          statements: [
            "A vádlottnak volt kulcsa a bolt utcai ajtajához.",
            "A sértettet a létra tövében találták meg.",
            "A vádlott észrevétlenül jött be, a létrán álló sértett nem láthatta.",
            "Az utcai ajtó fölött rézcsengő lóg.",
          ],
          lie: 2,
          evidence: ["sightline", "ch11_experiment"],
          broken:
            "„A tanács elnöke maga látta: a létrával szemben ott az ajtó, fölötte a csengő. Ott nem lehet észrevétlenül bejönni.”",
          fail: "Ez nem mondja meg, mit lát az, aki a létrán áll.",
        },
        {
          statements: [
            "A hiányzó kötet értékes első kiadás.",
            "A vádlott akkoriban pénzre szorult.",
            "A sértett éppen a kötetet akarta levenni neki, azért ment fel a létrára.",
            "A kötet nem került elő a vádlottnál.",
          ],
          lie: 2,
          evidence: ["empty_shelf", "ch11_book", "marta_kept", "fax"],
          broken:
            "„Nem volt mit levennie: a könyv reggel elment. Mindig maga ment föl, hát fölment, hogy megmutassa a puszta deszkát.”",
          fail: "Az ügyész a kötetről beszél. Azt mutassa meg, hol volt a kötet azon az éjjelen.",
        },
        {
          statements: [
            "A blokkot a vádlott fia találta meg egy télikabát bélésében.",
            "A blokkon 21:38 áll.",
            "A blokkon nincs név: semmi nem mutatja, hogy a vádlott fizetett.",
            "A 2006-os bíróság a blokkot hiteltelennek tartotta.",
          ],
          lie: 2,
          evidence: ["ch10_barkeep", "receipt"],
          broken:
            "„A blokkon nincs név, de van csapos, és van füzete. Látta, ki teszi le az utolsó forintját, és ki indul gyalog.”",
          fail: "A papír nem mond nevet. Ki tudja a nevet a papír mellé tenni?",
        },
        {
          statements: [
            "A sértett április 8-án levelet írt Márta asszonynak.",
            "A levél szerint a vádlott akkor bármit eladott volna.",
            "A levélben a sértett a vádlottól féltette az életét.",
            "A levelet 2006-ban maga a tanú hozta haza.",
          ],
          lie: 2,
          evidence: ["ch06_letter"],
          broken:
            "„Olvassa végig, ügyész úr. Aki nem tetszik neki, a tokiói úr embere. Tibortól az eladást féltette, nem az életét.”",
          fail: "Az ügyész a levélre hivatkozik. Magából a levélből kell megmutatni, kitől tartott a sértett.",
        },
        {
          statements: [
            "A panzióban április 21-én egy Keller nevű vendég aludt.",
            "A temetési fényképen látható magas férfi ott volt a sértett temetésén.",
            "A pécsi vendégnek semmi köze nem volt a kötethez.",
            "Kellert mind a mai napig nem találták meg.",
          ],
          lie: 2,
          evidence: ["ch06_call", "ito_advance", "ch11_expert", "ch06_case"],
          broken:
            "„Előleget vett fel a kötetre, zöld K-val írt alá Pécsett is, és 22:12-kor azt telefonálta: ma éjjel meglesz.”",
          fail: "Mutasson valamit, ami a vendéget és a könyvet egy mondatba hozza.",
        },
      ],
      hints: [
        "Fiam, az ügyész nem hazudik. Ott téved, ahol feltételez. Keresse a feltételezést.",
        "Redőny: a szemközti ablak. Ajtó: a létra. Könyv: hol volt. Blokk: aki látta. Levél: a levél. Vendég: miért jött.",
        "„Senki sem figyelt”: postás. „Észrevétlenül”: látószög. „Levenni”: a Verne helye. „Nincs név”: csapos. „Életét”: levél. „Semmi köze”: hívás.",
      ],
      solution:
        "A redőnyt a postás, a csengőt a látószög, a létrát a Verne üres helye, a nevet a csapos, a félelmet maga a levél, a vendéget a hívás dönti meg. Az ügyész mindig ott téved, ahol feltételez.",
    },
    ch11_backdoor: {
      kind: "quiz",
      title: "Az ülnök kérdése",
      intro: "A sértett a hátsó ajtón engedett be valakit. A vádlott harminc éve dolgozott mellette: miért ne őt?",
      question: "Miért nem lehetett Baráth az, aki a hátsó ajtón bejött?",
      options: [
        {
          text: "A kapu 22:00-kor zárt, és Baráth sosem kapott hozzá kulcsot",
          fail: "Ettől még tíz előtt bemehetett volna az udvarba. Miért nem tehette?",
        },
        {
          text: "A blokk szerint 21:38-kor Uránvárosban fizetett, tehát nem volt a boltnál",
          fail: "21:38 után is telt még az idő. Mi akadályozta meg, hogy visszaérjen?",
        },
        {
          text: "Nem volt udvari kulcsa, a hátsó ajtót nem tudta volna kinyitni",
          fail: "A sértett maga engedte be a látogatót. Ehhez nem kellett kulcs.",
        },
        { text: "Gyalog 22:04 előtt nem ért volna a kapuhoz, az tízkor zárt, és kulcsa nem volt", correct: true },
      ],
      hints: [
        "Fiam, ne azt nézze, ki mit érzett. Azt, hogy ki hol lehetett.",
        "Két adat kell: mikor zárt a kapu, és mennyi a séta a sörözőtől.",
        "A kapu 22:00-kor zárt, kulcsa nem volt hozzá, és leghamarabb 22:04-re ért volna oda.",
      ],
      solution:
        "Mert az udvarba nem jutott volna be. A kapu 22:00-kor zárt, kulcsa nem volt hozzá, gyalog pedig leghamarabb 22:04-re ért volna oda.",
    },
  },

  objectives: [
    { text: "Állítsa a létrát a fotók szerinti helyére.", done: flag("ch11_ladder") },
    { text: "Ellenőrizze a polcsort.", done: flag("ch11_shelf") },
    { text: "A bizonyítékok asztalánál: igazítsa helyre a krétát.", done: flag("ch11_chalk") },
    { text: "Álljon a tanúk helyére, és mondja el sorban.", when: flag("ch11_built"), done: flag("ch11_ordered") },
    { text: "Kérje a bírót a létrához.", when: flag("ch11_ordered"), done: flag("ch11_climbed") },
    { text: "Az asztalnál: az idő bizonyítékai.", when: flag("ch11_climbed"), done: flag("ch11_exhibits") },
    { text: "Feleljen az ügyész ellenvetéseire.", when: flag("ch11_exhibits"), done: flag("ch11_answered") },
    { text: "Az egyik ülnöknek kérdése van.", when: flag("ch11_answered"), done: flag("ch11_juror") },
    { text: "Márta a teremben van.", when: flag("ch11_juror"), done: flag("ch11_book") },
    { text: "Menjen ki a folyosóra.", when: flag("ch11_verdict"), done: flag("ch11_done") },
  ],
};
