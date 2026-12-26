/**
 * Pure answer checking and puzzle mechanics. No React, no DOM; everything here
 * is covered by tests/puzzles.test.ts.
 */
import type { Patch, PuzzleDef } from "../../core/types";

type Of<K extends PuzzleDef["kind"]> = Extract<PuzzleDef, { kind: K }>;

// ---------------------------------------------------------------------------
// Shuffling
// ---------------------------------------------------------------------------

/** A small stable hash, so a puzzle shuffles the same way after a reload. */
export function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0 || 1;
}

/** Deterministic 0..1 generator (mulberry32). */
export function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(n: number, seed: number): number[] {
  const out = Array.from({ length: n }, (_, i) => i);
  const r = random(seed);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A shuffle that never starts out solved. */
export function scrambled(n: number, seed: number, solved = (order: number[]) => order.every((v, i) => v === i)) {
  let order = shuffled(n, seed);
  for (let k = 0; k < n && n > 1 && solved(order); k++) order = [...order.slice(1), order[0]];
  return order;
}

// ---------------------------------------------------------------------------
// quiz, present
// ---------------------------------------------------------------------------

export const checkQuiz = (options: Of<"quiz">["options"], index: number) => !!options[index]?.correct;

export function checkPresent(round: Of<"present">["rounds"][number], statement: number, evidence: string) {
  return statement === round.lie && round.evidence.includes(evidence);
}

/** How many things are laid out on the table: enough to think about, few enough to read. */
export const POOL_SIZE = 12;

/**
 * What the player may present. The whole case file is over a hundred entries by
 * the retrial, so this is a shortlist: up to two owned proofs for every round,
 * filled out with other things from this chapter and then the latest finds. It
 * stays the same across the rounds, in the order things were collected, newest first.
 */
export function evidencePool(
  owned: readonly string[],
  rounds: readonly { evidence: readonly string[] }[],
  local: readonly string[] = [],
): string[] {
  const pool = new Set<string>();
  for (const { evidence } of rounds) {
    const have = evidence.filter((id) => owned.includes(id));
    // a proof the player somehow lacks is still offered, so a round can never be stuck
    for (const id of have.length ? have.slice(0, 2) : evidence.slice(0, 1)) pool.add(id);
  }
  const latest = owned.toReversed();
  for (const id of [...latest.filter((id) => local.includes(id)), ...latest]) {
    if (pool.size >= POOL_SIZE) break;
    pool.add(id);
  }
  const at = (id: string) => (owned.includes(id) ? owned.indexOf(id) : owned.length);
  return [...pool].sort((x, y) => at(y) - at(x));
}

// ---------------------------------------------------------------------------
// order, assemble
// ---------------------------------------------------------------------------

/** `order[slot]` is the index of the item standing in that slot. */
export function checkOrder(items: readonly string[], order: readonly number[]) {
  return order.length === items.length && order.every((item, slot) => items[item] === items[slot]);
}

export function move<T>(list: readonly T[], from: number, to: number): T[] {
  const out = [...list];
  const target = Math.max(0, Math.min(list.length - 1, to));
  if (from < 0 || from >= list.length) return out;
  const [item] = out.splice(from, 1);
  out.splice(target, 0, item);
  return out;
}

// ---------------------------------------------------------------------------
// lock
// ---------------------------------------------------------------------------

const DIGITS = "0123456789";
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function alphabetFor(code: string): string {
  if (/^[0-9]+$/.test(code)) return DIGITS;
  if (/^[A-Z]+$/.test(code)) return LETTERS;
  return LETTERS + DIGITS;
}

export function wheelStep(alphabet: string, char: string, delta: number): string {
  const n = alphabet.length;
  const at = Math.max(0, alphabet.indexOf(char));
  return alphabet[(((at + delta) % n) + n) % n];
}

/** Every drum starts on the first symbol, unless that would already open it. */
export function startWheels(code: string): string[] {
  const alphabet = alphabetFor(code);
  const wheels = Array.from({ length: code.length }, () => alphabet[0]);
  if (wheels.join("") === code) wheels[0] = alphabet[1];
  return wheels;
}

export const checkLock = (code: string, wheels: readonly string[]) => wheels.join("") === code;

// ---------------------------------------------------------------------------
// compare, connect
// ---------------------------------------------------------------------------

/** Every wrong line marked, and nothing else. */
export function checkCompare(wrong: readonly string[], marked: readonly string[]) {
  const set = new Set(marked);
  return set.size === new Set(wrong).size && wrong.every((id) => set.has(id));
}

/** Left index to right index. */
export type Links = Record<number, number>;

/** Join one-to-one: whatever either end was tied to before is let go. */
export function link(links: Links, left: number, right: number): Links {
  const out: Links = {};
  for (const [l, r] of Object.entries(links)) if (Number(l) !== left && r !== right) out[Number(l)] = r;
  out[left] = right;
  return out;
}

export function unlink(links: Links, left: number): Links {
  const out = { ...links };
  delete out[left];
  return out;
}

export function checkConnect(pairs: readonly number[], links: Links) {
  return pairs.every((r, l) => links[l] === r);
}

/** Display order of the right column, never already lined up with its partners. */
export function rightOrder(count: number, pairs: readonly number[], seed: number) {
  return scrambled(count, seed, (order) => pairs.every((r, l) => order[l] === r));
}

// ---------------------------------------------------------------------------
// search
// ---------------------------------------------------------------------------

/** Index of the target under a texel, or -1. Targets already found are skipped. */
export function hitTarget(
  targets: Of<"search">["targets"],
  x: number,
  y: number,
  found: readonly number[] = [],
  pad = 1,
): number {
  const within = (t: Patch) => x >= t.x - pad && x < t.x + t.w + pad && y >= t.y - pad && y < t.y + t.h + pad;
  return targets.findIndex((t, i) => !found.includes(i) && patches(t).some(within));
}

/** Every place that counts as this target. */
export const patches = (t: Of<"search">["targets"][number]): Patch[] => [t, ...(t.also ?? [])];

/** Crosshair step for the keyboard: small enough that no target can be jumped over. */
export function searchStep(targets: Of<"search">["targets"]): number {
  const smallest = Math.min(...targets.map((t) => Math.min(t.w, t.h)));
  return Math.max(1, Math.min(6, Math.floor(smallest / 2) || 1));
}

// ---------------------------------------------------------------------------
// cipher
// ---------------------------------------------------------------------------

/** Case and spaces do not count; accents do. */
export function normalizeAnswer(text: string): string {
  return text.normalize("NFC").toLocaleUpperCase("hu-HU").replace(/\s+/g, "");
}

export const checkCipher = (answer: string, input: string) => normalizeAnswer(answer) === normalizeAnswer(input);

// ---------------------------------------------------------------------------
// route
// ---------------------------------------------------------------------------

export interface Cell {
  x: number;
  y: number;
}
export interface Town {
  grid: string[];
  w: number;
  h: number;
  start: Cell;
  goal: Cell;
}

export function parseTown(grid: string[]): Town {
  const w = Math.max(1, ...grid.map((r) => r.length));
  const find = (ch: string): Cell => {
    const y = grid.findIndex((r) => r.includes(ch));
    return y < 0 ? { x: 0, y: 0 } : { x: grid[y].indexOf(ch), y };
  };
  return { grid, w, h: grid.length, start: find("S"), goal: find("G") };
}

export function walkable(town: Town, x: number, y: number) {
  const c = town.grid[y]?.[x];
  return c !== undefined && c !== "#";
}

export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
export type Dir = keyof typeof DIRS;

/** One step, or null when there is a wall in the way. */
export function step(town: Town, at: Cell, dir: Dir): Cell | null {
  const x = at.x + DIRS[dir][0];
  const y = at.y + DIRS[dir][1];
  return walkable(town, x, y) ? { x, y } : null;
}

/** Shortest walk (excluding `from`), or null if unreachable. */
export function pathTo(town: Town, from: Cell, to: Cell): Cell[] | null {
  if (!walkable(town, to.x, to.y)) return null;
  const key = (c: Cell) => c.y * town.w + c.x;
  const prev = new Map<number, Cell | null>([[key(from), null]]);
  const todo = [from];
  for (let i = 0; i < todo.length; i++) {
    const at = todo[i];
    if (at.x === to.x && at.y === to.y) break;
    for (const d of Object.keys(DIRS) as Dir[]) {
      const n = step(town, at, d);
      if (n && !prev.has(key(n))) {
        prev.set(key(n), at);
        todo.push(n);
      }
    }
  }
  if (!prev.has(key(to))) return null;
  const path: Cell[] = [];
  for (let c: Cell = to; prev.get(key(c)); c = prev.get(key(c))!) path.unshift(c);
  return path;
}

export const checkRoute = (town: Town, at: Cell) => at.x === town.goal.x && at.y === town.goal.y;

// ---------------------------------------------------------------------------
// clock (minutes since midnight)
// ---------------------------------------------------------------------------

const DAY = 24 * 60;
export const wrapTime = (m: number) => ((Math.round(m) % DAY) + DAY) % DAY;

export function parseTime(text: string): number {
  const [h, m] = text.split(":").map(Number);
  return wrapTime((h || 0) * 60 + (m || 0));
}

export function formatTime(minutes: number): string {
  const t = wrapTime(minutes);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

/** Turning one drum: minutes never carry into the hour, and hours never touch minutes. */
export function turnHour(total: number, delta: number) {
  return wrapTime(total + delta * 60);
}
export function turnMinute(total: number, delta: number) {
  const t = wrapTime(total);
  return Math.floor(t / 60) * 60 + (((((t % 60) + delta) % 60) + 60) % 60);
}

/** Degrees clockwise from twelve. */
export function handAngle(dx: number, dy: number) {
  return ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
}

/** Dragging the minute hand winds the watch: passing twelve carries the hour. */
export function dragMinute(total: number, angle: number) {
  const want = Math.round(angle / 6) % 60;
  let d = want - (wrapTime(total) % 60);
  if (d > 30) d -= 60;
  if (d < -30) d += 60;
  return wrapTime(total + d);
}

/** Dragging the hour hand keeps the minutes and winds through noon and midnight. */
export function dragHour(total: number, angle: number) {
  const t = wrapTime(total);
  // where the hour hand would point for each whole hour at these minutes
  const want = Math.round((angle - (t % 60) * 0.5) / 30);
  let d = (((want - Math.floor(t / 60)) % 12) + 12) % 12;
  if (d > 6) d -= 12;
  return wrapTime(t + d * 60);
}

/** A dial shows twelve hours, so 9:03 is as right as 21:03. */
export const checkClock = (answer: string, minutes: number) => parseTime(answer) % 720 === wrapTime(minutes) % 720;

/** How long a first digit waits for a second one; slow typists are welcome. */
export const DIGIT_WAIT = 4000;

/**
 * One digit typed into the hour or minute drum. `pending` is the first digit
 * still waiting for its pair; `done` says the drum is full, so the hour drum
 * hands over to the minutes and "2103" can be typed straight through.
 */
export function typeDigit(field: "hour" | "minute", pending: string, digit: string) {
  const max = field === "hour" ? 23 : 59;
  if (pending && Number(pending + digit) <= max) return { value: Number(pending + digit), pending: "", done: true };
  const open = Number(digit) * 10 <= max;
  return { value: Number(digit), pending: open ? digit : "", done: !open };
}
