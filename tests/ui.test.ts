/** The parts of the interface that are plain functions. */
import { describe, expect, test } from "bun:test";
import { CHAPTER_IDS } from "../src/core/types";
import { askedKey, chapterSteps, createGameStore, walkSteps } from "../src/core/store";
import { SHOP_PHOTO_H, SHOP_PHOTO_TARGETS, SHOP_PHOTO_W } from "../src/sets/shop-photo";
import { CASE_CLOSED, EXHIBIT_LINES, exhibitFor } from "../src/ui/exhibits";
import { covered, placePrompt, type Scene } from "../src/ui/place";
import { readSettings } from "../src/ui/settings";
import { chapters, emptyChapter, tested } from "./load";

describe("the lines that are also shown", () => {
  const said = CHAPTER_IDS.flatMap((id) => {
    const ch = chapters[id];
    return ch && tested.includes(id)
      ? [...walkSteps(chapterSteps(ch))].flatMap((s) => (typeof s === "string" ? [s] : "say" in s ? [s.say] : []))
      : [];
  });

  test.if(!process.env.ONLY)("are still in the story, word for word", () => {
    for (const [line] of EXHIBIT_LINES) expect(said.some((t) => t.startsWith(line))).toBe(true);
  });

  test("nothing else raises one", () => {
    const shown = said.filter((t) => exhibitFor(t));
    for (const t of shown) expect(EXHIBIT_LINES.some(([line]) => t.startsWith(line))).toBe(true);
    expect(exhibitFor("Pécs, 2006. április 22., hajnal")).toBeNull();
  });
});

describe("where the E prompt goes", () => {
  const box = (left: number, top: number, w: number, h: number) => ({ left, top, right: left + w, bottom: top + h });
  const view = { w: 1920, h: 1080 };
  const scene = (over: Partial<Scene>): Scene => ({
    size: { w: 220, h: 50 },
    gap: 16,
    target: box(900, 500, 90, 160),
    player: box(900, 700, 90, 180),
    others: [],
    cards: [],
    view,
    ...over,
  });

  const clear = (s: Scene, previous?: string) => {
    const at = placePrompt(s, previous);
    const prompt = box(at.left, at.top, s.size.w, s.size.h);
    expect(covered(prompt, s.target)).toBe(0);
    expect(covered(prompt, s.player)).toBe(0);
    for (const c of s.cards) expect(covered(prompt, c)).toBe(0);
    expect(prompt.left).toBeGreaterThanOrEqual(0);
    expect(prompt.top).toBeGreaterThanOrEqual(0);
    expect(prompt.right).toBeLessThanOrEqual(view.w);
    expect(prompt.bottom).toBeLessThanOrEqual(view.h);
    return at;
  };

  test("over the head when there is room", () => {
    expect(clear(scene({})).side).toBe("above");
  });

  test("off the detective, whichever side of the thing he stands", () => {
    for (const [x, y] of [
      [900, 320],
      [900, 700],
      [800, 520],
      [1000, 520],
      [900, 500],
    ] as const)
      clear(scene({ player: box(x, y, 90, 180) }));
  });

  test("on screen and off the case panel, in the corners", () => {
    const cards = [box(20, 20, 400, 280)];
    clear(scene({ target: box(380, 140, 90, 160), player: box(470, 200, 90, 180), cards }));
    clear(scene({ target: box(1850, 940, 60, 130), player: box(1700, 880, 90, 180) }));
    clear(scene({ target: box(5, 320, 60, 120), player: box(120, 320, 90, 180), cards }));
  });

  test("the pointer stays on the box and faces what is named", () => {
    const s = scene({ target: box(1890, 500, 30, 100), player: box(1700, 500, 90, 180) });
    const at = placePrompt(s);
    const length = at.side === "above" || at.side === "below" ? s.size.w : s.size.h;
    expect(at.tail).toBeGreaterThanOrEqual(s.gap);
    expect(at.tail).toBeLessThanOrEqual(length - s.gap);
  });

  test("does not hop about as he shifts", () => {
    const first = placePrompt(scene({}));
    const moved = placePrompt(scene({ player: box(915, 690, 90, 180) }), first.key);
    expect(moved.key).toBe(first.key);
  });
});

describe("the case on the desk", () => {
  test.if(!process.env.ONLY)("is closed by a flag the trial really raises", () => {
    const raised = [...walkSteps(chapterSteps(chapters.ch11!))].some(
      (s) => typeof s === "object" && "flag" in s && s.flag === CASE_CLOSED,
    );
    expect(raised).toBe(true);
  });
});

describe("the photograph of the shop", () => {
  const def = chapters.ch10?.puzzles.ch10_photo;

  test.if(def?.kind === "search")("has one place on the print for each thing the chapter asks for", () => {
    if (def?.kind !== "search") return;
    expect(SHOP_PHOTO_TARGETS.length).toBe(def.targets.length);
    for (const t of def.targets.flatMap((t) => [t, ...(t.also ?? [])])) {
      expect(t.w).toBeGreaterThan(4);
      expect(t.h).toBeGreaterThan(4);
      expect(t.x).toBeGreaterThanOrEqual(0);
      expect(t.y).toBeGreaterThanOrEqual(0);
      expect(t.x + t.w).toBeLessThanOrEqual(SHOP_PHOTO_W);
      expect(t.y + t.h).toBeLessThanOrEqual(SHOP_PHOTO_H);
    }
  });
});

test("a short window starts with the larger text, unless a size was chosen", () => {
  expect(readSettings(null, true).large).toBe(true);
  expect(readSettings(JSON.stringify({ muted: true }), true).large).toBe(true);
  expect(readSettings(JSON.stringify({ large: false }), true).large).toBe(false);
  expect(readSettings(JSON.stringify({ large: true }), false).large).toBe(true);
});

describe("answers already given", () => {
  const facts = { evidence: [], anomalies: [], stamps: [], flags: [] as string[], solved: [], used: [] };
  const ask = { label: "Kérdés", steps: ["…"] };
  const ch = { ...emptyChapter("ch01"), intro: [{ choice: [ask] }] };

  test("are remembered, until the chapter is begun again", () => {
    const game = createGameStore({ chapter: (id) => (id === "ch01" ? ch : emptyChapter(id)) });
    game.getState().newGame();
    game.getState().dismissCard();
    game.getState().choose(0);
    expect(game.getState().used).toEqual([askedKey(ch, ask, facts)]);
    game.getState().restartChapter();
    expect(game.getState().used).toEqual([]);
  });

  test("count as new again when there is something new to hear", () => {
    const turning = { label: "Kérdés", steps: [{ if: { flag: "later" }, then: ["új"], else: ["régi"] }] };
    expect(askedKey(ch, turning, { ...facts, flags: ["later"] })).not.toBe(askedKey(ch, turning, facts));
  });
});
