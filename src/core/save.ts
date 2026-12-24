/**
 * What a save is, how a damaged or outdated one is read, and the text code that
 * carries one to another computer. A save must never be able to crash the game
 * or be silently replaced: everything read from storage goes through here.
 */
import {
  CHAPTER_IDS,
  SET_IDS,
  type AnomalyId,
  type Chapter,
  type ChapterId,
  type SetId,
  type StampId,
  type Step,
} from "./types";

/** What the player has achieved: enough to rebuild any chapter's beginning. */
export interface Progress {
  flags: string[];
  evidence: string[];
  anomalies: AnomalyId[];
  stamps: StampId[];
  solved: string[];
  used: string[];
  hints: Record<string, number>;
}

/** Everything that goes into a save. New fields must stay optional: old saves are still read. */
export interface SaveData extends Progress {
  v: 1;
  chapter: ChapterId;
  set: SetId;
  variant: string;
  spawn: string;
  queue: Step[];
  view: string | null;
  /** Half-done puzzles by id: the clues found in a picture, the rounds won in an interrogation. */
  partial?: Record<string, number[]>;
  /** Fingerprint of the story the save was written by. */
  build?: string;
}

export interface Read {
  save: SaveData;
  /** False when the unfinished scene cannot be replayed: the chapter has to start over. */
  intact: boolean;
}

const ANOMALY_IDS: readonly string[] = ["a1", "a2", "a3", "a4"];
const STAMP_IDS: readonly string[] = ["ISZTAMBUL", "KAIRÓ", "B. AIRES", "TOKIÓ"];

const isRecord = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const isText = (x: unknown): x is string => typeof x === "string";

const strings = (x: unknown): string[] => (Array.isArray(x) ? [...new Set(x.filter(isText))] : []);

function validCond(c: unknown): boolean {
  if (!isRecord(c)) return false;
  if ("all" in c || "any" in c) {
    const list = c.all ?? c.any;
    return Array.isArray(list) && list.every(validCond);
  }
  if ("not" in c) return validCond(c.not);
  return isText(c.flag) || isText(c.ev) || isText(c.an) || isText(c.solved);
}

/**
 * Puzzles that earlier builds queued and this one no longer has. A cut one is
 * skipped, so the narration and evidence behind it still happen; one whose rounds
 * were replaced goes by a new id, so the rounds won against the old one do not
 * count against it.
 */
export const CUT_PUZZLES: ReadonlySet<string> = new Set([
  "ch03_stall",
  "ch03_morning",
  "ch04_nights",
  "ch05_route",
  "ch06_call",
  "ch10_p1",
  "ch11_order",
]);
export const RENAMED_PUZZLES: Readonly<Record<string, string>> = {
  ch10_objections: "ch10_rebuttal",
  ch11_objections: "ch11_questions",
};

/** A queue as this build would have written it, however deeply a choice or a branch holds a puzzle. */
function current(steps: unknown): unknown {
  if (!Array.isArray(steps)) return steps;
  return steps.flatMap((s: unknown) => {
    if (!isRecord(s)) return [s];
    if (isText(s.puzzle)) {
      if (CUT_PUZZLES.has(s.puzzle)) return [];
      return Object.hasOwn(RENAMED_PUZZLES, s.puzzle) ? [{ puzzle: RENAMED_PUZZLES[s.puzzle] }] : [s];
    }
    if (Array.isArray(s.choice)) {
      return [{ ...s, choice: s.choice.map((c: unknown) => (isRecord(c) ? { ...c, steps: current(c.steps) } : c)) }];
    }
    if ("if" in s) return [{ ...s, then: current(s.then), else: current(s.else) }];
    return [s];
  });
}

/** Can this chapter, as it is now, still run a step queued by some earlier build? */
function validStep(s: unknown, ch: Chapter): boolean {
  if (isText(s)) return true;
  if (!isRecord(s)) return false;
  const list = (x: unknown) => Array.isArray(x) && x.every((y) => validStep(y, ch));
  if ("say" in s) return isText(s.say);
  if ("choice" in s) {
    return (
      Array.isArray(s.choice) &&
      s.choice.every((c) => isRecord(c) && isText(c.label) && list(c.steps) && (!c.if || validCond(c.if)))
    );
  }
  if ("flag" in s) return isText(s.flag);
  if ("ev" in s) return isText(s.ev);
  if ("an" in s) return ANOMALY_IDS.includes(s.an as string);
  if ("stamp" in s) return STAMP_IDS.includes(s.stamp as string);
  if ("puzzle" in s) return isText(s.puzzle) && Object.hasOwn(ch.puzzles, s.puzzle);
  if ("if" in s) return validCond(s.if) && list(s.then) && (s.else === undefined || list(s.else));
  if ("goto" in s) return isText(s.goto) && Object.hasOwn(ch.scripts, s.goto);
  if ("move" in s) return isRecord(s.move) && (SET_IDS as readonly unknown[]).includes(s.move.set);
  if ("card" in s) return isRecord(s.card) && isText(s.card.title);
  if ("view" in s) return s.view === null || isText(s.view);
  if ("sfx" in s) return isText(s.sfx);
  return "end" in s;
}

/** Null when there is nothing usable in `raw` at all. */
export function readSave(raw: string | null | undefined, chapter: (id: ChapterId) => Chapter): Read | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data) || data.v !== 1) return null;
  const id = data.chapter as ChapterId;
  if (!CHAPTER_IDS.includes(id)) return null;

  const ch = chapter(id);
  const set = data.set as SetId;
  const known = SET_IDS.includes(set);
  const queue = Array.isArray(data.queue) ? (current(data.queue) as unknown[]) : null;
  const intact = known && !!queue && queue.every((s) => validStep(s, ch));
  const hints: Record<string, number> = {};
  if (isRecord(data.hints)) {
    for (const [k, v] of Object.entries(data.hints)) if (typeof v === "number" && v > 0) hints[k] = Math.floor(v);
  }
  const partial: Record<string, number[]> = {};
  if (isRecord(data.partial)) {
    for (const [k, v] of Object.entries(data.partial)) {
      if (Array.isArray(v)) partial[k] = [...new Set(v.filter((n): n is number => Number.isInteger(n) && n >= 0))];
    }
  }

  return {
    intact,
    save: {
      v: 1,
      chapter: id,
      set: known ? set : ch.set,
      variant: isText(data.variant) ? data.variant : "",
      spawn: isText(data.spawn) ? data.spawn : "default",
      queue: intact ? (queue as Step[]) : [],
      view: isText(data.view) ? data.view : null,
      build: isText(data.build) ? data.build : undefined,
      flags: strings(data.flags),
      evidence: strings(data.evidence),
      anomalies: strings(data.anomalies).filter((a): a is AnomalyId => ANOMALY_IDS.includes(a)),
      stamps: strings(data.stamps).filter((a): a is StampId => STAMP_IDS.includes(a)),
      solved: strings(data.solved),
      used: strings(data.used),
      hints,
      partial,
    },
  };
}

/** FNV-1a of the story data, to notice that a newer build is reading an older save. */
export function fingerprint(value: unknown): string {
  const text = JSON.stringify(value);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

// ---------------------------------------------------------------------------
// The save as a code: compressed, checksummed, safe to paste into a letter.
// ---------------------------------------------------------------------------

const PREFIX = "AUP1-";

async function through(bytes: Uint8Array<ArrayBuffer>, transform: CompressionStream | DecompressionStream) {
  const stream = new Blob([bytes]).stream().pipeThrough(transform);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function encodeCode(json: string): Promise<string> {
  const packed = await through(new TextEncoder().encode(json), new CompressionStream("deflate"));
  let binary = "";
  for (const b of packed) binary += String.fromCharCode(b);
  return PREFIX + btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

/** Null for anything that is not a whole, unaltered code. Line breaks and spaces are ignored. */
export async function decodeCode(code: string): Promise<string | null> {
  const text = code.replace(/\s+/g, "");
  if (!text.startsWith(PREFIX)) return null;
  try {
    const binary = atob(text.slice(PREFIX.length).replaceAll("-", "+").replaceAll("_", "/"));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    // the zlib format carries its own checksum, so a mangled code is refused here
    return new TextDecoder().decode(await through(bytes, new DecompressionStream("deflate")));
  } catch {
    return null;
  }
}
