/**
 * What the running script is about, read from the story queue without touching
 * it: who is going to speak, which spots it concerns, and whether it has the
 * player up the ladder. The engine turns heads and climbs from this.
 */
import type { Chapter, CharacterId, Step } from "../core/types";

export interface Cues {
  /** Everyone with a line still to come (or on screen). */
  speakers: Set<CharacterId>;
  /** Spots of the hotspots whose steps are running. */
  spots: Set<string>;
  /** The player belongs on the stepladder. */
  climbing: boolean;
}

/** Hotspots at these spots are done from up the ladder. */
const LADDER_SPOTS = ["ladder_foot", "shelf_top"];

/**
 * A step specific enough to say which hotspot queued it, or null. (A save
 * restores copies, so steps are matched by content.)
 */
function key(s: Step): string | null {
  if (typeof s === "string") return s.length > 12 ? s : null;
  return "say" in s || "flag" in s || "puzzle" in s || "card" in s ? JSON.stringify(s) : null;
}

function* flatten(steps: readonly Step[]): Generator<Step> {
  for (const s of steps) {
    yield s;
    if (typeof s !== "object") continue;
    if ("choice" in s) for (const c of s.choice) yield* flatten(c.steps);
    if ("if" in s) {
      yield* flatten(s.then);
      yield* flatten(s.else ?? []);
    }
  }
}

interface Source {
  at: string;
  set: string;
  /** The script climbs down when it closes its view. */
  descends: boolean;
}

const indexes = new WeakMap<Chapter, Map<string, Source>>();

function index(chapter: Chapter) {
  let map = indexes.get(chapter);
  if (map) return map;
  indexes.set(chapter, (map = new Map()));
  for (const h of chapter.hotspots) {
    const steps = [...flatten(h.steps)];
    const descends = steps.some((s) => typeof s === "object" && "view" in s && s.view === null);
    for (const s of steps) {
      const k = key(s);
      if (k) map.set(k, { at: h.at, set: h.set, descends });
    }
  }
  return map;
}

export function readCues(chapter: Chapter, set: string, current: Step | null, queue: readonly Step[]): Cues {
  const cues: Cues = { speakers: new Set(), spots: new Set(), climbing: false };
  const pending = current === null ? queue : [current, ...queue];
  if (!pending.length) return cues;
  const map = index(chapter);
  const lowers = pending.some((s) => typeof s === "object" && "view" in s && s.view === null);
  const seen = new Set<string>();
  const visit = (steps: readonly Step[]) => {
    for (const s of flatten(steps)) {
      if (typeof s === "object" && "say" in s && s.who) cues.speakers.add(s.who);
      if (typeof s === "object" && "goto" in s && !seen.has(s.goto)) {
        seen.add(s.goto);
        visit(chapter.scripts[s.goto] ?? []);
      }
      const k = key(s);
      const source = k ? map.get(k) : undefined;
      if (!source || source.set !== set) continue;
      cues.spots.add(source.at);
      if (LADDER_SPOTS.includes(source.at) && (lowers || !source.descends)) cues.climbing = true;
    }
  };
  visit(pending);
  return cues;
}

let last: { chapter: Chapter; set: string; current: Step | null; queue: readonly Step[]; cues: Cues } | null = null;

/** Memoised on the queue: everyone asks every frame, it changes a few times a minute. */
export function cuesFor(chapter: Chapter, set: string, current: Step | null, queue: readonly Step[]) {
  if (last && last.chapter === chapter && last.set === set && last.current === current && last.queue === queue) {
    return last.cues;
  }
  last = { chapter, set, current, queue, cues: readCues(chapter, set, current, queue) };
  return last.cues;
}

const heard = new WeakMap<object, number>();

/** Is this line still being "said"? Timed from when the engine first sees it. */
export function speaking(line: { text: string } | null, now: number) {
  if (!line) return false;
  let since = heard.get(line);
  if (since === undefined) heard.set(line, (since = now));
  return now - since < line.text.length / 45 + 0.35;
}
