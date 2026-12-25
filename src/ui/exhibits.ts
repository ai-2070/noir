/**
 * The few lines of the story that are shown as well as said: the two verdicts,
 * the walk against the stopwatch, and what the defence lays before the court. Matched on the text itself, so the story
 * files need no extra step; tests/ui.test.ts fails if a line is reworded.
 */
/** Set once the court has acquitted: from here on there is no open case on the desk. */
export const CASE_CLOSED = "ch11_verdict";

export type ExhibitKind =
  "guilty" | "acquittal" | "walk" | "gate" | "receipt" | "plan" | "fax" | "hands" | "funeral" | "match";

export const EXHIBIT_LINES: readonly (readonly [string, ExhibitKind])[] = [
  ["ÍTÉLET: BŰNÖS.", "guilty"],
  ["Az ítélet: FELMENTÉS.", "acquittal"],
  ["Huszonhat perc.", "walk"],
  ["Huszonhat perc a sörözőtől", "walk"],
  ["Baráth legkorábban 22:04-re ért volna oda.", "gate"],
  ["Négy perccel a kapuzárás után.", "gate"],
  // the evidence of time, one piece after another (ch11)
  ["A blokk.", "receipt"],
  ["Az utolsó forintját a pulton hagyta.", "receipt"],
  ["A kapuzárás.", "gate"],
  ["„22.00: kapu zárva. W. úr az udvari ajtajában", "gate"],
  ["A panzió alaprajza.", "plan"],
  ["A vendégszoba ajtaja az udvarra nyílik.", "plan"],
  ["A kairói fax.", "fax"],
  ["A megismételt jogsegélykérelmekre", "fax"],
  ["Péntek, 19:42: „Vidd el.", "fax"],
  ["Az írásszakértő szerint", "hands"],
  ["Az arcképszakértő szerint", "funeral"],
  ["És előkerül egy 2006-os bűnjeltasak", "match"],
];

export function exhibitFor(text: string): ExhibitKind | null {
  return EXHIBIT_LINES.find(([line]) => text.startsWith(line))?.[1] ?? null;
}
