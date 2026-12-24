/**
 * ch12 — Koda. The law office, the week before Christmas 2014. A parcel from
 * Tokyo. No puzzles: a few things to look at, then the book, then home across
 * Széchenyi tér under the Advent lights, where the case is closed. The UI's end
 * card carries the struck-through line, the dedication and the greeting.
 */
import type { Chapter, Cond } from "../core/types";

export const canonChanges = [
  {
    was: "Cherchez la femme. — Cherchez la vérité.",
    now: "A zárókártyán: az első mondat áthúzva, alatta a második.",
    why: "A gondolatjel helyett a látvány mondja el ugyanazt: a régi tanácsot áthúzta az igazság.",
  },
];

const no = (f: string): Cond => ({ not: { flag: f } });

export const ch12: Chapter = {
  id: "ch12",
  title: "Kóda — az utolsó példány",
  dateline: "Hetekkel később",
  set: "office",
  variant: "koda",
  player: "defender",

  intro: [
    "Advent. A Mecsek felől hó szállingózik, az irodában gyertya ég, a macska a radiátornak dőlve alszik.",
    "Márta a tárgyalás után visszarepült Tokióba. A kötetet a bíróság megőrzésre neki adta ki. Azóta Weisz örököse, egy unokahúga, írásban Mártának ajándékozta.",
    "Hetekkel később csomag érkezik az ügyvédi irodába.",
    "Barna papír, tokiói bélyegek.",
  ],

  hotspots: [
    {
      id: "ch12.parcel",
      set: "office",
      at: "parcel",
      label: "A csomag",
      when: no("ch12_opened"),
      steps: [
        "A feladó nincs rajta, csak a bélyegzés: Sibuja. Nem is kell. A csomózást ismeri.",
        "A zsineget nem vágja el. Kibogozza, ahogy a restaurátortól látta, és a papírt is egyben hajtja félre.",
        "Alatta selyempapír, alatta még egy réteg. Aki csomagolta, éveket tudott várni, és most sem siette el.",
        { sfx: "paper" },
        "Benne a kötet: Utazás a Föld körül nyolczvan nap alatt, 1875.",
        "Mellette Márta kártyája: „Gábor azt akarta volna, hogy olyannál legyen, aki tudja, mit ér. Nem forintban.”",
        { sfx: "page" },
        "A belső címlapon, friss tintával, egyetlen sor ajánlás áll:",
        { card: { title: "Annak, aki a szobát kérdezi, nem az aktát." } },
        "Sokáig tartja nyitva a könyvet, a gyertya mellett, de nem túl közel.",
        "Gábor nevét keresi rajta. Nincs. A lap alján csak egy kicsi, ceruzás szám: a régi bolti ár, kihúzva.",
        "Aztán a polcra teszi, az olcsó piros utánnyomás mellé. Derékmagasságba: ehhez nem kell létra.",
        { flag: "ch12_opened" },
      ],
    },
    {
      id: "ch12.postcard",
      set: "office",
      at: "desk",
      label: "A képeslap",
      steps: [
        "Pécsi képeslap: a Jókai tér, az Elefántos ház, a kis bádogelefánt. A hátoldalon Baráth kézírása.",
        "„Tavasszal kinyitok. A cégér marad. A létra is marad. Vevő nem mehet föl rá.”",
        "Alatta, kisebb betűkkel: „Jöjjön el. Magának tízkor sem zárunk.”",
      ],
    },
    {
      id: "ch12.kelemen",
      set: "office",
      at: "vera",
      label: "Kelemen doktornő",
      steps: [
        "Már kabátban van, a sálja félig a nyakán. Éppen a laptopját csukja be.",
        "„A kártalanítási igényt januárban adjuk be” – mondja. „Addig maga egyetlen aktát sem nyit ki.”",
        "Az ajtóból még visszaszól: „Boldog karácsonyt, főnök.”",
        "Rég nem esett ennyire jól, hogy valaki így szólítja.",
      ],
    },
    {
      id: "ch12.phone",
      set: "office",
      at: "phone_2014",
      label: "A telefon",
      steps: [
        { sfx: "phone" },
        { say: "Megjött a könyv, fiam?", who: "chief" },
        { say: "Honnan tudja, főnök?", who: "defender" },
        { say: "Nem tudom. Megkérdeztem. Látja, néha az is elég.", who: "chief" },
        { say: "Tavasszal jöjjön ki a méhekhez. És ne hozzon aktát.", who: "chief" },
      ],
    },
    {
      id: "ch12.safe",
      set: "office",
      at: "safe",
      label: "A régi notesz",
      steps: [
        "A notesz alján a kérdés, amit nyolc éve nem húzott ki: „Az udvar?”",
        "Elővesz egy tollat. Gondolkodik rajta, aztán mégsem húzza ki.",
        "Mellé írja: megkérdezve.",
      ],
    },
    {
      id: "ch12.coat",
      set: "office",
      at: "coatrack",
      label: "A fogas",
      steps: [
        "A világos ballonkabát még mindig itt lóg, a kalappal. Ma először gondol arra, hogy elviszi a tisztítóba.",
      ],
    },
    {
      id: "ch12.cat",
      set: "office",
      at: "cat",
      label: "A macska",
      steps: ["A macska fél szemmel a csomagoló zsineget figyeli. Aztán úgy dönt, hogy nem éri meg."],
    },
    {
      id: "ch12.window",
      set: "office",
      at: "window",
      label: "Az ablak",
      steps: ["Hó a tetőkön. Valahol a városban ma este is bezárnak egy vasrácsot, pontban tízkor."],
    },
    {
      id: "ch12.photo",
      set: "office",
      at: "photo",
      label: "A száradó képek",
      steps: [
        "Egy friss kép a csipeszen: a Jókai tér, reggel. Baráth a bolt előtt áll, kezében a kulcs.",
        "A redőny félig fent. A kép kissé elmozdult: fényképezés közben valaki szólt neki, hogy jöjjön segíteni.",
      ],
    },
    {
      id: "ch12.radio",
      set: "office",
      at: "radio",
      label: "A rádió",
      steps: [
        { sfx: "click" },
        "„…a pécsi emberölés ügyében körözött külföldi férfi elfogásáról a hatóságok egyelőre nem adtak hírt.”",
        "Lekapcsolja. A térképen sok a város, és Kellernek a legtöbbjében volt már dolga.",
      ],
    },
    {
      id: "ch12.calendar",
      set: "office",
      at: "calendar",
      label: "A naptár",
      steps: [
        "December. Februárban bekarikázott egy napot. Azóta egyet sem.",
        "Elővesz egy jövő évi naptárat, és áprilisban bekarikázza a huszonegyedikét. Nem határidő.",
      ],
    },
    {
      id: "ch12.pinboard",
      set: "office",
      at: "pinboard",
      label: "A parafatábla",
      steps: [
        "A négy lap még ott van, egyetlen gombostűn, ahogy 2006 őszén feltűzte.",
        "Kihúzza a tűt. A lapokat nem dobja el: az akta végére fűzi, sorban, és a fedelet rácsukja.",
      ],
    },
    {
      id: "ch12.leave",
      set: "office",
      at: "exit",
      label: "Hazamegy",
      when: { all: [{ flag: "ch12_opened" }, no("ch12_done")] },
      steps: [
        "Elfújja a gyertyát. A lámpát egy percig még égve hagyja.",
        "Nincs az asztalán akta. Nyolc év óta először nincs semmi, amitől ne tudna aludni.",
        "Lekapcsolja a lámpát.",
        { flag: "ch12_out" },
        { move: { set: "pecs_centre", variant: "advent", spawn: "home" } },
        { view: "arrival" },
        "Széchenyi tér. A burkolaton vékony hó, a koszorún mind a négy gyertya ég.",
        "Nyolc éve autók álltak itt a dzsámi lábánál. Most cipőnyomok futnak keresztül-kasul a havon.",
        "Nem siet. Ma este sehol sem várja olyasmi, ami ne várhatna.",
        { view: null },
      ],
    },

    // ----------------------------------------------------------------- the way home
    {
      id: "ch12.sq_tree",
      set: "pecs_centre",
      at: "tree",
      label: "A karácsonyfa",
      steps: [
        "A fa alatt egy kisfiú számolja az égőket. Negyvennél elvéti, és elölről kezdi.",
        "A védő nem segít neki. Aki elölről kezdi, az pontos akar lenni.",
      ],
    },
    {
      id: "ch12.sq_mosque",
      set: "pecs_centre",
      at: "mosque",
      label: "A dzsámi",
      steps: [
        "Kivilágítva. A kupola csúcsán félhold és kereszt, egymás fölött: a város mindkettőt megtartotta.",
        "Ami egyszer megtörtént egy házzal, azt nem lehet kitörölni belőle. Hozzáépíteni lehet.",
      ],
    },
    {
      id: "ch12.sq_wreath",
      set: "pecs_centre",
      at: "wreath",
      label: "Az adventi koszorú",
      steps: [
        "Négy láng a hóesésben. Ma már mind a négy ég; három hete még csak egy égett.",
        "Weiszre gondol, aki a boltban sosem gyújtott volna gyertyát: a papír miatt.",
      ],
    },
    {
      id: "ch12.sq_stall",
      set: "pecs_centre",
      at: "stall",
      label: "A bódé",
      steps: [
        "Forralt bor, fahéj. Az asszony papírzacskóba méri a sült gesztenyét, és nem kérdez semmit.",
        "Jólesik egyszer olyan embernek fizetni, akitől nem kell megtudnia, hol volt aznap este.",
      ],
    },
    {
      id: "ch12.sq_home",
      set: "pecs_centre",
      at: "home",
      label: "Haza",
      steps: [
        "Felhajtja a gallérját, és elindul hazafelé.",
        {
          card: {
            title: "Az ügy lezárva.",
            sub: "Négy pecsét az útlevélben, négy részlet, ami nem hagyta aludni — és egy igazság, amit nyolc év után is meg lehetett találni, mert a szoba nem felejt.",
          },
        },
        { flag: "ch12_done" },
        { end: true },
      ],
    },
  ],

  actors: [{ who: "lawyer", set: "office", at: "colleague", pose: "sit" }],

  scripts: {},
  evidence: {},
  puzzles: {},

  objectives: [
    { text: "Bontsa ki a csomagot az íróasztalon.", done: { flag: "ch12_opened" } },
    {
      text: "Ha végzett, induljon haza: az iroda ajtaja.",
      when: { all: [{ flag: "ch12_opened" }, no("ch12_out")] },
      done: { flag: "ch12_done" },
    },
    {
      text: "Ha végzett a téren, induljon haza: a tér bal sarkán.",
      when: { flag: "ch12_out" },
      done: { flag: "ch12_done" },
    },
  ],
};
