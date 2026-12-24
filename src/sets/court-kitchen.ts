/**
 * The detective's kitchen on the night after the verdict: one lamp, the file,
 * four papers that do not fit. Variant "kitchen" of the court set, because
 * ch07 ends here. OWNER: lane C2.
 *
 * x [-6, 6], z [-6, 3].
 */
import * as THREE from "three";
import type { SetDef } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { officeWallTexture, paperTexture, plankTexture } from "../engine/textures";
import * as X from "./court-textures";
import * as P from "./props";
import { shell, T } from "./shell";

const FRONT = 3;
const tex = (map: THREE.Texture) => toon("#ffffff", { map });

export function buildKitchen(_variant: string): SetDef {
  const k = new Kit();
  const { wall, cap, backWall, floor, frontRail } = shell(k);
  const paint = tex(officeWallTexture());
  const enamel = toon(C.grey4);
  const enamelDk = toon(C.grey2);
  const oak = toon(C.wood4);
  const oakDk = toon(C.wood2);

  floor(-6 - T, 6 + T, -6 - T, FRONT, tex(plankTexture()), 4);
  backWall(-6 - T, 6 + T, -6, paint, { a: -0.4, b: 2.8, y0: 2.1, y1: 4.1 });
  for (const x of [-6 - T, 6]) {
    wall(x, x + T, -6, FRONT, paint);
    cap(x, x + T, -6, FRONT);
  }
  frontRail(-6, 6, FRONT);

  // window on the sleeping city
  k.panel(3.2, 2.0, 1.2, 3.1, -6.34, new THREE.MeshBasicMaterial({ map: X.nightView() }));
  k.box(3.6, 0.16, 0.45, 1.2, 1.96, -5.95, oak);
  for (const x of [-0.4, 1.2, 2.8]) k.box(0.11, 2.05, 0.11, x, 2.05, -6.04, enamel);
  for (const y of [3.3, 4.05]) k.box(3.3, 0.09, 0.09, 1.2, y, -6.05, enamel);
  for (const [s, x] of [
    [-1, -0.55],
    [1, 2.95],
  ])
    for (let i = 0; i < 2; i++) k.box(0.2, 2.2, 0.12, x + s * i * 0.18, 1.95, -5.9, toon(i ? C.red1 : C.red2));
  k.cyl(0.13, 0.1, 0.24, 0.1, 2.12, -5.9, toon(C.red3), 8);
  k.sphere(0.2, 0.1, 2.5, -5.9, toon(C.green2), { squash: [1.2, 0.7, 1] });
  k.spot("kitchen_window", 1.2, 2.6, -5.0, { reach: 2.8 });

  // counter run: sink, two gas rings with the pot, cupboards above
  const counter = (x: number, w: number) => {
    k.box(w, 1.35, 1.1, x, 0, -5.45, enamelDk);
    k.box(w + 0.1, 0.1, 1.2, x, 1.35, -5.42, oak);
    for (let i = 0; i < Math.round(w / 1.1); i++) {
      const dx = x - w / 2 + 0.55 + i * 1.1;
      k.box(0.95, 1.1, 0.04, dx, 0.14, -4.88, enamel);
      k.box(0.28, 0.06, 0.06, dx, 0.95, -4.84, toon(C.grey1));
    }
    k.collide(x, -5.45, w + 0.1, 1.2);
  };
  counter(-3.4, 4.4);
  k.box(1.3, 0.04, 0.8, -4.5, 1.46, -5.4, toon(C.grey1));
  k.box(1.1, 0.02, 0.6, -4.5, 1.49, -5.4, toon(C.ink3));
  k.cyl(0.05, 0.05, 0.6, -4.5, 1.45, -5.9, toon(C.grey5), 6);
  k.box(0.06, 0.06, 0.36, -4.5, 2.02, -5.76, toon(C.grey5));
  for (const x of [-3.0, -2.2]) {
    k.cyl(0.26, 0.26, 0.04, x, 1.45, -5.4, toon(C.ink2), 10);
    k.cyl(0.16, 0.16, 0.03, x, 1.49, -5.4, toon(C.ink4), 8);
  }
  k.cyl(0.2, 0.24, 0.42, -3.0, 1.5, -5.4, toon(C.red3), 10);
  k.cyl(0.22, 0.2, 0.08, -3.0, 1.92, -5.4, toon(C.red2), 10);
  k.box(0.3, 0.08, 0.08, -2.72, 1.78, -5.4, toon(C.ink2));
  k.spot("kitchen_kettle", -3.0, 1.9, -5.0, { reach: 2.8 });
  for (const x of [-4.6, -3.3, -2.0]) {
    k.box(1.2, 1.3, 0.5, x, 2.9, -5.75, enamelDk);
    k.box(1.05, 1.12, 0.04, x, 2.99, -5.48, enamel);
    k.box(0.06, 0.24, 0.05, x + 0.4, 3.1, -5.45, toon(C.grey1));
  }
  // fridge with a child's drawing and a phone bill held by magnets
  k.box(1.5, 3.1, 1.2, 4.9, 0, -5.4, toon(C.grey5));
  k.box(1.5, 0.05, 0.02, 4.9, 2.2, -4.79, toon(C.grey2));
  for (const y of [1.2, 2.4]) k.box(0.08, 0.6, 0.08, 4.3, y, -4.76, toon(C.grey2));
  k.add(new THREE.PlaneGeometry(0.5, 0.64), 5.1, 1.7, -4.78, tex(paperTexture(51)), { cast: false });
  k.box(0.12, 0.12, 0.04, 5.1, 2.0, -4.76, toon(C.red4));
  k.collide(4.9, -5.4, 1.5, 1.2);
  // the clock: a quarter past two
  k.push(3.9, 3.7, -6);
  P.wallClock(k);
  k.pop();
  k.spot("kitchen_clock", 3.9, 3.7, -5.2, { reach: 2.8 });
  k.box(1.0, 1.15, 0.03, -5.98 + 0.6, 2.1, -5.97, toon(C.ink2));
  k.add(new THREE.PlaneGeometry(0.95, 1.1), -5.38, 2.68, -5.94, tex(X.kitchenCalendar()), { cast: false });

  // the table under the lamp
  const tz = -1.9;
  k.decal(6.4, 4.4, 0, 0.012, tz + 0.2, toon(C.red1));
  k.decal(5.8, 3.8, 0, 0.014, tz + 0.2, toon(C.red2));
  k.box(4.2, 0.14, 2.2, 0, 1.36, tz, oak);
  k.box(3.9, 0.16, 1.9, 0, 1.2, tz, oakDk);
  for (const sx of [-1.85, 1.85]) for (const sz of [-0.85, 0.85]) k.box(0.16, 1.22, 0.16, sx, 0, tz + sz, oakDk);
  k.collide(0, tz, 4.2, 2.2);
  k.prop("woodChair", 0.2, 0, tz - 1.7);
  k.prop("woodChair", -2.9, 0, tz + 0.2, Math.PI / 2 - 0.3, { collide: true });
  // the file, open, and the four papers laid out side by side
  k.box(1.25, 0.08, 0.9, -1.15, 1.5, tz - 0.3, toon(C.wood6), { rot: [0, 0.15, 0] });
  k.box(1.2, 0.04, 0.85, -1.1, 1.58, tz - 0.3, toon(C.grey5), { rot: [0, 0.1, 0] });
  const papers: [number, number, number, number][] = [
    [-0.9, 0.55, -0.12, 61],
    [-0.15, 0.45, 0.08, 62],
    [0.6, 0.55, -0.05, 63],
    [1.35, 0.4, 0.18, 64],
  ];
  for (const [x, z, a, seed] of papers)
    k.decal(0.55, 0.74, x, 1.505, tz + z, tex(paperTexture(seed)), { rot: [0, 0, a] });
  k.box(0.2, 0.012, 0.14, 1.3, 1.512, tz + 0.25, toon(C.red4));
  // mug, pencil, glasses, ashtray
  k.cyl(0.14, 0.13, 0.3, 1.75, 1.5, tz - 0.35, toon(C.blue3), 8);
  k.cyl(0.11, 0.11, 0.02, 1.75, 1.79, tz - 0.35, toon(C.wood0), 8);
  k.box(0.06, 0.18, 0.04, 1.93, 1.56, tz - 0.35, toon(C.blue3));
  k.box(0.6, 0.03, 0.04, 0.25, 1.51, tz + 0.95, toon(C.brass2), { rot: [0, 0.3, 0] });
  k.push(-1.75, 1.5, tz + 0.55);
  const ash = P.ashtray(k);
  const smoke = k.here(ash.x, ash.y, ash.z);
  k.pop();
  k.spot("kitchen_file", 0, 1.9, tz, { reach: 3.2 });

  // the hanging lamp: cord, enamel shade, bare bulb
  k.box(0.03, 1.2, 0.03, 0.1, 3.95, tz, toon(C.ink2), { cast: false });
  k.cyl(0.16, 0.62, 0.42, 0.1, 3.55, tz, toon(C.green2, { side: THREE.DoubleSide }), 12, { cast: false });
  k.sphere(0.13, 0.1, 3.55, tz, glow(C.light, 2.8), { cast: false });
  k.light({
    kind: "point",
    pos: [0.1, 3.3, tz + 0.1],
    color: "#ffd08a",
    intensity: 15,
    distance: 9,
    decay: 1.6,
    shadow: true,
    flicker: "bulb",
  });
  k.light({ kind: "point", pos: [1.2, 3.0, -5.0], color: "#6585ad", intensity: 12, distance: 9, decay: 1.4 });
  // moon and street light from the left, the hall's lamp from the right
  k.light({ kind: "point", pos: [-4.6, 3.4, 0.6], color: "#95b3cf", intensity: 9, distance: 9, decay: 1.4 });
  k.light({ kind: "point", pos: [4.6, 3.2, 0.4], color: "#c9783f", intensity: 6, distance: 7, decay: 1.5 });

  // a sideboard with the radio, the coat over a hook, the hat
  k.push(5.45, 0, -1.6, -Math.PI / 2);
  k.box(2.2, 1.2, 0.8, 0, 0, 0, oakDk);
  k.box(2.3, 0.1, 0.9, 0, 1.2, 0, oak);
  for (const x of [-0.5, 0.5]) k.box(0.9, 0.9, 0.04, x, 0.15, 0.42, oak);
  k.push(-0.4, 1.3, 0);
  P.radio(k);
  k.pop();
  k.collide(0, 0, 2.3, 0.9);
  k.pop();
  k.box(0.2, 0.1, 1.0, -5.92, 3.0, 0.2, oakDk);
  k.box(0.26, 1.9, 0.9, -5.83, 1.1, 0.2, toon(C.wood6), { rot: [0.03, 0, 0] });
  k.box(0.28, 0.3, 0.46, -5.8, 2.75, 0.2, toon(C.wood7));
  k.cyl(0.34, 0.34, 0.05, -5.7, 3.1, -0.2, toon(C.ink3), 10, { rot: [0, 0, -0.3] });
  k.cyl(0.2, 0.22, 0.24, -5.68, 3.13, -0.2, toon(C.ink3), 10, { rot: [0, 0, -0.3] });
  k.push(-5.2, 0, -3.8);
  P.pottedPlant(k, 3);
  k.pop();
  // the doormat
  k.decal(1.8, 1.0, 3.2, 0.014, 2.2, toon(C.wood6));
  k.decal(1.5, 0.74, 3.2, 0.016, 2.2, toon(C.wood4));
  for (let i = 0; i < 4; i++) k.decal(1.3, 0.06, 3.2, 0.018, 1.97 + i * 0.16, toon(C.wood5));
  k.spot("exit", 3.2, 1.2, 2.2, { reach: 2.4 });

  return {
    group: k.build(),
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    spawns: { default: { x: 0.2, z: 0.8, yaw: Math.PI } },
    cameraBounds: { minX: -0.8, maxX: 0.8, minZ: -3.6, maxZ: -2.6 },
    ambience: "office",
    fill: { sky: "#5c6a9a", ground: "#33222a", intensity: 4 },
    smoke: [smoke],
    dust: [
      { min: new THREE.Vector3(-1.8, 1.6, -3.2), max: new THREE.Vector3(2, 3.6, -0.6), count: 22, color: C.brass2 },
    ],
  };
}
