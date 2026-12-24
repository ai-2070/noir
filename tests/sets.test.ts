/** Every spot the story uses exists in its set and can be walked to. */
import { describe, expect, test } from "bun:test";
import { walkSteps, chapterSteps } from "../src/core/store";
import type { Chapter, SetDef, SetId } from "../src/core/types";
import { resolve } from "../src/engine/collision";
import { chapters, tested } from "./load";

const R = 0.45; // player radius
const STEP = 0.2;

/** Flood fill the floor from a spawn point. */
function reachable(def: SetDef, spawn: { x: number; z: number }, extra: SetDef["colliders"]) {
  const boxes = [...def.colliders, ...extra];
  const free = (x: number, z: number) => {
    const [nx, nz] = resolve(x, z, R, boxes);
    return Math.hypot(nx - x, nz - z) < 0.02;
  };
  const seen = new Set<string>();
  const points: [number, number][] = [];
  const todo: [number, number][] = [[0, 0]];
  while (todo.length && points.length < 60_000) {
    const [i, j] = todo.pop()!;
    const key = `${i},${j}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const x = spawn.x + i * STEP;
    const z = spawn.z + j * STEP;
    if (Math.abs(x) > 40 || Math.abs(z) > 40 || !free(x, z)) continue;
    points.push([x, z]);
    todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  return points;
}

/** Every (set, variant) a chapter visits. */
function visits(ch: Chapter) {
  const list: [SetId, string][] = [[ch.set, ch.variant ?? ""]];
  for (const s of walkSteps(chapterSteps(ch))) {
    if (typeof s === "object" && "move" in s) list.push([s.move.set, s.move.variant ?? ""]);
  }
  return list;
}

for (const id of tested) {
  const ch = chapters[id];
  if (!ch) continue;
  describe(`${id} sets`, () => {
    test("spots exist and are reachable", async () => {
      const { getSet } = await import("../src/sets/registry");
      const defs = new Map<SetId, SetDef[]>();
      for (const [set, variant] of visits(ch)) {
        const def = getSet(set, variant);
        if (!defs.has(set)) defs.set(set, []);
        if (!defs.get(set)!.includes(def)) defs.get(set)!.push(def);
      }
      for (const thing of [...ch.hotspots, ...ch.actors]) {
        expect(defs.has(thing.set), `${id} never goes to set "${thing.set}"`).toBe(true);
        const has = defs.get(thing.set)!.some((d) => d.spots[thing.at]);
        expect(has, `set "${thing.set}" has no spot "${thing.at}"`).toBe(true);
      }
      for (const [set, variants] of defs) {
        for (const def of variants) {
          expect(def.spawns.default, `${set}: spawns.default`).toBeDefined();
          expect(def.lights.filter((l) => l.shadow).length, `${set}: at most two shadow lights`).toBeLessThanOrEqual(2);
          const actors = ch.actors
            .filter((a) => a.set === set && !a.when && def.spots[a.at])
            .map((a) => {
              const p = def.spots[a.at].pos;
              return { minX: p.x - R, maxX: p.x + R, minZ: p.z - R, maxZ: p.z + R };
            });
          const floor = reachable(def, def.spawns.default, actors);
          expect(floor.length, `${set}: the player spawns inside a wall`).toBeGreaterThan(40);
          for (const h of ch.hotspots.filter((h) => h.set === set)) {
            const spot = def.spots[h.at];
            if (!spot) continue;
            const near = floor.some(([x, z]) => Math.hypot(spot.pos.x - x, spot.pos.z - z) <= spot.reach - 0.15);
            expect(near, `${set}: cannot reach "${h.at}" (hotspot ${h.id}) from the default spawn`).toBe(true);
          }
        }
      }
    });

    test("named spawns and views exist", async () => {
      const { getSet } = await import("../src/sets/registry");
      for (const s of walkSteps(chapterSteps(ch))) {
        if (typeof s === "object" && "move" in s && s.move.spawn) {
          expect(getSet(s.move.set, s.move.variant).spawns[s.move.spawn], `spawn "${s.move.spawn}"`).toBeDefined();
        }
        if (typeof s === "object" && "view" in s && s.view) {
          const found = visits(ch).some(([set, v]) => getSet(set, v).views?.[s.view as string]);
          expect(found, `view "${s.view}"`).toBe(true);
        }
      }
    });
  });
}
