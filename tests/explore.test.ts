/** The author's menu of places: complete, and every place is reached with its people in it. */
import { describe, expect, test } from "bun:test";
import { activeActors, activeHotspots } from "../src/core/conditions";
import { chapterSteps, walkSteps } from "../src/core/store";
import { getSet } from "../src/sets/registry";
import { arriveAt, PLACES } from "../src/ui/places";
import { chapters, tested } from "./load";

const all = PLACES.flatMap((g) => g.places);
const spots = (set: Parameters<typeof getSet>[0], variant: string) => getSet(set, variant).spots;

test.if(!process.env.ONLY)("every place the story goes to is on the menu", () => {
  const listed = new Set(all.map((p) => `${p.chapter}:${p.set}`));
  for (const id of tested) {
    const ch = chapters[id]!;
    const visited = [ch.set];
    for (const s of walkSteps(chapterSteps(ch))) if (typeof s === "object" && "move" in s) visited.push(s.move.set);
    for (const set of visited) expect(listed.has(`${id}:${set}`), `${id} goes to ${set}`).toBe(true);
  }
});

describe("the story can be found standing in", () => {
  for (const p of all.filter((p) => tested.includes(p.chapter)))
    test(`${p.name} (${p.when})`, () => {
      const there = arriveAt(p, (id) => chapters[id]!, spots)!;
      expect(there).not.toBeNull();
      expect([there.set, there.variant]).toEqual([p.set, p.variant ?? ""]);
      const here = spots(p.set, p.variant ?? "");
      expect(here[there.spawn] ?? getSet(p.set, p.variant ?? "").spawns[there.spawn]).toBeDefined();
      const ch = chapters[p.chapter]!;
      const things = activeHotspots(ch, p.set, there).length + activeActors(ch, p.set, there).length;
      expect(things).toBeGreaterThan(0);
    });
});
