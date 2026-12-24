/**
 * Silent extras. A character rig is posed once and its meshes are merged into
 * the static set, so a full public gallery costs no extra draw calls.
 * OWNER: lane C2.
 */
import * as THREE from "three";
import type { CharacterId } from "../core/types";
import type { Kit } from "../engine/kit";
import { toon } from "../engine/materials";
import { makeCharacter, type Joint } from "../engine/models";

const HIP = 1.45;

export interface Extra {
  who: CharacterId;
  x: number;
  z: number;
  /** World yaw; 0 faces the camera. */
  yaw: number;
  pose?: "sit" | "desk" | "stand";
  /** Floor height under the figure. */
  y?: number;
  /** Palette swaps, so two copies of one rig do not look like twins. */
  recolor?: [string, string][];
  /** Slight turn of the head. */
  head?: number;
  /** A child or a smaller adult: scales the whole figure. */
  scale?: number;
  /** Joints bent after the pose, for someone busy with their hands. */
  bend?: Partial<Record<Joint, number>>;
}

/**
 * A copy with plain float attributes. Rig meshes come from the Blender file with
 * packed normals, which cannot be merged with the set's own geometry.
 */
function plain(source: THREE.BufferGeometry) {
  const out = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "uv"]) {
    const a = source.getAttribute(name);
    if (!a) continue;
    const data = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++)
      for (let c = 0; c < a.itemSize; c++) data[i * a.itemSize + c] = a.getComponent(i, c);
    out.setAttribute(name, new THREE.BufferAttribute(data, a.itemSize));
  }
  out.setIndex(source.index);
  return out;
}

export function extra(k: Kit, e: Extra) {
  const rig = makeCharacter(e.who);
  const bend = (j: Joint, x: number) => rig.joints[j]?.rotation.set(x, 0, 0);
  const pose = e.pose ?? "sit";
  if (pose !== "stand") {
    const hips = rig.joints.hips;
    const rest = rig.rest.hips;
    if (hips && rest) hips.position.y = rest.y - (HIP - 1.15);
    for (const s of ["L", "R"] as const) {
      bend(`thigh${s}`, -1.15);
      bend(`shin${s}`, 1.15);
      bend(`upperArm${s}`, pose === "desk" ? -0.55 : -0.2);
      bend(`foreArm${s}`, pose === "desk" ? -1.05 : -0.9);
    }
  }
  if (e.head) rig.joints.head?.rotation.set(0, e.head, 0);
  for (const [j, x] of Object.entries(e.bend ?? {})) bend(j as Joint, x);
  if (e.scale) rig.root.scale.setScalar(e.scale);
  // the rigs' materials are keyed with an explicit side (models.materialFor)
  const rigInk = (c: string) => toon(c, { side: THREE.FrontSide });
  const swaps = new Map<THREE.Material, THREE.Material>((e.recolor ?? []).map(([f, t]) => [rigInk(f), rigInk(t)]));
  rig.root.position.set(e.x, e.y ?? 0, e.z);
  rig.root.rotation.y = e.yaw;
  rig.root.updateMatrixWorld(true);
  rig.root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    k.add(plain(mesh.geometry).applyMatrix4(mesh.matrixWorld), 0, 0, 0, swaps.get(mesh.material) ?? mesh.material);
  });
}
