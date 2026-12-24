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

  // case file panel
  mismatch: "Nem illeszkedik",
  unknown: "– nem ismert –",
  todo: "Teendő",
  file: "akta",
  help: "súgó",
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

  // help
  controls: "Irányítás",
  keys: [
    ["WASD vagy nyilak", "járás"],
    ["Shift", "sietés"],
    ["E", "vizsgálat"],
    ["E / Szóköz / Enter", "tovább"],
    ["Fel / le / 1–9", "válaszadás"],
    ["J / Tab", "akta"],
    ["M", "hang ki és be"],
    ["H", "súgó"],
  ] as const,
  picture: "Kép",
  fx: { pixel: "Képpontok", outline: "Körvonalak", palette: "Színpaletta", dither: "Szemcsézés" },
  zoom: "Nagyítás",
  on: "be",
  off: "ki",

  // end card
  replay: "Újrajátszás elölről",
};
