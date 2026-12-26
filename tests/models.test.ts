import { beforeAll, describe, expect, test } from "bun:test";
import * as THREE from "three";
import { CHARACTER_IDS } from "../src/core/types";
import {
  hasCharacter,
  JOINTS,
  loadModels,
  makeCharacter,
  propMeshes,
  PROP_SIZES,
  type Joint,
  type ModelId,
  type PropId,
} from "../src/engine/models";
import { C } from "../src/engine/palette";

const file = (name: string) => Bun.file(new URL(`../src/assets/models/${name}.glb`, import.meta.url));

async function gltfJson(name: string) {
  const bytes = await file(name).arrayBuffer();
  const length = new DataView(bytes).getUint32(12, true);
  return JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, length))) as { materials: { name: string }[] };
}

/** Which joint each joint hangs from. */
const PARENT: Partial<Record<Joint, Joint>> = {
  torso: "hips",
  head: "torso",
  tail: "hips",
  upperArmL: "torso",
  upperArmR: "torso",
  foreArmL: "upperArmL",
  foreArmR: "upperArmR",
  thighL: "hips",
  thighR: "hips",
  shinL: "thighL",
  shinR: "thighR",
};

/** Bounds of the meshes a joint owns itself, not those of the joints below it, in world space. */
function ownBounds(node: THREE.Object3D, joints: Set<THREE.Object3D>) {
  const box = new THREE.Box3();
  const visit = (o: THREE.Object3D) => {
    if (o !== node && joints.has(o)) return;
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry.computeBoundingBox();
      box.union(mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld));
    }
    o.children.forEach(visit);
  };
  visit(node);
  return box;
}

beforeAll(() => loadModels());

test("both files fit the budget of the single inlined HTML", () => {
  expect(file("characters").size + file("props").size).toBeLessThan(5 * 1024 * 1024);
});

test("every material name is a palette ink", async () => {
  for (const name of ["characters", "props"]) {
    for (const { name: material } of (await gltfJson(name)).materials) {
      const match = /^(?:ds:)?(?:glow:(\w+):\d+(?:\.\d+)?|(\w+))$/.exec(material);
      expect(match, material).not.toBeNull();
      expect(C, material).toHaveProperty(match![1] ?? match![2]);
    }
  }
});

/** Bodies that are not people of their own in the cast, and how tall each may stand. */
const EXTRAS: [ModelId, number, number][] = [
  ["child", 1.8, 2.3],
  ["kobanOfficer", 2.8, 3.75],
];

describe("characters", () => {
  const all: [ModelId, number, number][] = [
    ...CHARACTER_IDS.map((id): [ModelId, number, number] => [id, 2.8, 3.75]),
    ...EXTRAS,
  ];
  for (const [id, low, high] of all) {
    test(id, () => {
      expect(hasCharacter(id)).toBe(true);
      const { root, joints } = makeCharacter(id);
      root.updateMatrixWorld(true);
      const nodes = new Set(Object.values(joints));
      for (const j of JOINTS) {
        const node = joints[j];
        expect(node, j).toBeDefined();
        // the contract: unrotated, unscaled joints in the rest pose
        expect(node!.quaternion.angleTo(new THREE.Quaternion()), j).toBeLessThan(1e-3);
        expect(node!.scale.distanceTo(new THREE.Vector3(1, 1, 1)), j).toBeLessThan(1e-3);
        const parent = PARENT[j];
        if (parent) expect(node!.parent, j).toBe(joints[parent]!);
      }
      // no detached limbs: both sides of every hinge reach its pivot
      for (const j of JOINTS) {
        const parent = PARENT[j];
        if (!parent || j === "tail") continue;
        const pivot = joints[j]!.getWorldPosition(new THREE.Vector3());
        for (const part of [j, parent]) {
          const box = ownBounds(joints[part]!, nodes as Set<THREE.Object3D>).expandByScalar(0.09);
          expect(box.containsPoint(pivot), `${part} at the ${j} pivot`).toBe(true);
        }
      }
      const box = new THREE.Box3().setFromObject(root);
      expect(box.min.y).toBeGreaterThan(-0.02);
      expect(box.min.y).toBeLessThan(0.03);
      expect(box.max.y).toBeGreaterThan(low);
      expect(box.max.y).toBeLessThan(high);
      expect(box.max.x - box.min.x).toBeLessThan(1.7);
      expect(box.max.z - box.min.z).toBeLessThan(1.25);
      // eyes, nose and toes are on the +Z side
      expect(box.max.z).toBeGreaterThan(0.2);
    });
  }
});

describe("props", () => {
  for (const [id, size] of Object.entries(PROP_SIZES)) {
    test(id, () => {
      const meshes = propMeshes(id as PropId);
      expect(meshes).not.toBeNull();
      const box = new THREE.Box3();
      for (const { geometry } of meshes!) {
        geometry.computeBoundingBox();
        box.union(geometry.boundingBox!);
      }
      const got = box.getSize(new THREE.Vector3()).toArray();
      const centre = box.getCenter(new THREE.Vector3());
      size.forEach((want, axis) => {
        expect(Math.abs(got[axis] - want), `axis ${axis}: ${got[axis]}`).toBeLessThan(Math.max(0.05, want * 0.13));
      });
      expect(box.min.y).toBeGreaterThan(-0.03);
      expect(box.min.y).toBeLessThan(0.11);
      expect(Math.abs(centre.x)).toBeLessThan(size[0] * 0.1);
      expect(Math.abs(centre.z)).toBeLessThan(size[2] * 0.1);
    });
  }
});
