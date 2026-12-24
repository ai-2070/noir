import { expect, test } from "bun:test";
import { createGameStore } from "../src/core/store";
import type { ChapterId } from "../src/core/types";
import { emptyChapter } from "./load";

function make() {
  let saved: string | null = null;
  const storage = { get: () => saved, set: (v: string) => void (saved = v) };
  const chapter = (id: ChapterId) => ({
    ...emptyChapter(id),
    intro: id === "ch12" ? ["vége", { end: true as const }] : ["egy", "kettő"],
  });
  return createGameStore({ chapter, storage });
}

test("a save resumes on the line that was on screen", () => {
  const first = make();
  first.getState().newGame();
  first.getState().dismissCard();
  first.getState().advance();
  expect(first.getState().dialogue?.text).toBe("kettő");
  first.getState().toTitle();
  expect(first.getState().continueGame()).toBe(true);
  expect(first.getState().dialogue?.text).toBe("kettő");
});

test("finishing the game leaves nothing to continue", () => {
  const game = make();
  game.getState().jump("ch12");
  game.getState().dismissCard();
  game.getState().advance();
  expect(game.getState().phase).toBe("end");
  game.getState().toTitle();
  expect(game.getState().continueGame()).toBe(false);
});
