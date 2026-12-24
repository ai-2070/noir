/** IstanbulStreet: an outdoor place in the open air. Stub until its lane builds it. */
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { toon } from "../engine/materials";
import { C } from "../engine/palette";
import { shell } from "./shell";

export const buildIstanbulStreet: SetBuilder = () => {
  const k = new Kit();
  const { floor, frontRail } = shell(k);
  floor(-10, 10, -8, 3, toon(C.grey3), 2);
  frontRail(-10, 10, 3);
  k.collide(-10.4, -2.5, 0.8, 11);
  k.collide(10.4, -2.5, 0.8, 11);
  k.collide(0, -8.4, 21, 0.8);
  return {
    group: k.build(),
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    cameraBounds: { minX: -2, maxX: 2, minZ: -4, maxZ: -2 },
    spawns: { default: { x: 0, z: 0, yaw: Math.PI } },
    ambience: "istanbul_street",
  };
};
