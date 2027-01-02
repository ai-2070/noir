/** The second look: that it is complete, and that the first one never notices it. */
import { beforeAll, describe, expect, test } from "bun:test";
import * as THREE from "three";
import { CHARACTER_IDS, SET_IDS } from "../src/core/types";
import { animateFace } from "../src/engine/anime/face";
import { MOODS, moodOf } from "../src/engine/anime/mood";
import { currentLook, isAnime, makeFor, readLook } from "../src/engine/look";
import { glow, toon } from "../src/engine/materials";
import {
  hasCharacter,
  JOINTS,
  loadModels,
  makeCharacter,
  PROP_SIZES,
  propMeshes,
  recolor,
  type ModelId,
  type PropId,
} from "../src/engine/models";
import { C } from "../src/engine/palette";
import { cached, makeCanvas, toTexture } from "../src/engine/textures";

beforeAll(loadModels);

const PEOPLE: ModelId[] = [...CHARACTER_IDS, "child", "kobanOfficer"];

describe("the switch", () => {
  test("what is stored nonsensically is the pixel art", () => {
    for (const raw of [null, "", "anim", "{}", "ANIME"]) expect(readLook(raw)).toBe("pixel");
    expect(readLook("anime")).toBe("anime");
  });

  test("things are made for a look without changing the one on screen, even when making them fails", () => {
    expect(currentLook()).toBe("pixel");
    expect(makeFor("anime", isAnime)).toBe(true);
    expect(() =>
      makeFor("anime", () => {
        throw new Error("no");
      }),
    ).toThrow();
    expect(currentLook()).toBe("pixel");
  });

  test("the looks share no material and no texture", () => {
    const both = <T>(make: () => T) => [make(), makeFor("anime", make)];
    for (const [a, b] of [
      both(() => toon("#77492c")),
      both(() => glow("#fff1d6", 2)),
      both(() => cached("test-tile", () => toTexture(makeCanvas(4, 4).canvas))),
    ])
      expect(a).not.toBe(b);
  });
});

describe("colour script", () => {
  for (const id of SET_IDS)
    test(id, () => {
      expect(MOODS[id]).toBeDefined();
      const m = moodOf(id);
      for (const ink of [m.shadow, m.light, m.wash, m.rim, m.accent, ...m.dark]) expect(ink).toMatch(/^#[0-9a-f]{6}$/);
      expect(m.tint).toBeLessThanOrEqual(1);
      expect(m.bloom).toBeLessThan(1);
    });
});

describe("people", () => {
  for (const id of PEOPLE)
    test(id, () => {
      const plain = makeCharacter(id);
      const c = makeFor("anime", () => {
        expect(hasCharacter(id)).toBe(true);
        return makeCharacter(id);
      });
      // one way of posing moves both, so the joints must be where they are in the other look
      for (const r of [plain, c]) r.root.updateMatrixWorld(true);
      const at = (r: typeof c, j: (typeof JOINTS)[number]) => r.joints[j]!.getWorldPosition(new THREE.Vector3());
      for (const j of JOINTS) {
        expect(c.joints[j], j).toBeDefined();
        expect(at(c, j).distanceTo(at(plain, j)), j).toBeLessThan(0.06);
      }
      const box = new THREE.Box3().setFromObject(c.root);
      expect(box.min.y).toBeGreaterThan(-0.03);
      expect(box.min.y).toBeLessThan(0.05);

      const { face } = c;
      expect(face).toBeDefined();
      const shown = (o: Record<string, THREE.Object3D>) => Object.values(o).filter((x) => x.visible).length;
      const seen = { shut: false, open: false };
      for (let t = 0; t < 12; t += 1 / 24) {
        animateFace(c, t, 2, true);
        expect(shown(face!.eyes)).toBe(1);
        expect(shown(face!.mouth)).toBe(1);
        if (face!.eyes.shut.visible) seen.shut = true;
        if (face!.mouth.open.visible) seen.open = true;
      }
      expect(seen).toEqual({ shut: true, open: true });
      animateFace(c, 1, 2, false);
      expect(face!.mouth.shut.visible).toBe(true);
      // the pixel art has no lids to lower
      expect(plain.face).toBeUndefined();
    });
});

describe("a street full of people", () => {
  const meshes = (root: THREE.Object3D) => {
    const all: THREE.Mesh[] = [];
    root.traverse((o) => (o as THREE.Mesh).isMesh && all.push(o as THREE.Mesh));
    return all;
  };
  const inks = (root: THREE.Object3D) =>
    new Set(
      meshes(root).flatMap((m) => {
        const c = m.geometry.getAttribute("color")!;
        return Array.from({ length: c.count }, (_, i) => [0, 1, 2].map((k) => c.getComponent(i, k).toFixed(3)).join());
      }),
    );
  const of = (hex: string) =>
    new THREE.Color(hex)
      .toArray()
      .map((v) => v.toFixed(3))
      .join();

  test("nobody is more than a mesh to a limb and a few for the face", () => {
    for (const id of PEOPLE) expect(meshes(makeFor("anime", () => makeCharacter(id)).root).length, id).toBeLessThan(20);
  });

  test("one who changes clothes leaves the others in theirs", () => {
    const [a, b] = makeFor("anime", () => {
      const pair = [makeCharacter("townman"), makeCharacter("townman")] as const;
      recolor(pair[0], [[C.blue1, C.wood4]]);
      return pair;
    });
    expect(inks(a.root).has(of(C.wood4))).toBe(true);
    expect(inks(a.root).has(of(C.blue1))).toBe(false);
    expect(inks(b.root).has(of(C.blue1))).toBe(true);
  });

  test("the pixel art changes clothes by its materials, as ever", () => {
    const c = makeCharacter("townman");
    const worn = () => new Set(meshes(c.root).map((m) => m.material));
    const coat = toon(C.blue1, { side: THREE.FrontSide });
    expect(worn().has(coat)).toBe(true);
    recolor(c, [[C.blue1, C.wood4]]);
    expect(worn().has(coat)).toBe(false);
    expect(worn().has(toon(C.wood4, { side: THREE.FrontSide }))).toBe(true);
  });
});

describe("props", () => {
  for (const [id, size] of Object.entries(PROP_SIZES))
    test(id, () => {
      const meshes = makeFor("anime", () => propMeshes(id as PropId));
      expect(meshes).not.toBeNull();
      const box = new THREE.Box3();
      for (const { geometry } of meshes!)
        box.union(new THREE.Box3().setFromBufferAttribute(geometry.getAttribute("position") as THREE.BufferAttribute));
      const got = box.getSize(new THREE.Vector3()).toArray();
      size.forEach((want, axis) =>
        expect(Math.abs(got[axis]! - want), `axis ${axis}: ${got[axis]}`).toBeLessThan(Math.max(0.06, want * 0.14)),
      );
    });
});
