/** Referential integrity and "can this chapter be finished" for every chapter. */
import { describe, expect, test } from "bun:test";
import { activeHotspots } from "../src/core/conditions";
import { CUT_PUZZLES, readSave, RENAMED_PUZZLES } from "../src/core/save";
import { chapterSteps, createGameStore, walkSteps } from "../src/core/store";
import { CHAPTER_IDS, type Chapter, type ChapterId, type PuzzleDef, type Step } from "../src/core/types";
import { checkClock, hitTarget, parseTime } from "../src/ui/puzzles/logic";
import { chapters, emptyChapter, loadErrors, only, tested } from "./load";

const get = (id: ChapterId) => chapters[id] ?? emptyChapter(id);

function allSteps(ch: Chapter) {
  return [...walkSteps(chapterSteps(ch))].filter((s): s is Exclude<Step, string> => typeof s !== "string");
}

function checkPuzzle(id: string, p: PuzzleDef) {
  expect(p.hints.length, `${id}: at least two hints`).toBeGreaterThanOrEqual(2);
  // the way past a puzzle: the answer and why, short enough for the message strip
  expect(p.solution.length, `${id}: solution explains`).toBeGreaterThan(40);
  expect(p.solution.length, `${id}: solution fits the screen`).toBeLessThanOrEqual(260);
  switch (p.kind) {
    case "quiz":
      expect(p.options.filter((o) => o.correct).length, `${id}: one correct option`).toBe(1);
      for (const o of p.options) if (!o.correct) expect(o.fail, `${id}: wrong options explain`).toBeTruthy();
      break;
    case "present":
      for (const r of p.rounds) {
        expect(r.statements[r.lie], `${id}: lie index`).toBeDefined();
        expect(r.evidence.length).toBeGreaterThan(0);
      }
      break;
    case "order":
      expect(new Set(p.items).size, `${id}: unique items`).toBe(p.items.length);
      expect(p.items.length).toBeGreaterThanOrEqual(3);
      break;
    case "lock":
      expect(p.code, `${id}: digits or capitals`).toMatch(/^([0-9]{3,8}|[A-Z]{3,8})$/);
      break;
    case "compare": {
      const lines = p.docs.flatMap((d) => d.lines.map((l) => l.id));
      expect(new Set(lines).size, `${id}: unique line ids`).toBe(lines.length);
      expect(p.wrong.length).toBeGreaterThan(0);
      for (const w of p.wrong) expect(lines, `${id}: wrong line ${w}`).toContain(w);
      break;
    }
    case "assemble":
      expect(new Set(p.rows).size).toBe(p.rows.length);
      expect(p.rows.length).toBeGreaterThanOrEqual(3);
      break;
    case "connect":
      expect(p.pairs.length).toBe(p.left.length);
      expect(new Set(p.pairs).size, `${id}: one-to-one`).toBe(p.pairs.length);
      for (const r of p.pairs) expect(p.right[r]).toBeDefined();
      break;
    case "search":
      expect(p.targets.length).toBeGreaterThan(0);
      for (const t of p.targets.flatMap((t) => [t, ...(t.also ?? [])])) {
        expect(t.x >= 0 && t.y >= 0 && t.x + t.w <= p.width && t.y + t.h <= p.height, `${id}: target in frame`).toBe(
          true,
        );
      }
      break;
    case "cipher":
      expect(p.answer.trim().length).toBeGreaterThan(0);
      // the answer box takes letters, digits, spaces and hyphens only
      expect(p.answer, `${id}: typeable answer`).toMatch(/^[\p{L}\d -]+$/u);
      break;
    case "route": {
      const w = p.grid[0].length;
      for (const row of p.grid) expect(row.length, `${id}: rows equal`).toBe(w);
      const cells = p.grid.join("");
      expect([...cells].filter((c) => c === "S").length).toBe(1);
      expect([...cells].filter((c) => c === "G").length).toBe(1);
      // the goal must be walkable from the start
      const start = cells.indexOf("S");
      const seen = new Set([start]);
      const todo = [start];
      while (todo.length) {
        const i = todo.pop()!;
        for (const n of [i - w, i + w, i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1]) {
          if (n >= 0 && n < cells.length && cells[n] !== "#" && !seen.has(n)) {
            seen.add(n);
            todo.push(n);
          }
        }
      }
      expect(seen.has(cells.indexOf("G")), `${id}: goal reachable`).toBe(true);
      break;
    }
    case "clock":
      expect(p.answer).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
      expect(p.start).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
      break;
  }
}

/** A player who tries everything, in a seeded random order, until the chapter ends. */
function play(id: ChapterId, seed: number) {
  let a = seed;
  const rand = () => (a = (a * 48271) % 2147483647) / 2147483647;
  const game = createGameStore({ chapter: get });
  game.getState().jump(id);
  const visits = new Map<string, number>();
  const leastVisited = <T>(items: T[], key: (t: T) => string) => {
    const min = Math.min(...items.map((i) => visits.get(key(i)) ?? 0));
    const pool = items.filter((i) => (visits.get(key(i)) ?? 0) === min);
    const chosen = pool[Math.floor(rand() * pool.length)];
    visits.set(key(chosen), min + 1);
    return chosen;
  };
  const ch = get(id);
  for (let i = 0; i < 6000; i++) {
    const s = game.getState();
    if (s.chapter !== id || s.phase === "end") return;
    if (s.card) s.dismissCard();
    else if (s.dialogue) s.advance();
    else if (s.choice) {
      const c = leastVisited(s.choice.options, (o) => `choice:${o.label}`);
      s.choose(s.choice.options.indexOf(c));
    } else if (s.puzzle) s.solve(s.puzzle);
    else {
      const open = activeHotspots(ch, s.set, s);
      if (!open.length) throw new Error(`softlock in ${id}: nothing to do in set "${s.set}" (flags: ${s.flags})`);
      s.interact(leastVisited(open, (h) => h.id).id);
    }
  }
  throw new Error(`${id} never ended (seed ${seed})`);
}

for (const id of tested) {
  describe(id, () => {
    test("loads", () => {
      if (loadErrors[id]) throw loadErrors[id];
      expect(chapters[id]?.id).toBe(id);
    });
    const ch = chapters[id];
    if (!ch) return;

    test("ids and references resolve", () => {
      const ids = ch.hotspots.map((h) => h.id);
      expect(new Set(ids).size, "duplicate hotspot id").toBe(ids.length);
      for (const h of ids) expect(h.startsWith(`${id}.`), `hotspot ${h} must start with "${id}."`).toBe(true);
      const known = new Set(
        CHAPTER_IDS.slice(0, CHAPTER_IDS.indexOf(id) + 1).flatMap((c) => Object.keys(get(c).evidence)),
      );
      for (const s of allSteps(ch)) {
        if ("goto" in s) expect(ch.scripts[s.goto], `script "${s.goto}"`).toBeDefined();
        if ("ev" in s) expect(known.has(s.ev), `evidence "${s.ev}" is not defined`).toBe(true);
        if ("puzzle" in s) expect(ch.puzzles[s.puzzle], `puzzle "${s.puzzle}"`).toBeDefined();
      }
    });

    test("every puzzle is used and well formed", () => {
      const used = new Set(allSteps(ch).flatMap((s) => ("puzzle" in s ? [s.puzzle] : [])));
      for (const [pid, p] of Object.entries(ch.puzzles)) {
        expect(used.has(pid), `puzzle "${pid}" is never opened`).toBe(true);
        checkPuzzle(`${id}/${pid}`, p);
        if (p.kind === "present") {
          const known = new Set(CHAPTER_IDS.flatMap((c) => Object.keys(get(c).evidence)));
          for (const r of p.rounds) for (const e of r.evidence) expect(known.has(e), `evidence "${e}"`).toBe(true);
        }
      }
    });

    test("can always be finished", () => {
      for (const seed of [1, 7, 42, 1234, 99991]) play(id, seed);
    });
  });
}

/**
 * What a first-time player clicks for each thing the intro asks for, in picture
 * texels: [x, y, target]. The drawn object has to count, not only a tight spot.
 */
const OBVIOUS: Record<string, [number, number, number][]> = {
  "ch01/ch01_dust": [
    [112, 40, 0], // the gap itself
    [112, 90, 0], // the clean oblong
    [112, 110, 1], // the card
    [40, 60, 2], // neighbours on the left
    [150, 60, 2], // and on the right
    [180, 94, 3], // dust on the right
    [40, 94, 3], // and on the left
  ],
  "ch02/ch02_table": [
    [40, 78, 0],
    [115, 50, 1],
    [165, 86, 2],
    [160, 100, 2], // the paper strips
  ],
  "ch04/ch04_room": [
    [38, 50, 0],
    [76, 56, 0], // the pencil
    [122, 95, 1],
    [126, 22, 2],
    [148, 34, 2], // the thread
  ],
  "ch05/ch05_photo": [
    [75, 32, 0],
    [76, 56, 0], // his coat
    [150, 22, 1], // the face in the mirror
    [162, 60, 1], // the man it belongs to
    [176, 88, 2],
  ],
  "ch09/ch09_register": [
    [164, 104, 0],
    [108, 104, 1],
    [236, 104, 2],
  ],
  "ch10/ch10_photo": [
    [214, 90, 0], // the ladder
    [214, 128, 0], // its foot
    [239, 55, 0], // the gap above it
    [136, 115, 1], // the lamp
    [47, 90, 2], // the ledger
    [326, 40, 3], // the key board
    [336, 128, 4], // the hatch
    [318, 118, 4], // the padlock
  ],
};

test("every search picture accepts what its intro names", () => {
  const seen: string[] = [];
  for (const id of tested) {
    for (const [pid, p] of Object.entries(chapters[id]?.puzzles ?? {})) {
      if (p.kind !== "search") continue;
      const key = `${id}/${pid}`;
      seen.push(key);
      for (const [x, y, target] of OBVIOUS[key] ?? []) {
        expect(hitTarget(p.targets, x, y), `${key} at ${x},${y}`).toBe(target);
      }
      expect(new Set(OBVIOUS[key]?.map((o) => o[2])).size, `${key}: every target listed`).toBe(p.targets.length);
    }
  }
  if (!only) expect(seen.toSorted()).toEqual(Object.keys(OBVIOUS).toSorted());
});

test("a dial set to the right time counts, whichever half of the day is meant", () => {
  for (const id of tested) {
    for (const [pid, p] of Object.entries(chapters[id]?.puzzles ?? {})) {
      if (p.kind !== "clock") continue;
      const answer = parseTime(p.answer);
      expect(checkClock(p.answer, answer), `${id}/${pid}`).toBe(true);
      expect(checkClock(p.answer, answer + 720), `${id}/${pid}`).toBe(true);
      expect(checkClock(p.answer, parseTime(p.start)), `${id}/${pid}: starts solved`).toBe(false);
    }
  }
});

test("no quiz gives its answer away by its length", () => {
  let quizzes = 0;
  let longest = 0;
  for (const id of tested) {
    for (const [pid, p] of Object.entries(chapters[id]?.puzzles ?? {})) {
      if (p.kind !== "quiz") continue;
      const right = p.options.find((o) => o.correct)?.text.length ?? 0;
      const wrong = p.options.filter((o) => !o.correct).map((o) => o.text.length);
      expect(right, `${id}/${pid}: the answer stands out as the long one`).toBeLessThanOrEqual(Math.max(...wrong) + 3);
      expect(right, `${id}/${pid}: the answer stands out as the short one`).toBeGreaterThanOrEqual(
        Math.min(...wrong) - 6,
      );
      quizzes++;
      if (right > Math.max(...wrong)) longest++;
    }
  }
  // nor may "pick the longest" work more often than not
  if (!only) expect(longest * 2).toBeLessThanOrEqual(quizzes);
});

describe("saves from before puzzles were cut", () => {
  const read = (chapter: ChapterId, queue: unknown[]) =>
    readSave(JSON.stringify({ v: 1, chapter, set: get(chapter).set, queue }), get);

  test("a cut puzzle id is not used again, and a renamed one leads somewhere", () => {
    const all = CHAPTER_IDS.flatMap((id) => Object.keys(get(id).puzzles));
    for (const id of [...CUT_PUZZLES, ...Object.keys(RENAMED_PUZZLES)]) expect(all).not.toContain(id);
    if (!only) for (const id of Object.values(RENAMED_PUZZLES)) expect(all).toContain(id);
  });

  test("the scene carries on past a cut puzzle, however deep it was queued", () => {
    const after = { ev: "matches" };
    const choice = (steps: unknown[]) => ({ choice: [{ label: "tovább", steps }] });
    const branch = (then: unknown[]) => ({ if: { flag: "x" }, then });
    const got = read("ch03", [{ puzzle: "ch03_stall" }, after, choice([{ puzzle: "ch03_morning" }, after])]);
    expect(got?.intact).toBe(true);
    expect(got?.save.queue as unknown[]).toEqual([after, choice([after])]);
    expect(read("ch03", [branch([{ puzzle: "ch03_stall" }, after])])?.save.queue as unknown[]).toEqual([
      branch([after]),
    ]);
  });

  test("a reshaped puzzle opens under its new id", () => {
    if (only) return;
    const got = read("ch10", [{ puzzle: "ch10_objections" }]);
    expect(got?.intact).toBe(true);
    expect(got?.save.queue).toEqual([{ puzzle: "ch10_rebuttal" }]);
  });
});
