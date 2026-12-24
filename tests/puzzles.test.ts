/** The answer checking behind every puzzle kind. */
import { describe, expect, test } from "bun:test";
import * as L from "../src/ui/puzzles/logic";

describe("shuffling", () => {
  test("is a stable permutation that never starts solved", () => {
    for (let seed = 1; seed < 300; seed++) {
      for (const n of [2, 3, 5, 8]) {
        const order = L.scrambled(n, seed);
        expect(order.toSorted((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i));
        expect(order.every((v, i) => v === i)).toBe(false);
        expect(L.scrambled(n, seed)).toEqual(order);
      }
    }
    expect(L.seedOf("ch01_a")).not.toBe(L.seedOf("ch01_b"));
  });

  test("the right column never lines up with its partners", () => {
    for (let seed = 1; seed < 300; seed++) {
      const pairs = [2, 0, 3];
      const order = L.rightOrder(4, pairs, seed);
      expect(pairs.every((r, l) => order[l] === r)).toBe(false);
    }
  });
});

describe("quiz and present", () => {
  test("only the marked option is right", () => {
    const options = [
      { text: "a", fail: "no" },
      { text: "b", correct: true },
    ];
    expect(L.checkQuiz(options, 0)).toBe(false);
    expect(L.checkQuiz(options, 1)).toBe(true);
    expect(L.checkQuiz(options, 7)).toBe(false);
  });

  test("a lie needs the right statement and one of its proofs", () => {
    const round = { statements: ["x", "y"], lie: 1, evidence: ["receipt", "neighbor"], broken: "", fail: "" };
    expect(L.checkPresent(round, 1, "receipt")).toBe(true);
    expect(L.checkPresent(round, 1, "neighbor")).toBe(true);
    expect(L.checkPresent(round, 0, "receipt")).toBe(false);
    expect(L.checkPresent(round, 1, "gap")).toBe(false);
  });

  test("a missing proof is offered anyway, so nothing dead-ends", () => {
    const round = (...evidence: string[]) => ({ evidence });
    expect(L.evidencePool(["gap", "receipt"], [round("receipt", "neighbor")])).toEqual(["receipt", "gap"]);
    expect(L.evidencePool(["gap"], [round("receipt")])).toEqual(["receipt", "gap"]);
  });

  test("a late-game case file is cut to a shortlist that keeps every round answerable", () => {
    const owned = Array.from({ length: 100 }, (_, i) => `e${i}`);
    const rounds = [{ evidence: ["e3"] }, { evidence: ["e7", "e8", "e9"] }];
    const pool = L.evidencePool(owned, rounds, ["e50", "e51"]);
    expect(pool).toHaveLength(L.POOL_SIZE);
    expect(pool).toContain("e3");
    expect(pool).toContain("e7");
    expect(pool).toEqual(expect.arrayContaining(["e50", "e51", "e99"]));
  });
});

describe("order", () => {
  const items = ["a", "b", "c"];
  test("checks the order of the slots", () => {
    expect(L.checkOrder(items, [0, 1, 2])).toBe(true);
    expect(L.checkOrder(items, [1, 0, 2])).toBe(false);
    expect(L.checkOrder(items, [0, 1])).toBe(false);
  });
  test("moves one item and clamps at the ends", () => {
    expect(L.move(items, 0, 2)).toEqual(["b", "c", "a"]);
    expect(L.move(items, 2, -5)).toEqual(["c", "a", "b"]);
    expect(L.move(items, 1, 9)).toEqual(["a", "c", "b"]);
    expect(L.move(items, 5, 0)).toEqual(items);
  });
});

describe("lock", () => {
  test("drums wrap around their alphabet", () => {
    expect(L.alphabetFor("1875")).toBe("0123456789");
    expect(L.alphabetFor("VERNE")[0]).toBe("A");
    expect(L.wheelStep("0123456789", "0", -1)).toBe("9");
    expect(L.wheelStep("0123456789", "9", 1)).toBe("0");
    expect(L.wheelStep(L.alphabetFor("ABC"), "A", -1)).toBe("Z");
  });
  test("never starts open", () => {
    for (const code of ["000", "AAAA", "1875", "A1"]) expect(L.checkLock(code, L.startWheels(code))).toBe(false);
    expect(L.checkLock("1875", ["1", "8", "7", "5"])).toBe(true);
  });
});

describe("compare and connect", () => {
  test("every wrong line and nothing else", () => {
    expect(L.checkCompare(["a", "c"], ["c", "a"])).toBe(true);
    expect(L.checkCompare(["a", "c"], ["a"])).toBe(false);
    expect(L.checkCompare(["a", "c"], ["a", "c", "b"])).toBe(false);
    expect(L.checkCompare(["a"], [])).toBe(false);
  });
  test("threads are one-to-one", () => {
    let links = L.link({}, 0, 1);
    links = L.link(links, 1, 1);
    expect(links).toEqual({ 1: 1 });
    links = L.link(links, 1, 0);
    expect(links).toEqual({ 1: 0 });
    expect(L.unlink(links, 1)).toEqual({});
    expect(L.checkConnect([1, 0], { 0: 1, 1: 0 })).toBe(true);
    expect(L.checkConnect([1, 0], { 0: 1 })).toBe(false);
    expect(L.checkConnect([1, 0], { 0: 0, 1: 1 })).toBe(false);
  });
});

describe("search", () => {
  const targets = [
    { x: 10, y: 10, w: 8, h: 4, found: "" },
    { x: 40, y: 2, w: 3, h: 9, found: "" },
  ];
  test("hits with one texel of grace, and skips what is found", () => {
    expect(L.hitTarget(targets, 10, 10)).toBe(0);
    expect(L.hitTarget(targets, 9, 9)).toBe(0);
    expect(L.hitTarget(targets, 18, 14)).toBe(0);
    expect(L.hitTarget(targets, 19, 12)).toBe(-1);
    expect(L.hitTarget(targets, 11, 11, [0])).toBe(-1);
    expect(L.hitTarget(targets, 41, 5, [0])).toBe(1);
  });
  test("the keyboard step cannot jump over a target", () => {
    expect(L.searchStep(targets)).toBeLessThanOrEqual(3);
    expect(L.searchStep([{ x: 0, y: 0, w: 1, h: 1, found: "" }])).toBe(1);
    expect(L.searchStep([{ x: 0, y: 0, w: 60, h: 60, found: "" }])).toBe(6);
  });
});

describe("cipher", () => {
  test("ignores case and spaces but not accents", () => {
    expect(L.checkCipher("Ferences utca", "FERENCESUTCA")).toBe(true);
    expect(L.checkCipher("ŐR", " ő r ")).toBe(true);
    expect(L.checkCipher("ŐR", "ÖR")).toBe(false);
    expect(L.checkCipher("KÖNYV", "KONYV")).toBe(false);
    // decomposed accents are the same letter
    expect(L.checkCipher("ÁR", "A\u0301R")).toBe(true);
  });
});

describe("route", () => {
  const town = L.parseTown(["S.#G", ".##.", "..K."]);
  test("finds start and goal and stops at walls", () => {
    expect(town.start).toEqual({ x: 0, y: 0 });
    expect(town.goal).toEqual({ x: 3, y: 0 });
    expect(L.step(town, town.start, "right")).toEqual({ x: 1, y: 0 });
    expect(L.step(town, { x: 1, y: 0 }, "right")).toBeNull();
    expect(L.step(town, town.start, "up")).toBeNull();
    expect(L.walkable(town, 2, 2)).toBe(true);
  });
  test("walks the shortest way and only the goal counts", () => {
    const path = L.pathTo(town, town.start, town.goal)!;
    expect(path.length).toBe(7);
    expect(path.at(-1)).toEqual(town.goal);
    expect(L.pathTo(town, town.start, { x: 2, y: 0 })).toBeNull();
    expect(L.pathTo(town, town.start, town.start)).toEqual([]);
    expect(L.checkRoute(town, path.at(-1)!)).toBe(true);
    expect(L.checkRoute(town, town.start)).toBe(false);
  });
});

describe("clock", () => {
  test("reads and writes 24 hour times", () => {
    expect(L.parseTime("21:38")).toBe(1298);
    expect(L.formatTime(1298 + 26)).toBe("22:04");
    expect(L.formatTime(-1)).toBe("23:59");
    expect(L.checkClock("22:04", 1324)).toBe(true);
    expect(L.checkClock("22:04", 1324 - 720)).toBe(true);
    expect(L.checkClock("22:04", 1324 - 60)).toBe(false);
  });
  test("the drums turn independently", () => {
    expect(L.formatTime(L.turnMinute(L.parseTime("21:59"), 1))).toBe("21:00");
    expect(L.formatTime(L.turnMinute(L.parseTime("21:00"), -10))).toBe("21:50");
    expect(L.formatTime(L.turnHour(L.parseTime("23:15"), 1))).toBe("00:15");
  });
  test("dragging the hands carries past twelve", () => {
    expect(L.handAngle(0, -10)).toBe(0);
    expect(L.handAngle(10, 0)).toBe(90);
    expect(L.handAngle(-10, 0)).toBe(270);
    expect(L.formatTime(L.dragMinute(L.parseTime("11:58"), 12))).toBe("12:02");
    expect(L.formatTime(L.dragMinute(L.parseTime("12:02"), 348))).toBe("11:58");
    expect(L.formatTime(L.dragHour(L.parseTime("11:30"), 375 % 360))).toBe("12:30");
    expect(L.formatTime(L.dragHour(L.parseTime("12:00"), 330))).toBe("11:00");
    expect(L.formatTime(L.dragHour(L.parseTime("23:00"), 0))).toBe("00:00");
  });
});

describe("typing a time", () => {
  /** Type into the hour drum and follow the focus as it moves on. */
  const typed = (keys: string) => {
    const time = { hour: 0, minute: 0 };
    let field: "hour" | "minute" = "hour";
    let pending = "";
    for (const key of keys) {
      const r = L.typeDigit(field, pending, key);
      time[field] = r.value;
      pending = r.pending;
      if (field === "hour" && r.done) field = "minute";
    }
    return L.formatTime(time.hour * 60 + time.minute);
  };

  test("four digits straight through land in hours and then minutes", () => {
    expect(typed("2103")).toBe("21:03");
    expect(typed("0903")).toBe("09:03");
    expect(typed("903")).toBe("09:03");
    expect(typed("1105")).toBe("11:05");
    expect(typed("2204")).toBe("22:04");
  });

  test("retyping the minutes stays with the minutes", () => {
    expect(typed("210345")).toBe("21:45");
  });
});
