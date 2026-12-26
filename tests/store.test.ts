import { describe, expect, test } from "bun:test";
import { CARD_FILE, caseCard } from "../tools/casecard";
import { DEDIKACIO } from "../src/content/canon";
import { decodeCode, encodeCode } from "../src/core/save";
import { createGameStore, type Slot } from "../src/core/store";
import type { Chapter, ChapterId } from "../src/core/types";
import { readSettings } from "../src/ui/settings";
import { emptyChapter } from "./load";

function slot(): Slot & { value: () => string | null } {
  let saved: string | null = null;
  return { get: () => saved, set: (v) => void (saved = v), value: () => saved };
}

const lines = (id: ChapterId): Chapter => ({
  ...emptyChapter(id),
  intro: id === "ch12" ? ["vége", { end: true as const }] : ["egy", "kettő"],
});

function make(chapter = lines, build?: () => string) {
  const storage = slot();
  const backup = slot();
  const rescued: string[] = [];
  const deps = { chapter, storage, backup, rescue: (raw: string) => void rescued.push(raw), build };
  return { game: createGameStore(deps), storage, backup, rescued, deps };
}

/** A game with its second intro line on screen. */
function begun() {
  const made = make();
  made.game.getState().newGame();
  made.game.getState().dismissCard();
  made.game.getState().advance();
  made.game.getState().toTitle();
  return made;
}

test("a save resumes on the line that was on screen", () => {
  const { game } = begun();
  expect(game.getState().continueGame()).toBe(true);
  expect(game.getState().dialogue?.text).toBe("kettő");
  expect(game.getState().recovered).toBe(false);
});

test("finishing the game leaves nothing to continue", () => {
  const { game, storage } = make();
  game.getState().jump("ch12");
  game.getState().dismissCard();
  game.getState().advance();
  expect(game.getState().phase).toBe("end");
  game.getState().toTitle();
  expect(storage.value()).toBe("");
  expect(game.getState().continueGame()).toBe(false);
});

test("a view never outlives its script, so the player is never stuck looking", () => {
  const chapter = (id: ChapterId) => ({ ...emptyChapter(id), intro: [{ view: "ladder_top" }, "lenéz"] });
  const game = createGameStore({ chapter });
  game.getState().newGame();
  game.getState().dismissCard();
  expect(game.getState().view).toBe("ladder_top");
  game.getState().advance();
  expect(game.getState().view).toBeNull();
});

describe("damaged saves", () => {
  test.each(["{garbage", "null", "[]", '{"v":2}', '{"v":1,"chapter":"ch99"}'])(
    "%s falls back to the start of the chapter",
    (junk) => {
      const { game, storage, rescued } = begun();
      storage.set(junk);
      expect(game.getState().continueGame()).toBe(true);
      expect(game.getState().recovered).toBe(true);
      expect(game.getState().card?.title).toBe("ch01");
      expect(rescued).toEqual([junk]);
    },
  );

  test("with no backup either, nothing is loaded and nothing is destroyed", () => {
    const { game, storage, backup, rescued } = make();
    storage.set("{garbage");
    backup.set("");
    expect(game.getState().continueGame()).toBe(false);
    expect(game.getState().phase).toBe("title");
    expect(storage.value()).toBe("{garbage");
    game.getState().newGame();
    expect(rescued).toEqual(["{garbage"]);
  });

  test("a scene this build cannot replay starts the chapter over, keeping earlier progress", () => {
    const { game, storage } = make();
    game.getState().jump("ch03");
    const save = JSON.parse(storage.value()!);
    storage.set(JSON.stringify({ ...save, evidence: ["régi"], queue: [{ puzzle: "nincs ilyen" }] }));
    expect(game.getState().continueGame()).toBe(true);
    expect(game.getState().recovered).toBe(true);
    expect(game.getState().chapter).toBe("ch03");
    expect(game.getState().card?.title).toBe("ch03");
  });

  test("wrong types inside a save are dropped, not trusted", () => {
    const { game, storage } = begun();
    const save = JSON.parse(storage.value()!);
    storage.set(JSON.stringify({ ...save, flags: "x", evidence: [1, "jó", "jó"], hints: { a: "sok" }, set: "hold" }));
    expect(game.getState().continueGame()).toBe(true);
    expect(game.getState().flags).toEqual([]);
    expect(game.getState().hints).toEqual({});
  });
});

test("restarting a chapter gives back what was held when it began, and no more", () => {
  const chapter = (id: ChapterId): Chapter => ({
    ...emptyChapter(id),
    intro: id === "ch01" ? [{ ev: "kulcs" }, { end: true }] : [{ flag: "itt" }, "vár"],
    evidence: id === "ch01" ? { kulcs: { name: "kulcs", text: "" } } : {},
  });
  const { game } = make(chapter);
  game.getState().newGame();
  game.getState().dismissCard();
  game.getState().dismissCard();
  expect(game.getState().flags).toEqual(["itt"]);
  game.getState().restartChapter();
  expect(game.getState().chapter).toBe("ch02");
  expect(game.getState().flags).toEqual([]);
  expect(game.getState().evidence).toEqual(["kulcs"]);
  expect(game.getState().recovered).toBe(false);
});

test("a newer build hands over earlier evidence that later chapters now ask for", () => {
  let build = "old";
  const chapter = (id: ChapterId): Chapter => ({
    ...emptyChapter(id),
    intro: ["egy"],
    evidence: id === "ch01" && build === "new" ? { uj: { name: "új", text: "" } } : {},
    objectives: id === "ch04" && build === "new" ? [{ text: "", done: { ev: "uj" } }] : [],
  });
  const { game } = make(chapter, () => build);
  game.getState().jump("ch03");
  game.getState().dismissCard();
  game.getState().toTitle();
  build = "new";
  expect(game.getState().continueGame()).toBe(true);
  expect(game.getState().evidence).toEqual(["uj"]);
});

test("an old save without a build mark or a backup still loads", () => {
  const { game, storage } = make(lines, () => "new");
  storage.set(
    JSON.stringify({
      v: 1,
      chapter: "ch02",
      set: "office",
      variant: "",
      spawn: "default",
      flags: ["a"],
      evidence: [],
      anomalies: [],
      stamps: [],
      solved: [],
      used: [],
      queue: ["folytatás"],
      view: null,
    }),
  );
  expect(game.getState().continueGame()).toBe(true);
  expect(game.getState().dialogue?.text).toBe("folytatás");
  expect(game.getState().flags).toEqual(["a"]);
  expect(game.getState().partial).toEqual({});
});

test("a half-done puzzle survives closing the tab, and a restart clears it", () => {
  const { game } = make();
  game.getState().jump("ch03");
  game.getState().keepPart("ch03_stall", 2);
  game.getState().keepPart("ch03_stall", 0);
  game.getState().keepPart("ch03_stall", 2);
  game.getState().toTitle();
  expect(game.getState().partial).toEqual({});
  expect(game.getState().continueGame()).toBe(true);
  expect(game.getState().partial).toEqual({ ch03_stall: [2, 0] });
  game.getState().restartChapter();
  expect(game.getState().partial).toEqual({});
});

test("nonsense in the half-done puzzles is dropped", () => {
  const { game, storage } = begun();
  const save = JSON.parse(storage.value()!);
  storage.set(JSON.stringify({ ...save, partial: { a: [1, "x", -2, 1.5, 1], b: "mind" } }));
  expect(game.getState().continueGame()).toBe(true);
  expect(game.getState().partial).toEqual({ a: [1] });
});

describe("the save code", () => {
  test("carries a game to a computer with nothing on it", async () => {
    const from = begun();
    const code = await encodeCode(from.game.getState().saveText()!);
    expect(code).toStartWith("AUP1-");

    const to = make();
    // as pasted out of an e-mail, broken into lines
    const pasted = code.replace(/(.{20})/g, "$1\n ");
    expect(to.game.getState().loadText((await decodeCode(pasted))!)).toBe(true);
    expect(to.game.getState().dialogue?.text).toBe("kettő");
    expect(to.backup.value()).not.toBeNull();
  });

  test("a mangled or cut-off code is refused and changes nothing", async () => {
    const { game, storage } = begun();
    const code = await encodeCode(game.getState().saveText()!);
    const before = storage.value();
    const middle = code.length >> 1;
    const flipped = code.slice(0, middle) + (code[middle] === "A" ? "B" : "A") + code.slice(middle + 1);
    for (const bad of [flipped, code.slice(0, -8), "nem kód", "AUP1-", ""]) {
      expect(await decodeCode(bad)).toBeNull();
    }
    expect(game.getState().loadText("{}")).toBe(false);
    expect(storage.value()).toBe(before);
  });
});

test("damaged settings fall back one by one", () => {
  expect(readSettings("{garbage")).toEqual(readSettings(null));
  const s = readSettings(JSON.stringify({ music: 2, effects: 99, speed: "gyors", large: true }));
  expect(s).toEqual({ ...readSettings(null), music: 2, large: true });
});

test("the case card is one offline page with the dedication and a marked place for the QR code", async () => {
  const card = await caseCard();
  expect(CARD_FILE).toEndWith(".html");
  expect(card).toContain(DEDIKACIO);
  expect(card).toContain("QR-KÓD HELYE");
  expect(card).not.toMatch(/https?:|url\(\.\//);
});

test("asking one person does not use up the same question for another", () => {
  const ask = (heard: string) => ({
    choice: [
      { label: "A magyar hölgyről", once: true, steps: [{ flag: heard }] },
      { label: "Elég ennyi", steps: [] },
    ],
  });
  const chapter = (id: ChapterId): Chapter => ({
    ...emptyChapter(id),
    hotspots: [
      { id: "ch01.barman", set: "office", at: "a", label: "A", steps: [ask("barman")] },
      { id: "ch01.seller", set: "office", at: "b", label: "B", steps: [ask("seller")] },
    ],
  });
  const { game } = make(chapter);
  game.getState().jump("ch01");
  while (game.getState().card || game.getState().dialogue) {
    if (game.getState().card) game.getState().dismissCard();
    else game.getState().advance();
  }
  const labels = () => game.getState().choice!.options.map((o) => o.label);

  game.getState().interact("ch01.barman");
  game.getState().choose(0);
  game.getState().interact("ch01.seller");
  expect(labels()).toContain("A magyar hölgyről");
  game.getState().choose(0);
  expect(game.getState().flags).toEqual(["barman", "seller"]);
  // each is still asked only once
  game.getState().interact("ch01.barman");
  expect(labels()).toEqual(["Elég ennyi"]);
});

test("a cue in the story reaches the scene, once, in its place", () => {
  const heard: string[] = [];
  const chapter = (id: ChapterId): Chapter => ({ ...emptyChapter(id), intro: ["egy", { cue: "seed" }, "kettő"] });
  const game = createGameStore({ chapter, cue: (name) => void heard.push(name) });
  game.getState().newGame();
  game.getState().dismissCard();
  expect(heard).toEqual([]);
  game.getState().advance();
  expect(heard).toEqual(["seed"]);
  game.getState().advance();
  expect(heard).toEqual(["seed"]);
});
