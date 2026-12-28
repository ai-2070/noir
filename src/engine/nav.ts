/**
 * Finding a way across a room for click-to-walk. Pure geometry: A* over a fine
 * grid built from the set's colliders, then the corners are pulled straight.
 */
import type { ActorPlacement, Spot } from "../core/types";
import { resolve } from "./collision";
import type { AABB } from "./kit";

/** The player's footprint. Movement, pathfinding and the tests share it. */
export const RADIUS = 0.45;

const CELL = 0.25;
/** Tried when the coarse grid finds no way: some rooms have very narrow gaps. */
const FINE = CELL / 2;
/** No set is larger than this; it also bounds a set with a gap in its walls. */
const LIMIT = 72;

export interface Point {
  x: number;
  z: number;
}

export interface Path {
  /** Waypoints after the start, in order. Empty if already there. */
  points: Point[];
  /** False when the goal cannot be stood on; the path then ends as near as it can. */
  reached: boolean;
}

export interface Goal {
  /** Where to head. */
  x: number;
  z: number;
  /** Any spot this accepts will do (walking up to a thing). Default: the point itself. */
  accept?: (x: number, z: number) => boolean;
  /** How far from (x, z) an accepted spot may lie, to steer the search. */
  within?: number;
}

/** What a person standing, sitting or lying at a spot blocks. */
export function actorBox(spot: Spot, pose: ActorPlacement["pose"]): AABB {
  const rx = pose === "lie" ? 0.9 : RADIUS;
  return { minX: spot.pos.x - rx, maxX: spot.pos.x + rx, minZ: spot.pos.z - RADIUS, maxZ: spot.pos.z + RADIUS };
}

/** A hair under the radius, so that what collision.resolve leaves alone counts as free. */
const CLEAR = RADIUS - 0.015;
/** For a last try at reaching a thing: a shoulder may brush, and resolve() sorts it out. */
const SQUEEZE = RADIUS - 0.05;

/** How far to one side the keys will look for the end of what is in the way. */
const ROUND = 1.6;
/** How far past it the way has to be open for that end to be worth going to. */
const PAST = [0.15, 0.3, 0.45];

/**
 * Less than this share of a step gained means he was met square on. A wall met on the
 * diagonal leaves exactly half: at 0.5 rounding would choose, and he would slide along it
 * in one frame and step back from it in the next.
 */
const SQUARE_ON = 0.4;

/**
 * A step taken with the keys, from (x, z) by `len` along the unit (ux, uz). What
 * is met at an angle is slid along by the push-out. Met square on, he edges
 * toward the nearer end of it, if there is one within reach; never round one of
 * the `people`, whom he has walked up to. Every move still goes through
 * resolve(), so this opens no way that walking did not.
 */
export function keyStep(
  x: number,
  z: number,
  ux: number,
  uz: number,
  len: number,
  boxes: AABB[],
  people: readonly AABB[] = [],
): readonly [number, number] {
  const straight = resolve(x + ux * len, z + uz * len, RADIUS, boxes);
  const gained = (straight[0] - x) * ux + (straight[1] - z) * uz;
  if (len < 1e-5 || gained > len * SQUARE_ON || !isFree(x + ux * 0.15, z + uz * 0.15, people)) return straight;
  const open = [1, -1];
  for (let off = 0.1; off <= ROUND && open.length; off += 0.1) {
    for (const side of [...open]) {
      const sx = -uz * side;
      const sz = ux * side;
      if (!isFree(x + sx * off, z + sz * off, boxes)) open.splice(open.indexOf(side), 1);
      else if (PAST.every((d) => isFree(x + sx * off + ux * d, z + sz * off + uz * d, boxes))) {
        const go = Math.min(len, off);
        return resolve(x + sx * go, z + sz * go, RADIUS, boxes);
      }
    }
  }
  return straight;
}

/** Can the player's centre be here? */
export function isFree(x: number, z: number, boxes: readonly AABB[], r = CLEAR) {
  for (const b of boxes) {
    const dx = x < b.minX ? b.minX - x : x > b.maxX ? x - b.maxX : 0;
    const dz = z < b.minZ ? b.minZ - z : z > b.maxZ ? z - b.maxZ : 0;
    if (dx * dx + dz * dz < r * r) return false;
  }
  return true;
}

/** True if the straight line between two points never touches anything. */
export function clearLine(a: Point, b: Point, boxes: readonly AABB[], r = CLEAR) {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.08);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (!isFree(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, boxes, r)) return false;
  }
  return true;
}

/** The floor area worth searching: everything the colliders enclose. */
export function floorBounds(boxes: readonly AABB[]): AABB {
  const b = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };
  for (const c of boxes) {
    b.minX = Math.max(-LIMIT, Math.min(b.minX, c.minX));
    b.maxX = Math.min(LIMIT, Math.max(b.maxX, c.maxX));
    b.minZ = Math.max(-LIMIT, Math.min(b.minZ, c.minZ));
    b.maxZ = Math.min(LIMIT, Math.max(b.maxZ, c.maxZ));
  }
  return b;
}

const STEPS = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
] as const;

/** Binary heap of cell indices ordered by estimated total cost. */
function heap(cost: Float32Array) {
  const list: number[] = [];
  return {
    get size() {
      return list.length;
    },
    push(i: number) {
      let at = list.push(i) - 1;
      while (at > 0) {
        const up = (at - 1) >> 1;
        if (cost[list[up]!]! <= cost[i]!) break;
        list[at] = list[up]!;
        at = up;
      }
      list[at] = i;
    },
    pop() {
      const top = list[0]!;
      const last = list.pop()!;
      if (list.length) {
        let at = 0;
        for (;;) {
          let next = at * 2 + 1;
          if (next >= list.length) break;
          if (next + 1 < list.length && cost[list[next + 1]!]! < cost[list[next]!]!) next++;
          if (cost[list[next]!]! >= cost[last]!) break;
          list[at] = list[next]!;
          at = next;
        }
        list[at] = last;
      }
      return top;
    },
  };
}

export function findPath(boxes: readonly AABB[], from: Point, goal: Goal): Path {
  // caught inside something (someone appeared on the spot): step out first
  if (!isFree(from.x, from.z, boxes)) {
    const [x, z] = resolve(from.x, from.z, RADIUS, boxes as AABB[]);
    if (isFree(x, z, boxes)) {
      const rest = findPath(boxes, { x, z }, goal);
      return { points: [{ x, z }, ...rest.points], reached: rest.reached };
    }
  }
  const path = search(boxes, from, goal, CELL);
  if (path.reached) return path;
  const fine = search(boxes, from, goal, FINE);
  if (fine.reached) return fine;
  // a gap a hair wider than the player can fall between the grid's cells from one side
  // and not the other; a click on a thing must not end up stranded in front of it
  if (goal.accept) {
    const squeezed = search(boxes, from, goal, FINE / 2, SQUEEZE);
    if (squeezed.reached) return squeezed;
  }
  return path;
}

function search(boxes: readonly AABB[], from: Point, goal: Goal, size: number, r = CLEAR): Path {
  const bounds = floorBounds(boxes);
  // cells sit on a lattice through the start, so the start is exactly a cell
  const i0 = Math.ceil((from.x - Math.min(bounds.minX, from.x)) / size);
  const j0 = Math.ceil((from.z - Math.min(bounds.minZ, from.z)) / size);
  const cols = i0 + Math.ceil((Math.max(bounds.maxX, from.x) - from.x) / size) + 1;
  const rows = j0 + Math.ceil((Math.max(bounds.maxZ, from.z) - from.z) / size) + 1;
  const xOf = (i: number) => from.x + (i - i0) * size;
  const zOf = (j: number) => from.z + (j - j0) * size;

  const free = new Int8Array(cols * rows);
  const open = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= cols || j >= rows) return false;
    const k = j * cols + i;
    if (!free[k]) free[k] = isFree(xOf(i), zOf(j), boxes, r) ? 1 : -1;
    return free[k] === 1;
  };

  const within = goal.within ?? 0;
  const left = (i: number, j: number) => Math.max(0, Math.hypot(xOf(i) - goal.x, zOf(j) - goal.z) - within);
  const accept =
    goal.accept ?? ((x: number, z: number) => Math.abs(x - goal.x) <= size / 2 && Math.abs(z - goal.z) <= size / 2);

  const g = new Float32Array(cols * rows).fill(Infinity);
  const f = new Float32Array(cols * rows);
  const parent = new Int32Array(cols * rows).fill(-1);
  const done = new Uint8Array(cols * rows);
  const queue = heap(f);
  const start = j0 * cols + i0;
  g[start] = 0;
  f[start] = left(i0, j0);
  queue.push(start);

  let end = start;
  let nearest = left(i0, j0);
  let reached = false;
  while (queue.size) {
    const k = queue.pop();
    if (done[k]) continue;
    done[k] = 1;
    const i = k % cols;
    const j = (k - i) / cols;
    if (accept(xOf(i), zOf(j))) {
      end = k;
      reached = true;
      break;
    }
    const h = left(i, j);
    if (h < nearest - 1e-6) {
      nearest = h;
      end = k;
    }
    for (const [di, dj, c] of STEPS) {
      const ni = i + di;
      const nj = j + dj;
      if (!open(ni, nj)) continue;
      // no cutting a corner diagonally
      if (di && dj && !(open(i + di, j) && open(i, j + dj))) continue;
      const n = nj * cols + ni;
      const cost = g[k]! + c * size;
      if (done[n] || cost >= g[n]!) continue;
      g[n] = cost;
      f[n] = cost + left(ni, nj);
      parent[n] = k;
      queue.push(n);
    }
  }

  const cells: Point[] = [];
  for (let k = end; k !== -1; k = parent[k]!) cells.push({ x: xOf(k % cols), z: zOf(Math.floor(k / cols)) });
  cells.reverse();
  // the last step goes to the very point clicked, not the middle of its cell
  if (reached && !goal.accept && clearLine(cells[cells.length - 1]!, goal, boxes, r)) {
    cells.push({ x: goal.x, z: goal.z });
  }

  const points: Point[] = [];
  for (let at = 0; at < cells.length - 1;) {
    let next = cells.length - 1;
    while (next > at + 1 && !clearLine(cells[at]!, cells[next]!, boxes, r)) next--;
    points.push(cells[next]!);
    at = next;
  }
  return { points, reached };
}

/**
 * The way to stand by a hotspot: close if there is room, otherwise anywhere
 * within its reach.
 */
export function approach(boxes: readonly AABB[], from: Point, spot: Spot): Path {
  const to = (limit: number) =>
    findPath(boxes, from, {
      x: spot.pos.x,
      z: spot.pos.z,
      within: limit,
      accept: (x, z) => Math.hypot(x - spot.pos.x, z - spot.pos.z) <= limit,
    });
  const near = Math.hypot(from.x - spot.pos.x, from.z - spot.pos.z);
  // already close enough to talk or look: no shuffling about
  if (near <= Math.min(2.2, spot.reach - 0.1)) return { points: [], reached: true };
  const close = to(Math.min(1.7, spot.reach - 0.2));
  return close.reached ? close : to(spot.reach - 0.15);
}
