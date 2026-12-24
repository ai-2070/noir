/**
 * ch04 — Hotel Windsor, Cairo. Variant "" is the ground floor (barrel bar,
 * reception, lift); variant "room" is room 21. Accent: dusty gold, green
 * shutters, slow ceiling fans.
 */
import * as THREE from "three";
import type { SetBuilder, SetDef } from "../core/types";
import { Kit } from "../engine/kit";
import { glow, toon } from "../engine/materials";
import { C } from "../engine/palette";
import { plankTexture, rugTexture, WALL_H } from "../engine/textures";
import * as B from "./bazaar-parts";
import { boardTexture } from "./bazaar-textures";
import * as H from "./hotel-parts";
import {
  barWallTexture,
  cairoViewTexture,
  hotelFloorTexture,
  hotelWallTexture,
  officersTexture,
  roomWallTexture,
  shutterTexture,
} from "./hotel-textures";
import * as P from "./props";
import { shell, T } from "./shell";

const FRONT = 3;
const G: [number, number] = [1.5, 1.5];

export const buildHotel: SetBuilder = (variant) => (variant === "room" ? room() : lobby());

/** A shuttered window on a back wall at `zFace`, centred on x. */
function shutterWindow(k: Kit, x: number, zFace: number, open = 0.5) {
  const view = new THREE.MeshBasicMaterial({ map: cairoViewTexture(), color: new THREE.Color(1.05, 1.05, 1.05) });
  k.panel(2.5, 3.0, x, 2.6, zFace + 0.03, view);
  k.box(2.8, 0.14, 0.16, x, 4.1, zFace + 0.06, B.wood("mid"));
  k.box(2.8, 0.14, 0.5, x, 0.96, zFace + 0.22, B.wood("mid"));
  for (const s of [-1, 0, 1]) k.box(0.09, 3.0, 0.08, x + s * 1.28, 1.1, zFace + 0.07, B.wood("mid"));
  k.box(2.5, 0.07, 0.06, x, 3.1, zFace + 0.07, B.wood("mid"));
  const leaf = toon("#ffffff", { map: shutterTexture(), side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    k.push(x + s * 1.34, 0, zFace + 0.14, -s * open);
    k.panel(0.75, 3.0, s * 0.375, 2.6, 0, leaf);
    k.pop();
  }
}

/** Boards lean toward the camera so the small glyphs stay legible. */
function sign(k: Kit, text: string, x: number, y: number, z: number, fg?: string, bg?: string) {
  const tex = boardTexture(text, fg, bg);
  const w = (tex.image as HTMLCanvasElement).width / 16;
  k.push(x, y, z + 0.3);
  k.add(new THREE.BoxGeometry(w + 0.1, 13 / 16 + 0.1, 0.06), 0, -0.05, -0.044, toon(C.wood1), { rot: [-0.85, 0, 0] });
  k.add(new THREE.PlaneGeometry(w, 13 / 16), 0, 0, 0, toon("#ffffff", { map: tex, emissive: C.ink2 }), {
    rot: [-0.85, 0, 0],
    cast: false,
  });
  k.pop();
}

function lamp(k: Kit, x: number, y: number, z: number) {
  k.cyl(0.18, 0.24, 0.08, x, y, z, toon(C.brass1), 10);
  k.cyl(0.035, 0.035, 0.5, x, y + 0.08, z, toon(C.brass2), 6);
  k.cyl(0.17, 0.32, 0.28, x, y + 0.54, z, toon(C.brass3, { emissive: C.brass1, side: THREE.DoubleSide }), 10);
  k.sphere(0.07, x, y + 0.52, z, glow(C.light, 2.4), { cast: false });
}

function fans(list: [number, number, number][]) {
  const made = list.map(([x, y, z]) => H.fan(x, y, z));
  return {
    objects: made.map((f) => f.group),
    spin: (t: number) => made.forEach((f, i) => (f.rotor.rotation.y = t * 2.4 + i * 1.3)),
  };
}

// ----------------------------------------------------------------------- lobby
function lobby(): SetDef {
  const BACK = -10;
  const k = new Kit();
  const { backWall, sideWall, partition, floor, frontRail } = shell(k);
  const mats = {
    gold: toon("#ffffff", { map: hotelWallTexture() }),
    bar: toon("#ffffff", { map: barWallTexture() }),
    tiles: toon("#ffffff", { map: hotelFloorTexture() }),
    planks: toon("#ffffff", { map: plankTexture() }),
  };

  floor(-14 - T, -5, BACK - T, FRONT, mats.planks, 4);
  floor(-5, 14 + T, BACK - T, FRONT, mats.tiles, 2);
  backWall(-14 - T, -5, BACK, mats.bar);
  backWall(-5, 14 + T, BACK, mats.gold);
  sideWall(-14 - T / 2, BACK, FRONT, mats.bar);
  sideWall(14 + T / 2, BACK, FRONT, mats.gold);
  partition(-5, BACK - T, FRONT, mats.bar, mats.gold, { a: -4.6, b: 0.4, h: 3.7 });
  frontRail(-14, 14, FRONT);
  k.box(19, 0.12, 0.2, 4.5, WALL_H - 0.12, BACK + 0.1, toon(C.brass1));

  // ------------------------------------------------------------- the barrel bar
  H.backBar(k, -10.3, BACK + 0.34, 4.6);
  H.hotelCounter(k, -10.3, -7.1, 4.6);
  k.spot("bar", -10.4, 0, -8.4, { reach: 3.6 });
  for (const x of [-11.9, -10.6, -9.2]) B.teaGlass(k, x, 1.56, -6.9);
  k.cyl(0.26, 0.2, 0.14, -8.5, 1.56, -7.0, toon(C.brass1), 10);
  k.cyl(0.19, 0.19, 0.02, -8.5, 1.69, -7.0, toon(C.ink3), 10);
  for (let i = 0; i < 4; i++)
    k.box(0.22, 0.012, 0.07, -8.4 + (i % 2) * 0.1, 1.71 + i * 0.012, -7.05 + i * 0.05, toon(C.grey6), {
      rot: [0, i * 1.1, 0],
    });
  k.spot("scraps", -8.3, 1.9, -6.8, { reach: 2.4 });
  for (const x of [-11.6, -10.2, -8.8]) {
    k.cyl(0.3, 0.3, 0.12, x, 0.94, -5.7, toon(C.green4), 10);
    k.cyl(0.07, 0.07, 0.94, x, 0, -5.7, toon(C.brass1), 6);
    k.cyl(0.28, 0.28, 0.05, x, 0, -5.7, toon(C.ink3), 10);
    k.collide(x, -5.7, 0.5, 0.5);
  }
  H.antlers(k, -13.0, 3.35, BACK + 0.1);
  H.antlers(k, -6.6, 3.5, BACK + 0.1);
  k.panel(2.25, 1.38, -10.3, 3.75, BACK + 0.06, toon("#ffffff", { map: officersTexture(), emissive: C.ink2 }));
  H.guitar(k, -6.5, 1.7, BACK + 0.16);
  k.spot("antlers", -13.0, 2.8, BACK + 0.9, { reach: 2.8 });
  H.barrelTable(k, -11.6, -1.6);
  H.barrelChair(k, -12.8, -1.6, Math.PI / 2);
  H.barrelChair(k, -10.4, -1.7, -Math.PI / 2);
  H.barrelTable(k, -8.3, 1.0);
  H.barrelChair(k, -9.4, 0.7, 1.3);
  H.barrelChair(k, -7.2, 1.3, -1.9);
  B.teaGlass(k, -11.8, 0.98, -1.5);
  B.teaGlass(k, -8.1, 0.98, 0.9);
  k.decal(5.6, 3.8, -10.2, 0.012, -1.2, toon("#ffffff", { map: rugTexture(5.6, 3.8, "oxblood") }));

  // ------------------------------------------------------------------ reception
  H.hotelCounter(k, 0.6, -6.9, 5.4);
  k.spot("reception", 0.6, 0, -8.15, { reach: 3.5 });
  // guest book, key book, desk bell
  k.box(0.95, 0.07, 0.66, -0.95, 1.56, -6.75, toon(C.red2), { rot: [0, 0.12, 0] });
  k.box(0.42, 0.04, 0.58, -1.17, 1.63, -6.72, toon(C.grey6), { rot: [0, 0.12, 0.05] });
  k.box(0.42, 0.04, 0.58, -0.73, 1.63, -6.78, toon(C.grey5), { rot: [0, 0.12, -0.05] });
  for (let i = 0; i < 4; i++)
    k.box(0.3, 0.006, 0.02, -1.17, 1.68, -6.92 + i * 0.12, toon(i === 3 ? C.green4 : C.ink4), { cast: false });
  k.box(0.6, 0.1, 0.45, 0.15, 1.56, -6.85, toon(C.green2), { rot: [0, -0.1, 0] });
  k.cyl(0.13, 0.15, 0.05, 0.85, 1.56, -6.65, toon(C.brass1), 10);
  k.sphere(0.11, 0.85, 1.63, -6.65, toon(C.brass3), { squash: [1, 0.7, 1] });
  k.spot("guestbook", -1.2, 2.0, -6.4, { reach: 2.4 });
  lamp(k, 1.75, 1.56, -7.0);
  // the fax machine
  B.propOr(k, "faxMachine", 2.75, 1.56, -6.85, -0.12, () => {
    k.box(1.0, 0.24, 0.72, 0, 0, 0, toon(C.grey5));
    k.box(0.96, 0.1, 0.34, 0, 0.24, -0.16, toon(C.grey4), { rot: [0.25, 0, 0] });
    k.box(0.6, 0.02, 0.5, 0.05, 0.36, -0.36, toon(C.grey6), { rot: [0.9, 0, 0] });
    k.box(0.24, 0.02, 0.14, -0.24, 0.25, 0.18, glow(C.green5, 1.2), { cast: false });
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 4; c++)
        k.box(0.07, 0.03, 0.06, 0.08 + c * 0.1, 0.25, 0.08 + r * 0.09, toon(C.ink4), { cast: false });
    k.box(0.2, 0.14, 0.6, -0.56, 0.1, 0.02, toon(C.ink3));
  });
  k.box(0.5, 0.02, 0.55, 2.75, 1.57, -6.28, toon(C.grey6), { rot: [0, 0.1, 0] });
  k.spot("fax", 3.0, 2.0, -6.4, { reach: 2.4 });
  H.keyBoard(k, 5.0, BACK + 0.1);
  k.spot("keys", 5.0, 2.4, BACK + 0.6, { reach: 2.8 });
  H.switchboard(k, -3.5, BACK + 0.55);
  k.spot("switchboard", -3.5, 1.9, BACK + 0.9, { reach: 2.7 });
  H.bookCase(k, -1.4, BACK + 0.25, 1.9);
  sign(k, "HOTEL WINDSOR", 1.2, 3.95, BACK + 0.06, C.brass3, C.green1);
  // the big wall clock, at a quarter past three
  k.cyl(0.6, 0.6, 0.12, 2.9, 3.0, BACK + 0.08, toon(C.brass1), 16, { rot: [Math.PI / 2, 0, 0] });
  k.cyl(0.48, 0.48, 0.04, 2.9, 3.0, BACK + 0.16, toon(C.grey6), 16, { rot: [Math.PI / 2, 0, 0] });
  k.box(0.34, 0.05, 0.03, 3.07, 3.04, BACK + 0.2, toon(C.ink1));
  k.box(0.05, 0.26, 0.03, 2.9, 3.05, BACK + 0.2, toon(C.ink1));
  k.decal(6.2, 3.8, 0.6, 0.012, -3.4, toon("#ffffff", { map: rugTexture(6.2, 3.8, "navy") }));

  // ------------------------------------------------------------- window and lift
  shutterWindow(k, 7.2, BACK, 0.55);
  k.spot("street", 7.2, 2.2, BACK + 0.9, { reach: 2.7 });
  H.liftCage(k, 10.2, BACK + 1.35);
  k.spot("lift", 10.3, 1.8, -7.3, { reach: 2.6 });
  H.stairs(k, 12.9, -5.6, 2.1, 9);
  // the floor dial above the cage
  k.cyl(0.42, 0.42, 0.08, 10.2, 3.95, -7.75, toon(C.brass2), 14, { rot: [Math.PI / 2 - 0.5, 0, 0] });
  k.cyl(0.33, 0.33, 0.1, 10.2, 3.95, -7.73, toon(C.grey6), 14, { rot: [Math.PI / 2 - 0.5, 0, 0] });
  k.box(0.04, 0.3, 0.04, 10.3, 3.94, -7.63, toon(C.red3), { rot: [-0.5, 0, -0.7] });
  // Abu Sami's stool and tin box
  B.stool(k, 8.0, -6.9, C.wood4);
  k.spot("porter", 8.0, 0, -6.75, { reach: 2.7 });
  k.box(0.9, 0.08, 0.7, 11.0, 0.8, -5.7, B.wood("mid"), { worldUV: G });
  for (const sx of [-0.35, 0.35]) k.box(0.08, 0.8, 0.5, 11.0 + sx, 0, -5.7, B.wood("dark"));
  k.box(0.55, 0.24, 0.36, 11.0, 0.88, -5.7, toon(C.grey3), { rot: [0, 0.2, 0] });
  k.box(0.57, 0.06, 0.38, 11.0, 1.12, -5.7, toon(C.green3), { rot: [0, 0.2, 0] });
  k.box(0.1, 0.08, 0.03, 11.03, 1.0, -5.5, toon(C.brass3), { rot: [0, 0.2, 0] });
  k.collide(11.0, -5.7, 0.9, 0.7);
  k.spot("safe", 10.9, 1.5, -5.4, { reach: 2.0 });
  // the bench where the memories get sorted
  k.push(7.4, 0, -3.6, 0);
  P.bench(k, 2.4);
  k.pop();
  k.spot("memo", 7.4, 1.2, -3.2, { reach: 2.4 });

  // ---------------------------------------------------------------- the lounge
  for (const [x, z, ry] of [
    [9.3, -0.2, Math.PI / 2],
    [12.5, -0.2, -Math.PI / 2],
  ]) {
    B.propOr(k, "armchair", x, 0, z, ry, () => P.armchair(k), { collide: false });
    k.collide(x, z, 1.5, 1.7);
  }
  H.barrelTable(k, 10.9, -0.2);
  lamp(k, 10.9, 0.98, -0.55);
  B.teaGlass(k, 10.75, 0.98, -0.15);
  B.teaGlass(k, 11.15, 0.98, -0.35);
  k.decal(5.4, 3.6, 10.9, 0.012, -0.2, toon("#ffffff", { map: rugTexture(5.4, 3.6, "oxblood") }));
  for (const [x, z, seed] of [
    [13.1, 2.1, 3],
    [13.1, -2.6, 5],
    [-4.0, -5.6, 7],
    [-3.8, 2.3, 11],
  ]) {
    B.propOr(k, "palmPot", x, 0, z, 0, () => P.pottedPlant(k, seed), { collide: false });
    k.collide(x, z, 0.9, 0.9);
  }
  // luggage waiting by the door
  k.box(1.2, 0.5, 0.7, 4.6, 0, 1.9, toon(C.wood4), { rot: [0, 0.3, 0] });
  k.box(0.9, 0.42, 0.55, 4.55, 0.5, 1.85, toon(C.red2), { rot: [0, -0.15, 0] });
  k.box(0.3, 0.1, 0.06, 4.55, 0.92, 1.85, toon(C.brass1));
  k.collide(4.6, 1.9, 1.3, 0.8);

  // the entrance, on the cut edge
  for (const x of [-0.6, 2.8]) {
    k.cyl(0.09, 0.09, 1.15, x, 0, 2.6, toon(C.brass2), 8);
    k.sphere(0.14, x, 1.24, 2.6, toon(C.brass3));
    k.cyl(0.22, 0.22, 0.06, x, 0, 2.6, toon(C.brass1), 10);
    k.collide(x, 2.6, 0.3, 0.3);
  }
  k.decal(2.9, 1.2, 1.1, 0.02, 2.2, toon(C.red2));
  k.decal(2.5, 0.85, 1.1, 0.024, 2.2, toon(C.red1));
  k.spot("exit", 1.1, 1.0, 2.4, { reach: 2.2 });

  // ------------------------------------------------------------------- lights
  k.light({
    kind: "point",
    pos: [1.7, 2.7, -6.2],
    color: "#ffd59a",
    intensity: 11,
    distance: 10,
    decay: 1.6,
    shadow: true,
  });
  // low western sun through the shutter slats
  k.light({
    kind: "spot",
    pos: [13.5, 8.5, -15],
    target: new THREE.Vector3(5.2, 0, -5.9),
    color: "#ffc27a",
    intensity: 4.2,
    distance: 0,
    decay: 0,
    angle: 0.21,
    cookie: "blinds",
    shadow: true,
  });
  k.light({ kind: "point", pos: [7.2, 2.8, -8.6], color: "#ffdca0", intensity: 9, distance: 8, decay: 1.5 });
  k.light({
    kind: "point",
    pos: [-10.3, 3.0, -8.0],
    color: "#ffcf8a",
    intensity: 13,
    distance: 8,
    decay: 1.5,
    flicker: "bulb",
  });
  k.light({ kind: "point", pos: [-11.6, 3.4, -1.4], color: "#ffb870", intensity: 9, distance: 8, decay: 1.5 });
  k.light({ kind: "point", pos: [10.2, 2.9, -7.5], color: "#ffd59a", intensity: 11, distance: 6, decay: 1.5 });
  k.light({ kind: "point", pos: [10.9, 2.4, -0.3], color: "#ffd59a", intensity: 7, distance: 7, decay: 1.6 });
  k.light({ kind: "point", pos: [-1.0, 4.2, -2.6], color: "#ffc88a", intensity: 11, distance: 10, decay: 1.6 });
  // evening coming in from the street door, cool against the lamps
  k.light({ kind: "point", pos: [1.1, 2.6, 2.8], color: "#8ab4ff", intensity: 5, distance: 7, decay: 1.4 });

  // high against the back wall: over open floor the blades read as something lying on it
  const ceiling = fans([
    [-2.6, 5.0, -8.8],
    [-7.9, 5.0, -8.8],
    [8.7, 5.2, -9.0],
  ]);
  const group = k.build();
  group.add(...ceiling.objects);

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: { default: { x: 1.1, z: -0.3, yaw: Math.PI }, lift: { x: 9.4, z: -6.2, yaw: 0 } },
    cameraBounds: { minX: -6.5, maxX: 6.5, minZ: -5.4, maxZ: -3.4 },
    ambience: "cairo",
    fill: { sky: "#6a5670", ground: "#3a2418", intensity: 2.8 },
    dust: [
      { min: new THREE.Vector3(3.5, 0.4, -9), max: new THREE.Vector3(9, 3.8, -3), count: 46, color: C.brass3 },
      { min: new THREE.Vector3(-13, 0.6, -8), max: new THREE.Vector3(-7, 3, -3), count: 14, color: C.wood7 },
    ],
    smoke: [new THREE.Vector3(-8.5, 1.76, -7.0)],
    animate: (t) => ceiling.spin(t),
  };
}

// --------------------------------------------------------------------- room 21
function room(): SetDef {
  const BACK = -8;
  const k = new Kit();
  const { backWall, sideWall, floor, frontRail } = shell(k);
  const mats = {
    wall: toon("#ffffff", { map: roomWallTexture() }),
    planks: toon("#ffffff", { map: plankTexture() }),
  };
  floor(-7 - T, 7 + T, BACK - T, FRONT, mats.planks, 4);
  backWall(-7 - T, 7 + T, BACK, mats.wall);
  sideWall(-7 - T / 2, BACK, FRONT, mats.wall);
  sideWall(7 + T / 2, BACK, FRONT, mats.wall);
  frontRail(-7, 7, FRONT);

  // the door to the corridor
  k.box(2.0, 3.6, 0.1, -5.2, 0, BACK + 0.05, B.wood("dark"), { worldUV: G });
  for (const y of [0.3, 1.9]) k.box(1.5, 1.3, 0.05, -5.2, y, BACK + 0.12, B.wood("mid"), { worldUV: G });
  k.sphere(0.09, -4.45, 1.7, BACK + 0.2, toon(C.brass3));
  sign(k, "21", -5.2, 4.1, BACK + 0.02, C.brass3, C.wood1);
  // the corridor bulb, leaking round the frame
  k.box(1.6, 0.04, 0.04, -5.2, 0.01, BACK + 0.13, glow(C.brass2, 0.9), { cast: false });
  k.spot("roomdoor", -5.2, 1.6, BACK + 0.6, { reach: 2.6 });

  H.ironBed(k, -3.0, -5.9);
  k.spot("bed", -2.4, 1.4, -4.9, { reach: 2.6 });
  // nightstand and lamp
  k.box(0.8, 1.0, 0.7, -1.3, 0, -7.5, B.wood("mid"), { worldUV: G });
  k.collide(-1.3, -7.5, 0.8, 0.7);
  lamp(k, -1.3, 1.0, -7.5);

  shutterWindow(k, 1.0, BACK, 0.3);
  // the two broken matches on the sill
  k.box(0.22, 0.03, 0.04, 0.55, 1.11, BACK + 0.36, toon(C.wood7), { rot: [0, 0.5, 0], cast: false });
  k.box(0.18, 0.03, 0.04, 0.85, 1.11, BACK + 0.4, toon(C.wood7), { rot: [0, -0.8, 0], cast: false });
  k.spot("shutters", 0.9, 1.6, BACK + 0.8, { reach: 2.4 });

  // the desk under its own light, with the chair pushed back
  k.box(2.4, 0.12, 1.2, 4.0, 1.4, -6.3, B.wood("mid"), { worldUV: G });
  for (const sx of [-1.08, 1.08])
    for (const sz of [-0.48, 0.48]) k.box(0.12, 1.4, 0.12, 4.0 + sx, 0, -6.3 + sz, B.wood("dark"));
  k.box(1.1, 0.34, 1.0, 4.4, 1.06, -6.3, B.wood("dark"), { worldUV: G });
  k.box(0.9, 0.26, 0.3, 4.4, 1.1, -5.66, B.wood("mid"), { worldUV: G });
  k.box(0.16, 0.06, 0.04, 4.4, 1.2, -5.5, toon(C.brass2), { rot: [0, 0, 0.4] });
  k.box(0.6, 0.06, 0.75, 3.35, 1.52, -6.25, toon(C.grey6), { rot: [0, 0.15, 0] });
  k.box(0.8, 0.05, 0.12, 4.3, 1.52, -6.0, toon(C.grey5), { rot: [0, -0.3, 0] });
  k.box(0.6, 0.02, 0.35, 4.5, 1.52, -6.5, toon(C.wood5), { rot: [0, 0.4, 0] });
  k.box(0.35, 0.02, 0.45, 4.85, 1.53, -6.3, toon(C.wood6), { rot: [0, -0.6, 0] });
  k.cyl(0.2, 0.18, 0.07, 3.1, 1.52, -6.65, toon(C.brass1), 10);
  k.collide(4.0, -6.3, 2.5, 1.3);
  k.spot("roomdesk", 3.9, 1.8, -5.7, { reach: 2.6 });
  k.push(3.4, 0, -4.7, Math.PI + 0.4);
  P.clientChair(k);
  k.pop();

  H.wardrobe(k, -6.2, -2.6);
  H.washstand(k, 6.2, -2.6);
  // mirror above the washstand, on the side wall
  k.box(0.08, 1.5, 1.1, 6.94, 1.7, -2.6, B.wood("dark"));
  k.box(0.04, 1.3, 0.9, 6.88, 1.8, -2.6, toon(C.blue4, { emissive: C.blue1 }));
  k.spot("mirror", 5.9, 1.9, -2.6, { reach: 2.4 });
  // luggage stand, empty
  for (const sz of [-0.3, 0.3]) k.box(1.2, 0.07, 0.07, 5.8, 0.6, 1.2 + sz, B.wood("mid"));
  for (const sx of [-0.55, 0.55]) k.box(0.07, 0.62, 0.7, 5.8 + sx, 0, 1.2, B.wood("dark"));
  k.collide(5.8, 1.2, 1.3, 0.8);
  k.box(0.24, 0.02, 0.14, 5.9, 0.68, 1.3, toon(C.grey6), { rot: [0, 0.4, 0], cast: false });
  k.spot("luggage", 5.8, 1.0, 1.2, { reach: 2.0 });
  k.decal(5.4, 3.6, 0.6, 0.012, -2.6, toon("#ffffff", { map: rugTexture(5.4, 3.6, "navy") }));
  // a reading corner nobody has used since
  k.push(3.6, 0, 0.3, -Math.PI / 2 - 0.3);
  P.armchair(k);
  k.pop();
  k.collide(3.6, 0.3, 1.7, 1.7);
  H.barrelTable(k, 1.7, 1.2);
  k.box(0.6, 0.03, 0.42, 1.6, 0.98, 1.15, toon(C.grey5), { rot: [0, 0.5, 0] });
  k.box(0.56, 0.01, 0.05, 1.56, 1.015, 1.06, toon(C.ink3), { rot: [0, 0.5, 0], cast: false });
  B.teaGlass(k, 1.95, 0.98, 1.35);
  H.bookCase(k, 4.9, BACK + 0.3, 1.5);
  k.push(-5.8, 0, 1.6, 0.3);
  P.pottedPlant(k, 13);
  k.pop();
  k.collide(-5.8, 1.6, 0.9, 0.9);
  // framed photograph and a hook with a towel
  k.box(0.1, 0.1, 0.12, 6.2, 2.9, BACK + 0.08, toon(C.brass2));
  k.box(0.5, 1.1, 0.08, 6.2, 1.8, BACK + 0.1, toon(C.grey6));
  k.panel(1.4, 0.9, -2.9, 3.1, BACK + 0.05, toon("#ffffff", { map: officersTexture(), emissive: C.ink2 }));

  k.light({
    kind: "spot",
    pos: [4.5, 8, -14],
    target: new THREE.Vector3(-0.2, 0, -3.4),
    color: "#ffc27a",
    intensity: 4.5,
    distance: 0,
    decay: 0,
    angle: 0.34,
    cookie: "blinds",
    shadow: true,
  });
  k.light({
    kind: "point",
    pos: [-1.3, 2.0, -7.0],
    color: "#ffd59a",
    intensity: 6,
    distance: 8,
    decay: 1.6,
    shadow: true,
  });
  k.light({ kind: "point", pos: [1.0, 2.8, BACK + 1.2], color: "#ffdca0", intensity: 6, distance: 7, decay: 1.5 });
  k.light({ kind: "point", pos: [4.2, 3.2, -5.4], color: "#ffd59a", intensity: 7, distance: 7, decay: 1.6 });
  k.light({ kind: "point", pos: [5.4, 3.3, -2.2], color: "#ffc88a", intensity: 3.5, distance: 6, decay: 1.6 });
  k.light({ kind: "point", pos: [-4.6, 3.4, -1.6], color: "#ffc88a", intensity: 6, distance: 7, decay: 1.6 });
  k.light({ kind: "point", pos: [-5.0, 2.4, BACK + 1.4], color: "#ffcf8a", intensity: 5, distance: 5, decay: 1.5 });
  // blue dusk pooling at the cut edge, so the warm window stays the focus
  k.light({ kind: "point", pos: [-3.0, 3.0, 2.6], color: "#8ab4ff", intensity: 6, distance: 9, decay: 1.4 });

  const ceiling = fans([[3.3, 5.0, -6.8]]);
  const group = k.build();
  group.add(...ceiling.objects);

  return {
    group,
    colliders: k.colliders,
    spots: k.spots,
    lights: k.lights,
    windows: [],
    spawns: { default: { x: -4.65, z: -4.0, yaw: 0 } },
    cameraBounds: { minX: -1, maxX: 1, minZ: -4.6, maxZ: -3.4 },
    ambience: "cairo",
    fill: { sky: "#5c5878", ground: "#32221c", intensity: 2.8 },
    dust: [{ min: new THREE.Vector3(-1, 0.4, -7.4), max: new THREE.Vector3(3, 3.6, -2.5), count: 34, color: C.brass3 }],
    animate: (t) => ceiling.spin(t),
  };
}
