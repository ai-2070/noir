/**
 * "What now?": which objective to work on and which thing to examine for it.
 * Objectives name no place, so the answer is read out of the story itself: each
 * available hotspot is walked, without running it, to see what it could yield.
 * A new or renamed hotspot needs no upkeep here.
 */
import { activeHotspots, openObjectives, test, type Facts } from "../core/conditions";
import { chapterSteps, choiceKey, walkSteps } from "../core/store";
import type { Chapter, Cond, Hotspot, SetId, Step } from "../core/types";
import { getSet } from "../sets/registry";

export interface Advice {
  /** The open objective to show, or null when the chapter lists none. */
  objective: string | null;
  /** What to walk to, in the current set. Null if nothing here leads anywhere. */
  hotspot: Hotspot | null;
}

interface Reach {
  /** "kind:id" of everything a hotspot could still give. */
  gains: Set<string>;
  /** Places it leads to, as `set/variant`. */
  moves: Set<string>;
}

type Sim = { flags: string[]; evidence: string[]; anomalies: string[]; solved: string[]; used: readonly string[] };

const copy = (f: Facts): Sim => ({
  flags: [...f.flags],
  evidence: [...f.evidence],
  anomalies: [...f.anomalies],
  solved: [...f.solved],
  used: f.used,
});

/**
 * Follow `steps` as the runner would, taking every answer a choice offers.
 * `seen` stops menus that lead back to themselves.
 */
function walk(ch: Chapter, steps: Step[], facts: Sim, seen: Set<string>, out: Reach, budget: { left: number }) {
  const queue = [...steps];
  const gain = (list: string[], kind: string, id: string) => {
    if (list.includes(id)) return;
    list.push(id);
    out.gains.add(`${kind}:${id}`);
  };
  while (queue.length && budget.left-- > 0) {
    const s = queue.shift()!;
    if (typeof s === "string" || "say" in s) continue;
    if ("flag" in s) gain(facts.flags, "flag", s.flag);
    else if ("ev" in s) gain(facts.evidence, "ev", s.ev);
    else if ("an" in s) gain(facts.anomalies, "an", s.an);
    else if ("puzzle" in s) gain(facts.solved, "solved", s.puzzle);
    else if ("if" in s) queue.unshift(...(test(s.if, facts) ? s.then : (s.else ?? [])));
    else if ("goto" in s) {
      if (seen.has(s.goto)) continue;
      seen.add(s.goto);
      queue.unshift(...(ch.scripts[s.goto] ?? []));
    } else if ("choice" in s) {
      for (const c of s.choice) {
        if (!test(c.if, facts) || (c.once && facts.used.includes(choiceKey(ch, c)))) continue;
        walk(ch, c.steps, copy(facts), new Set(seen), out, budget);
      }
    } else if ("move" in s) out.moves.add(`${s.move.set}/${s.move.variant ?? ""}`);
    else if ("end" in s) out.gains.add("end");
  }
}

function reach(ch: Chapter, h: Hotspot, facts: Facts): Reach {
  const out: Reach = { gains: new Set(), moves: new Set() };
  walk(ch, h.steps, copy(facts), new Set(), out, { left: 4000 });
  return out;
}

/** The atoms still missing from a condition. Things that must *not* happen cannot be sought. */
function missing(c: Cond, f: Facts, out: Set<string>) {
  if (test(c, f)) return out;
  if ("flag" in c) out.add(`flag:${c.flag}`);
  else if ("ev" in c) out.add(`ev:${c.ev}`);
  else if ("an" in c) out.add(`an:${c.an}`);
  else if ("solved" in c) out.add(`solved:${c.solved}`);
  else if ("all" in c) for (const x of c.all) missing(x, f, out);
  else if ("any" in c) for (const x of c.any) missing(x, f, out);
  return out;
}

const grantable = new WeakMap<Chapter, Set<string>>();

/** Everything the chapter's script can set at all. */
function canGrant(ch: Chapter) {
  let out = grantable.get(ch);
  if (!out) {
    out = new Set();
    for (const s of walkSteps(chapterSteps(ch))) {
      if (typeof s === "string") continue;
      if ("flag" in s) out.add(`flag:${s.flag}`);
      else if ("ev" in s) out.add(`ev:${s.ev}`);
      else if ("an" in s) out.add(`an:${s.an}`);
      else if ("puzzle" in s) out.add(`solved:${s.puzzle}`);
    }
    grantable.set(ch, out);
  }
  return out;
}

/** A set's variants are different rooms: only what has a spot here can be walked to. */
const spotExists = (set: SetId, variant: string, spot: string) => spot in getSet(set, variant).spots;

export function advise(ch: Chapter, set: SetId, facts: Facts, variant = "", exists = spotExists): Advice {
  const open = openObjectives(ch, facts);
  const start = `${set}/${variant}`;
  const cache = new Map<string, { h: Hotspot; r: Reach }[]>();
  const room = (place: string) => {
    let list = cache.get(place);
    if (!list) {
      const [id, v] = place.split("/") as [SetId, string];
      list = activeHotspots(ch, id, facts)
        .filter((h) => exists(id, v, h.at))
        .map((h) => ({ h, r: reach(ch, h, facts) }));
      cache.set(place, list);
    }
    return list;
  };

  /** The first thing here that yields a wanted atom, or else the way to a room that does. */
  const toward = (wanted: (atom: string) => boolean): Hotspot | null => {
    const has = (r: Reach) => [...r.gains].some(wanted);
    const here = room(start).find((x) => has(x.r));
    if (here) return here.h;
    // breadth-first through the doors, remembering which one was taken first
    const visited = new Set([start]);
    const todo: { to: string; door: Hotspot }[] = room(start).flatMap((x) =>
      [...x.r.moves].map((to) => ({ to, door: x.h })),
    );
    for (let i = 0; i < todo.length; i++) {
      const { to, door } = todo[i];
      if (visited.has(to)) continue;
      visited.add(to);
      const there = room(to);
      if (there.some((x) => has(x.r))) return door;
      for (const x of there) for (const next of x.r.moves) todo.push({ to: next, door });
    }
    return null;
  };

  const goals = open.map((o) => {
    // a goal nothing ever ticks off is the way out: the chapter ends instead
    const want = new Set([...missing(o.done, facts, new Set())].map((a) => (canGrant(ch).has(a) ? a : "end")));
    return { text: o.text, wanted: (a: string) => want.has(a) };
  });
  // What can be done where the player stands comes before anything behind a door:
  // someone who has just driven or walked somewhere is not sent straight back.
  for (const g of goals) {
    const here = room(start).find((x) => [...x.r.gains].some(g.wanted));
    if (here) return { objective: g.text, hotspot: here.h };
  }
  for (const g of goals) {
    const hotspot = toward(g.wanted);
    if (hotspot) return { objective: g.text, hotspot };
  }
  // the objective hangs on something it does not mention: point at anything still new
  const objective = open[0]?.text ?? null;
  return { objective, hotspot: toward(() => true) };
}
