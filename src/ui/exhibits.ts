/**
 * The few lines of the story that are shown as well as said: the two verdicts
 * and the walk against the stopwatch. Matched on the text itself, so the story
 * files need no extra step; tests/ui.test.ts fails if a line is reworded.
 */
/** Set once the court has acquitted: from here on there is no open case on the desk. */
export const CASE_CLOSED = "ch11_verdict";

export type ExhibitKind = "guilty" | "acquittal" | "walk" | "gate";

export const EXHIBIT_LINES: readonly (readonly [string, ExhibitKind])[] = [
  ["ÍTÉLET: BŰNÖS.", "guilty"],
  ["Az ítélet: FELMENTÉS.", "acquittal"],
  ["Huszonhat perc.", "walk"],
  ["Huszonhat perc a sörözőtől", "walk"],
  ["Baráth legkorábban 22:04-re ért volna oda.", "gate"],
  ["Négy perccel a kapuzárás után.", "gate"],
];

export function exhibitFor(text: string): ExhibitKind | null {
  return EXHIBIT_LINES.find(([line]) => text.startsWith(line))?.[1] ?? null;
}
