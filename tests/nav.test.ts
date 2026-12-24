/** Click-to-walk: finding the way, and every hotspot being walkable and clickable. */
import { describe, expect, test } from "bun:test";
import { activeActors, activeHotspots } from "../src/core/conditions";
import { clickTargets, pickTarget } from "../src/core/select";
import { createGameStore } from "../src/core/store";
import type { ChapterId, Spot } from "../src/core/types";
import type { AABB } from "../src/engine/kit";
import { actorBox, approach, clearLine, findPath, isFree, type Point } from "../src/engine/nav";
import { chapters, emptyChapter, tested } from "./load";

const box = (minX: number, maxX: number, minZ: number, maxZ: number): AABB => ({ minX, maxX, minZ, maxZ });
/** A 12 x 10 room, walled in. */
const walls = [box(-7, -6, -6, 6), box(6, 7, -6, 6), box(-7, 7, -6, -5), box(-7, 7, 5, 6)];
const spot = (x: number, z: number, reach = 3): Spot => ({ pos: { x, y: 1, z } as Spot["pos"], face: 0, reach });

/** Every leg of a path stays clear of the furniture. */
function walkable(from: Point, points: Point[], boxes: AABB[]) {
  let prev = from;
  for (const p of points) {
    if (!clearLine(prev, p, boxes)) return false;
    prev = p;
  }
  return true;
}

describe("finding the way", () => {
  test("goes straight across an empty floor, to the very point", () => {
    const path = findPath(walls, { x: -4, z: 0 }, { x: 3.1, z: 1.3 });
    expect(path.reached).toBe(true);
    expect(path.points).toEqual([{ x: 3.1, z: 1.3 }]);
  });

  test("goes round a table without clipping it", () => {
    const boxes = [...walls, box(-1, 1, -3, 3)];
    const from = { x: -3, z: 0 };
    const path = findPath(boxes, from, { x: 3, z: 0 });
    expect(path.reached).toBe(true);
    expect(path.points.length).toBeGreaterThan(1);
    expect(walkable(from, path.points, boxes)).toBe(true);
    expect(path.points.at(-1)).toEqual({ x: 3, z: 0 });
  });

  test("a click on furniture ends next to it", () => {
    const boxes = [...walls, box(1, 3, -1, 1)];
    const path = findPath(boxes, { x: -3, z: 0 }, { x: 2, z: 0 });
    expect(path.reached).toBe(false);
    const end = path.points.at(-1)!;
    expect(isFree(end.x, end.z, boxes)).toBe(true);
    expect(Math.hypot(end.x - 2, end.z)).toBeLessThan(1.8);
  });

  test("a sealed-off goal never goes through the wall", () => {
    const boxes = [...walls, box(0, 0.5, -6, 6)];
    const path = findPath(boxes, { x: -3, z: 0 }, { x: 3, z: 0 });
    expect(path.reached).toBe(false);
    for (const p of path.points) expect(p.x).toBeLessThan(0);
  });

  test("does not squeeze through a gap narrower than the player", () => {
    const boxes = [...walls, box(0, 0.5, -6, -0.3), box(0, 0.5, 0.3, 6)];
    expect(findPath(boxes, { x: -3, z: 0 }, { x: 3, z: 0 }).reached).toBe(false);
  });

  test("goes through a gap that is only just wide enough, wherever it starts", () => {
    const boxes = [...walls, box(0, 0.5, -6, -0.55), box(0, 0.5, 0.55, 6)];
    for (const off of [0, 0.05, 0.1, 0.15, 0.2]) {
      expect(findPath(boxes, { x: -3, z: off }, { x: 3, z: 0 }).reached).toBe(true);
    }
  });

  test("steps out of something it is caught in, then goes on", () => {
    const boxes = [...walls, box(-3.3, -2.7, -0.3, 0.3)];
    const path = findPath(boxes, { x: -2.9, z: 0 }, { x: 3, z: 0 });
    expect(path.reached).toBe(true);
    expect(isFree(path.points[0]!.x, path.points[0]!.z, boxes)).toBe(true);
  });

  test("walks up to a thing, and stays put if already there", () => {
    const boxes = [...walls, box(2, 4, -1, 1)];
    const far = approach(boxes, { x: -4, z: 0 }, spot(3, 0));
    expect(far.reached).toBe(true);
    const end = far.points.at(-1)!;
    expect(Math.hypot(end.x - 3, end.z)).toBeLessThanOrEqual(3);
    expect(approach(boxes, end, spot(3, 0)).points).toEqual([]);
  });
});

/**
 * Plays a chapter and, each time a hotspot is open, walks to it from where the
 * player entered the room and aims a ray from the camera at it.
 */
async function walkEverywhere(id: ChapterId) {
  const { getSet } = await import("../src/sets/registry");
  const game = createGameStore({ chapter: (c) => chapters[c] ?? emptyChapter(c) });
  game.getState().jump(id);
  const ch = chapters[id]!;
  const checked = new Set<string>();
  const taken = new Map<string, number>();
  const unwalkable: string[] = [];
  const unclickable: string[] = [];
  const least = <T>(items: T[], key: (t: T) => string) => {
    const chosen = items.reduce((a, b) => ((taken.get(key(b)) ?? 0) < (taken.get(key(a)) ?? 0) ? b : a));
    taken.set(key(chosen), (taken.get(key(chosen)) ?? 0) + 1);
    return chosen;
  };
  // the play camera looks north and down at 56 degrees
  const pitch = (56 * Math.PI) / 180;
  const dir = [0, -Math.sin(pitch), -Math.cos(pitch)] as const;

  for (let i = 0; i < 6000; i++) {
    const s = game.getState();
    if (s.chapter !== id || s.phase === "end") break;
    if (s.card) s.dismissCard();
    else if (s.dialogue) s.advance();
    else if (s.choice) s.choose(s.choice.options.indexOf(least(s.choice.options, (o) => `choice:${o.label}`)));
    else if (s.puzzle) s.solve(s.puzzle);
    else {
      const def = getSet(s.set, s.variant);
      const open = activeHotspots(ch, s.set, s).filter((h) => def.spots[h.at]);
      if (!open.length) break;
      const actors = activeActors(ch, s.set, s).filter((p) => def.spots[p.at]);
      const boxes = [...def.colliders, ...actors.map((p) => actorBox(def.spots[p.at]!, p.pose))];
      const from = def.spawns[s.spawn] ?? def.spawns.default;
      const targets = clickTargets(open, def.spots, actors);
      for (const h of open) {
        const at = def.spots[h.at]!;
        const where = `${s.set}:${s.variant} ${h.id}`;
        const key = `${where}|${s.spawn}|${actors.map((p) => p.at).join()}|${open.length}`;
        if (checked.has(key)) continue;
        checked.add(key);
        const path = approach(boxes, from, at);
        const end = path.points.at(-1) ?? from;
        const near = Math.hypot(end.x - at.pos.x, end.z - at.pos.z) <= at.reach;
        if (!path.reached || !near || !walkable(from, path.points, boxes)) unwalkable.push(where);

        const t = targets.find((t) => t.id === h.id)!;
        const hittable = [0, 0.25, 0.5, 0.75, 1].some((k) =>
          [0, -0.5, 0.5].some((dx) => {
            const p = [0, 1, 2].map((n) => t.a[n]! + (t.b[n]! - t.a[n]!) * k + (n === 0 ? dx * t.radius : 0));
            const origin = [p[0]! - dir[0] * 60, p[1]! - dir[1] * 60, p[2]! - dir[2] * 60] as const;
            return pickTarget(targets, origin, dir)?.id === h.id;
          }),
        );
        if (!hittable) unclickable.push(where);
      }
      s.interact(least(open, (h) => h.id).id);
    }
  }
  return { checked: checked.size, unwalkable: [...new Set(unwalkable)], unclickable: [...new Set(unclickable)] };
}

for (const id of tested) {
  if (!chapters[id]) continue;
  test(`${id}: every open hotspot can be walked up to and clicked`, async () => {
    const found = await walkEverywhere(id);
    expect(found.checked).toBeGreaterThan(0);
    expect({ unwalkable: found.unwalkable, unclickable: found.unclickable }).toEqual({
      unwalkable: [],
      unclickable: [],
    });
  }, 120_000);
}
