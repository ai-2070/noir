/** Every spot the story uses exists in its set and can be walked to. */
import { describe, expect, test } from "bun:test";
import { activeActors, activeHotspots } from "../src/core/conditions";
import { nearestHotspot } from "../src/core/select";
import { walkSteps, chapterSteps, createGameStore } from "../src/core/store";
import { SET_IDS, type Chapter, type ChapterId, type SetDef, type SetId } from "../src/core/types";
import { resolve } from "../src/engine/collision";
import { getSet } from "../src/sets/registry";
import { chapters, emptyChapter, tested } from "./load";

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
  while (todo.length && points.length < 200_000) {
    const [i, j] = todo.pop()!;
    const key = `${i},${j}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const x = spawn.x + i * STEP;
    const z = spawn.z + j * STEP;
    if (Math.abs(x) > 70 || Math.abs(z) > 70 || !free(x, z)) continue;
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

/**
 * Plays a chapter and checks that each hotspot it uses can really be picked:
 * somewhere the player can stand, E offers that one and not a neighbour.
 */
async function playSelecting(id: ChapterId, seed: number) {
  const { getSet } = await import("../src/sets/registry");
  let a = seed;
  const rand = () => (a = (a * 48271) % 2147483647) / 2147483647;
  const game = createGameStore({ chapter: (c) => chapters[c] ?? emptyChapter(c) });
  game.getState().jump(id);
  const ch = chapters[id]!;
  const visits = new Map<string, number>();
  const floors = new Map<string, [number, number][]>();
  const checked = new Set<string>();
  const least = <T>(items: T[], key: (t: T) => string) => {
    const min = Math.min(...items.map((i) => visits.get(key(i)) ?? 0));
    const pool = items.filter((i) => (visits.get(key(i)) ?? 0) === min);
    const chosen = pool[Math.floor(rand() * pool.length)];
    visits.set(key(chosen), min + 1);
    return chosen;
  };
  for (let i = 0; i < 6000; i++) {
    const s = game.getState();
    if (s.chapter !== id || s.phase === "end") return;
    if (s.card) s.dismissCard();
    else if (s.dialogue) s.advance();
    else if (s.choice) s.choose(s.choice.options.indexOf(least(s.choice.options, (o) => `choice:${o.label}`)));
    else if (s.puzzle) s.solve(s.puzzle);
    else {
      const def = getSet(s.set, s.variant);
      // as in the game: a hotspot whose spot is in another room of the set is not there
      const open = activeHotspots(ch, s.set, s).filter((h) => def.spots[h.at]);
      expect(open.length, `${id}: nothing to do in ${s.set}:${s.variant}`).toBeGreaterThan(0);
      const target = least(open, (h) => h.id);
      const actors = activeActors(ch, s.set, s).filter((p) => def.spots[p.at]);
      const scene = `${s.set}:${s.variant}:${actors.map((p) => p.at).join()}`;
      let floor = floors.get(scene);
      if (!floor) {
        const boxes = actors.map((p) => {
          const at = def.spots[p.at].pos;
          const rx = p.pose === "lie" ? 0.9 : R;
          return { minX: at.x - rx, maxX: at.x + rx, minZ: at.z - R, maxZ: at.z + R };
        });
        floors.set(scene, (floor = reachable(def, def.spawns[s.spawn] ?? def.spawns.default, boxes)));
      }
      const key = `${scene}|${open.map((h) => h.id).join()}|${target.id}`;
      if (!checked.has(key)) {
        checked.add(key);
        const spot = def.spots[target.at];
        const pickable = floor.some(
          ([x, z]) => nearestHotspot(open, def.spots, x, z, Math.atan2(spot.pos.x - x, spot.pos.z - z)) === target.id,
        );
        expect(pickable, `${id} in ${s.set}: "${target.id}" can never be picked with E`).toBe(true);
      }
      s.interact(target.id);
    }
  }
  throw new Error(`${id} never ended with variant-aware selection (seed ${seed})`);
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
          // nobody can walk off the map: the flood fill stays inside the diorama
          const off = floor.find(([x, z]) => Math.abs(x) > 60 || z < -60 || z > 9);
          expect(off, `${set}: the player can walk out of the set`).toBeUndefined();
          for (const h of ch.hotspots.filter((h) => h.set === set)) {
            const spot = def.spots[h.at];
            if (!spot) continue;
            const near = floor.some(([x, z]) => Math.hypot(spot.pos.x - x, spot.pos.z - z) <= spot.reach - 0.15);
            expect(near, `${set}: cannot reach "${h.at}" (hotspot ${h.id}) from the default spawn`).toBe(true);
          }
        }
      }
    });

    test("every hotspot can be picked while it is needed", async () => {
      for (const seed of [1, 7, 42]) await playSelecting(id, seed);
    }, 120_000);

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

// A finer probe than the per-chapter flood fill: a gap only a few centimetres
// wider than the player is still a way out.
test("no set leaks at the edges", () => {
  const STEP = 0.1;
  for (const id of SET_IDS) {
    const def = getSet(id, "");
    const start = def.spawns.default!;
    const seen = new Set<string>();
    const todo: [number, number][] = [[0, 0]];
    for (let h = 0; h < todo.length; h++) {
      const [i, j] = todo[h]!;
      const x = start.x + i * STEP;
      const z = start.z + j * STEP;
      if (Math.abs(x) > 60 || z < -60 || z > 9)
        throw new Error(`${id}: the player can walk out at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      for (const [a, b] of [
        [i + 1, j],
        [i - 1, j],
        [i, j + 1],
        [i, j - 1],
      ] as const) {
        const key = `${a},${b}`;
        if (seen.has(key)) continue;
        const px = start.x + a * STEP;
        const pz = start.z + b * STEP;
        const [nx, nz] = resolve(px, pz, R, def.colliders);
        if (Math.hypot(nx - px, nz - pz) > 0.051) continue;
        seen.add(key);
        todo.push([a, b]);
      }
    }
  }
}, 60_000);
