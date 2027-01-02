/**
 * Every Hungarian string the interface adds on top of the story draft, in one
 * place so the author can proofread them in one pass. Story lines live in
 * content/ and are not repeated here.
 */
export const T = {
  // title screen
  cities: "Pécs · Isztambul · Kairó · Buenos Aires · Tokió",
  open: "Az akta megnyitása",
  resume: "Folytatás",
  fresh: "Új nyomozás",
  overwrite: "Az új nyomozás felülírja a mentett állást. Biztosan elölről kezdi?",
  keep: "Mégsem",
  restart: "Igen, elölről",
  choose: "választás",
  start: "kezdés",
  endCard: "A zárólap megtekintése",

  // the author's menu of places (#explore)
  places: "helyszínek",
  lookFrom: "Nézet",
  youAreHere: "itt áll",
  backDown: "vissza",

  // chapter and title cards
  cardNext: "Kattintson a folytatáshoz, vagy nyomjon Entert",

  // case file panel
  mismatch: "Nem illeszkedik",
  unknown: "– nem ismert –",
  todo: "Teendő",
  file: "akta",
  help: "súgó és beállítások",
  askKey: "teendő?",
  muted: "Hang kikapcsolva",

  // the open file
  fileTitle: "Nyomozati akta",
  tabs: ["Akta", "Teendők", "Útlevél", "Elhangzottak"],
  anomalies: "Nem illeszkedő részletek",
  evidence: "Bizonyítékok",
  noEvidence: "Még üres.",
  objectives: "Teendők",
  noObjectives: "Most nincs nyitott teendő.",
  passport: "Útlevél",
  noStamp: "még nincs pecsét",
  noLog: "Még semmi sem hangzott el.",
  newStamp: "Új pecsét az útlevélben",
  pageKeys: "lapozás",
  scrollKeys: "görgetés",
  close: "bezárás",
  arrowsLR: "Balra / jobbra",
  arrowsUD: "Fel / le",

  // "what now?"
  whatNow: "Mi a teendő?",
  where: "Merre",
  follow: "kövesse a nyilat ide:",
  here: "itt, Ön mellett:",
  nowhere: "Ha elakadt, a súgóban (H) újrakezdheti a fejezetet.",
  whatNowClose: "bezárás",

  // resuming: what happened before each chapter
  recapTitle: "Korábban történt",
  recapAnomalies: "Ami nem illik a képbe",
  recapLast: "Legutóbb elhangzott",
  recapGo: "Tovább a nyomozáshoz",
  recovered: "A mentett állás megsérült, ezért a fejezet elölről indul.",
  recap: {
    ch01: "Weisz Gábor antikváriust holtan találták a Jókai téri boltjában, a létra tövében. Most a helyszíni szemle folyik.",
    ch02: "A polcról hiányzik a Verne-regény 1875-ös első magyar kiadása. Weisz főkönyvében egy „M.” betű, Isztambul és egy japán előleg szerepel. Most Weisz társát, Baráth Tibort kell meghallgatni.",
    ch03: "Baráth hazudott az estéjéről, ezért őrizetbe vették. A főkönyv „M.” betűje Márta: könyvrestaurátor, aki pénteken Isztambulba repült. A nyomozó utánament.",
    ch04: "Isztambulban kiderült: Márta már a gyilkosság előtt Törökországban volt, és útiköltségre egy másik, saját Vernét adott el Osmannak. Egy magas úr is keresi. Márta Kairóba ment tovább.",
    ch05: "Kairóban előkerült Weisz péntek esti faxa: ő maga küldte el Mártát a könyvvel, hogy biztonságban legyen. A nyom egy Buenos Aires-i gyűjtőhöz, Aldanához vezet.",
    ch06: "Buenos Airesben kiderült: egy Keller nevű ügynök is a kötetet hajszolja – és ott volt Weisz pécsi temetésén. A nyom Tokióba vezet, ahol a vevő, Ito úr vár.",
    ch07: "Tokióban Márta elmondta: Weisz maga bízta rá a kötetet megőrzésre. Ito előlegét Keller vette fel, és Keller a gyilkosság éjjelén Pécsett aludt. Ősz van. Baráth Tibor ügyében kezdődik a tárgyalás.",
    ch08: "A bíróság tizenkét év börtönre ítélte Baráth Tibort, és az ítélet jogerős lett. A négy nem illeszkedő részlet azóta sem hagyja nyugodni a nyomozót. Nyolc év telt el, és ő ma már ügyvéd.",
    ch09: "Az egykori nyomozó ma ügyvéd, és Kelemen doktornővel Baráth Tibor perújítását készíti elő. Baráthtól megkapta a bolt kulcsát. Most Pécsett azt keresi, amire 2006-ban senki sem kérdezett rá.",
    ch10: "Nappal előkerült a kapuzárás rendje, a panzió vendégkönyve, a söröző följegyzése és a vendég fiókjából egy cédula nélküli kulcs. Éjszaka van. Az ügyvéd a boltban rakja össze újra azt az estét.",
    ch11: "Az éjszakai próbák ellentmondanak a vádnak: a létráról látszik az utcai ajtó, a Verne helye már üres volt, és Baráth nem érhetett a kapuhoz zárás előtt. Elrendelték a perújítást: kezdődik a második tárgyalás.",
    ch12: "A törvényszék felmentette Baráth Tibort. Hetekkel később, advent idején csomag érkezik Tokióból az irodába.",
  },

  // help
  helpTitle: "Súgó és beállítások",
  mouseTitle: "Irányítás egérrel",
  mouse: [
    ["Kattintás a padlóra", "odasétál"],
    ["Kattintás valakire", "megszólítja"],
    ["Kattintás valamire", "megvizsgálja"],
    ["Dupla kattintás", "sietve megy"],
    ["Egér valami fölött", "kiírja a nevét"],
    ["Kattintás az E feliratra", "vizsgálat"],
  ] as const,
  controls: "Irányítás billentyűkkel",
  keys: [
    ["WASD vagy nyilak", "járás"],
    ["Shift", "sietés"],
    ["E", "vizsgálat"],
    ["E / Szóköz / Enter", "tovább"],
    ["Fel / le / 1–9", "válaszadás"],
    ["J / Tab", "akta"],
    ["T", "mi a teendő?"],
    ["M", "hang ki és be"],
    ["H", "súgó és beállítások"],
  ] as const,

  // settings
  settings: "Beállítások",
  settingsKeys: "Fel / le: sor · balra / jobbra: állítás · H: bezárás",
  sound: "Hang",
  music: "Zene",
  effects: "Zajok és hatások",
  speed: "Szöveg sebessége",
  speeds: { slow: "lassú", normal: "normál", fast: "gyors", instant: "azonnal" },
  size: "Betűméret",
  sizes: { normal: "normál", large: "nagy" },
  quality: "Képminőség",
  qualities: { auto: "automatikus", high: "magas", low: "alap" },
  look: "Képi világ",
  looks: { pixel: "Pixel", anime: "Anime" },
  highlight: "Vizsgálható helyek jelölése",
  less: "kevesebb",
  more: "több",

  // the save: carrying it elsewhere, starting a chapter over
  codeOpen: "Mentőkód",
  codeTitle: "Mentőkód",
  codeIntro: "A kóddal a mentett állást átviheti másik gépre, vagy félreteheti biztonságból.",
  yourCode: "Az Ön mentőkódja",
  copy: "Kód másolása",
  copied: "Kimásolva.",
  copyByHand: "A kód ki van jelölve: másolja a Ctrl + C billentyűkkel.",
  noSave: "Még nincs mentett állás.",
  paste: "Másik kód betöltése: illessze be ide (Ctrl + V)",
  load: "Betöltés",
  badCode: "Ez nem teljes vagy nem érvényes mentőkód.",
  loadWarn: "A betöltött állás felülírja a mostanit. Biztosan?",
  loadYes: "Igen, betöltöm",
  back: "Vissza",
  shut: "Bezárás",
  restartOpen: "A fejezet újrakezdése",
  restartWarn: "A fejezet elölről indul. Amit ebben a fejezetben talált, azt újra meg kell találnia.",
  restartYes: "Igen, újrakezdem",
  noStorage: "Ez a böngésző nem engedi a mentést. Mielőtt bezárja, kérjen mentőkódot a súgóban (H).",
  brokenSave: "A mentett állás nem olvasható. Ha van mentőkódja, a súgóban (H) betöltheti.",

  // something broke
  crashed: "Valami elromlott. A mentett állás megmaradt.",
  reload: "Újratöltés",
  picture: "Kép",
  fx: { pixel: "Képpontok", outline: "Körvonalak", palette: "Színpaletta", dither: "Szemcsézés" },
  zoom: "Nagyítás",
  fxUndo: "Visszaállítás: ugyanez a billentyű",
  on: "be",
  off: "ki",

  // shown over the scene while the line that says it is up
  verdict: { label: "Ítélet", guilty: "Bűnös", acquittal: "Felmentés" },
  foldKeys: "korábbi fejezetek",
  asked: "Már megkérdezte",
  stopwatch: {
    title: "Stopper",
    route: "a sörözőtől az udvari kapuig",
    paid: "fizetés a sörözőben",
    shut: "kapuzárás",
    arrives: "legkorábban ért volna oda",
  },
  // the papers shown in the retrial
  proofs: {
    pub: "Söröző, Uránváros",
    drinks: ["2 korsó", "3 féldeci", "készpénz"],
    plan: { pension: "PANZIÓ", room: "SZOBA", yard: "UDVAR", shop: "BOLT", gate: "KAPU 22:00", steps: "6 LÉPÉS" },
    fax: {
      from: "Jókai Antikvárium, Pécs",
      day: "péntek",
      text: "Vidd el. Nálad biztonságban lesz. Ne írj, ne hívj. Majd én jelentkezem.",
    },
    hands: ["Pécs, vendégkönyv", "Kairó, vendégkönyv", "Tokió, elismervény", "Buenos Aires, levél"],
    bag: "Udvari ajtó, küszöb. 2006. 04. 22.",
  },

  // end card
  replay: "Újrajátszás elölről",

  // the printed case card that goes with the gift
  cardSheet: {
    kicker: "Ügyiratborító",
    qr: "QR-KÓD HELYE",
    scan: "A nyomozás innen indul. Olvassa be a kódot, vagy nyissa meg a mellékelt fájlt.",
    how: "Számítógépen, egérrel és billentyűzettel játszható.",
    sittings: "Négy-hat óra, több ülésben is: a játék magától ment.",
    keys: "Kattintson oda, ahová menne, vagy arra, amit megnézne · súgó: H",
    print: "Nyomtatás: Ctrl + P (A4, egy oldal)",
  },
};
