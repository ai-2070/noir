/**
 * The visiting room of a prison outside Pécs, 2014: a long counter with a rail,
 * two high barred windows, a steel door the inmates come through. Cold daylight
 * from above, one hanging lamp over the middle station. OWNER: lane C6.
 */
import * as THREE from "three";
import type { SetBuilder } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { grainTexture } from "../engine/textures";
import { linoTexture, prisonWallTexture, rulesTexture } from "./prison-textures";
import * as P from "./props";
import { plateTexture, signPlate } from "./signs";
import { shell, T } from "./shell";

const X = 9; // half width
const BACK = -8;
const WINDOW = { x: 3.6, w: 2.3, y0: 2.45, y1: 4.4 };

export const buildPrison: SetBuilder = () => {
  const k = new Kit();
  const { backWall, sideWall, floor, frontRail } = shell(k);
  const flat = (map: THREE.Texture) => toon("#ffffff", { map });
  const wall = flat(prisonWallTexture());
  const steel = toon(C.grey1);
  const steelLt = toon(C.grey2);
  const iron = toon(C.ink3);
  const wood = flat(grainTexture("mid"));

  floor(-X, X, BACK - T, 3, flat(linoTexture()), 4);
  for (const s of [-1, 1]) {
    const hole = { a: s * WINDOW.x - WINDOW.w / 2, b: s * WINDOW.x + WINDOW.w / 2, y0: WINDOW.y0, y1: WINDOW.y1 };
    backWall(Math.min(0, s * X), Math.max(0, s * X), BACK, wall, hole);
  }
  sideWall(-X - T / 2, BACK - T, 3, wall);
  sideWall(X + T / 2, BACK - T, 3, wall);
  frontRail(-X, X, 3);

  // ---- the two high windows: real openings, pale winter sky behind iron
  for (const x of [-3.6, 3.6]) {
    const h = WINDOW.y1 - WINDOW.y0;
    k.box(2.6, 0.14, 0.34, x, WINDOW.y0 - 0.14, BACK + 0.14, steelLt);
    k.box(2.6, 0.12, 0.2, x, WINDOW.y1, BACK + 0.05, steelLt);
    for (const s of [-1.21, 1.21]) k.box(0.14, h, 0.2, x + s, WINDOW.y0, BACK + 0.05, steelLt);
    k.panel(2.3, h, x, WINDOW.y0 + h / 2, BACK - 0.45, glow(C.blue4, 0.85));
    k.panel(2.3, 0.5, x, WINDOW.y0 + 0.25, BACK - 0.44, glow(C.blue3, 0.8));
    for (let i = 0; i < 3; i++) k.box(0.13, h, 0.09, x - 0.56 + i * 0.56, WINDOW.y0, BACK + 0.04, iron);
    k.push(x, 0, BACK + 0.3);
    P.radiator(k, 2.2);
    k.pop();
  }
  // the low winter sun, through both sets of bars and across the room
  {
    const dir = new THREE.Vector3(0.24, -0.34, 0.91).normalize();
    const through = new THREE.Vector3(0, 3.5, BACK);
    k.lights.push({
      kind: "spot",
      pos: through.clone().addScaledVector(dir, -22),
      target: through.clone().addScaledVector(dir, 8),
      color: "#a8c4ff",
      intensity: 30,
      distance: 0,
      decay: 0,
      angle: 0.24,
      shadow: true,
    });
  }

  // ---- the steel door the inmates come through
  k.box(2.3, 3.5, 0.1, 0, 0, BACK + 0.02, iron);
  k.box(2.0, 3.36, 0.1, 0, 0, BACK + 0.08, steel);
  k.box(0.7, 0.6, 0.06, 0, 2.2, BACK + 0.14, iron);
  k.panel(0.52, 0.42, 0, 2.5, BACK + 0.175, glow(C.brass2, 0.9));
  for (const x of [-0.13, 0.13]) k.box(0.05, 0.6, 0.04, x, 2.2, BACK + 0.19, iron);
  for (const y of [0.5, 1.3, 2.95]) {
    for (const x of [-0.82, 0.82]) k.sphere(0.05, x, y, BACK + 0.15, steelLt);
  }
  k.box(0.14, 0.4, 0.1, 0.72, 1.35, BACK + 0.16, toon(C.brass1));
  k.push(0, 3.55, BACK + 0.1);
  signPlate(k, plateTexture("BESZÉLŐ", C.ink1, C.grey5, C.ink2));
  k.pop();

  // ---- wall furniture: rules, clock, strip light, camera, intercom
  k.push(6.6, 1.75, BACK + 0.06);
  P.framed(k, rulesTexture(), 2.5, 2.5);
  k.pop();
  k.push(6.6, 3.45, BACK + 0.12);
  signPlate(k, plateTexture("HÁZIREND", C.red2, C.grey6, C.wood3));
  k.pop();
  k.push(-6.2, 3.6, BACK + 0.02);
  P.wallClock(k);
  k.pop();
  for (const x of [-1.85, 1.85]) {
    k.box(0.9, 0.1, 0.14, x, 4.2, BACK + 0.1, steelLt);
    k.box(0.8, 0.07, 0.08, x, 4.13, BACK + 0.13, glow(C.blue5, 1.5), { cast: false });
  }
  k.light({ kind: "point", pos: [1.85, 3.9, BACK + 0.8], color: "#c9dbe6", intensity: 3, distance: 5, decay: 1.5 });
  k.box(0.34, 0.24, 0.4, 8.4, 3.9, BACK + 0.24, iron, { rot: [0.35, -0.5, 0] });
  k.box(0.06, 0.06, 0.02, 8.3, 3.96, BACK + 0.48, glow(C.red5, 2.4), { cast: false });
  k.box(0.42, 0.6, 0.12, 1.75, 1.7, BACK + 0.08, steelLt);
  for (let i = 0; i < 4; i++) k.box(0.26, 0.04, 0.02, 1.75, 2.0 + i * 0.07, BACK + 0.15, iron, { cast: false });

  // ---- the counter: three stations, a brass rail where the glass would be
  const cz = -3.4;
  k.box(10.8, 1.3, 1.0, 0, 0, cz, toon(C.grey1));
  k.box(10.8, 0.12, 0.06, 0, 0.9, cz + 0.52, toon(C.ink4));
  k.box(10.8, 0.14, 1.02, 0, 0, cz, toon(C.ink3));
  k.box(11.0, 0.14, 1.4, 0, 1.3, cz, wood, { worldUV: [1.5, 1.5] });
  for (let x = -5.4; x <= 5.41; x += 1.8) k.box(0.07, 0.4, 0.07, x, 1.44, cz - 0.1, toon(C.brass1));
  k.box(10.9, 0.07, 0.09, 0, 1.82, cz - 0.1, toon(C.brass2));
  for (const x of [-5.45, -1.85, 1.85, 5.45]) {
    k.box(0.12, 1.0, 1.5, x, 1.42, cz, toon(C.grey2));
    k.box(0.16, 0.06, 1.54, x, 2.42, cz, iron);
  }
  k.collide(0, cz, 11.0, 1.4);
  // railings close the ends: visitors stay on this side
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 5; i++) k.box(0.08, 1.8, 0.08, s * (5.5 + i * 0.7), 0, cz, iron);
    k.box(3.6, 0.08, 0.1, s * 7.25, 1.8, cz, steelLt);
    k.box(3.6, 0.06, 0.06, s * 7.25, 0.9, cz, steelLt);
    k.collide(s * 7.25, cz, 3.6, 0.5);
  }
  // stools behind the counter and the two side stations in front of it
  const stool = (x: number, z: number) => {
    k.cyl(0.34, 0.34, 0.12, x, 0.88, z, toon(C.wood3), 10);
    k.cyl(0.07, 0.07, 0.88, x, 0, z, iron, 6);
    k.cyl(0.3, 0.34, 0.07, x, 0, z, iron, 10);
  };
  for (const x of [-3.65, 0, 3.65]) stool(x, -4.75);
  for (const x of [-3.65, 3.65]) stool(x, -1.9);
  // the line one does not cross, and the station numbers
  k.decal(11, 0.14, 0, 0.012, -1.0, toon(C.brass2));
  [-3.65, 0, 3.65].forEach((x, i) => {
    k.push(x, 0.75, cz + 0.52);
    signPlate(k, plateTexture(String(i + 1), C.ink1, C.grey5));
    k.pop();
  });
  // what people leave on the counter
  k.box(0.5, 0.04, 0.36, -3.4, 1.44, -3.0, toon(C.grey5), { rot: [0, 0.3, 0] });
  k.box(0.04, 0.03, 0.34, -3.0, 1.45, -3.0, toon(C.blue2), { rot: [0, -0.4, 0] });
  k.cyl(0.09, 0.08, 0.2, 3.2, 1.44, -3.05, toon(C.grey6), 8);
  k.box(0.34, 0.03, 0.26, 0.55, 1.44, -3.0, toon(C.grey6), { rot: [0, -0.15, 0] });

  // ---- visitors' lockers on the left, a bench, a coat
  for (let i = 0; i < 4; i++) {
    const z = -1.5 + i * 0.86;
    k.box(0.8, 2.6, 0.82, -X + 0.42, 0, z, toon(C.green2));
    k.box(0.05, 2.4, 0.74, -X + 0.84, 0.1, z, toon(C.green3));
    k.box(0.06, 0.2, 0.08, -X + 0.88, 1.3, z + 0.24, toon(C.brass2));
    // the number stands on top, where the camera can read it
    k.push(-X + 0.55, 2.6, z - 0.2);
    signPlate(k, plateTexture(String(i + 4), C.ink1, C.grey4));
    k.pop();
  }
  k.collide(-X + 0.45, -0.2, 0.9, 3.6);
  k.push(-6.1, 0, 1.6);
  P.bench(k, 2.6);
  k.pop();
  k.box(0.9, 0.2, 0.7, -6.6, 1.0, 1.6, toon(C.blue1), { rot: [0, 0.3, 0] });
  k.box(0.5, 0.34, 0.4, -5.4, 0.98, 1.65, toon(C.red2), { rot: [0, -0.2, 0] });

  // ---- the guard's table: log book, lamp, keys
  k.push(7.55, 0, -0.5, -0.2);
  k.box(1.9, 0.12, 1.1, 0, 1.3, 0, wood, { worldUV: [1.5, 1.5] });
  for (const [x, z] of [
    [-0.85, -0.45],
    [0.85, -0.45],
    [-0.85, 0.45],
    [0.85, 0.45],
  ])
    k.box(0.12, 1.3, 0.12, x, 0, z, iron);
  k.prop("ledger", -0.15, 1.42, 0.05, 0.1);
  k.box(0.04, 0.03, 0.4, 0.34, 1.43, 0.1, toon(C.red3), { rot: [0, 0.5, 0] });
  k.push(0.62, 1.42, -0.2);
  const bulb = P.deskLamp(k);
  k.light({ kind: "point", pos: [bulb.x, bulb.y, bulb.z], color: "#ffcf8a", intensity: 6, distance: 6, decay: 1.6 });
  k.pop();
  k.box(0.22, 0.05, 0.14, -0.7, 1.43, 0.25, toon(C.brass2));
  k.box(0.1, 0.04, 0.24, -0.55, 1.43, 0.3, toon(C.brass1), { rot: [0, 0.8, 0] });
  k.collide(0, 0, 1.9, 1.1);
  k.pop();

  k.push(8.2, 0, 2.2);
  P.pottedPlant(k, 7);
  k.pop();

  // ---- the hanging lamp over the middle station
  k.box(0.03, 0.7, 0.03, 0, 3.9, -3.2, iron, { cast: false });
  k.cyl(0.14, 0.5, 0.34, 0, 3.58, -3.2, toon(C.green2), 10, { cast: false });
  k.sphere(0.1, 0, 3.56, -3.2, glow(C.light, 2.6), { cast: false });
  // its pool is the one warm place in the room, and it is his
  k.light({
    kind: "point",
    pos: [0, 3.3, -3.6],
    color: "#ffc070",
    intensity: 22,
    distance: 9,
    decay: 1.6,
    shadow: true,
    flicker: "bulb",
  });

  // warm spill on the visitors' side, so the two halves of the room part company
  k.light({ kind: "point", pos: [0.6, 3.8, 0.4], color: "#7f8fd0", intensity: 3, distance: 7, decay: 1.5 });

  // a cold strip over the lockers, or they vanish into the wall
  k.light({ kind: "point", pos: [-7.4, 3.3, 0.2], color: "#9fbde0", intensity: 4, distance: 5, decay: 1.5 });

  k.spot("barath", 0, 0, -4.75);
  k.spot("lawyer", -3.65, 0, -1.9, { face: Math.PI });
  k.spot("guard", 5.7, 0, -1.7, { face: -1.1 });
  k.spot("table", 3.3, 1.8, -3.0);
  k.spot("logbook", 7.4, 2.0, -0.5);
  k.spot("lockers", -8.1, 2.2, -0.2);
  k.spot("bench", -6.1, 1.6, 1.4);
  k.spot("rules", 6.4, 3.0, BACK + 0.3, { reach: 7 });
  k.spot("window", -3.6, 3.3, BACK + 0.3, { reach: 6.5 });
  k.spot("door", 0, 2.6, BACK + 0.3, { reach: 6.5 });
  k.spot("clock", -6.2, 3.5, BACK + 0.3, { reach: 7 });
  k.spot("exit", -1.6, 1.6, 2.3);

  return {
    group: k.build(),
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: { default: { x: 1.8, z: 1.2, yaw: Math.PI } },
    cameraBounds: { minX: -1.2, maxX: 1.2, minZ: -4.6, maxZ: -3.2 },
    occluders: [{ pos: new THREE.Vector3(0, 10, BACK - 0.35), size: new THREE.Vector3(2 * X + 1.5, 10.8, 0.7) }],
    ambience: "prison",
    fill: { sky: "#5a70ac", ground: "#3a2430", intensity: 3.1 },
    dust: [{ min: new THREE.Vector3(-5, 0.8, -7.4), max: new THREE.Vector3(5, 3.6, -3.8), count: 26, color: C.blue3 }],
  };
};
