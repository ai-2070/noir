/**
 * The "what now?" answer must never leave a player stranded: a player who only
 * ever walks to what it points at has to reach the end of every chapter.
 */
import { describe, expect, test } from "bun:test";
import { createGameStore } from "../src/core/store";
import type { Chapter, ChapterId } from "../src/core/types";
import { getSet } from "../src/sets/registry";
import { advise } from "../src/ui/guide";
import { chapters, emptyChapter, tested } from "./load";

const get = (id: ChapterId) => chapters[id] ?? emptyChapter(id);

function follow(id: ChapterId, seed: number) {
  let a = seed;
  const rand = () => (a = (a * 48271) % 2147483647) / 2147483647;
  const game = createGameStore({ chapter: get });
  game.getState().jump(id);
  const picked = new Map<string, number>();
  const visits: string[] = [];
  for (let i = 0; i < 6000; i++) {
    const s = game.getState();
    if (s.chapter !== id || s.phase === "end") return;
    if (s.card) s.dismissCard();
    else if (s.dialogue) s.advance();
    else if (s.puzzle) s.solve(s.puzzle);
    else if (s.choice) {
      // the answer a player has not tried yet
      const count = (label: string) => picked.get(label) ?? 0;
      const least = Math.min(...s.choice.options.map((o) => count(o.label)));
      const pool = s.choice.options.filter((o) => count(o.label) === least);
      const c = pool[Math.floor(rand() * pool.length)];
      picked.set(c.label, least + 1);
      s.choose(s.choice.options.indexOf(c));
    } else {
      const { hotspot } = advise(get(id), s.set, s, s.variant);
      if (!hotspot) throw new Error(`${id}: no advice in "${s.set}" (flags: ${s.flags})`);
      if (!getSet(s.set, s.variant).spots[hotspot.at])
        throw new Error(`${id}: advice points at ${hotspot.id}, which is not in "${s.set}/${s.variant}"`);
      visits.push(hotspot.id);
      s.interact(hotspot.id);
    }
  }
  throw new Error(`${id}: following the advice goes round in circles: ${visits.slice(-12).join(", ")}`);
}

for (const id of tested) {
  describe(id, () => {
    if (!chapters[id]) return;
    test("following the advice finishes the chapter", () => {
      for (const seed of [1, 7, 1234]) follow(id, seed);
    });
  });
}

const room = (extra: Partial<Chapter>): Chapter => ({ ...emptyChapter("ch01"), ...extra });
const facts = { flags: [], evidence: [], anomalies: [], solved: [], used: [] };
// the rooms in these two tests are made up, so every spot counts as present
const anywhere = () => true;

test("points at the hotspot that yields the objective, not the first one in the list", () => {
  const ch = room({
    hotspots: [
      { id: "ch01.a", set: "office", at: "a", label: "A", steps: ["csak szöveg", { flag: "other" }] },
      { id: "ch01.b", set: "office", at: "b", label: "B", steps: [{ goto: "s" }] },
    ],
    scripts: { s: [{ choice: [{ label: "x", steps: [{ ev: "key" }] }] }] },
    objectives: [{ text: "Keresse meg a kulcsot.", done: { ev: "key" } }],
  });
  const a = advise(ch, "office", facts, "", anywhere);
  expect(a.objective).toBe("Keresse meg a kulcsot.");
  expect(a.hotspot?.id).toBe("ch01.b");
});

test("points at the door when the thing is in another room", () => {
  const ch = room({
    hotspots: [
      { id: "ch01.door", set: "office", at: "d", label: "Ajtó", steps: [{ move: { set: "square" } }] },
      { id: "ch01.gate", set: "square", at: "g", label: "Kapu", steps: [{ flag: "gate" }] },
    ],
    objectives: [{ text: "A kapu.", done: { flag: "gate" } }],
  });
  expect(advise(ch, "office", facts, "", anywhere).hotspot?.id).toBe("ch01.door");
  expect(advise(ch, "square", facts, "", anywhere).hotspot?.id).toBe("ch01.gate");
});
