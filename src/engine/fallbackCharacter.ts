/** Primitive stand-in rig, used only for a character the Blender file lacks. */
import * as THREE from "three";
import type { CharacterId } from "../core/types";
import type { CharacterRig, Joint } from "./models";
import { toon } from "./materials";
import { C } from "./palette";

export function fallbackCharacter(id: CharacterId): CharacterRig {
  const root = new THREE.Group();
  const joints: CharacterRig["joints"] = {};
  const rest: CharacterRig["rest"] = {};
  const coat = toon(id === "detective" ? C.wood6 : id === "defender" ? C.ink4 : C.blue1);
  const skin = toon(C.skin0);
  const dark = toon(C.ink3);

  const joint = (name: Joint, parent: THREE.Object3D, x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    joints[name] = g;
    rest[name] = g.position.clone();
    return g;
  };
  const box = (parent: THREE.Object3D, w: number, h: number, d: number, y: number, mat: THREE.Material, z = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(0, y, z);
    m.castShadow = true;
    parent.add(m);
  };

  const hips = joint("hips", root, 0, 1.45, 0);
  const torso = joint("torso", hips, 0, 0.05, 0);
  box(torso, 0.9, 1.1, 0.55, 0.5, coat);
  const head = joint("head", torso, 0, 1.15, 0);
  box(head, 0.42, 0.48, 0.44, 0.28, skin);
  for (const [s, side] of [
    [-1, "L"],
    [1, "R"],
  ] as const) {
    const upper = joint(`upperArm${side}`, torso, s * 0.56, 0.95, 0);
    box(upper, 0.24, 0.55, 0.26, -0.27, coat);
    const fore = joint(`foreArm${side}`, upper, 0, -0.55, 0);
    box(fore, 0.2, 0.5, 0.22, -0.25, coat);
    box(fore, 0.16, 0.18, 0.16, -0.58, skin);
    const thigh = joint(`thigh${side}`, hips, s * 0.2, 0, 0);
    box(thigh, 0.3, 0.7, 0.32, -0.35, dark);
    const shin = joint(`shin${side}`, thigh, 0, -0.7, 0);
    box(shin, 0.26, 0.68, 0.28, -0.34, dark);
    box(shin, 0.3, 0.14, 0.48, -0.68, dark, 0.08);
  }
  return { root, joints, rest };
}
