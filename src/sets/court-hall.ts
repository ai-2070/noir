/**
 * The corridor outside the trial chamber: where a witness waits to be called.
 * Variants "hall" (2006) and "hall2014". OWNER: lane C2.
 *
 * x [-10, 10], z [-5, 3].
 */
import * as THREE from "three";
import type { SetDef } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { textWidth } from "../engine/pixelFont";
import { paperTexture } from "../engine/textures";
import { extra } from "./court-people";
import * as X from "./court-textures";
import * as P from "./props";
import { shell, T } from "./shell";

const FRONT = 3;
const tex = (map: THREE.Texture) => toon("#ffffff", { map });

export function buildHall(variant: string): SetDef {
  const later = variant === "hall2014";
  const k = new Kit();
  const { wall, cap, backWall, floor, frontRail } = shell(k);
  const plaster = tex(X.courtWall());
  const oak = toon(C.wood3);
  const oakDk = toon(C.wood2);
  const oakLt = toon(C.wood4);
  // stretched upward against the camera pitch, so the letter rows stay whole
  const plate = (text: string) => P.framed(k, X.doorPlate(text), (textWidth(text) + 6) / 16, (11 / 16) * 1.75);

  floor(-10 - T, 10 + T, -5 - T, FRONT, tex(X.terrazzo()), 2);
  const win = { y0: 1.4, y1: 4.2 };
  backWall(-10 - T, -3.5, -5, plaster, { a: -7.4, b: -5.0, ...win });
  backWall(-3.5, 3.5, -5, plaster);
  backWall(3.5, 10 + T, -5, plaster, { a: 5.0, b: 7.4, ...win });
  for (const x of [-10 - T, 10]) {
    wall(x, x + T, -5, FRONT, plaster);
    cap(x, x + T, -5, FRONT);
  }
  frontRail(-10, 10, FRONT);

  for (const [cx, seed] of [
    [-6.2, 4],
    [6.2, 5],
  ]) {
    k.box(2.6, 0.16, 0.45, cx, 1.26, -4.9, oakLt);
    for (const x of [cx - 1.2, cx, cx + 1.2]) k.box(0.1, 2.8, 0.1, x, 1.4, -5.02, oakDk);
    for (const y of [2.5, 3.4, 4.15]) k.box(2.45, 0.09, 0.09, cx, y, -5.04, oakDk);
    k.panel(2.5, 3.1, cx, 2.7, -5.28, X.daylight(X.mecsekDay(seed)));
    // grey light falling from the glass onto the floor and whoever sits there
    k.light({ kind: "point", pos: [cx, 3.4, -3.2], color: "#95b3cf", intensity: 8, distance: 7.5, decay: 1.4 });
    k.push(cx, 0, -4.72);
    P.radiator(k, 2.2);
    k.pop();
  }

  // the double doors of the trial chamber, the light above them
  for (const s of [-1, 1]) {
    k.box(1.2, 3.4, 0.14, s * 0.62, 0, -4.93, oakDk);
    for (const [y, h] of [
      [0.3, 1.1],
      [1.7, 1.4],
    ]) {
      k.box(0.82, h, 0.05, s * 0.62, y, -4.84, oakLt);
      k.box(0.62, h - 0.2, 0.04, s * 0.62, y + 0.1, -4.81, oak);
    }
    k.sphere(0.08, s * 0.18, 1.55, -4.78, toon(C.brass2));
    k.box(0.22, 3.6, 0.22, s * 1.36, 0, -4.92, oak);
  }
  k.box(3.1, 0.22, 0.26, 0, 3.5, -4.92, oakLt);
  k.push(0, 3.4, -4.72);
  plate("TÁRGYALÓ");
  k.pop();
  k.sphere(0.11, 1.75, 3.25, -4.86, glow(C.red5, 1.8), { cast: false });
  k.light({ kind: "point", pos: [1.75, 3.1, -4.4], color: "#d9574a", intensity: 2.5, distance: 3.5, decay: 1.6 });
  k.spot("hall_door", 0, 0, -4.2, { reach: 2.8 });

  // the court's name over the door's left, the day's list to its right
  const name = later ? "PÉCSI TÖRVÉNYSZÉK" : "MEGYEI BÍRÓSÁG";
  k.push(-3.6, 3.2, -4.92);
  plate(name);
  k.pop();
  k.box(1.95, 2.45, 0.06, 2.75, 1.35, -4.97, oakDk);
  k.add(new THREE.PlaneGeometry(1.875, 2.375), 2.75, 2.57, -4.92, tex(X.hearingList()), { cast: false });
  k.spot("hall_notice", 2.75, 2.2, -4.5, { reach: 2.8 });

  // benches against the back wall and the side walls
  const sitBench = (x: number, z: number, yaw: number) => k.prop("courtBench", x, 0, z, yaw, { collide: true });
  sitBench(-6.1, -3.6, 0);
  sitBench(6.1, -3.6, 0);
  sitBench(-9.4, -0.2, Math.PI / 2);
  // the case file on the bench, the detective's hat beside it
  k.box(0.7, 0.1, 0.55, -5.0, 1.02, -3.5, toon(C.wood6), { rot: [0, 0.2, 0] });
  k.box(0.68, 0.08, 0.52, -4.98, 1.12, -3.5, toon(C.wood7), { rot: [0, -0.1, 0] });
  k.decal(0.3, 0.4, -4.85, 1.21, -3.5, tex(paperTexture(41)), { rot: [0, 0, 0.3] });
  k.spot("hall_bench", -5.0, 1.4, -3.4, { reach: 2.8 });

  // other people's troubles
  if (!later) {
    extra(k, { who: "pensioner", x: 7.1, z: -3.55, yaw: 0, head: -0.4 });
    extra(k, {
      who: "cleaner",
      x: 5.9,
      z: -3.55,
      yaw: 0,
      recolor: [[C.blue2, C.ink4]],
      head: 0.3,
    });
    extra(k, { who: "caretaker", x: -9.35, z: 0.5, yaw: Math.PI / 2 });
  } else {
    extra(k, { who: "neighbor", x: 6.4, z: -3.55, yaw: 0, recolor: [[C.blue1, C.ink4]] });
  }

  k.spot("hall_prosecutor", 3.6, 0, -1.6, { face: -0.6, reach: 3.0 });
  k.spot("hall_lawyer", -2.4, 0, -2.2, { face: 0.4, reach: 3.0 });
  k.spot("hall_chief", 6.4, 0, 0.4, { face: -1.1, reach: 3.0 });

  // a lectern with the visitors' book, a stone ashtray nobody may use now
  k.prop("lectern", 2.6, 0, -3.3, -0.3, { collide: true });
  k.cyl(0.26, 0.18, 0.9, -2.6, 0, -4.4, toon(C.grey2), 8);
  k.cyl(0.3, 0.3, 0.1, -2.6, 0.9, -4.4, toon(C.brass1), 8);
  k.prop("coatStand", 9.2, 0, -4.1, 0, { collide: true });
  k.push(-9.2, 0, -4.2);
  P.pottedPlant(k, 4);
  k.pop();
  k.push(9.2, 0, 1.8);
  P.pottedPlant(k, 9);
  k.pop();
  k.push(-9.97, 2.9, -2.8, Math.PI / 2);
  P.framed(k, X.portrait(4), 1.125, 1.375);
  k.pop();

  k.push(-2.2, 2.3, -5);
  P.wallClock(k);
  k.pop();
  // a long runner down the corridor
  k.decal(16, 2.2, 0, 0.012, -0.4, toon(C.red1));
  k.decal(16, 1.8, 0, 0.014, -0.4, toon(C.red2));

  for (const x of [-4.2, 4.2]) {
    k.push(x, 3.1, -4.98);
    const at = P.sconce(k);
    k.light({ kind: "point", pos: [at.x, at.y, at.z], color: "#ffc27a", intensity: 6, distance: 7, decay: 1.6 });
    k.pop();
  }
  k.light({ kind: "point", pos: [0, 4.6, 0], color: "#f2d5a8", intensity: 11, distance: 11, decay: 1.4, shadow: true });
  k.light({ kind: "point", pos: [-6.4, 3.8, 0.4], color: "#c9b48f", intensity: 7, distance: 9, decay: 1.4 });
  k.light({ kind: "point", pos: [6.4, 3.8, 0.4], color: "#95b3cf", intensity: 7, distance: 9, decay: 1.4 });
  // two more pools along the runner, from lamps hung above the frame
  for (const x of [-4.4, 4.4])
    k.light({ kind: "point", pos: [x, 3.5, -0.2], color: "#ffd59a", intensity: 7, distance: 6.5, decay: 1.5 });

  // the stairs down
  for (const x of [-1.4, 1.4]) {
    k.box(0.16, 1.4, 0.16, x, 0, 2.7, oakDk);
    k.sphere(0.11, x, 1.46, 2.7, toon(C.brass2));
  }
  k.spot("exit", 0, 1.4, 2.3, { reach: 2.4 });

  return {
    group: k.build(),
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: k.windows,
    spawns: { default: { x: -0.4, z: 0.4, yaw: Math.PI } },
    cameraBounds: { minX: -3, maxX: 3, minZ: -2.4, maxZ: -2 },
    ambience: "court",
    fill: { sky: "#8089ab", ground: "#3d2a2a", intensity: 3.8 },
    dust: [{ min: new THREE.Vector3(-7, 0.5, -4), max: new THREE.Vector3(7, 3.5, 0), count: 30, color: C.blue3 }],
  };
}
